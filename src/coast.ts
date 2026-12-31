import type { Scene } from "@babylonjs/core/scene";
import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { sunHeading, bounds, beachRadius, diagonal } from "./land";

// The solar disc and its reflection share one world-space bearing.
export const east = `vec2(${Math.sin(sunHeading).toFixed(6)},${Math.cos(sunHeading).toFixed(6)})`;

export function coast(scene: Scene) {
  const sea = CreateGround("Sea", { width: 1000, height: 1000 }, scene);
  sea.position.set(105, -0.13, 85);
  const shader = new ShaderMaterial(
    "ripples",
    scene,
    {
      vertexSource: `precision highp float;
      attribute vec3 position;
      uniform mat4 world,worldViewProjection;
      varying vec3 v;
      void main(){ v=(world*vec4(position,1.)).xyz;gl_Position=worldViewProjection*vec4(position,1.); }`,
      fragmentSource: `precision highp float;
      varying vec3 v;
      uniform vec3 eye;
      uniform float time,dawn,night;
      float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.54);}
      void main(){
        vec2 q=vec2(v.x-${bounds.east.toFixed(1)},${bounds.south.toFixed(1)}-v.z)+${beachRadius.toFixed(1)};
        float shore=length(max(q,0.))+min(max(q.x,q.y),0.)-${beachRadius.toFixed(1)};
        float cut=(v.x-${diagonal.offset.toFixed(1)}-${diagonal.slope}*v.z)/${Math.hypot(1, diagonal.slope).toFixed(6)};
        shore=max(shore,cut);
        if(shore< -1.5)discard;
        vec2 delta=v.xz-eye.xz;
        float range=max(length(delta),.001);
        vec2 bearing=delta/range;
        vec2 axis=${east};
        float along=dot(v.xz,axis);
        float across=dot(v.xz,vec2(axis.y,-axis.x));
        float waves=sin(along*4.+time*1.6+sin(across*1.4))+.45*sin(along*9.3+across*.47-time*2.);
        float ripple=hash(floor(vec2(across*.6+time*.2,along*4.+time*.8)));
        float horizon=smoothstep(12.,165.,range);
        float shine=length(bearing-axis);
        float band=1.-smoothstep(.015,.16+.55/range,shine*(.68+.46*ripple));
        vec3 blue=mix(vec3(.11,.59,.72),vec3(.49,.78,.85),horizon);
        blue=mix(blue,vec3(.045,.09,.19),night);
        vec3 red=mix(vec3(.23,.095,.24),vec3(.94,.21,.23),sqrt(horizon));
        red+=vec3(.7,.19,.04)*exp(-4.*shine);
        red+=vec3(1.,.52,.23)*band*(.32+.78*smoothstep(-.25,.78,waves+ripple*.4));
        vec3 water=mix(blue,red,dawn)+(.04*waves+.05*ripple)*(1.-horizon);
        float foam=shore+.34*sin(v.z*1.4+v.x*.7+time)+.35*sin(time*1.7);
        float edge=1.-smoothstep(.02,.17,abs(foam-.9));
        edge+=.48*(1.-smoothstep(.05,.21,abs(foam-2.25)));
        water=mix(water,vec3(1.,.85,.74),min(edge,1.)*(1.-.7*night));
        gl_FragColor=vec4(water,1.);
      }`,
    },
    {
      attributes: ["position"],
      uniforms: [
        "world",
        "worldViewProjection",
        "eye",
        "time",
        "night",
        "dawn",
      ],
    },
  );
  sea.material = shader;
  return (time: number, dawn: number, night: number) => {
    shader.setVector3("eye", scene.activeCamera!.position);
    shader.setFloat("time", time);
    shader.setFloat("night", night);
    shader.setFloat("dawn", dawn);
  };
}

import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import {
  bank,
  cave,
  channel,
  pondLevel,
  riverLevel,
  riverRock,
  surface,
} from "./land";
import { ducks } from "./pond";
import { field } from "./paddies";

// Rocks in the rapids: centre and radius. The foam in the shader follows them.
const rapidRocks = [
  [riverRock.x, riverRock.z, 1.27],
  [58, 153.4, 0.95],
  [65, 146.6, 1.1],
  [84, 153.4, 1.15],
  [98, 146.8, 1.1],
];
const f = (n: number) => n.toFixed(3);

const vertex = `precision highp float;
attribute vec3 position; attribute vec2 uv;
uniform mat4 world,viewProjection; uniform float time;
varying vec3 v; varying vec2 e;
void main(){
  vec3 p=(world*vec4(position,1.)).xyz;
#ifdef RIVER
  float wild=smoothstep(53.,60.,p.x)*(1.-smoothstep(98.,108.,p.x));
  p.y+=(.012+.05*wild)*(sin(p.x*1.7-time*5.)+.6*sin(p.x*2.9+p.z*1.8-time*6.3));
#endif
  v=p; e=uv; gl_Position=viewProjection*vec4(p,1.);
}`;
const fragment = `precision highp float;
varying vec3 v; varying vec2 e;
uniform vec3 eye,sky,haze,boat; uniform float time,night,dusk;
float hash(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*17.13);}
float noise(vec2 p){
  vec2 i=floor(p),w=fract(p); w=w*w*(3.-2.*w);
  return mix(mix(hash(i),hash(i+vec2(1,0)),w.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),w.x),w.y);
}
float ridge(vec2 p){return 1.-abs(2.*noise(p)-1.);}
void main(){
  vec2 delta=v.xz-eye.xz; float range=length(v-eye);
  float graze=pow(1.-clamp((eye.y-v.y)/max(range,.01),0.,1.),3.);
  vec3 c; float foam=0.,shine=.0,lit=0.;
#ifdef RIVER
  float wild=smoothstep(53.,60.,v.x)*(1.-smoothstep(98.,108.,v.x));
  float side=abs(v.z-150.);
  // Two layers of drawn-out current, shifted so they never line up.
  vec2 q=vec2(v.x*.34-time*1.25,v.z*1.15);
  q.y+=.5*noise(vec2(v.x*.4-time*.7,v.z*.5));
  float a=noise(q),b=noise(q*vec2(1.7,2.1)-vec2(time*.8,3.));
  float current=a*.62+b*.38;
  c=mix(vec3(.035,.36,.45),vec3(.16,.66,.70),smoothstep(.25,.8,current));
  c=mix(c,vec3(.42,.84,.78),.55*smoothstep(2.6,4.1,side));
  float thread=ridge(vec2(v.x*.42-time*1.9,v.z*1.9+a));
  foam=smoothstep(.93-.13*wild,1.,thread)*(.1+.72*wild);
  foam+=wild*smoothstep(.68,.84,current)*.36;
  float edge=side+.34*noise(vec2(v.x*1.3-time*.9,v.z))+.12*sin(v.x*2.1+time*1.4);
  foam+=smoothstep(3.95,4.3,edge)*(.25+.5*noise(vec2(v.x*2.6-time*1.6,v.z*3.)));
  vec3 rocks[${rapidRocks.length}];
  ${rapidRocks.map(([x, z, r], i) => `rocks[${i}]=vec3(${f(x)},${f(z)},${f(r)});`).join("")}
  for(int i=0;i<${rapidRocks.length};i++){
    vec2 d=v.xz-rocks[i].xy; float r=rocks[i].z*.8;
    float ring=length(d)-r+.3*noise(v.xz*2.3-vec2(time*2.,0.));
    foam+=1.-smoothstep(.12,.42,ring);
    // Torn wake behind the rock.
    float w=1.-smoothstep(.35,1.,abs(d.y)/(r*(1.+.12*max(d.x,0.))));
    foam+=step(0.,d.x)*w*exp(-d.x*.32)*smoothstep(.36,.66,noise(vec2(v.x*1.5-time*3.,v.z*3.)));
  }
  float inside=smoothstep(${f(cave.entry - 3)},${f(cave.entry + 5)},v.x)*(1.-smoothstep(${f(cave.exit - 6)},${f(cave.exit + 2)},v.x));
  // Clear, softly glowing cave water with wandering light nets.
  float net=pow(ridge(v.xz*.75+vec2(time*.21,time*.1))*ridge(v.xz*.83-vec2(time*.16,-time*.13)),3.);
  vec3 grotto=mix(vec3(.01,.17,.22),vec3(.03,.46,.48),.35+.65*current)+vec3(.15,.62,.53)*net;
  c=mix(c,grotto,inside*.92);
  foam*=1.-.6*inside;
  if(boat.x>50.){
    vec2 d=v.xz-boat.xy; vec2 n=vec2(sin(boat.z),cos(boat.z));
    vec2 l=vec2(dot(d,vec2(n.y,-n.x)),dot(d,n));
    float hull=length(max(abs(l)-vec2(.85,1.75),0.))+.2*noise(v.xz*3.-time*2.);
    foam+=(1.-smoothstep(.22,.5,hull))*.8;
    float back=-l.y-1.7;
    float arms=abs(abs(l.x)-.75-.3*back);
    foam+=step(0.,back)*(1.-smoothstep(.05,.24,arms))*exp(-back*.3)*.8;
  }
  shine=.55*(1.-.7*inside);
  lit=smoothstep(146.,158.,v.x)*smoothstep(.8,3.6,side);
#endif
#ifdef POND
  float r=e.x; // 0 in the middle, 1 at the bank
  float a=noise(v.xz*.8+vec2(time*.12,time*.07)),b=noise(v.xz*1.9-vec2(time*.17,time*.05));
  c=mix(vec3(.05,.42,.46),vec3(.20,.72,.70),smoothstep(.2,.8,a*.6+b*.4));
  c=mix(c,vec3(.50,.76,.55),smoothstep(.62,.98,r)*.8);
  vec2 rings[${ducks.length}];
  ${ducks.map(([x, z], i) => `rings[${i}]=vec2(${f(x)},${f(z)});`).join("")}
  for(int i=0;i<${ducks.length};i++){
    float d=length(v.xz-rings[i]);
    float wave=sin(d*8.5-time*3.2+float(i)*2.);
    foam+=smoothstep(.72,1.,wave)*exp(-d*1.45)*.75;
  }
  foam+=smoothstep(.965,1.,ridge(v.xz*.7+vec2(time*.06,-time*.05)))*.24;
  foam+=smoothstep(.9,.96,r+.03*sin(e.y*9.+time))*.5;
  shine=.75;
#endif
#ifdef CANAL
  float a=noise(v.xz*vec2(1.3,.5)+vec2(0.,time*.18)),b=noise(v.xz*vec2(3.,1.1)-vec2(time*.1,time*.2));
  c=mix(vec3(.05,.24,.33),vec3(.12,.46,.52),a*.6+b*.4);
  shine=.7; lit=smoothstep(.6,3.6,abs(v.x-187.));
#endif
#ifdef PADDY
  if(e.x<.02)discard;
  float a=noise(v.xz*.55+vec2(time*.1,0.)),b=noise(v.xz*2.2+vec2(time*.22,time*.13));
  c=mix(vec3(.27,.47,.38),vec3(.42,.66,.60),a*.7+b*.3);
  c=mix(vec3(.50,.47,.27),c,smoothstep(.02,.5,e.x));
  foam=smoothstep(.95,1.,ridge(v.xz*1.1+time*.08))*.22;
  shine=1.05; lit=.7*smoothstep(136.,146.,v.x);
#endif
  float glint=noise(v.xz*vec2(2.2,3.6)+vec2(-time*.9,time*.4));
  // Dusk warms the water, night leaves deep blue and the sheen of the lanterns.
  c=mix(c,c*vec3(1.02,.80,.95),dusk);
  c=mix(c,c*vec3(.20,.27,.50)+vec3(.008,.014,.045),night);
  c=mix(c,sky,clamp(shine*(.10+.72*graze)*(.72+.56*glint),0.,.88));
  vec3 white=mix(mix(vec3(.93,1.,.98),vec3(1.,.87,.93),dusk),vec3(.30,.37,.58),night);
  c=mix(c,white,clamp(foam,0.,.92));
  float streak=smoothstep(.56,.86,noise(vec2(v.x*1.5+.5*sin(v.z*3.+time),v.z*.55-time*.25)));
  c+=night*lit*streak*vec3(.95,.25,.07)*.75;
  c+=sky*smoothstep(.86,.97,glint)*.22*(1.-.6*night);
  float mist=clamp((range-42.)/154.,0.,1.);
  gl_FragColor=vec4(mix(c,haze,mist),1.);
}`;

export function waters(scene: Scene) {
  const materials: ShaderMaterial[] = [];
  function sheet(
    kind: string,
    pos: number[],
    uvs: number[],
    indices: number[],
  ) {
    const mesh = new Mesh("water " + kind, scene),
      data = new VertexData();
    data.positions = pos;
    data.uvs = uvs;
    data.indices = indices;
    data.applyToMesh(mesh);
    const mat = new ShaderMaterial(
      "water " + kind,
      scene,
      { vertexSource: vertex, fragmentSource: fragment },
      {
        attributes: ["position", "uv"],
        defines: ["#define " + kind],
        uniforms: [
          "world",
          "viewProjection",
          "eye",
          "sky",
          "haze",
          "boat",
          "time",
          "night",
          "dusk",
        ],
      },
    );
    mat.backFaceCulling = false;
    mesh.material = mat;
    mesh.isPickable = false;
    mesh.freezeWorldMatrix();
    materials.push(mat);
  }
  function grid(
    kind: string,
    xs: number[],
    zs: number[],
    y: (x: number, z: number) => number,
    e: (x: number, z: number) => [number, number] = () => [1, 0],
    use: (x: number, z: number) => boolean = () => true,
  ) {
    const pos: number[] = [],
      uvs: number[] = [],
      indices: number[] = [];
    const n = xs.length;
    zs.forEach((z, j) =>
      xs.forEach((x, i) => {
        pos.push(x, y(x, z), z);
        uvs.push(...e(x, z));
        const k = j * n + i;
        if (j + 1 < zs.length && i + 1 < n && use(x, z))
          indices.push(k, k + 1, k + n, k + 1, k + n + 1, k + n);
      }),
    );
    sheet(kind, pos, uvs, indices);
  }
  const range = (a: number, b: number, d: number) =>
    Array.from({ length: Math.round((b - a) / d) + 1 }, (_, i) => a + i * d);
  // At the landing the southern bank lies lower, so the water hugs the bed there.
  grid("RIVER", range(51, 198, 0.5), range(144.8, 155.2, 0.8), (x, z) =>
    Math.min(
      riverLevel(x),
      groundMesh(x, z) -
        0.1 +
        0.3 * Math.min(1, Math.max(0, (channel(x, z) - 0.45) / 0.5)),
    ),
  );
  grid(
    "CANAL",
    range(183.1, 190.9, 1.3),
    range(110.1, 138.9, 1.8),
    (_, z) => bank(187, z) - 1.31,
  );
  // Rings around the middle of the pond. The bank rises through the outermost.
  const pos: number[] = [39, pondLevel, 161],
    uvs = [0, 0],
    indices: number[] = [];
  for (let j = 1; j <= 5; j++)
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2,
        r = j / 5;
      pos.push(
        39 + Math.cos(a) * 6.65 * r,
        pondLevel,
        161 + Math.sin(a) * 6.15 * r,
      );
      uvs.push(r, a);
      const k = 1 + (j - 1) * 49 + i;
      if (i === 48) continue;
      if (j === 1) indices.push(0, k, k + 1);
      else indices.push(k - 49, k, k + 1, k - 49, k + 1, k - 48);
    }
  sheet("POND", pos, uvs, indices);
  const wet = (x: number, z: number) => {
    const bed = field(x, z);
    return bed?.crop === "young" ? bed.edge : -0.3;
  };
  grid(
    "PADDY",
    range(60, 162, 0.5),
    range(94, 140, 0.5),
    (x, z) => groundMesh(x, z) + 0.05,
    (x, z) => [wet(x, z), 0],
    (x, z) =>
      Math.max(
        wet(x, z),
        wet(x + 0.5, z),
        wet(x, z + 0.5),
        wet(x + 0.5, z + 0.5),
      ) > 0,
  );
  const colors = {
    day: new Color3(0.62, 0.88, 0.95),
    dusk: new Color3(0.98, 0.6, 0.66),
    dawn: new Color3(1, 0.5, 0.36),
    night: new Color3(0.13, 0.13, 0.3),
  };
  return (
    time: number,
    t: number,
    dawn: number,
    night: number,
    boat: { x: number; z: number; yaw: number },
  ) => {
    const dusk = Math.min(1, t / 0.64) * (1 - night);
    const sky = Color3.Lerp(
      Color3.Lerp(
        Color3.Lerp(colors.day, colors.dusk, Math.min(1, t / 0.64)),
        colors.dawn,
        dawn,
      ),
      colors.night,
      night,
    );
    for (const mat of materials) {
      mat.setVector3("eye", scene.activeCamera!.position);
      mat.setColor3("sky", sky);
      mat.setColor3("haze", scene.fogColor);
      mat.setFloat("time", time);
      mat.setFloat("night", night);
      mat.setFloat("dusk", dusk);
      mat.setVector3("boat", new Vector3(boat.x, boat.z, boat.yaw));
    }
  };
}
// Height of the drawn terrain between its metre grid points.
export function groundMesh(x: number, z: number) {
  const i = Math.floor(x),
    j = Math.floor(z),
    u = x - i,
    v = z - j;
  return u + v <= 1
    ? (1 - u - v) * surface(i, j) +
        u * surface(i + 1, j) +
        v * surface(i, j + 1)
    : (u + v - 1) * surface(i + 1, j + 1) +
        (1 - u) * surface(i, j + 1) +
        (1 - v) * surface(i + 1, j);
}

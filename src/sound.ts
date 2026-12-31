// Everything is generated in the browser. No recordings, no downloads.
export type Mood = {
  region: string;
  night: number;
  // Distance to open water in metres.
  water: number;
  sea: boolean;
  inside: boolean;
  petting?: boolean;
  feeding?: boolean;
  driving?: boolean;
  scooter?: boolean;
};
// Four soft chords in D major with added sevenths and ninths.
const chords = [
  [146.83, 220, 277.18, 329.63, 440],
  [123.47, 185, 220, 293.66, 369.99],
  [98, 196, 246.94, 293.66, 440],
  [110, 164.81, 220, 277.18, 392],
];

export function sound(context?: BaseAudioContext) {
  let ctx = context,
    out!: GainNode,
    noise!: AudioBuffer;
  const layers: Record<string, GainNode> = {};
  let on = false,
    nextBird = 0,
    nextChord = 0,
    nextPlace = 0,
    nextBreath = 0,
    chord = 0,
    lastStep = 0;
  function begin() {
    ctx ??= new AudioContext();
    const soft = ctx.createDynamicsCompressor();
    soft.threshold.value = -16;
    out = ctx.createGain();
    out.gain.value = 0;
    out.connect(soft).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = noise.getChannelData(0);
    // Pink-ish noise, softer than plain white noise.
    let b0 = 0,
      b1 = 0,
      b2 = 0;
    for (let i = 0; i < data.length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + 0.03 * w;
      b1 = 0.985 * b1 + 0.05 * w;
      b2 = 0.95 * b2 + 0.08 * w;
      data[i] = (b0 + b1 + b2 + w * 0.05) * 0.5;
    }
    // Slowly breathing noise for wind, river and sea.
    const layer = (
      name: string,
      type: BiquadFilterType,
      f: number,
      sway: number,
      depth: number,
    ) => {
      const source = ctx!.createBufferSource(),
        filter = ctx!.createBiquadFilter(),
        breath = ctx!.createGain(),
        level = ctx!.createGain(),
        lfo = ctx!.createOscillator(),
        amount = ctx!.createGain();
      source.buffer = noise;
      source.loop = true;
      filter.type = type;
      filter.frequency.value = f;
      breath.gain.value = 1 - depth;
      lfo.frequency.value = sway;
      amount.gain.value = depth;
      level.gain.value = 0;
      lfo.connect(amount).connect(breath.gain);
      source.connect(filter).connect(breath).connect(level).connect(out);
      source.start();
      lfo.start();
      layers[name] = level;
    };
    layer("wind", "lowpass", 420, 0.11, 0.35);
    layer("river", "bandpass", 900, 0.6, 0.15);
    layer("sea", "lowpass", 650, 0.13, 0.48);
    const engine = (name: string, tones: number[], cut: number) => {
      const motor = ctx!.createGain(),
        muffler = ctx!.createBiquadFilter();
      motor.gain.value = 0;
      muffler.frequency.value = cut;
      for (const f of tones) {
        const osc = ctx!.createOscillator(),
          shake = ctx!.createOscillator(),
          depth = ctx!.createGain();
        osc.type = "sawtooth";
        osc.frequency.value = f;
        shake.frequency.value = 5 + f / 40;
        depth.gain.value = f * 0.03;
        shake.connect(depth).connect(osc.frequency);
        osc.connect(muffler);
        osc.start();
        shake.start();
      }
      muffler.connect(motor).connect(out);
      layers[name] = motor;
    };
    // The old diesel engine of the jeepney and the small one of the scooter.
    engine("motor", [47, 70.8, 94.6], 260);
    engine("scooter", [88, 132.4, 177], 430);
  }
  function tone(
    type: OscillatorType,
    freqs: [number, number][],
    volume: number,
    length: number,
    at: number,
    { attack = 0.01, cut = 6000 } = {},
  ) {
    const osc = ctx!.createOscillator(),
      gain = ctx!.createGain(),
      filter = ctx!.createBiquadFilter();
    osc.type = type;
    freqs.forEach(([t, f], i) =>
      i
        ? osc.frequency.exponentialRampToValueAtTime(f, at + t)
        : osc.frequency.setValueAtTime(f, at + t),
    );
    filter.frequency.value = cut;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(filter).connect(gain).connect(out);
    osc.start(at);
    osc.stop(at + length + 0.02);
  }
  function hiss(
    volume: number,
    length: number,
    f: number,
    at: number,
    attack = 0.01,
    q = 0.8,
  ) {
    const source = ctx!.createBufferSource(),
      filter = ctx!.createBiquadFilter(),
      gain = ctx!.createGain();
    source.buffer = noise;
    filter.type = "bandpass";
    filter.frequency.value = f;
    filter.Q.value = q;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(filter).connect(gain).connect(out);
    source.start(at, Math.random() * 3, length + 0.05);
  }
  const ready = () => on && !!ctx;
  // Short, hoarse and rather small, like a pug.
  function bark() {
    if (!ready()) return;
    const t = ctx!.currentTime;
    tone(
      "sawtooth",
      [
        [0, 260],
        [0.05, 430],
        [0.17, 190],
      ],
      0.16,
      0.19,
      t,
      { cut: 1500 },
    );
    tone(
      "square",
      [
        [0, 140],
        [0.05, 215],
        [0.17, 95],
      ],
      0.07,
      0.19,
      t,
      { cut: 900 },
    );
    hiss(0.22, 0.14, 1100, t);
  }
  function sneeze() {
    if (!ready()) return;
    const t = ctx!.currentTime;
    hiss(0.07, 0.16, 2400, t, 0.12);
    hiss(0.42, 0.24, 1700, t + 0.17, 0.012, 0.5);
    tone(
      "triangle",
      [
        [0, 520],
        [0.14, 210],
      ],
      0.08,
      0.17,
      t + 0.17,
      { cut: 2400 },
    );
  }
  // The metal tag on the harness.
  function jingle() {
    if (!ready()) return;
    const t = ctx!.currentTime,
      f = 3300 + Math.random() * 500;
    tone("sine", [[0, f]], 0.007, 0.12, t, { attack: 0.003 });
    tone("sine", [[0, f * 1.47]], 0.004, 0.08, t + 0.03, { attack: 0.003 });
  }
  // Slow, contented breathing through a short nose.
  function snuffle(t: number) {
    hiss(0.5, 0.42, 480, t, 0.2, 2.2);
    hiss(0.3, 0.5, 300, t + 0.55, 0.22, 2.6);
  }
  function quack(t: number) {
    const f = 300 + Math.random() * 90;
    for (let i = 0; i < 1 + Math.random() * 3; i++)
      tone(
        "sawtooth",
        [
          [0, f * 1.15],
          [0.04, f * 1.3],
          [0.15, f * 0.8],
        ],
        0.12,
        0.17,
        t + i * 0.21,
        { cut: 1700 },
      );
  }
  // Cups and spoons.
  function clink(t: number) {
    const f = 2100 + Math.random() * 1300;
    for (let i = 0; i < 1 + Math.random() * 2; i++) {
      const at = t + i * (0.09 + Math.random() * 0.12);
      tone("sine", [[0, f]], 0.013, 0.3, at, { attack: 0.002 });
      tone("sine", [[0, f * 2.76]], 0.005, 0.14, at, { attack: 0.002 });
    }
  }
  // A drop falls into the river, the cave answers.
  function drip(t: number) {
    const f = 900 + Math.random() * 700;
    for (let i = 0; i < 4; i++)
      tone(
        "sine",
        [
          [0, f],
          [0.05, f * 1.7],
        ],
        0.13 * 0.45 ** i,
        0.12,
        t + i * 0.27,
        { attack: 0.004 },
      );
  }
  function step(soft: boolean) {
    if (!ready() || ctx!.currentTime - lastStep < 0.16) return;
    lastStep = ctx!.currentTime;
    hiss(soft ? 0.14 : 0.18, 0.09, soft ? 520 : 950, lastStep, 0.006);
  }
  function bird(t: number) {
    const base = 2300 + Math.random() * 1500;
    for (let i = 0; i < 2 + Math.random() * 4; i++) {
      const at = t + i * (0.11 + Math.random() * 0.05);
      tone(
        "sine",
        [
          [0, base],
          [0.04, base * 1.22],
          [0.09, base * 0.93],
        ],
        0.014,
        0.1,
        at,
      );
    }
  }
  function cricket(t: number) {
    for (let i = 0; i < 6; i++)
      tone(
        "sine",
        [
          [0, 4300],
          [0.03, 4250],
        ],
        0.007,
        0.04,
        t + i * 0.055,
      );
  }
  // Electric piano: a sine with a quiet overtone and a slow release.
  function keys(t: number) {
    const notes = chords[chord++ % chords.length];
    notes.forEach((f, i) => {
      const at = t + i * 0.07 + Math.random() * 0.02;
      tone("sine", [[0, f]], i ? 0.026 : 0.045, 4.6, at, { attack: 0.03 });
      tone("triangle", [[0, f * 2]], 0.0045, 1.6, at, {
        attack: 0.02,
        cut: 1800,
      });
    });
    for (let i = 0; i < 3; i++)
      if (Math.random() < 0.7)
        tone(
          "sine",
          [[0, notes[2 + Math.floor(Math.random() * 3)] * 2]],
          0.014,
          2.2,
          t + 1.2 + i * 0.6,
          { attack: 0.02 },
        );
  }
  function toggle(state = !on) {
    on = state;
    if (on && !out) begin();
    if (!ctx || !out) return on;
    if (on && ctx instanceof AudioContext && ctx.state === "suspended")
      void ctx.resume();
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setTargetAtTime(on ? 0.85 : 0, ctx.currentTime, on ? 0.5 : 0.12);
    nextBird = nextChord = nextPlace = nextBreath = ctx.currentTime + 0.8;
    return on;
  }
  function update(mood: Mood) {
    if (!ready()) return;
    const { region, night, water, sea, inside } = mood;
    const t = ctx!.currentTime,
      dim = inside || region === "Nokomi" ? 0.25 : 1;
    const near = Math.max(0, 1 - water / 16) ** 1.5;
    const levels: Record<string, number> = {
      wind: 0.15 * dim,
      river: sea ? 0 : 0.34 * near * dim * (region === "Phong Nha" ? 0.7 : 1),
      sea: sea ? 0.42 * near * dim : 0,
      motor: mood.driving ? 0.1 : 0,
      scooter: mood.scooter ? 0.055 : 0,
    };
    for (const [name, gain] of Object.entries(layers))
      gain.gain.setTargetAtTime(levels[name], t, 0.8);
    const cave = region === "Phong Nha";
    // Every place has a small sound of its own.
    if (t > nextPlace) {
      let pause = 1;
      if (mood.feeding) {
        quack(t);
        pause = 0.35 + Math.random() * 0.8;
      } else if (cave) {
        drip(t);
        pause = 1.2 + Math.random() * 2.4;
      } else if (/Düsseldorf|Nokomi|Flohmarkt/.test(region)) {
        clink(t);
        pause = 2.2 + Math.random() * 5;
      }
      nextPlace = t + pause;
    }
    if (mood.petting && t > nextBreath) {
      snuffle(t);
      nextBreath = t + 1.35;
    }
    if (t > nextBird) {
      if (!inside && !cave && region !== "Nokomi")
        (night > 0.4 ? cricket : bird)(t);
      nextBird = t + (night > 0.4 ? 0.7 : 1.6) + Math.random() * 3.2;
    }
    if (t > nextChord) {
      keys(t);
      nextChord = t + 4.4;
    }
  }
  // Nothing plays on while the page is in the background.
  function pause(hidden: boolean) {
    if (!(ctx instanceof AudioContext)) return;
    if (hidden) void ctx.suspend();
    else if (on) void ctx.resume();
  }
  const running = () => ready() && ctx!.state === "running";
  return { toggle, update, pause, running, bark, sneeze, step, jingle };
}

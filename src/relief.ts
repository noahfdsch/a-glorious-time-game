// A safety net for slow computers. When the picture stutters for a while it is
// drawn a little coarser. If that does not help, the sharp picture comes back
// and stays, because then something else holds the computer up.
export const relief = { slow: 34, span: 4, step: 0.25, most: 1.75, gain: 1.08 };
export function steady(set: (level: number) => void) {
  let level = 1,
    time = 0,
    frames = 0,
    before = 0,
    over = false,
    // The first seconds load pictures and say nothing about the computer.
    settle = 6;
  return {
    level: () => level,
    // Real seconds since the last frame.
    update(dt: number) {
      // A tab in the background or a closed laptop is not a slow computer.
      if (over || dt > 1) return;
      if (settle > 0) {
        settle -= dt;
        return;
      }
      time += dt;
      frames++;
      if (time < relief.span) return;
      const fps = frames / time;
      time = frames = 0;
      if (before && fps < before * relief.gain) {
        over = true;
        set((level -= relief.step));
      } else if (fps < relief.slow && level < relief.most) {
        before = fps;
        set((level += relief.step));
      } else before = 0;
    },
  };
}

import { sew, type Part } from "./traveler";
import type { Look } from "./wardrobe";

// Sews parts of the figure in the background while the game goes on.
export type Order = { key: string; part: Part; look: Look };
self.onmessage = ({ data }: MessageEvent<Order>) => {
  const baked = sew(data.part, data.look);
  const { joints, ...arrays } = baked;
  (self as unknown as Worker).postMessage(
    { key: data.key, baked },
    Object.values(arrays).map((a) => a.buffer),
  );
};

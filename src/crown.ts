// Outline of a tree from its size, shared by the drawing and the camera.
export function sizeOf(
  { x, z, size }: { x: number; z: number; size: number },
  light: boolean,
  lean = 0,
) {
  return {
    high: 2.92 + (size - 3.8) * 0.49,
    // Tuck in crowns beside the bend and cottages to leave room for the roof rack.
    spread: Math.min(
      light ? 4.3 : 3.35,
      size * (x > -20 && (z >= 24 || lean !== 0) ? 0.457 : 0.54),
    ),
  };
}

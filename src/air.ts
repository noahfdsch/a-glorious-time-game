export type Air = "petals" | "butterflies" | "fireflies" | "fluff";
// What floats through the air depends on the place and the hour.
export function airOf(region: string, night: number): Air | undefined {
  if (/Phong Nha|Wiesenhaus|Nokomi/.test(region)) return;
  if (night > 0.45 || /Hội An/.test(region)) return "fireflies";
  if (/Düsseldorf|Paris/.test(region)) return "petals";
  if (/Zuhause|Mango|Reisfelder|Ninh/.test(region)) return "butterflies";
  return "fluff";
}

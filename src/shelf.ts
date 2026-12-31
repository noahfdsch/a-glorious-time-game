import list from "../eigene-comics/liste.json" with { type: "json" };

// Comics on the table, in the order of eigene-comics/liste.json. How to swap
// them is explained in the LIESMICH.md next to it.
export type Comic = { title: string; image: string; pocket: boolean };
export const shelf: Comic[] = list
  .slice(0, 8)
  .map(({ titel, bild, format }) => ({
    title: titel,
    image: bild.trim(),
    pocket: format === "taschenbuch",
  }));

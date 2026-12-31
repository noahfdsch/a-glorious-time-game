// Everything the player can choose. The feature sheet of the figure is in
// the notes of the project. No hats or caps by request.
type Choice = readonly (readonly [id: string, label: string])[];
type Palette = readonly (readonly [color: string, label: string])[];
export type Category = {
  id: keyof Look | "outfit";
  label: string;
  choices: Choice;
  // Several choices at once, joined by "+". The empty one is always worn.
  extras?: true;
  // Not every area has a choice of colours.
  colors: { id: keyof Look; label: string; palette: Palette } | undefined;
};
export type Look = {
  hair: string;
  sight: string;
  top: string;
  topColor: string;
  // Coat, shawl or bathrobe above it.
  over: string;
  overColor: string;
  trousers: string;
  trousersColor: string;
  shoes: string;
  shoesColor: string;
  // Scarf and bag, joined by "+".
  extra: string;
  makeup: string;
  lipColor: string;
  jewelry: string;
  metal: string;
};
const cloth: Palette = [
  ["f4efe6", "Weiß"],
  ["f1e3cb", "Creme"],
  ["7a6548", "Olivbraun"],
  ["7c7278", "Taupe"],
  ["9c817a", "Kakao"],
  ["6e3446", "Beere"],
  ["6f9a86", "Salbei"],
  ["4a6f9c", "Jeansblau"],
  ["43474c", "Graphit"],
  ["3a3a42", "Anthrazit"],
  ["232228", "Schwarz"],
];
export const categories: Category[] = [
  {
    id: "outfit",
    label: "Outfits",
    choices: [
      ["weste", "Nadelstreifen"],
      ["abend", "Schwarzes Kleid"],
      ["winter", "Wintermantel"],
      ["kimono", "Spitzenkimono"],
      ["laternen", "Laternenbummel"],
      ["reise", "Unterwegs"],
      ["markt", "Markttag"],
      ["schlafen", "Schlafanzug"],
      ["bad", "Nach dem Baden"],
    ],
    colors: undefined,
  },
  {
    id: "hair",
    label: "Haare",
    choices: [
      ["spangen", "Bob mit Spangen"],
      ["bob", "Bob"],
      ["wellen", "Lange Wellen"],
      ["wellenpony", "Wellen mit Pony"],
      ["locken", "Lange Locken"],
      ["lockenpony", "Locken mit Pony"],
      ["lockendutt", "Messy Bun, lockig"],
      ["lockenduttpony", "Bun mit Pony"],
    ],
    // One natural colour, see src/hair.ts.
    colors: undefined,
  },
  {
    id: "sight",
    label: "Brille",
    choices: [
      ["kantig", "Große Brille"],
      ["pilot", "Pilotenbrille, lila"],
      ["rund", "Große runde Sonnenbrille"],
      ["sonne", "Schmale Sonnenbrille"],
      ["ohne", "Ohne Brille"],
    ],
    colors: undefined,
  },
  {
    id: "top",
    label: "Oberteil",
    choices: [
      ["weste", "Nadelstreifenweste"],
      ["tanktop", "Tanktop"],
      ["longtop", "Longtop"],
      ["zipper", "Ripptop mit Zip"],
      ["strick", "Strickpulli"],
      ["kleid", "Neckholder-Kleid"],
      ["schlafanzug", "Schlafanzug-Oberteil"],
    ],
    colors: { id: "topColor", label: "Farbe", palette: cloth },
  },
  {
    id: "over",
    label: "Drüber",
    choices: [
      ["ohne", "Nichts drüber"],
      ["mantel", "Langer Mantel"],
      ["kimono", "Spitzenkimono"],
      ["bademantel", "Bademantel"],
    ],
    colors: { id: "overColor", label: "Farbe", palette: cloth },
  },
  {
    id: "trousers",
    label: "Hose",
    choices: [
      ["gerade", "Gerade Hose"],
      ["weit", "Weite Hose"],
      ["schlafanzug", "Schlafanzughose"],
      ["ohne", "Nackte Beine zum Kleid"],
    ],
    colors: {
      id: "trousersColor",
      label: "Farbe",
      palette: [
        ["26252b", "Schwarz"],
        ["34343b", "Anthrazit"],
        ["2f4262", "Dunkelblau"],
        ["6d92b8", "Hellblau"],
        ["e9dcc3", "Creme"],
        ["9c817a", "Kakao"],
        ["6e7d57", "Oliv"],
      ],
    },
  },
  {
    id: "shoes",
    label: "Schuhe",
    choices: [
      ["stiefel", "Hohe Stiefel"],
      ["sneaker", "Sneaker"],
      ["flipflops", "Flip-Flops"],
      ["tabis", "Tabis"],
    ],
    colors: {
      id: "shoesColor",
      label: "Farbe",
      palette: [
        ["2e2b30", "Schwarz"],
        ["5a322a", "Braun"],
        ["6e3446", "Beere"],
        ["f7f1e6", "Weiß"],
      ],
    },
  },
  {
    id: "extra",
    label: "Dazu",
    extras: true,
    choices: [
      ["", "Nichts dazu"],
      ["tasche", "Ledertasche"],
      ["schal", "Dicker Schal"],
    ],
    colors: undefined,
  },
  {
    id: "makeup",
    label: "Make-up",
    extras: true,
    choices: [
      ["", "Lidstrich"],
      ["rosig", "Rosige Wangen"],
      ["lidschatten", "Lidschatten"],
      ["glitzer", "Glitzer"],
    ],
    colors: {
      id: "lipColor",
      label: "Lippen",
      palette: [
        ["b9604f", "Natürlich"],
        ["d9707c", "Rosé"],
        ["c22f3a", "Rot"],
        ["8e3048", "Beere"],
        ["93505a", "Mauve"],
        ["e58a68", "Pfirsich"],
      ],
    },
  },
  {
    id: "jewelry",
    label: "Schmuck",
    choices: [
      ["blueten", "Blüten und Kette"],
      ["creolen", "Creolen und Anhänger"],
      ["leder", "Creolen und Lederband"],
      ["ohne", "Ohne"],
    ],
    colors: {
      id: "metal",
      label: "Metall",
      palette: [
        ["b4b8c1", "Silber"],
        ["dcae4e", "Gold"],
        ["dda08c", "Roségold"],
      ],
    },
  },
];
export const standard: Look = {
  hair: "spangen",
  sight: "kantig",
  top: "weste",
  topColor: "3a3a42",
  over: "ohne",
  overColor: "43474c",
  trousers: "gerade",
  trousersColor: "34343b",
  shoes: "stiefel",
  shoesColor: "2e2b30",
  extra: "",
  makeup: "",
  lipColor: "93505a",
  jewelry: "blueten",
  metal: "b4b8c1",
};
// Every piece first appears in its own colour.
const natural: Record<string, string> = {
  "top/weste": "3a3a42",
  "top/tanktop": "232228",
  "top/longtop": "f4efe6",
  "top/zipper": "7c7278",
  "top/strick": "7a6548",
  "top/kleid": "232228",
  "top/schlafanzug": "9c817a",
  "over/mantel": "43474c",
  "over/kimono": "f1e3cb",
  "over/bademantel": "f4efe6",
  "trousers/gerade": "34343b",
  "trousers/weit": "26252b",
  "trousers/schlafanzug": "9c817a",
  "shoes/stiefel": "2e2b30",
  "shoes/sneaker": "f7f1e6",
  "shoes/flipflops": "2e2b30",
  "shoes/tabis": "2e2b30",
};
// Whole outfits made of the pieces above. Hair and make-up stay as they are.
const outfits: Record<string, Partial<Look>> = {
  weste: { top: "weste", trousers: "gerade", shoes: "stiefel" },
  abend: { top: "kleid", trousers: "ohne", shoes: "stiefel", jewelry: "ohne" },
  winter: {
    top: "tanktop",
    over: "mantel",
    trousers: "gerade",
    shoes: "stiefel",
    extra: "schal",
    jewelry: "creolen",
  },
  kimono: {
    top: "tanktop",
    over: "kimono",
    trousers: "weit",
    shoes: "flipflops",
    extra: "tasche",
    jewelry: "leder",
    sight: "sonne",
  },
  laternen: {
    top: "longtop",
    trousers: "weit",
    shoes: "flipflops",
    extra: "tasche",
    jewelry: "leder",
    sight: "ohne",
  },
  reise: {
    top: "zipper",
    trousers: "gerade",
    shoes: "sneaker",
    extra: "tasche",
    jewelry: "creolen",
    sight: "pilot",
  },
  markt: {
    top: "strick",
    trousers: "weit",
    shoes: "flipflops",
    jewelry: "leder",
    sight: "rund",
  },
  schlafen: {
    top: "schlafanzug",
    trousers: "schlafanzug",
    shoes: "flipflops",
    jewelry: "ohne",
  },
  bad: {
    top: "tanktop",
    over: "bademantel",
    trousers: "ohne",
    shoes: "flipflops",
    jewelry: "ohne",
  },
};
const outfit = (id: string): Partial<Look> => {
  const pieces: Partial<Look> = {
    over: "ohne",
    extra: "",
    sight: standard.sight,
    jewelry: standard.jewelry,
    ...outfits[id],
  };
  for (const c of categories) {
    const color = natural[c.id + "/" + pieces[c.id as keyof Look]];
    if (color && c.colors) pieces[c.colors.id] = color;
  }
  return pieces;
};
// Bare legs only go with something long enough.
const long = ({ top, over }: Look) =>
  top === "kleid" || top === "longtop" || over === "bademantel";
const settled = (look: Look): Look =>
  look.trousers === "ohne" && !long(look)
    ? {
        ...look,
        trousers: standard.trousers,
        trousersColor: standard.trousersColor,
      }
    : look;
// Extras always in the same order and without unknown ones.
const joined = (c: Category, ids: readonly string[]) =>
  c.choices
    .map(([id]) => id)
    .filter((id) => id && ids.includes(id))
    .join("+");
// The look after a click. Extras are switched on and off one by one.
export function chosen(look: Look, c: Category, id: string): Look {
  if (c.id === "outfit") return { ...look, ...outfit(id) };
  if (!c.extras) {
    if (look[c.id] === id) return look;
    const next = { ...look, [c.id]: id };
    const color = natural[c.id + "/" + id];
    if (color && c.colors) next[c.colors.id] = color;
    if (c.id === "top" && id === "kleid") next.trousers = "ohne";
    // The other way round, bare legs bring the dress along.
    if (c.id === "trousers" && id === "ohne" && !long(next)) {
      next.top = "kleid";
      next.topColor = natural["top/kleid"];
    }
    return settled(next);
  }
  const now = look[c.id].split("+");
  const next = !id
    ? []
    : now.includes(id)
      ? now.filter((n) => n !== id)
      : [...now, id];
  return { ...look, [c.id]: joined(c, next) };
}
// A second click takes off what is worn on top, so that the top shows again.
export const clicked = (look: Look, c: Category, id: string) =>
  chosen(look, c, c.id === "over" && look.over === id ? "ohne" : id);
// Choices that stand for wearing nothing there.
export const nothing = (c: Category, id: string) =>
  c.id === "extra" ? !id : c.id !== "trousers" && id === "ohne";
export function wears(look: Look, c: Category, id: string) {
  if (c.id === "outfit")
    return Object.entries(outfit(id)).every(
      ([key, value]) => look[key as keyof Look] === value,
    );
  return c.extras && id
    ? look[c.id].split("+").includes(id)
    : look[c.id] === id;
}
// Unknown or outdated values fall back to the standard look.
export function checked(input: unknown): Look {
  const look = { ...standard };
  if (!input || typeof input !== "object") return look;
  const given = input as Record<string, unknown>;
  for (const c of categories) {
    if (c.id === "outfit") continue;
    if (c.extras) look[c.id] = joined(c, String(given[c.id]).split("+"));
    else if (c.choices.some(([id]) => id === given[c.id]))
      look[c.id] = String(given[c.id]);
  }
  for (const c of categories) {
    const { colors } = c;
    if (!colors) continue;
    look[colors.id] = colors.palette.some(([v]) => v === given[colors.id])
      ? String(given[colors.id])
      : colors.palette.some(([v]) => v === look[colors.id])
        ? look[colors.id]
        : colors.palette[0][0];
  }
  return settled(look);
}
export function surprise(rand = Math.random): Look {
  const look = { ...standard };
  const pick = <T>(list: readonly T[]) =>
    list[Math.min(list.length - 1, Math.floor(rand() * list.length))];
  for (const c of categories) {
    if (c.id === "outfit") continue;
    look[c.id] = c.extras
      ? joined(
          c,
          c.choices.map(([id]) => id).filter(() => rand() < 0.35),
        )
      : pick(c.choices)[0];
    const { colors } = c;
    if (colors) look[colors.id] = pick(colors.palette)[0];
  }
  return settled(look);
}
// The choice stays in this browser only. There is no account and no upload.
// The second version starts with the redesigned figure.
const key = "a-glorious-time/look-2";
export function recall(): Look {
  try {
    return checked(JSON.parse(localStorage.getItem(key) ?? "null"));
  } catch {
    return { ...standard };
  }
}
export function remember(look: Look) {
  try {
    localStorage.setItem(key, JSON.stringify(look));
  } catch {
    // Some embedded pages have no storage. The look then lasts for this visit.
  }
}

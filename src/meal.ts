import { clamp, type Point } from "./motion.ts";
import type { stalls } from "./sites.ts";

// Eating at a stand: step up, choose if there is a choice, buy. From then on
// she eats by herself until everything is gone.
// This file only holds the course of events. Drawing happens in kitchen.ts.
export type Dish = "buncha" | "ramen" | Snack;
export type Wrap = "chicken" | "chickenXxl" | "steak" | "steakXxl";
export type Drink =
  | "icedGreen"
  | "icedMulberry"
  | "eggCoffee"
  | "saltCoffee"
  | "phinCoffee"
  | "lotusTea";
export type Snack = "crepe" | "panini" | Wrap | Drink;
// Seconds from the first bite to the last.
export const eatingTime = 5;
const drink = (name: string) => ({ name, bites: 6, time: 9.6, sips: 2 });
// Seconds between two sips on the walk.
const between = 7;
export const dishes: Record<
  Dish,
  // sips: so many at the stand, then she walks on and drinks now and then.
  { name: string; bites: number; time?: number; sips?: number }
> = {
  buncha: { name: "Bún chả", bites: 4 },
  ramen: { name: "Ramen", bites: 5 },
  crepe: { name: "Crêpe mit Condensed Milk", bites: 5 },
  panini: { name: "Panini Caprese", bites: 5 },
  chicken: { name: "Chicken Shawarma", bites: 5 },
  chickenXxl: { name: "Chicken Shawarma XXL", bites: 7, time: 7 },
  steak: { name: "Steak Shawarma", bites: 5 },
  steakXxl: { name: "Steak Shawarma XXL", bites: 7, time: 7 },
  icedGreen: drink("Đá Xay Trà Xanh"),
  icedMulberry: drink("Đá Xay Dâu Tằm"),
  eggCoffee: drink("Cà Phê Trứng"),
  saltCoffee: drink("Cà Phê Muối"),
  phinCoffee: drink("Cà Phê Sữa Đá"),
  lotusTea: drink("Trà Sen"),
};
export const isDrink = (dish: Dish): dish is Drink => !!dishes[dish].sips;
// Bún chả is eaten on a stool, the snacks from Paris and Düsseldorf come along on the walk.
export const kitchens: {
  title: string;
  offers: { dish: Dish; x: number; english?: string }[];
  seat?: number;
  // What E says in front of it, where the old look says something else.
  action?: string;
}[] = [
  {
    title: "Shawarma",
    offers: [
      { dish: "chicken", x: -0.42 },
      { dish: "chickenXxl", x: -0.14 },
      { dish: "steak", x: 0.14 },
      { dish: "steakXxl", x: 0.42 },
    ],
  },
  { title: "Bún chả", offers: [{ dish: "buncha", x: 0 }], seat: 0.12 },
  {
    title: "Mooncove Coffee",
    action: "Getränkekarte ansehen",
    offers: (
      [
        ["icedGreen", "Iced Green Tea"],
        ["icedMulberry", "Iced Mulberry"],
        ["eggCoffee", "Egg Coffee"],
        ["saltCoffee", "Salt Coffee"],
        ["phinCoffee", "Iced Milk Coffee"],
        ["lotusTea", "Lotus Tea"],
      ] as const
    ).map(([dish, english], i) => ({ dish, english, x: (i - 2.5) * 0.235 })),
  },
  {
    title: "Crêpes & Panini",
    offers: [
      { dish: "crepe", x: -0.24 },
      { dish: "panini", x: 0.24 },
    ],
  },
];
export type Stand = (typeof stalls)[number];
export const kitchenOf = (stand: Stand) =>
  kitchens.find((k) => k.title === stand.title);

const smooth = (t: number) => t * t * (3 - 2 * t);
// Moment within a bite at which the food is gone.
export const swallow = 0.42;
export function portion(dish: Dish, pause: number) {
  const { bites, time: eaten = eatingTime, sips } = dishes[dish];
  const bout = eaten / bites,
    rest = sips ? between : 0,
    first = sips ?? bites,
    whole = eaten + rest * (bites - first);
  // Bites so far. After the first sips she waits before every other one.
  const progress = (t: number) => {
    if (t <= first * bout) return t / bout;
    const over = t - first * bout,
      n = Math.floor(over / (bout + rest));
    return first + n + Math.max(0, over - n * (bout + rest) - rest) / bout;
  };
  // Time since the purchase, minus a moment to pick it up and look at it.
  let time = -pause;
  return {
    dish,
    update(dt: number) {
      time = Math.min(whole, time + dt);
    },
    view() {
      const u = progress(Math.max(0, time)),
        done = Math.min(bites, Math.floor(u)),
        bite = done < bites ? u - done : 0;
      return {
        left: bites - done - (bite >= swallow ? 1 : 0),
        bite,
        bites,
        empty: time >= whole,
      };
    },
  };
}
export type Portion = ReturnType<typeof portion>;

// What the mouth does during a bite: it opens for the food, closes on it and
// chews with a full cheek until the next one comes. arrive is the moment at
// which the food reaches the lips.
export function chew(bite: number, arrive: number) {
  const ramp = (a: number, b: number) =>
    smooth(clamp((bite - a) / (b - a), 0, 1));
  if (bite <= 0) return { open: 0, grind: 0, cheek: 0 };
  const shut = swallow + 0.06,
    open = ramp(arrive - 0.2, arrive - 0.06) * (1 - ramp(swallow - 0.04, shut));
  const full = ramp(swallow, shut + 0.04) * (1 - ramp(0.93, 1));
  // Two or three bites until then, the jaw circles a little.
  const beat = (bite - shut) * 25;
  return {
    open: open + full * 0.22 * (0.5 - 0.5 * Math.cos(beat)),
    grind: full * Math.sin(beat / 2),
    cheek: full * (0.75 + 0.25 * Math.sin(beat)),
  };
}

// Just outside of what the table blocks.
const gap = 1.35 / 2 + 0.32 + 0.02;
const toward = (from: number, to: number, step: number) =>
  from + clamp(to - from, -step, step);

export function dine(stand: Stand) {
  const kitchen = kitchenOf(stand)!,
    { offers } = kitchen;
  let index = 0,
    here = false,
    waited = 0,
    leaving = false,
    near = 0,
    // Seconds in front of the empty plate.
    full = 0,
    food: Portion | undefined;
  const offer = () => {
    const { dish, english } = offers[index],
      { name } = dishes[dish];
    return english
      ? { name: name + " · " + english, act: "bestellen" }
      : { name, act: "kaufen" };
  };
  return {
    stand,
    kitchen,
    heading: -stand.side * (Math.PI / 2),
    spot: (): Point => ({ x: stand.x + stand.side * gap, z: stand.z }),
    // Obstacles must never trap her in front of a stand.
    late: () => waited > 2.5,
    choose(dir: number) {
      if (here && !leaving && !food)
        index = clamp(index + dir, 0, offers.length - 1);
    },
    act() {
      if (!here || leaving) return;
      // The camera comes round to her face before the first bite.
      food ??= portion(offers[index].dish, 0.8);
    },
    leave() {
      leaving = true;
    },
    update(dt: number, arrived: boolean) {
      if (!here) waited += dt;
      here ||= arrived;
      // Without a choice the bowl is already on the table.
      if (here && !leaving && offers.length === 1)
        food ??= portion(offers[0].dish, 2.2);
      if (food?.view().empty && (full += dt) > 1.2) leaving = true;
      // A drink comes along on the walk.
      const { sips } = dishes[offers[index].dish];
      if (food && sips) {
        const { bites, left, bite } = food.view();
        if (left <= bites - sips && !bite && (full += dt) > 0.8) leaving = true;
      }
      near = toward(near, here && !leaving ? 1 : 0, dt / (leaving ? 0.9 : 1.2));
    },
    portion: () => food,
    view: () => ({
      index,
      here,
      leaving,
      eating: !!food,
      choosing: here && !leaving && !food && offers.length > 1,
      seated: here && !leaving && !!kitchen.seat,
      near: smooth(near),
      done: leaving && near === 0,
    }),
    // The same offer for the bar with buttons.
    label: offer,
    text() {
      if (!food && offers.length > 1)
        return offer().name + " · E " + offer().act;
      return food?.view().empty
        ? "Das war lecker!"
        : isDrink(offers[index].dish)
          ? "Lass es dir schmecken!"
          : "Guten Appetit!";
    },
  };
}
export type Meal = ReturnType<typeof dine>;

// At the window table in Nokomi: read the menu, order a ramen, eat it, and if
// she likes, the next one.
export const ramens = [
  { name: "Shoyu", text: "Hühnerbrühe, Sojasauce, Ei, Frühlingszwiebeln" },
  { name: "Miso", text: "Kräftige Misobrühe, Hähnchen, Mais, Sprossen" },
  { name: "Shio", text: "Klare Brühe mit Meersalz, Nori, Zitrone" },
  { name: "Tantan", text: "Sesam und Chiliöl, würziges Hack, Pak Choi" },
  { name: "Tori Paitan", text: "Cremige Hühnerbrühe, Ei, Röstzwiebeln" },
  { name: "Veggie", text: "Gemüsebrühe, Tofu, Pilze, Mais, Pak Choi" },
];
export function lunch() {
  let index = 0,
    reading = false,
    // How far the menu is up in her hands.
    card = 0,
    near = 0,
    full = 0,
    eaten = 0,
    leaving = false,
    food: Portion | undefined;
  return {
    choose(dir: number) {
      if (reading) index = (index + dir + ramens.length) % ramens.length;
    },
    act() {
      if (leaving || food) return;
      if (!reading) reading = true;
      else {
        reading = false;
        full = 0;
        food = portion("ramen", 2.2);
      }
    },
    // Puts the menu down first. False once there is nothing left to put down.
    back() {
      if (!reading) return false;
      reading = false;
      return true;
    },
    leave() {
      leaving = true;
      reading = false;
    },
    update(dt: number) {
      food?.update(dt);
      if (food?.view().empty && (full += dt) > 1.6) {
        food = undefined;
        eaten++;
      }
      card = toward(card, reading ? 1 : 0, dt / 0.7);
      near = toward(near, food && !leaving ? 1 : 0, dt / 0.9);
    },
    portion: () => food,
    view: () => ({
      index,
      reading,
      leaving,
      card: smooth(card),
      near: smooth(near),
      eating: !!food,
      eaten,
    }),
    label: () =>
      reading
        ? {
            name: ramens[index].name + " Ramen",
            act: "bestellen",
            back: "Weglegen",
          }
        : food
          ? undefined
          : {
              name: eaten ? "Das war lecker!" : "Ramen am Fenster",
              act: "Speisekarte",
              back: "Aufstehen",
              single: true,
            },
    text() {
      if (reading) return ramens[index].name + " Ramen · E bestellen";
      if (food) return food.view().empty ? "Das war lecker!" : "Guten Appetit!";
      return "Ramen am Fenster · E Speisekarte";
    },
  };
}
export type Lunch = ReturnType<typeof lunch>;

import "./skin.css";
import { gift } from "./gift";
import { ground, stops } from "./land";
import type { Point } from "./motion";

// Drafts for the interface. They only read the state of the game and trigger
// the same actions as before. Without ?ui= the current interface stays.
const pictures = import.meta.glob<string>("../assets/ui/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
const picture = (name: string) => pictures["../assets/ui/" + name + ".webp"];

const skins = ["bisher", "schild", "post", "leise"] as const;
type Skin = (typeof skins)[number];
const titles: Record<Skin, string> = {
  bisher: "Bisher",
  schild: "1 Straßenschild",
  post: "2 Reisepost",
  leise: "3 Leise",
};

// Position within the aerial picture in percent. It was taken with an
// orthographic camera from the south, 2000 × 1486 pixels.
export function onMap(p: Point) {
  const wide = 800 / 137,
    x = 800 + (p.x - 85) * wide,
    y =
      580 -
      (ground(p.x, p.z) * Math.cos(0.98) + (p.z - 92) * Math.sin(0.98)) * wide;
  return { x: ((x - 76) / 1524) * 100, y: ((y - 28) / 1132) * 100 };
}

type Side = "left" | "right" | "top" | "bottom";
const spots: Record<string, [string, Side]> = {
  Zuhause: ["zuhause", "bottom"],
  Garten: ["garten", "right"],
  Jeepney: ["jeepney", "left"],
  Düsseldorf: ["duesseldorf", "bottom"],
  Nokomi: ["nokomi", "right"],
  Boulderwand: ["boulderwand", "right"],
  Paris: ["paris", "right"],
  Parkblick: ["parkblick", "top"],
  "Ninh Bình": ["ninhbinh", "top"],
  Boot: ["boot", "right"],
  "Phong Nha": ["phongnha", "top"],
  Reisfelder: ["reisfelder", "left"],
  "Hội An": ["hoian", "bottom"],
  "Đà Nẵng": ["danang", "right"],
  "Mooncove Coffee": ["mooncove", "left"],
  "Grüne Mitte": ["gruenemitte", "top"],
  Aussichtspunkt: ["aussicht", "right"],
};
const areas: [string, number, number][] = [
  ["Zuhause", 31, 88],
  ["Düsseldorf", 28, 60.5],
  ["Paris", 24, 26],
  ["Vietnam", 62, 48],
  ["Grüne Mitte", 43, 70],
];

const icons = {
  map: '<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5M15 6.5V20"/>',
  look: '<path d="m8 4-5 3 2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0z"/>',
  sound:
    '<path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5z"/><path class="on" d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.6a7.6 7.6 0 0 1 0 10.8"/><path class="off" d="m16 9.5 5 5m0-5-5 5"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
};
const icon = (name: keyof typeof icons) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  icons[name] +
  "</svg>";

export type Anchor = { x: number; y: number; z: number };
export type State = {
  text: string | undefined;
  target: Anchor | undefined;
  george: Anchor | undefined;
  near: boolean;
  walking: boolean;
  place: string;
  busy: boolean;
  // The piece she looks at on a market stand, and what E does with it.
  // back names the way out, single leaves nothing to choose between.
  goods:
    { name: string; act: string; back?: string; single?: boolean } | undefined;
};

export function skin(game: {
  press: (code: string) => void;
  jump: (p: Point) => void;
  give: (index: number) => void;
  toggle: (open?: boolean) => void;
  project: (at: Anchor) => { x: number; y: number; front: boolean };
  // The evening at home is set up and has not been seen yet.
  awaited: () => boolean;
}) {
  const root = document.documentElement;
  const query = new URLSearchParams(location.search);
  const wanted =
    query.get("ui") ??
    root.dataset.ui ??
    (query.has("probe") ? undefined : "frei");
  if (!wanted) return undefined;
  const free = wanted === "frei";
  let current: Skin = free
    ? "leise"
    : (skins.find((s) => s === wanted) ?? "schild");

  const make = (html: string) => {
    const t = document.createElement("template");
    t.innerHTML = html;
    return t.content.firstElementChild as HTMLElement;
  };
  const layer = make('<div id="ui"></div>');
  const place = make('<p id="ui-place" role="status"><b></b></p>');
  const prompt = make(
    free
      ? '<button id="ui-prompt" type="button" aria-keyshortcuts="E" hidden><kbd>E</kbd><span></span></button>'
      : '<div id="ui-prompt" role="status" hidden><i></i><kbd>E</kbd><span></span></div>',
  );
  if (free) {
    root.dataset.blick = "frei";
    prompt.onclick = () => {
      if (!prompt.hidden && !layer.hidden) game.press("KeyE");
    };
  }
  // Closer look at a market stand: other keys apply, all of them clickable.
  const goods = make(
    '<div id="ui-goods" hidden><b role="status"></b><p><button type="button" data-key="KeyA" aria-label="Voriges Stück (A)"><kbd>A</kbd></button><button type="button" data-key="KeyD" aria-label="Nächstes Stück (D)"><kbd>D</kbd><span>Aussuchen</span></button><button type="button" data-key="KeyE"><kbd>E</kbd><span></span></button><button type="button" data-key="Escape"><kbd>S</kbd><span>Weitergehen</span></button></p></div>',
  );
  for (const b of goods.querySelectorAll("button"))
    b.onclick = () => game.press(b.dataset.key!);
  const status = make('<p id="ui-status" role="status" hidden></p>');
  const tag = make(
    '<div id="ui-george" hidden><button type="button" aria-label="Mit George reden (Q)"><i></i><kbd>Q</kbd><span>Mit George reden</span></button></div>',
  );
  const orders = make(
    '<div id="ui-orders" role="group" aria-label="Kommandos für George" hidden></div>',
  );
  (
    [
      ["paw", "Paw"],
      ["down", "Down"],
      ["out", "Wanna go out?"],
      ["pet", "Streicheln"],
    ] as const
  ).forEach(([kind, label], i) => {
    const b = make(
      '<button type="button" style="--i:' +
        i +
        '"><img alt="" src="' +
        picture("george-" + kind) +
        '"><kbd>' +
        (i + 1) +
        "</kbd><span>" +
        label +
        "</span></button>",
    );
    b.onclick = () => game.give(i);
    orders.append(b);
  });
  const tools = make('<nav id="ui-tools" aria-label="Menü"></nav>');
  const more = make('<div id="ui-more" hidden></div>');
  const press = (id: string) => document.getElementById(id)!.click();
  const tool = (
    name: keyof typeof icons,
    key: string,
    label: string,
    run: () => void,
  ) => {
    const b = make(
      '<button type="button" data-tool="' +
        name +
        '">' +
        icon(name) +
        "<span>" +
        label +
        "</span><kbd>" +
        key +
        "</kbd></button>",
    );
    b.onclick = run;
    tools.append(b);
    return b;
  };
  const atlas = tool("map", "K", "Karte", () => press("atlas"));
  tool("look", "C", "Umziehen", () => press("outfit"));
  const sound = free ? null : tool("sound", "L", "Ton", () => press("sound"));
  if (!gift)
    tool("more", "", "Testwerkzeuge", () => {
      more.hidden = !more.hidden;
      label();
    });
  const tests: [string, () => string][] = (
    [
      ["look", () => document.getElementById("look")!.textContent!],
      ["paris", () => document.getElementById("paris")!.textContent!],
      ["shawarma", () => document.getElementById("shawarma")!.textContent!],
      ["film", () => "Filmabend"],
      [
        "tempo",
        () => "Tempo: " + document.getElementById("tempo")!.textContent,
      ],
      ["metrics", () => "Messwerte"],
      ["reset", () => "Zum Start"],
    ] as [string, () => string][]
  ).map(([id, text]) => [id, text]);
  const label = () =>
    more.replaceChildren(
      ...tests
        .filter(
          ([id]) =>
            // Some only exist in the new look.
            !/^(shawarma|film)$/.test(id) ||
            !document.getElementById(id)!.hidden,
        )
        .map(([id, text]) => {
          const b = make('<button type="button"></button>');
          b.textContent = text();
          b.onclick = () => {
            press(id);
            label();
          };
          return b;
        }),
    );
  const keys = make(
    '<p id="ui-keys"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Laufen' +
      (free ? "" : " <kbd>↔</kbd> Ziehen zum Umsehen") +
      "</p>",
  );

  // The map.
  const dialog = make(
    '<dialog id="ui-map" aria-label="Karte"></dialog>',
  ) as HTMLDialogElement;
  const go = (p: Point) => {
    dialog.close();
    game.jump(p);
  };
  const number = (i: number) => String(i + 1);
  const pinned = (p: Point) => {
    const at = onMap(p);
    return "left:" + at.x.toFixed(2) + "%;top:" + at.y.toFixed(2) + "%";
  };
  const here = (p: Point) =>
    '<span class="here" style="' +
    pinned(p) +
    '"><img alt="" src="' +
    picture("george") +
    '"><em>Ihr seid hier</em></span>';
  const pins = (button = true) =>
    stops
      .map((s, i) => {
        const tagName = button ? "button" : "span";
        return (
          "<" +
          tagName +
          ' class="pin' +
          (s.name === "Zuhause" && game.awaited() ? " awaited" : "") +
          '" data-stop="' +
          i +
          '" data-side="' +
          spots[s.name][1] +
          '" style="' +
          pinned(s) +
          '"><b>' +
          number(i) +
          "</b><span>" +
          (current === "leise" && s.name === s.area ? "" : s.name) +
          "</span></" +
          tagName +
          ">"
        );
      })
      .join("");
  const groups = (row: (s: (typeof stops)[number], i: number) => string) => {
    const names = [...new Set(stops.map((s) => s.area))];
    return names
      .map(
        (area) =>
          "<section><h3>" +
          area +
          "</h3><div>" +
          stops.map((s, i) => (s.area === area ? row(s, i) : "")).join("") +
          "</div></section>",
      )
      .join("");
  };
  const world = '<img class="world" alt="" src="' + picture("welt") + '">';
  const close =
    '<button type="button" class="close" aria-label="Karte schließen"><kbd>K</kbd><span>Zurück</span></button>';

  function mark(i: number) {
    for (const el of dialog.querySelectorAll<HTMLElement>("[data-stop]"))
      el.classList.toggle("on", Number(el.dataset.stop) === i);
    if (current !== "post") return;
    const s = stops[i];
    const card = dialog.querySelector<HTMLElement>(".card")!;
    card.querySelector("img")!.src = picture(spots[s.name][0]);
    card.querySelector("strong")!.textContent = s.name;
    card.querySelector("small")!.textContent =
      s.area === s.name ? "Nr. " + (i + 1) : s.area + " · Nr. " + (i + 1);
  }
  let at: Point = { x: 0, z: 0 };
  const steps = (s: Point) => {
    const m = Math.hypot(s.x - at.x, s.z - at.z);
    return m < 4 ? "hier" : Math.round(m / 5) * 5 + " m";
  };
  function draw() {
    if (current === "schild")
      dialog.innerHTML =
        '<div class="board"><header><h2>Umgebungsplan</h2>' +
        close +
        '</header><div class="plan">' +
        world +
        pins() +
        here(at) +
        "</div><nav>" +
        groups(
          (s, i) =>
            '<button type="button" data-stop="' +
            i +
            '"><b>' +
            number(i) +
            "</b><span>" +
            s.name +
            "</span><em>" +
            steps(s) +
            "</em></button>",
        ) +
        "</nav></div>";
    else if (current === "post")
      dialog.innerHTML =
        '<div class="desk">' +
        close +
        '<div class="card"><img alt=""><p><small></small><strong></strong></p></div><div class="plan">' +
        world +
        pins(false) +
        here(at) +
        "</div><nav>" +
        stops
          .map(
            (s, i) =>
              "<div>" +
              (s.area === stops[i - 1]?.area ? "" : "<h3>" + s.area + "</h3>") +
              '<button type="button" class="stamp" data-stop="' +
              i +
              '"><i><img alt="" src="' +
              picture(spots[s.name][0]) +
              '"><b>' +
              number(i) +
              "</b></i><span>" +
              s.name +
              "</span></button></div>",
          )
          .join("") +
        "</nav></div>";
    else
      dialog.innerHTML =
        close +
        '<div class="plan">' +
        world +
        areas
          .map(
            ([name, x, y]) =>
              '<h3 style="left:' + x + "%;top:" + y + '%">' + name + "</h3>",
          )
          .join("") +
        pins() +
        here(at) +
        "</div>";
    dialog.querySelector<HTMLElement>(".close")!.onclick = () => dialog.close();
    for (const el of dialog.querySelectorAll<HTMLElement>("[data-stop]")) {
      const i = Number(el.dataset.stop);
      if (el.tagName === "BUTTON") el.onclick = () => go(stops[i]);
      el.onpointerenter = el.onfocus = () => mark(i);
    }
    // Start with the place next to the player.
    let closest = 0;
    stops.forEach((s, i) => {
      if (
        Math.hypot(s.x - at.x, s.z - at.z) <
        Math.hypot(stops[closest].x - at.x, stops[closest].z - at.z)
      )
        closest = i;
    });
    mark(closest);
  }
  // The quiet draft fills the window with the world. The picture follows the
  // pointer, so nothing is cut off on wide or tall windows.
  function pan(x: number, y: number) {
    const plan = dialog.querySelector<HTMLElement>(".plan");
    if (current !== "leise" || !plan) return;
    const w = Math.max(innerWidth, innerHeight * (2000 / 1486), 900),
      h = w * (1486 / 2000);
    plan.style.width = w + "px";
    plan.style.height = h + "px";
    plan.style.transform =
      "translate(" +
      (innerWidth - w) * x +
      "px," +
      (innerHeight - h) * y +
      "px)";
  }
  dialog.addEventListener("pointermove", (e) =>
    pan(
      Math.min(1, Math.max(0, (e.clientX / innerWidth) * 1.3 - 0.15)),
      Math.min(1, Math.max(0, (e.clientY / innerHeight) * 1.3 - 0.15)),
    ),
  );
  dialog.tabIndex = -1;
  dialog.addEventListener("close", () => {
    if (!free) document.body.append(chooser);
  });
  function show(p: Point) {
    at = p;
    draw();
    if (!free) dialog.append(chooser);
    dialog.showModal();
    dialog.focus();
    // Home lies at the edge of the picture, its light has to be in view.
    const m = onMap(
      (game.awaited() && stops.find((s) => s.name === "Zuhause")) || p,
    );
    pan(m.x / 100, m.y / 100);
  }

  // Test device for choosing a draft, not part of any of them.
  const chooser = make(
    '<div id="ui-switch" role="group" aria-label="Entwurf wählen"><small>UI-Entwurf</small></div>',
  );
  for (const s of skins) {
    const b = make('<button type="button"></button>');
    b.textContent = titles[s];
    b.dataset.skin = s;
    b.onclick = () => use(s);
    chooser.append(b);
  }
  function use(s: Skin) {
    current = s;
    root.dataset.ui = s;
    more.hidden = true;
    for (const b of chooser.querySelectorAll<HTMLElement>("button"))
      b.setAttribute("aria-pressed", String(b.dataset.skin === s));
    if (dialog.open) {
      dialog.close();
      if (s !== "bisher") show(at);
    }
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
    arrived = 0;
  }

  layer.append(place, prompt, goods, status, tag, orders, tools, more, keys);
  document.body.append(layer, dialog);
  if (!free) document.body.append(chooser);
  tag.querySelector("button")!.onclick = () => game.toggle();

  let arrived = 6,
    last = "",
    walked = 0;
  const list = document.querySelector<HTMLElement>("#command-list")!;
  const loud = document.querySelector<HTMLElement>("#sound")!;
  const put = (el: HTMLElement, x: number, y: number) => {
    el.style.transform =
      "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
  };
  use(current);

  return {
    free,
    active: () => current !== "bisher",
    dialog,
    show,
    update(s: State, dt: number) {
      if (current === "bisher") return;
      layer.hidden = s.busy;
      if (s.busy) return;
      if (sound) sound.dataset.on = loud.getAttribute("aria-pressed")!;
      // A name that is still up fades out before the next one takes its place.
      if (s.place !== last && arrived < 5) arrived = 5;
      else if (s.place !== last && arrived > 5.5) {
        last = s.place;
        arrived = 0;
        place.firstElementChild!.textContent = s.place;
      }
      arrived += dt;
      const closer = free ? s.goods : undefined;
      place.classList.toggle("shown", arrived < 5 && !closer);
      // No message, only a warm light on the map calls her home.
      atlas.classList.toggle(
        "awaited",
        game.awaited() && !/^(Zuhause|Wiesenhaus)$/.test(s.place),
      );
      if (s.walking) walked += dt;
      keys.hidden = walked > 4 || !!closer;
      tools.hidden = !!closer;
      if (closer) more.hidden = true;
      goods.hidden = !closer;
      if (closer) {
        for (const b of goods.querySelectorAll<HTMLElement>(
          '[data-key="KeyA"],[data-key="KeyD"]',
        ))
          b.hidden = !!closer.single;
        for (const [at, words] of [
          ["b", closer.name],
          ['[data-key="KeyE"] span', closer.act],
          ['[data-key="Escape"] span', closer.back ?? "Weitergehen"],
        ]) {
          const e = goods.querySelector(at)!;
          if (e.textContent !== words) e.textContent = words;
        }
      }

      // The prompt sits at its target. Without a target it is a status line.
      const text = s.text?.replace(/^E · /, "") ?? "";
      const keyed = !!s.text?.startsWith("E · ");
      const spot = s.text && s.target ? game.project(s.target) : undefined;
      // Getting up or closing the sky has no target, the button waits at the
      // lower edge.
      const loose = free && keyed && !spot;
      prompt.hidden = !(spot || loose) || !list.hidden || (free && !keyed);
      status.hidden =
        !s.text || !!closer || loose || (!!spot && (!free || keyed));
      if (!status.hidden && status.textContent !== text)
        status.textContent = text;
      let px = 0,
        py = 0;
      if (!prompt.hidden) {
        const words = prompt.querySelector("span")!;
        if (words.textContent !== text) words.textContent = text;
        prompt.classList.toggle("told", !keyed);
        const half = prompt.offsetWidth / 2 + 14;
        px = spot?.front
          ? Math.min(innerWidth - half, Math.max(half, spot.x))
          : innerWidth / 2;
        py = spot?.front
          ? Math.min(innerHeight - 110, Math.max(free ? 90 : 150, spot.y))
          : innerHeight - (loose ? 56 : 130);
        put(prompt, px, py);
      }

      // The offer to talk hangs above George while he is close.
      const dog = s.george && game.project(s.george);
      const open = !list.hidden;
      orders.hidden = !open;
      const visible =
        !!dog &&
        dog.front &&
        dog.x > 30 &&
        dog.x < innerWidth - 30 &&
        dog.y > 60 &&
        dog.y < innerHeight;
      tag.hidden = !s.george || open || (visible && !s.near);
      if (dog && !tag.hidden) {
        tag.classList.toggle("short", s.walking || !visible);
        // Beside the player, never in front.
        const middle = innerWidth / 2,
          off = dog.x - middle;
        let x = visible
            ? Math.abs(off) < 145 && !s.walking
              ? middle + (off < 0 ? -145 : 145)
              : dog.x
            : innerWidth - 60,
          y = visible ? dog.y : innerHeight - 40;
        if (free && !prompt.hidden) {
          // Clear of the wide prompt, both labels stay readable.
          const reach = (prompt.offsetWidth + tag.offsetWidth) / 2 + 8,
            half = prompt.offsetHeight / 2 + 4,
            tall = tag.offsetHeight + 12;
          if (
            Math.abs(x - px) < reach &&
            y - 12 > py - half &&
            y - tall < py + half
          )
            y = py + half + tall;
        } else if (spot && Math.abs(x - px) < 190 && Math.abs(y - py) < 62)
          y = py + (y < py ? -62 : 62);
        put(tag, x, y);
      }
      if (open && dog) {
        const room = 250;
        put(
          orders,
          Math.min(
            innerWidth - room,
            Math.max(room, visible ? dog.x : innerWidth / 2),
          ),
          Math.min(
            innerHeight - 190,
            Math.max(230, visible ? dog.y : innerHeight / 2),
          ),
        );
      }
    },
  };
}

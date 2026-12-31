import {
  categories,
  checked,
  chosen,
  clicked,
  nothing,
  remember,
  surprise,
  wears,
  type Category,
  type Look,
} from "./wardrobe";
import { previews } from "./preview";

// Card for putting the figure together. It only changes the look, the world
// waits until the player is done.
export function editor(first: Look, wear: (look: Look) => void) {
  const card = document.querySelector<HTMLElement>("#editor")!;
  const tabs = card.querySelector<HTMLElement>("#editor-tabs")!;
  const choices = card.querySelector<HTMLElement>("#editor-choices")!;
  const colors = card.querySelector<HTMLElement>("#editor-colors")!;
  let look = first,
    current = categories[0],
    leave: (() => void) | undefined;
  let turn = -0.28,
    swing = 0,
    lastTouch = -9;

  function apply(next: Look) {
    look = checked(next);
    remember(look);
    render();
    // Show the pressed button first, the new clothes follow in the next frame.
    requestAnimationFrame(() => {
      wear(look);
      swing = 1;
    });
  }
  function button(label: string, pressed: boolean, pick: () => void) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.setAttribute("aria-pressed", String(pressed));
    b.onclick = pick;
    return b;
  }
  const mark = (b: HTMLElement, key: string) => {
    b.dataset.key = key;
    return b;
  };
  // One canvas per choice. The old picture stays until the new one is ready.
  const photos = previews(),
    pictures = new Map<string, HTMLCanvasElement>();
  function picture(c: Category, id: string) {
    const key = c.id + "/" + id;
    let canvas = pictures.get(key);
    if (!canvas) {
      canvas = document.createElement("canvas");
      [canvas.width, canvas.height] = sizes[c.id] ?? [200, 240];
      pictures.set(key, canvas);
    }
    return canvas;
  }
  function render() {
    const keep = document.activeElement?.getAttribute("data-key");
    tabs.replaceChildren(
      ...categories.map((c) =>
        mark(
          button(c.label, c === current, () => {
            current = c;
            render();
          }),
          "tab " + c.id,
        ),
      ),
    );
    choices.className = current.id;
    choices.replaceChildren(
      ...current.choices.map(([id, label]) => {
        const b = button("", wears(look, current, id), () =>
          apply(clicked(look, current, id)),
        );
        b.title = label;
        b.setAttribute("aria-label", label);
        b.append(picture(current, id));
        if (nothing(current, id)) {
          const name = document.createElement("span");
          name.textContent = "Nichts";
          b.append(name);
        }
        return mark(b, "choice " + id);
      }),
    );
    // The other areas get their pictures while the player looks at this one.
    for (const c of categories)
      for (const [id] of c.choices)
        photos.show(
          picture(c, id),
          c.id,
          // Extras are shown one by one.
          c.extras ? { ...look, [c.id]: id } : chosen(look, c, id),
        );
    photos.focus(current.choices.map(([id]) => picture(current, id)));
    // Nothing on top has no colour either.
    const set =
      current.id === "over" && look.over === "ohne"
        ? undefined
        : current.colors;
    colors.hidden = !set;
    if (set) paint(set);
    if (keep)
      card
        .querySelector<HTMLElement>('[data-key="' + CSS.escape(keep) + '"]')
        ?.focus({ preventScroll: true });
  }
  function paint(set: NonNullable<Category["colors"]>) {
    const title = document.createElement("strong");
    title.textContent = set.label;
    const row = document.createElement("div");
    row.append(
      ...set.palette.map(([value, label]) => {
        const b = button("", look[set.id] === value, () =>
          apply({ ...look, [set.id]: value }),
        );
        b.style.setProperty("--tone", "#" + value);
        b.title = label;
        b.setAttribute("aria-label", set.label + " " + label);
        return mark(b, "color " + value);
      }),
    );
    colors.replaceChildren(title, row);
  }
  card.querySelector<HTMLButtonElement>("#editor-surprise")!.onclick = () =>
    apply(surprise());
  card.querySelector<HTMLButtonElement>("#editor-done")!.onclick = () =>
    close();
  function open(done?: () => void) {
    leave = done;
    turn = -0.28;
    render();
    card.hidden = false;
    document.body.classList.add("editing");
    card.querySelector<HTMLElement>("#editor-tabs button")?.focus();
  }
  function close() {
    card.hidden = true;
    photos.close();
    document.body.classList.remove("editing");
    leave?.();
  }
  return {
    open,
    close,
    isOpen: () => !card.hidden,
    drag(dx: number) {
      turn -= dx * 0.011;
      lastTouch = performance.now() / 1000;
    },
    // Heading of the figure and the part of the body in question.
    view(time: number, dt: number) {
      swing = Math.max(0, swing - dt * 1.7);
      const idle = time - lastTouch > 4 ? 0.22 * Math.sin(time * 0.45) : 0;
      return {
        turn: turn + idle + 0.5 * Math.sin(swing * Math.PI) ** 2,
        pop: 1 + 0.035 * Math.sin(swing * Math.PI),
        focus: areas[current.id] ?? areas.top!,
      };
    },
  };
}
// Height of the gaze and distance of the camera.
const areas: Partial<Record<Category["id"], [number, number]>> = {
  hair: [1.28, 2.35],
  sight: [1.3, 1.75],
  makeup: [1.27, 1.6],
  jewelry: [1.12, 1.9],
  outfit: [0.86, 3.4],
  top: [0.88, 3.1],
  over: [0.8, 3.3],
  extra: [0.88, 3.2],
  trousers: [0.72, 3.1],
  shoes: [0.38, 2.2],
};
// Pixels of the pictures, twice the size on the card.
const sizes: Partial<Record<Category["id"], [number, number]>> = {
  hair: [200, 240],
  sight: [268, 210],
  makeup: [408, 220],
  jewelry: [268, 268],
  outfit: [200, 340],
  top: [200, 240],
  over: [200, 300],
  extra: [268, 268],
  trousers: [200, 300],
  shoes: [408, 220],
};

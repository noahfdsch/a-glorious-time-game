import { roads, stops } from "./land";
import type { Point } from "./motion";

// Test-only overview shares its route coordinates with the rendered ground.
export function atlas(jump: (point: Point) => void) {
  const dialog = document.querySelector<HTMLDialogElement>("#map")!;
  const svg = dialog.querySelector("svg")!;
  const list = dialog.querySelector("nav")!;
  const line = roads
    .map(
      (r) =>
        '<polyline points="' +
        r.points.map(([x, z]) => x + "," + (184 - z)).join(" ") +
        '" fill="none" stroke="#f8ebc2" stroke-linecap="round" stroke-linejoin="round" stroke-width="' +
        r.width +
        '"/>',
    )
    .join("");
  svg.innerHTML =
    '<path fill="#cfcb81" d="M-40 110H42V198H-40Z"/><path fill="#d97d57" d="M-40 110H42V74H-40Z"/><path fill="#dc99ad" d="M-40 74H42V-17H-40Z"/><path fill="#589893" d="M42 -17H210V95L92 198H86V64H42Z"/><path stroke="#3074a0" stroke-width="11" d="M50 34H198"/><path fill="#408fa9" d="M210 95V198H92Z"/><ellipse cx="119" cy="61" rx="23" ry="14" fill="#b9d65c"/><path stroke="#3074a0" stroke-width="7" d="M187 44V74"/>' +
    line +
    '<ellipse cx="39" cy="24" rx="7" ry="6" fill="#408fa9"/><path stroke="#243d36" d="M23 185h50"/><text x="48" y="182" text-anchor="middle" font-size="5">50 m</text>';
  let area = "";
  stops.forEach((s, i) => {
    if (s.area !== area) {
      const title = document.createElement("h3");
      title.textContent = area = s.area;
      list.append(title);
    }
    const button = document.createElement("button");
    button.textContent = i + 1 + " · " + s.name;
    button.dataset.place = s.name;
    button.onclick = () => {
      dialog.close();
      jump(s);
    };
    list.append(button);
    svg.insertAdjacentHTML(
      "beforeend",
      '<g transform="translate(' +
        s.x +
        "," +
        (184 - s.z) +
        ')"><circle r="4.2" fill="#243d36"/><text fill="white" text-anchor="middle" y="1.6" font-size="4.6">' +
        (i + 1) +
        "</text></g>",
    );
  });
  const marker = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "circle",
  );
  marker.setAttribute("r", "6");
  marker.setAttribute("fill", "none");
  marker.setAttribute("stroke", "#ffdf43");
  marker.setAttribute("stroke-width", "2");
  svg.append(marker);
  function show(p: Point) {
    marker.setAttribute("cx", String(p.x));
    marker.setAttribute("cy", String(184 - p.z));
    dialog.showModal();
  }
  dialog.querySelector("button")!.onclick = () => dialog.close();
  return { show, dialog };
}

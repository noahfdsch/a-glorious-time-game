<div align="center">

# A Glorious Time

**A cozy 3D browser game about a small journey with a pug called George.**<br>
Built as a personal gift. Opens in the browser, nothing to install.

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Babylon.js](https://img.shields.io/badge/Babylon.js-BB464B?logo=babylondotjs&logoColor=white)
![WebGL 2](https://img.shields.io/badge/WebGL_2-990000?logo=webgl&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)

<img src="docs/media/demo.webp" width="800" alt="Walking through Düsseldorf, Paris and Hội An with George the pug">

</div>

## The journey

The player starts at home, picks an outfit and walks out of the door with George. One connected world leads through Düsseldorf, Paris and Vietnam, and every place has its own time of day. On the way there is coffee at Bøhnli, ramen at Nokomi, shawarma from Mr. Zwirbel, a ride with the motorbike taxi Flitzo and an iced coffee on the beach at Mooncove Coffee, all of them invented. Nothing can be lost and there is no timer. After the last stop, an open-air film evening waits in the garden.

| | |
| --- | --- |
| ![Düsseldorf in the morning](docs/media/duesseldorf.webp) **Düsseldorf** · coffee, ramen, a flea market | ![Paris at dusk](docs/media/paris.webp) **Paris** · blossoms, crêpes, the Eiffel Tower |
| ![Boat landing in Ninh Bình](docs/media/ninhbinh.webp) **Ninh Bình** · a boat ride through a cave | ![Rice fields](docs/media/reisfelder.webp) **Rice fields** · terraces, buffalo, limestone hills |
| ![Hội An at night](docs/media/hoian.webp) **Hội An** · lanterns, bún chả, a motorbike taxi | ![Film evening in the garden](docs/media/film.webp) **Film evening** · the end of the journey |

## Core features

| | |
| --- | --- |
| ![Character editor with outfits at the wardrobe](docs/media/editor.webp) **Character editor** · hair, glasses, make-up, clothes and jewelry | ![Commands above George the pug](docs/media/george.webp) **George** · follows along, gives paw, lies down, gets petted |
| ![Hand-drawn George comics at the flea market](docs/media/comics.webp) **Flea market** · browse comics and pick one up | ![Ordering a drink at the beach café](docs/media/drink.webp) **Food and drinks** · choose from the menu, then eat and drink |
| ![Climbing the boulder wall](docs/media/climb.webp) **Ways to travel** · climb the wall, ride the jeepney, boat and motorbike | ![Map with all places](docs/media/map.webp) **Map** · jump to any place of the journey |

## How I worked with AI agents

I led this project as the product owner of three AI coding agents: Codex, Gemini and Claude Code. I set the goal, the scope and the look, played the results and decided what stays. The agents planned, wrote, tested and reviewed the code.

```mermaid
flowchart LR
    B["My ticket<br/>goal, scope, criteria"] --> C["Lead agent<br/>plans and builds"]
    C --> D["Tests, review<br/>based on risk"]
    D -->|Fix| C
    D --> E["I play it<br/>and decide"]
    E -->|Change| B
    E --> F["Merge"]
```

| Principle | In practice |
| --- | --- |
| **One agent owns a task** | A second agent joins only for a clear reason, such as an independent review |
| **Effort follows risk** | Three levels, from a quick self-check to an adversarial review |
| **Context lives in files** | Rules, decisions and tickets are in Git, and an agent loads only what the task needs |
| **Clear limits** | Agents decide on details and ask about scope, cost, privacy and publishing |
| **Proof before praise** | Tests that did not run are listed as open, not as passed |

**15 days** from the first commit to the gift version · **22** merged pull requests · **91** logic tests · **9** scripted browser runs

**[Read the case study](docs/AI_WORKFLOW.md)** with the engine scorecard, a review that asked for changes, a performance problem that needed no new code, and what I would do differently.

## Under the hood

- **Geometry from code.** Houses, trees, food, clothes and characters are written in TypeScript and built when the game starts, without a 3D modelling program.
- **Characters with a continuous skin.** Soft volumes melt into one mesh with surface nets and move with a skeleton.
- **A dog that finds his way.** George uses A* path search. He looks nearby first and widens the search only when needed.
- **A camera that keeps the player in view.** Walls, tables, tree crowns and parasols count as obstacles for the camera, even where you can walk underneath.
- **One world without loading screens.** Sky, light and fog change on the way from morning in Düsseldorf to night in Hội An.
- **Smooth on more computers.** Still objects are merged into larger blocks, outfit previews are sewn in background threads, and the resolution drops when the frame rate stays low.
- **Few dependencies.** The two Babylon.js packages are the only ones at runtime.

## Run it

Needs Node.js 24.

```sh
npm ci
npm run dev
```

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` | Walk |
| Mouse drag, `←` `→` | Look around |
| `E` | Interact |
| `K` | Map |

| Command | Purpose |
| --- | --- |
| `npm run build` | Type check and production build |
| `npm test` | Logic tests for movement, collisions, camera and light |
| `node tests/district.mjs` | One of several browser playthroughs, run after a build |

The interface of the game is in German. Your own comic covers and photos for the film evening go into [eigene-comics](eigene-comics/LIESMICH.md) and [eigene-fotos](eigene-fotos/LIESMICH.md), Git ignores them. Until then the screen in the garden says “Pictures here”.

## Project structure

```text
src/      game code: world, characters, camera, interface
tests/    logic tests and browser playthroughs
assets/   textures, map pictures, fonts
docs/     AI workflow case study, pictures for this page
scripts/  creates the placeholder model
```

---

This is a personal, non-commercial project. All shops and brands in the game are invented.

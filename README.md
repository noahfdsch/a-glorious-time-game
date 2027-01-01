<div align="center">

# A Glorious Time

**A 3D world in the browser. Generated from code, built by one person leading three AI agents.**

[![Check](https://github.com/noahfdsch/a-glorious-time-game/actions/workflows/check.yml/badge.svg)](https://github.com/noahfdsch/a-glorious-time-game/actions/workflows/check.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Babylon.js](https://img.shields.io/badge/Babylon.js-BB464B?logo=babylondotjs&logoColor=white)
![WebGL 2](https://img.shields.io/badge/WebGL_2-990000?logo=webgl&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)

**[Architecture](docs/ARCHITECTURE.md)** · **[AI workflow case study](docs/AI_WORKFLOW.md)** · **[Run it](#run-it)**

<img src="docs/media/demo.webp" width="800" alt="Walking through the generated world with the dog following on his own">

</div>

This started as a personal gift and was led like a real product: with clear goals, tickets, limits, reviews and tests. The result is a complete 3D game that runs in the browser without an installation.

I was the product owner. I set the goal, the scope and the limits, made the decisions and played the results. Codex, Gemini and Claude Code planned, wrote, tested and reviewed the code.

| Focus | What is here | Look at |
| --- | --- | --- |
| **AI agents** | Three agents with roles, limits, shared context and handoffs | [Case study](docs/AI_WORKFLOW.md) |
| **Product management** | Scope, priorities, acceptance criteria, decisions with reasons | [Scope and priorities](docs/AI_WORKFLOW.md#scope-and-priorities) |
| **Engineering** | Generated characters, path search, camera, shaders, web workers | [Architecture](docs/ARCHITECTURE.md) |
| **Quality** | 91 logic tests, 9 scripted browser runs, a check on every push | [Tests](docs/ARCHITECTURE.md#tests) |

**15 days** from the first commit to the finished version · **22** merged pull requests · **2** runtime packages

## Engineering highlights

- **[Characters from melted volumes](docs/ARCHITECTURE.md#characters-from-melted-volumes).** Distance functions blend into one skin, surface nets turn it into a mesh, and every vertex gets its joint weights automatically.
- **[Path search without a navigation mesh](docs/ARCHITECTURE.md#path-search-for-the-dog).** The dog uses A* on a visibility graph. Searching nearby first cut one test route from 30.32 to 0.93 ms.
- **[A camera that stays out of the way](docs/ARCHITECTURE.md#a-camera-that-stays-out-of-the-way).** Five rays look ahead for walls, trees and corners, and the movement does not depend on the frame rate.
- **[Geometry without the engine](docs/ARCHITECTURE.md#geometry-without-the-engine).** Shapes are plain number arrays, so web workers can build outfits while the game keeps running.
- **[Rules apart from drawing](docs/ARCHITECTURE.md#overview).** 35 of 75 modules do not import the 3D engine, and the logic tests run without a browser.
- **[Resolution as a safety net](docs/ARCHITECTURE.md#performance).** The release build notices a low frame rate, draws coarser, and goes back a step if that does not help.

## How I led the agents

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

Three decisions that show how this worked:

- **Engine.** Five engines on a scorecard with nine weighted criteria. The winner still had to prove itself in a small prototype first.
- **Performance.** The game ran at 7 to 8 frames per second on my laptop. Measuring first showed a browser setting as the cause, so no code had to be rebuilt.
- **Scope.** The date was fixed, so features had to go. Online save games were never built, and two finished drafts were removed again.

**Did the structure help?** In the first walkable world all tests were green, yet the independent review found 13 points, 2 of them serious. Both were fixed before the merge and are covered by tests today. [More evidence, research and limits](docs/AI_WORKFLOW.md#did-the-structure-help)

**[Read the full case study](docs/AI_WORKFLOW.md)**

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

```text
src/      rules, geometry, characters, camera, interface
tests/    logic tests and browser runs
docs/     architecture, AI workflow, pictures
assets/   textures, map pictures, fonts
scripts/  creates the placeholder model
```

## The game

A small journey with a pug called George. One connected world leads from home through Düsseldorf and Paris to Vietnam.

| | |
| --- | --- |
| ![Character editor with outfits at the wardrobe](docs/media/editor.webp) **Character editor** · hair, glasses, make-up, clothes and jewelry | ![Commands above George the pug](docs/media/george.webp) **George** · follows along, gives paw, lies down, gets petted |
| ![Hand-drawn George comics at the flea market](docs/media/comics.webp) **Flea market** · browse comics and pick one up | ![Ordering a drink at the beach café](docs/media/drink.webp) **Food and drinks** · choose from the menu, then eat and drink |
| ![Climbing the boulder wall](docs/media/climb.webp) **Ways to travel** · climb the wall, ride the jeepney, boat and motorbike | ![Map with all places](docs/media/map.webp) **Map** · jump to any place of the journey |

<details>
<summary><b>More pictures of the journey</b></summary>

The player starts at home, picks an outfit and walks out of the door with George. One connected world leads through Düsseldorf, Paris and Vietnam, and every place has its own time of day. On the way there is coffee at Bøhnli, ramen at Nokomi, shawarma from Mr. Zwirbel, a ride with the motorbike taxi Flitzo and an iced coffee on the beach at Mooncove Coffee, all of them invented. Nothing can be lost and there is no timer. After the last stop, an open-air film evening waits in the garden.

| | |
| --- | --- |
| ![Düsseldorf in the morning](docs/media/duesseldorf.webp) **Düsseldorf** · coffee, ramen, a flea market | ![Paris at dusk](docs/media/paris.webp) **Paris** · blossoms, crêpes, the Eiffel Tower |
| ![Boat landing in Ninh Bình](docs/media/ninhbinh.webp) **Ninh Bình** · a boat ride through a cave | ![Rice fields](docs/media/reisfelder.webp) **Rice fields** · terraces, buffalo, limestone hills |
| ![Hội An at night](docs/media/hoian.webp) **Hội An** · lanterns, bún chả, a motorbike taxi | ![Film evening in the garden](docs/media/film.webp) **Film evening** · the end of the journey |

</details>

---

This is a personal, non-commercial project. All shops and brands in the game are invented.

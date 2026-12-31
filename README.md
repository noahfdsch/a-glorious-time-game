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

## What is inside

- **Geometry from code.** Houses, trees, food, clothes and characters are written in TypeScript and built when the game starts, without a 3D modelling program.
- **Characters with a continuous skin.** Soft volumes melt into one mesh and move with a skeleton. George walks, sniffs, sits and can be petted.
- **A character editor.** Hair, glasses, make-up and clothes can be combined, with small previews taken from the real model.
- **One world without loading screens.** Sky, light and fog change on the way from morning in Düsseldorf to night in Hội An.
- **Things to do.** Ride a jeepney, a boat and a motorbike, climb a wall, feed ducks, order food, look through a market stall.
- **A safety net for slower computers.** The game lowers its resolution when the frame rate stays low.
- **Few dependencies.** The two Babylon.js packages are the only ones at runtime.

## How it was made

I set the idea, the places, the look and the priorities, tried out every round and decided what stays. The code was written together with AI coding agents (Claude Code, Codex, Gemini), which worked through tickets, separate branches and handoffs.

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
docs/     pictures for this page
scripts/  creates the placeholder model
```

---

This is a personal, non-commercial project. All shops and brands in the game are invented.

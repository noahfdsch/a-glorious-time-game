# Architecture

How the game works under the hood: the problems, the solutions and what they cost.

[Overview](#overview) · [Geometry](#geometry-without-the-engine) · [Characters](#characters-from-melted-volumes) · [Path search](#path-search-for-the-dog) · [Camera](#a-camera-that-stays-out-of-the-way) · [Sky](#a-sky-that-moves-with-the-player) · [Performance](#performance) · [Tests](#tests) · [Next steps](#next-steps)

## Overview

```mermaid
flowchart LR
    A["World data<br/>places, obstacles, paths"] --> B["Rules<br/>walking, dog, camera, meals"]
    A --> C["Geometry<br/>plain number arrays"]
    C --> D["3D engine<br/>meshes, light, shaders"]
    B --> E["Frame loop"]
    E --> D
    A --> F["Logic tests in Node"]
    B --> F
```

The rules of the game know nothing about the 3D engine. 35 of the 75 modules in `src` do not import Babylon.js, among them movement, path search, camera, meals and outfits. That keeps them fast to test and makes the engine a detail of the drawing side.

World data exists once. The obstacles for the player, the dog and the camera all come from the same description of the places.

## Geometry without the engine

**Problem.** Houses, trees, food and clothes should share one look and be easy to change, without a library of model files.

**Solution.** Shapes are written in TypeScript and produce plain arrays of positions, normals, colours and indices. A separate step turns them into engine meshes. Because the first half does not need the engine, it can also run in a background thread.

**Cost.** The world is built when the game starts, so the start takes processing time instead of download size.

Code: [clay.ts](../src/clay.ts), [mesh.ts](../src/mesh.ts)

## Characters from melted volumes

**Problem.** A figure made of separate balls and cylinders shows seams at every joint, above all when it moves.

**Solution.** The figure is described by soft volumes that are turned into one skin:

1. Each volume is a distance function. A smooth minimum melts neighbours into each other.
2. The result is sampled on a grid. Each volume only touches the cells around it.
3. Surface nets place one vertex in every cell the surface crosses, which gives an even mesh.
4. Each vertex is moved onto the true surface. Its normal comes from the slope of the field, and creases get a little baked shade.
5. Each vertex follows up to four joints, weighted by its distance to the volumes of those joints.

The same method builds the player, her clothes, the pug and the buffalo.

**Cost.** Sampling takes time, so outfit previews are made by up to three web workers. If a page does not allow workers, the visible previews are made one after another in the main thread.

Code: [flesh.ts](../src/flesh.ts), [tailor.ts](../src/tailor.ts), [preview.ts](../src/preview.ts)

## Path search for the dog

**Problem.** George has to follow through doors, around market stalls and across bridges, without a prepared navigation mesh and without stutter.

**Solution.** A* on a visibility graph. The corners of obstacles are the nodes, and two nodes are connected if the straight line between them is free.

- Obstacles sit in a grid of 12 m cells, so a line only checks what is nearby.
- The search starts in a window of 3 m and widens to 30 m and 256 m only when it finds nothing.
- It runs from the goal back to the dog. The first corner he can see is his next step.
- That step is kept while neither he nor the goal has moved much.

**Result.** The local window cut the first search on two test routes from 30.32 to 0.93 ms and from 21.05 to 0.55 ms, measured once each in Node.

**Cost.** Obstacles are upright boxes. That fits stalls and houses, but not curved walls.

Code: [companion.ts](../src/companion.ts)

## A camera that stays out of the way

**Problem.** Walls must stop the camera at once. Tree crowns and parasols should do so too, although the player can walk underneath. And it should never jump.

**Solution.** The camera looks along a ray from the player's head to its own place and is pulled in front of anything large. Two more rays on each side notice a corner before it cuts through the picture. Then it glides, quickly towards the player and slowly back:

```ts
const next =
  now + (wish - now) * (1 - Math.exp(-(wish < now ? 16 : 3.2) * dt));
return Math.min(next, wall);
```

The exponential makes the movement independent of the frame rate, and the last line makes sure that a wall always wins.

Code: [camera.ts](../src/camera.ts)

## A sky that moves with the player

**Problem.** Every place has its own time of day, but there are no loading screens to hide the change.

**Solution.** One shader draws the sky from two palettes and a progress value. The new sky wipes across the picture with a soft edge, and light and fog change along with it.

Code: [world.ts](../src/world.ts), [land.ts](../src/land.ts)

## Performance

- **Fewer draw calls.** Still geometry is grouped into blocks of 48 m. Most colours are stored in the vertices, so a block can share one material.
- **Small details are dropped.** Grass and petals disappear in the haze from 95 m on.
- **Swarms as instances.** Petals, butterflies and fireflies are drawn together, with a few draw calls for the whole swarm.
- **Resolution as a safety net.** The release build watches the frame rate. Below 34 frames per second it draws a little coarser. If that does not help, something else is the cause, so it goes back a step and stays there.

Code: [clay.ts](../src/clay.ts), [breeze.ts](../src/breeze.ts), [relief.ts](../src/relief.ts)

## Tests

**91 logic tests** run in Node without a browser. They check behaviour instead of numbers inside the code. A few examples:

- Every marked path has a clear centre line in both directions.
- Each jump point on the map leaves room for the player and George.
- Walking covers the same distance at 30 and 60 Hz, also diagonally.
- The camera moves in quickly, out slowly and never through a wall.
- Where a coarser picture does not help, it gets sharp again.

**9 scripted browser runs** start the built game with Playwright, walk through doors, ride, order food and watch for errors. They need real graphics power and run on a computer, not in the cloud check.

**Every push** runs the type check, the logic tests and the build.

Code: [tests](../tests)

## Next steps

- Split `main.ts`. It holds the frame loop and has grown to about 2,000 lines.
- Load places when they are needed. The main script is about 600 KB compressed and contains the whole world.
- Measure start time and frame rate on a MacBook, the device the game was made for.

[How the agents were led](AI_WORKFLOW.md) · [Back to the overview](../README.md)

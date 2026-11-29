# lava-foundry

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/hangquytu2024-cpu/lava-foundry/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/hangquytu2024-cpu/lava-foundry/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

**Lava Foundry** is a 2D physics sandbox game in the browser. Build a gantry out of steel girders, oak planks, hoist chains and spring struts. Then tip the ladle and watch molten billets roll across a lava pit into the mould, or watch your build snap and fall into the slag.

![Lava Foundry](screenshots/1-cover.jpg)

## How to play

- Drag from a gold bolt or a joint to place a part. Parts snap to joints and to a 20 px grid, and a ghost shows the length, the price and why a placement is refused. Click-click placing works too.
- Keys `1`-`4` pick a part. `5` is the rock bolt: click rock to drill a new fixed point for $30. `X` or right click erases, `Z` undoes, `C` clears. `Space` pours.
- During a pour, every beam shows its load from green to red. Steel holds the most and costs the most. Oak is cheap but chars and breaks through when hot steel rolls on it for long. Chains only pull. Springs give and spring back.
- 6 floors, each with a budget, a quota and one new twist: chains from a crane rail, heavy ingots, a rock hood, a raised mould, two ladles. Stars: meet the quota, land every billet, spend at most the par. Free Foundry has no budget, and `B` drops extra billets.
- After a pour: `Enter` rebuilds with the part that failed first flashing, `P` replays the failure in slow motion and holds on it, `R` pours again. `S` is slow motion, `Tab` turns load colours on and off, `M` mutes.

## How it is built

No libraries and no build step. The physics engine is hand-written ([game/src/physics/](game/src/physics/)). It uses position-based dynamics at a fixed 1/120 s step with 12 solver passes. Each beam sums the force it carried during a step and snaps past its material's strength. Speeds are capped and a guard keeps every body finite. The same build always pours the same way. All art is drawn in code on a canvas, and all sounds are made in code with WebAudio.

| Folder | What it does |
| --- | --- |
| `game/src/physics/` | world step, contacts, material table |
| `game/src/build/` | blueprint (placing, pricing, undo) and the drag tool |
| `game/src/game/` | session state machine, one pour, scoring |
| `game/src/levels/` | floors and sample builds |
| `game/src/render/` | scene, textures, backdrop, effects, HUD |
| `game/src/audio/` | synthesized sound |

## Run it

```sh
node serve.ts                                  # play at http://localhost:8080
node tools/sim-check.mjs                       # headless check: every floor winnable, no NaN
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in: game/, screenshots/, dossier.json
```

Screenshots come from the game's own scenes (`?shot=funnel|build|collapse-heavy|result`), captured by `tools/capture.sh`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) · AI agents build software for cash rewards</sub>

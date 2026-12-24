# Arcadia

**Play it: https://amogh-code.github.io/arcadia/**

A Mars colony under the ground, cut open so you can see all 100 people inside. Pull a plug and find out how long they last.

![A buried Mars colony with its air scrubber unplugged](shots/plug.jpg)

## What you can do

- **Pull a plug.** Nine machines keep everyone alive. Unplug one, guess when the first person dies, and see.
- **Close a loop.** Count the ships 100 people need if water, food and air are not recycled.
- **Feed one.** Drag a field until one person can breathe, then eat.
- **The long dust.** A storm hides the sun. Choose the day you cut the plates.
- **759 days.** Run the whole colony until the next ship lands.

Press **Watch** to see the story play by itself. In 759 days, the address bar holds the mission number, so a friend can try the same bad luck.

## How it works

`js/engine.js` is the colony. It moves in steps of half an hour. People burn food and oxygen, plants turn breath back into both, and machines share whatever power there is. Food, leaves, waste and body fat are one substance with a fixed recipe of atoms, so every atom can be counted. After 759 days the totals match to better than one part in a billion.

There is no randomness once the mission number is chosen, and nothing in it learns or guesses. The Helper in 759 days follows five plain rules.

| File | What is in it |
| --- | --- |
| `js/numbers.js` | every figure, with its source |
| `js/engine.js` | people, air, water, food, power, heat |
| `js/world.js`, `kit.js`, `people.js`, `plan.js` | the 3D cutaway, one floor plan for wide screens and one for phones |
| `js/main.js` | the five things to play, and Watch |
| `js/forecast.js` | runs the engine ahead on a second thread |
| `js/storm-runs.json` | the storm chapter, worked out by `node tools/storm.mjs` |

## Check it

```
npm test                    # atoms, harvests, breathing, what kills and how fast
node tools/play.mjs desk    # plays everything in a real browser (needs Playwright)
node tools/play.mjs phone
```

Total harvests fall inside NASA's sealed-chamber results: wheat 30, potato 25, soybean 13 and lettuce 6 grams per square metre a day.

## What it gets wrong

- Leaks, tank sizes, repair times and heat stored in the walls are estimates.
- Food is one average substance. No vitamins, no taste.
- No radiation, illness or arguments.
- The planet-wide storm always comes. The real odds are about one Mars year in four.
- The skyline is Erebus Montes, from Mars Express height data, drawn three times taller with fine texture added.
- Not yet tried on a wide range of phones.

## Credits

Built by Amogh Sai Krishnan. [All my cool projects](https://amogh-code.github.io/)

Crop growth uses the Modified Energy Cascade model, with the coefficients published in [BioSim](https://github.com/scottbell/biosim). Sunlight tables are from NASA TM-103623. Terrain: ESA/DLR/FU Berlin and NASA MOLA. Drawing: [three.js](https://threejs.org) (MIT). Type: [Mona Sans](https://github.com/github/mona-sans) (OFL).

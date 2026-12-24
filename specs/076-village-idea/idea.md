# Infinity Miner: the village idea
Dec 24, 2026 · @Danylo

## The idea
You start with a small mining camp: two people, one engine and a heap of coal. Era by era, you turn it into the place that sends humanity to the Oort Cloud.
The point is not the ore, but what the ore lets your people do next. Each era has one big problem, one great project that solves it, and a settlement that visibly changes when you finish.
- People you can see. Every job is done by someone who walks there and works.
- Choices, not only bigger numbers. There are never enough hands or power for everything.
- A goal always in sight. The next great project is shown from the start, with no timers and no combat.
The coal, power, drill, lab and Steelworks basics are already in the game. Villager jobs, population growth and the later eras are proposals.

## How it plays
The loop is: get coal, turn it into power, grow the village, decide who does what, research, and build the great project.
1. By hand. You tap to dig coal. Your two villagers wait at camp.
2. First power. One villager becomes a stoker and feeds the engine. The camp lights up.
3. First automation. You buy a drill and send the other villager to it. Coal now arrives without tapping.
4. First growth. You build a house and newcomers walk in.
5. First dilemma. You build a lab. A newcomer can research, or dig the coal that pays for the next house.
6. Breakthroughs. Research makes engines and drills stronger, which frees power and hands.
7. Great project. Steelworks ends the coal era and the town is rebuilt around it.
When you come back after a break, the village has kept working for up to 8 hours. You spend the coal, house the newcomers and reshuffle jobs.

## Villagers
A machine works only when it has both a villager and power. Moving a villager is free and instant.

| Job | Needs | Gives |
|---|---|---|
| Stoker | An engine and coal | 2 power (3 after research) |
| Miner | A drill and 1 power | Coal |
| Researcher | A lab and 2 power | Science |
| Idle | Nothing | Waits at camp |

## How the population grows
You build a house with coal. It needs 1 spare power and adds 2 empty beds. A newcomer then walks in every 30 seconds until the beds are full, even while you are away.

| Houses | Villagers | Price of the last house (coal) |
|---|---|---|
| 0 (camp) | 2 | Free |
| 1 | 4 | 30 |
| 3 | 8 | 51 |
| 6 | 14 | 111 |
| 9 | 20 | 245 |
| 12 (coal era limit) | 26 | 538 |

Each house costs 30% more than the one before. Nobody dies or leaves. If coal or power runs out, machines stop and people wait.
A full village can run roughly 12 stokers, 4 miners and 10 researchers after the engine research. At that size, Steelworks needs about 67 minutes of research. These figures are rough arithmetic and need play testing.

## What you see
The middle of the screen is the village, seen from above in a cosy pixel style. It is the game's scoreboard: you can read your progress without looking at a number.
- Places: camp, houses, engine house, mine entrance, lab, and an empty plot where the Steelworks will stand.
- Movement: an assigned villager walks to work and stays there. An idle one returns to the campfire.
- Recognition: a shovel marks a stoker, a pickaxe a miner and a flask a researcher.
- Feedback: smoke rises when engines run, windows light when there is power, and everything goes quiet without coal.
- Controls: tap a building to add or remove workers.
Animation: PixiJS React (https://cdn.jsdelivr.net/npm/@pixi/react@8.0.5/README.md). It draws the village inside the current React game, so no separate game engine is needed. It supports React 19 and PixiJS 8, and @pixi/tilemap can draw the ground tiles.
- Villagers are animated sprites: idle, walk and one work animation per job.
- Smoke, lit windows and the campfire are small looping effects.
- Animation is only for show. Production never waits for a villager to arrive.
The art must be original or licensed.

## From camp to stars
Every era adds one new kind of decision, so later play is not the same loop with bigger numbers.

| Era | Problem to solve | Great project | What is new for villagers | Village becomes |
|---|---|---|---|---|
| Coal | Hands dig too slowly | Steelworks | Choosing jobs | Mining camp |
| Industry | Easy coal runs out | Deep shaft | Equipment to reinforce shafts and find resources | Steel town |
| Materials | Heat too low for new metals | Alloy smelter | Supply chains: one job feeds another | Foundry city |
| Fusion | Coal cannot power the future | Fusion reactor | Automation frees people for expert jobs | Bright city |
| Solar system | Earth lacks key materials | Mass driver | Crews sent to other worlds | Launch port |
| Oort Cloud | Too far for supplies from home | Colony ship | Choosing who goes | Home of the fleet |

Old resources stay useful: coal later becomes the carbon in steel.

## Automation
Research gradually lets old machines run without a person. The villager who fed the first engine moves on to newer work, so progress is visible in what people no longer have to do.

## Ascension
After finishing Earth, you can ascend: start again with lasting bonuses, open the Moon and run more shafts at once. You begin with one shaft, get up to three after the first ascension and five after the second.

## What could go wrong
| Risk | Answer to try |
|---|---|
| Moving workers becomes a chore | Simple plus and minus buttons, and newcomers can fill a chosen job automatically |
| One job split is always best | Each research and era changes what is scarce |
| Waiting for newcomers feels slow | Tune the 30 seconds in play |
| Art takes longer than the game | Start with a few licensed tiles and add buildings per era |
| Later eras never get built | Finish and test the coal era before designing the next in detail |

## Still to decide
- Do villagers stay anonymous, or get names and small stories?
- What carries over at ascension besides extra shafts?
- Is 12 houses the right coal era limit?

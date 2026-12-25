---
title: Three hunters that learned to work as a pack
summary: You're faster than any of them, so three hunters have to learn to cut you off together.
group: games
order: 1
when: December 2026
part: I came up with the game, thought through how it should flow, and planned in detail what it needed and what to leave out. I researched learning methods with AI and chose one shared network that learns by practice. Then I used an AI coding assistant to write the code.
built: [C#, Unity]
scene: pack
proof: Caught the runner in all 1,000 test arenas
links:
  - { label: Play it in the browser, url: "https://tedxpro.github.io/AI-Game-Studio/hunt.html" }
  - { label: Read the code, url: "https://github.com/TedXpro/AI-Game-Studio/tree/main/04_unity_pack_hunters" }
recordings:
  - file: pack-3d
    width: 800
    height: 450
    alt: Three pink hunters close in on a blue runner in an arena with pillars, seen from above at an angle.
    caption: The 3D version, made with Unity. In the browser you see the arena from above.
  - file: pack
    width: 1000
    height: 345
    title: The same round, twice
    note: On the left, hunters that run straight at the runner. On the right, the trained pack.
    alt: Two arenas side by side. On the left three hunters trail behind the runner. On the right three hunters corner it.
    caption: The trained pack drives the runner into a corner. The others stay behind it.
compare:
  title: Catches of a trained runner
  note: In 1,000 arenas none of them had seen. Against a simpler runner, flanking also catches 99.4%.
  max: 118
  unit: "%"
  rows:
    - { label: Running straight at it, value: 15.5 }
    - { label: "Flanking, with hand-written rules", value: 23.2 }
    - { label: Trained pack, value: 99.7, mine: true }
blueprint:
  title: How the pack learns
  stages:
    - id: arena
      name: A new arena
      col: 1
      row: 1
      detail: Six pillars, two relics at a time, and three hunters. The runner moves at 6.0 metres a second, the hunters at 4.6.
      tech: 38 by 24 metres, and a round lasts one minute
    - id: sense
      name: What a hunter senses
      col: 2
      row: 1
      detail: "28 numbers: its own place and speed, where the runner and the other two hunters are, how far the walls and pillars are, and where the relics lie."
      tech: Ten times a second
    - id: network
      name: One shared network
      col: 3
      row: 1
      kind: store
      detail: All three hunters use the same small network. There's no leader, and they send each other no messages.
      tech: 28 inputs, two layers of 64
    - id: move
      name: Pick a move
      col: 4
      row: 1
      detail: Stand still, or run in one of eight directions.
      tech: Nine moves
    - id: points
      name: Shared points
      col: 1
      row: 2
      detail: A catch pays every hunter the same, so blocking the way is worth as much as the final touch.
    - id: learn
      name: Learn from practice
      col: 2
      row: 2
      detail: Moves that went better than expected become more likely, a small step at a time.
      tech: PPO in plain C#, without a machine learning library
    - id: rivals
      name: Changing rivals
      col: 3
      row: 2
      kind: store
      detail: The runner learns at the same time. Both sides also meet older versions of each other and hand-written opponents.
    - id: test
      name: The final test
      col: 4
      row: 2
      kind: guard
      detail: 1,000 arenas that were never used in training, against two runners the pack had never met.
  flows: [[arena, sense], [sense, network], [network, move], [move, points], [points, learn], [learn, rivals], [rivals, test]]
tests:
  note: Every pack hunted in the same arenas. None of them were used in training.
  rows:
    - { part: Trained pack, on: "1,000 arenas, hand-written runner", against: "Running straight at it: 30.3%. Flanking: 99.4%, in 13.9 seconds", result: "100%, in 6.9 seconds" }
    - { part: Trained pack, on: "1,000 arenas, trained runner", against: "Running straight at it: 15.5%. Flanking: 23.2%", result: 99.7% }
    - { part: Earlier stages, on: "1,000 arenas, hand-written runner", against: "Untrained: 0.1%", result: "Novice 35.7%, skilled 93.7%" }
causes:
  - title: The dash surprises it
    why: You can dash. The runners it trained against couldn't, so the hunters have never seen it.
    fix: Train against runners that dash.
  - title: It only knows this arena
    why: The network expects exactly two teammates and two relics, in one size of arena.
    fix: Vary the arena and the number of hunters during training.
---

## The idea

In many games, enemies take the shortest way to you. If you're faster than they are, that rarely works. Here the runner is faster than every hunter, so the three of them can only win by cutting it off.

## What I built

An arena with pillars, relics to collect and three hunters. Nobody programmed how they should hunt. They learned it by practice, against runners that were learning too.

All three share one small network. There's no leader, and they don't send each other messages. A catch pays all of them the same, so blocking the way is worth as much as the final touch.

The learning is written in plain C#, without a machine learning library. The same rules run the training, the tests and the 3D version in Unity.

## How well it works

In 1,000 arenas it had never seen, the trained pack caught a hand-written runner every time, in 6.9 seconds on average. Hunters that run straight at the runner manage 30.3%.

Against a runner that had been trained to get away, it still catches 99.7%. Hand-written flanking rules drop to 23.2%.

## Where it falls short

Against the simple runner, hand-written flanking is almost as good: it catches 99.4%, though it needs 13.9 seconds. The hunters never saw your dash in training, and people play differently from computer runners.

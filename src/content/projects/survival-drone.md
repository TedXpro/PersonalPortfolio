---
title: A drone that teaches itself to survive
summary: A simulated drone that starts out knowing nothing and learns to avoid mines while collecting gold, using only what it can sense.
group: games
order: 3
when: October to December 2026
part: I came up with the game, thought through how it should flow, and planned in detail what it needed and what to leave out. I researched learning methods with AI and chose learning by trial and error. Then I used an AI coding assistant to write the code.
built: [Python, PyTorch, NumPy, Pygame]
scene: arena
proof: 14.5 gold a run, level with a hand-written bot at 14.0
links:
  - { label: Play it in the browser, url: "https://tedxpro.github.io/AI-Game-Studio/drone.html" }
  - { label: Read the code, url: "https://github.com/TedXpro/AI-Game-Studio/tree/main/01_rl_raycast_arena" }
recordings:
  - file: drone
    width: 680
    height: 364
    alt: A small blue drone sends out rays in every direction. It steers around the mines, shown as red dots, and picks up the gold, shown as turquoise dots.
    caption: The trained drone at work. Red dots are mines, turquoise dots are the gold. The panel on the right shows how it rates its six moves.
compare:
  title: Gold collected per run
  note: The average over 500 rooms that none of them had seen before. The last two are too close to call.
  max: 17
  rows:
    - { label: Random moves, value: 0.2 }
    - { label: After 50 training runs, value: 5.4 }
    - { label: After 100 training runs, value: 8.3 }
    - { label: Hand-written bot, value: 14 }
    - { label: Trained drone, value: 14.5, mine: true }
blueprint:
  title: How it learns
  stages:
    - id: sense
      name: Sense the room
      col: 1
      row: 1
      detail: Along 32 rays, the drone reads how close the nearest wall, mine and piece of gold are, and how fast each gap is closing.
      tech: 133 numbers for every moment
    - id: pick
      name: Pick a move
      col: 2
      row: 1
      detail: A small network guesses how well each of the six moves will turn out. Early on it often moves at random, so it discovers things it wouldn't have tried.
      tech: "Dueling network in PyTorch, with two layers of 160"
    - id: fly
      name: Fly
      col: 3
      row: 1
      detail: Each move is held for two steps, so it makes a difference. The simulation needs no screen, so training runs faster than real time.
    - id: score
      name: Count the points
      col: 4
      row: 1
      detail: A piece of gold earns 12 points and a crash costs 35. A move is judged by what happens in the next six steps.
    - id: remember
      name: Remember
      col: 1
      row: 2
      kind: store
      detail: The last 200,000 moments are kept, and the drone learns from a random mix of them instead of only the latest.
    - id: learn
      name: Learn
      col: 2
      row: 2
      detail: The network adjusts its guesses. A second copy that changes slowly does the judging, which keeps the learning steady.
      tech: Double DQN
    - id: check
      name: Test and keep the best
      col: 3
      row: 2
      kind: guard
      detail: Every 50 runs, it's tested in 30 separate rooms without random moves. Only a version that beats the best so far is saved.
      tech: 1,200 training runs
  flows: [[sense, pick], [pick, fly], [fly, score], [score, remember], [remember, learn], [learn, check]]
tests:
  note: Every pilot flew the same 500 rooms. None of them were used to choose the best version.
  rows:
    - { part: Gold collected, on: 500 unseen rooms, against: "Hand-written bot, 14.0 a run", result: "14.5 a run, a tie" }
    - { part: Surviving to the end, on: 500 unseen rooms, against: "Hand-written bot, 90% of runs", result: 60% of runs }
    - { part: Hitting a wall, on: 500 unseen rooms, against: "Hand-written bot, 1% of runs", result: 1% of runs }
    - { part: Hitting a mine, on: 500 unseen rooms, against: "Hand-written bot, 10% of runs", result: 39% of runs }
causes:
  - title: It takes risks for gold
    why: A piece of gold earns 12 points and a crash costs 35, so three pieces more than pay for a crash.
    fix: Make a crash cost more, and see how much gold that caution gives up.
  - title: Its strength still jumps around
    why: Late in training, the score still changes a lot from one test to the next. The champion is the best of 24 versions tested during training.
    fix: Train several drones from zero and report how much their results differ.
---

## The idea

I wanted to see how far a small neural network could get by trial and error alone. The drone isn't told the rules. It gets points for collecting gold, loses them for crashing, and has to work out the rest.

## What I built

The drone senses the room along 32 rays. Each ray reports how close the nearest wall, mine or piece of gold is, and how fast that gap is closing. From that, it picks one of six moves, such as thrust or turn.

The first version collected 10.6 pieces of gold a run and survived a quarter of its runs. More training didn't help. At 60 decisions a second, a single move hardly mattered, so the drone rated its best and second-best moves almost the same. Now each move is held for two steps and judged by the next six.

The simulation runs separately from the display, so it can train quickly and still be watched live at any stage of learning.

## How well it works

In 500 unseen rooms it collects 14.5 pieces of gold a run. A hand-written bot that senses exactly the same things collects 14.0. That's a tie, not a win: the difference is 0.5, and the 95% interval runs from -0.1 to +1.1.

## Where it falls short

The bot is far more careful. It survives 90% of its runs, and the drone survives 60%. Both hit a wall in only 1% of runs, so nearly all of the drone's crashes are mines.

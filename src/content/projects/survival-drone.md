---
title: A drone that teaches itself to survive
summary: A simulated drone that starts out knowing nothing and learns to avoid mines while collecting gold, using only what it can sense.
group: ai
order: 3
when: October 2026
part: I built the simulation, the learning drone and the live view, and ran the comparison.
built: [Python, PyTorch, NumPy, Pygame]
scene: arena
proof: 10.6 gold a run, against 7.9 for a hand-written bot
links:
  - { label: See the code and benchmark, url: "https://github.com/TedXpro/AI-Game-Studio" }
compare:
  title: Gold collected per run
  note: The average over 100 rooms that none of them had seen before.
  max: 12
  rows:
    - { label: Random moves, value: 0.2 }
    - { label: First version, value: 5.9 }
    - { label: Hand-written bot, value: 7.9 }
    - { label: Trained drone, value: 10.6, mine: true }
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
      detail: The simulation moves the drone and the mines. It needs no screen, so training runs faster than real time.
    - id: score
      name: Count the points
      col: 4
      row: 1
      detail: A piece of gold earns 12 points and a crash costs 35. Moving closer to gold earns a little on the way.
    - id: remember
      name: Remember
      col: 1
      row: 2
      kind: store
      detail: The last 60,000 moments are kept, and the drone learns from a random mix of them instead of only the latest.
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
      detail: Every 25 runs, it's tested in 12 separate rooms without random moves. Only a version that beats the best so far is saved.
      tech: 450 training runs
  flows: [[sense, pick], [pick, fly], [fly, score], [score, remember], [remember, learn], [learn, check]]
tests:
  note: Every pilot flew 100 rooms that weren't used for training.
  rows:
    - { part: Gold collected, on: 100 unseen rooms, against: "Hand-written bot, 7.9 a run", result: 10.6 a run }
    - { part: Hitting a wall, on: 100 unseen rooms, against: "First version, 8% of runs", result: Never }
    - { part: Surviving to the end, on: 100 unseen rooms, against: "Hand-written bot, 27% of runs", result: 25% of runs }
    - { part: Longest open-ended run, on: No time limit, against: "First version, 14 pieces of gold", result: 52 pieces of gold }
causes:
  - title: It takes risks for gold
    why: A piece of gold earns 12 points and a crash costs 35, so three pieces more than pay for a crash.
    fix: Make a crash cost more, and see how much gold that caution gives up.
---

## The idea

I wanted to see how far a small neural network could get by trial and error alone. The drone isn't told the rules. It gets points for collecting gold, loses them for crashing, and has to work out the rest.

## What I built

The drone senses the room along 32 rays. Each ray reports how close the nearest wall, mine or piece of gold is, and how fast that gap is closing. From that, it picks one of six moves, such as thrust or turn.

The first version only saw a still picture of each moment, so it couldn't tell a mine drifting away from one heading straight for it. Adding speed to each ray, along with a better network, took it from 5.9 pieces of gold a run to 10.6.

The simulation runs separately from the display, so it can train quickly and still be watched live at any stage of learning.

## How well it works

It never hit a wall in 100 unseen rooms. Its best open-ended run collected 52 pieces of gold.

## Where it falls short

It's greedy. It survives a full run 25% of the time, and the more cautious hand-written bot manages 27%.

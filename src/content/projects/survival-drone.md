---
title: A drone that teaches itself to survive
summary: A simulated drone that starts out knowing nothing and learns to avoid mines while collecting gold, using only what it can sense.
group: ai
order: 3
when: October 2026
part: Everything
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

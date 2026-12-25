---
title: A squad that plans its attack together
summary: A scout, a vanguard and a medic attack four raiders. Nobody scripts them. Each plans its own actions and shares what it sees.
group: games
order: 5
when: December 2026
part: I came up with the game, thought through how it should flow, and planned in detail what it needed and what to leave out. I researched planning methods with AI, and chose a planner for each fighter and a shared picture for the team. Then I used an AI coding assistant to write the code.
built: [C++20]
scene: routes
proof: Wins 47% of battles as a team, 12% without teamwork
links:
  - { label: Watch it in the browser, url: "https://tedxpro.github.io/AI-Game-Studio/squad.html" }
  - { label: Read the code, url: "https://github.com/TedXpro/AI-Game-Studio/tree/main/02_goap_tactical_squad" }
recordings:
  - file: squad
    width: 1000
    height: 468
    alt: A map of squares with grey walls. Three blue figures move around areas marked red, which their enemies can see.
    caption: Red marks what the raiders can see. The panel on the right shows each fighter's goal and plan.
compare:
  title: Battles won
  note: Every version fought the same 500 battles.
  max: 57
  unit: "%"
  rows:
    - { label: Random patrol, value: 0 }
    - { label: Direct rush, value: 0 }
    - { label: Planning alone, value: 11.6 }
    - { label: Planning as a team, value: 46.6, mine: true }
blueprint:
  title: How the squad decides
  stages:
    - id: look
      name: Look around
      col: 1
      row: 1
      detail: Each fighter only knows the raiders it has spotted, and raiders keep moving.
    - id: share
      name: Share what they see
      col: 2
      row: 1
      kind: store
      detail: Sightings go to a shared board. It picks one target for everyone, keeps two fighters from taking the same cover, and sends the medic to the weakest.
    - id: facts
      name: Read the situation
      col: 3
      row: 1
      detail: "Each fighter boils its situation down to yes or no: have I got ammunition, am I hurt, am I in cover?"
      tech: 13 facts
    - id: plan
      name: Make a plan
      col: 4
      row: 1
      detail: A search finds the cheapest list of actions that reaches the goal, such as take cover, fetch ammunition, fire from cover.
      tech: Goal-oriented action planning
    - id: path
      name: Choose the way
      col: 1
      row: 2
      detail: Squares a raider can see cost more, and squares beside cover cost less. So the shortest way isn't always the best one.
      tech: "A* search"
    - id: act
      name: Move or act
      col: 2
      row: 2
      detail: Walk, shoot, heal a teammate or fetch supplies.
    - id: again
      name: Plan again
      col: 3
      row: 2
      kind: guard
      detail: The squad makes a new plan at every step, so a plan never outlives the situation it was made for.
      tech: A battle lasts up to 220 steps
  flows: [[look, share], [share, facts], [facts, plan], [plan, path], [path, act], [act, again]]
tests:
  note: A win means all four raiders are down, at least one of the three is still standing, and time hasn't run out.
  rows:
    - { part: Planning as a team, on: 500 battles, against: "Planning alone, 11.6%", result: "46.6% won (95% interval 42.3 to 51.0)" }
    - { part: Losing the whole team, on: 500 battles, against: "Planning alone, 87% of battles", result: 49% of battles }
    - { part: Raiders beaten, on: 500 battles, against: "Planning alone, 1.47 of 4", result: 2.70 of 4 }
    - { part: Finding the way, on: "28,239 paths", against: "Dijkstra's algorithm, which always finds the best path", result: Always as good }
causes:
  - title: Teamwork is tested as one bundle
    why: The team version adds shared sightings, one target, reserved cover, first aid and more caution all at once, so the gain can't be credited to one of them.
    fix: Switch them off one at a time and fight the 500 battles again.
  - title: The battles look alike
    why: They use two layouts and 89 starting positions, against raiders that don't plan or work together.
    fix: Test the squad on maps it wasn't built on, against raiders that plan too.
---

## The idea

Three fighters face four raiders on a map full of walls. Nobody tells them what to do. The question was whether each layer of thinking wins more battles: moving at random, rushing in, planning alone, and planning together.

## What I built

Each fighter has a goal and works out its own steps towards it. When it moves, it avoids the squares that raiders can see. In the team version, they also share what they spot, agree on one target and send the medic to whoever is weakest.

It's written in modern C++ without any other libraries, and the squad makes a new plan at every step of the battle.

## How well it works

In 500 battles, moving at random and rushing in never won once. Planning alone won 11.6%. Planning as a team won 46.6%.

## Where it falls short

The team still loses more battles than it wins, and in 49% of them nobody is left standing. The raiders are simple too: they patrol, chase and shoot, but they don't plan.

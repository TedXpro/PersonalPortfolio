---
title: A board game learned from its rules alone
summary: A race with walls on a small board. The AI got only the rules, and learned the rest from 28,000 games against itself.
group: games
order: 2
when: December 2026
part: I chose the game, thought through how it should flow, and planned in detail what it needed and what to leave out. I researched learning methods with AI and chose self-play with a tree search. Then I used an AI coding assistant to write the code.
built: [Python, PyTorch]
scene: board
proof: Scores 64% against a bot that looks four moves ahead
links:
  - { label: Play it in the browser, url: "https://tedxpro.github.io/AI-Game-Studio/quoridor.html" }
  - { label: Read the code, url: "https://github.com/TedXpro/AI-Game-Studio/tree/main/03_alphazero_quoridor" }
recordings:
  - file: quoridor
    width: 800
    height: 528
    alt: A board of five by five squares with pale walls between them, an orange and a blue pawn, and a list of the moves the AI considers.
    caption: The trained AI plays orange. The bars on the right show the moves it searched most.
compare:
  title: Its score against bots that look ahead
  note: 200 games against each hand-written bot, from 100 openings played from both sides.
  max: 118
  unit: "%"
  rows:
    - { label: Bot that looks 1 move ahead, value: 83.5, mine: true }
    - { label: Bot that looks 2 moves ahead, value: 76.5, mine: true }
    - { label: Bot that looks 3 moves ahead, value: 70, mine: true }
    - { label: Bot that looks 4 moves ahead, value: 64, mine: true }
blueprint:
  title: How it teaches itself
  stages:
    - id: rules
      name: Only the rules
      col: 1
      row: 1
      detail: Walk your pawn to the far side, or place a wall to make the other player's route longer. A wall may never cut a player off completely.
      tech: 5 by 5 squares, three walls each
    - id: network
      name: Judge a position
      col: 2
      row: 1
      kind: store
      detail: "The network answers two questions: which moves look promising, and who will win?"
      tech: Three residual blocks with 48 channels
    - id: search
      name: Look ahead
      col: 3
      row: 1
      detail: A search follows the promising moves and lets the network judge the positions it reaches. It gets no hand-written hints.
      tech: Monte Carlo tree search, 100 simulations a move
    - id: play
      name: Play itself
      col: 4
      row: 1
      detail: Both sides are the same AI, so its opponent gets better whenever it does.
      tech: 100 rounds of 280 games
    - id: learn
      name: Learn from the games
      col: 1
      row: 2
      detail: The network learns to predict what the search found and who won in the end.
    - id: gate
      name: Earn its place
      col: 2
      row: 2
      kind: guard
      detail: A new version only replaces the best one so far if it scores at least 55% against it.
    - id: tournament
      name: Play the tournament
      col: 3
      row: 2
      kind: guard
      detail: "Nine players meet each other: the four stages of this AI, four hand-written bots and one that moves at random."
      tech: 200 games per pairing
  flows: [[rules, network], [network, search], [search, play], [play, learn], [learn, gate], [gate, tournament]]
tests:
  note: Each score comes from 200 games. The range in brackets is the 95% interval.
  rows:
    - { part: Trained AI, on: 200 games, against: "Hand-written bot, 4 moves ahead", result: 64.0% (57 to 70) }
    - { part: Trained AI, on: 200 games, against: "Its own version after 12 of 100 rounds", result: 91.2% (86 to 94) }
    - { part: "Network alone, without the search", on: 200 games, against: "Hand-written bot, 3 moves ahead", result: 45% }
    - { part: Openings it judged clearly losing, on: Its games against the strongest bot, against: "Clearly winning ones, 89% won", result: 29% won }
causes:
  - title: The board is small
    why: The original game has 9 by 9 squares and ten walls each. This one has 5 by 5 and three.
    fix: Train it on a bigger board, which needs far more training.
  - title: It has only met bots from this project
    why: It hasn't played strong people or other Quoridor programs, so its place among them is unknown.
    fix: Let it play both, and publish the scores.
---

## The idea

Quoridor is a race. You walk your pawn to the far side of the board, or place a wall to make the other player's route longer. The question was how strong an AI gets if it's given the rules and nothing else.

## What I built

The AI combines a small network with a search. The network says which moves look promising and who is likely to win. The search follows those moves a few turns ahead and checks whether the first impression holds.

It learned by playing 28,000 games against itself. After each round, a new version only took over if it scored at least 55% against the best one so far.

## How well it works

It's the strongest of nine players in a tournament with 200 games per pairing. Against a hand-written bot that looks four moves ahead, it scores 64.0%.

It also discovered that moving second is a big advantage. In the last ten rounds of training, the first player won only 9% of the games.

## Where it falls short

It can be beaten, and the board is small. Many openings are already decided when it takes over: from those it judged clearly losing, it won 29%.

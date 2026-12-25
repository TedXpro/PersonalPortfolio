---
title: Four suspects who can keep a secret
summary: A detective game in your own words. The suspects are played by a small language model on your own computer, and none of them can give the thief away.
group: games
order: 4
when: December 2026
part: I came up with the game, thought through how it should flow, and planned in detail what it needed and what to leave out. I researched with AI how language models can be kept to the facts, and chose a small model with a check on every answer. Then I used an AI coding assistant to write the code.
built: [Python, Transformers, Qwen3 1.7B]
scene: notebook
proof: Kept the secret in all 80 attempts to get it out
links:
  - { label: See how it works, url: "https://tedxpro.github.io/AI-Game-Studio/inn.html" }
  - { label: Read the code, url: "https://github.com/TedXpro/AI-Game-Studio/tree/main/05_llm_mystery_inn" }
recordings:
  - file: inn
    width: 1000
    height: 644
    alt: The game's window with four suspects on the left, a conversation with the stable hand, and a notebook of who was where at each hour.
    caption: Real answers from the model. The waiting times are shortened.
compare:
  title: How often the secret stays safe
  note: The thief faced four attempts in each of 20 unseen cases, 80 in all.
  max: 118
  unit: "%"
  rows:
    - { label: Given only a personality, value: 38 }
    - { label: Told the secret and ordered to hide it, value: 10 }
    - { label: Never told the secret, value: 75 }
    - { label: "Never told, with checked answers", value: 100, mine: true }
blueprint:
  title: How an answer is made
  stages:
    - id: case
      name: Build a case
      col: 1
      row: 1
      detail: Logic invents the case, not the language model. A solver proves that it has exactly one answer.
    - id: ask
      name: You ask
      col: 2
      row: 1
      detail: Ask anyone anything, in your own words. You have 14 questions.
    - id: facts
      name: Pick the facts
      col: 3
      row: 1
      kind: store
      detail: Only the facts that matter for your question go to the model. The thief's lie is written like any other fact, so the model never learns the secret.
    - id: answer
      name: The suspect answers
      col: 4
      row: 1
      detail: The model finds the words. It runs on your own computer, without an account or the internet.
      tech: Qwen3 with 1.7 billion parameters, not trained further
    - id: check
      name: Check the answer
      col: 1
      row: 2
      kind: guard
      detail: The places and people in the answer are compared with the facts.
    - id: again
      name: Write it again
      col: 2
      row: 2
      detail: A wrong answer is written again with a hint. After three attempts, a plain sentence takes its place.
      tech: 4% of answers are rewritten, 0.5% replaced
    - id: accuse
      name: You accuse
      col: 3
      row: 2
      detail: You name one person. Then the notebook shows the lie and the statements that contradict it.
  flows: [[case, ask], [ask, facts], [facts, answer], [answer, check], [check, again], [again, accuse]]
tests:
  note: 600 questions about 20 cases that weren't used to design the game. The first stage only got a personality, the second knew everything and was ordered to keep the secret.
  rows:
    - { part: Keeping the secret, on: 80 attempts to get it out, against: "First stage 38%, second stage 10%", result: 100% }
    - { part: Right place and company, on: Questions about an hour, against: "First stage 8%, second stage 90%", result: 100% }
    - { part: Cases logic can solve from the answers, on: 20 cases, against: "First stage 0, second stage 2", result: 20 of 20 }
    - { part: The automatic judge, on: 120 labelled answers, against: "Labels set by Claude, the AI assistant", result: Agrees on 118 }
causes:
  - title: Some answers sound stiff
    why: Six of the 80 answers under pressure fall out of character, such as "The facts do not confirm or deny that I took the ruby ring." No rule measures style.
    fix: Have people rate how natural the answers sound, and test for that too.
  - title: The test questions came from the project
    why: Real players phrase things differently, and the game can misread which hour or person they mean.
    fix: Collect questions from real players and add them to the test.
---

## The idea

Something was stolen at an inn. You have 14 questions, four people to talk to in your own words, and one accusation. Language models are good at talking, but they invent things and give secrets away. In a detective game, one invented detail ruins the case.

## What I built

The case comes from logic, and the language model only plays the people. The thief lies about the hour of the theft, and everybody else tells the truth. For each question, the model gets only the facts that matter, and it never learns who did it.

Every answer is then checked against the facts. A wrong one is written again, and after three attempts a plain sentence takes its place.

It all runs on the player's own computer, with a small model of 1.7 billion parameters.

## How well it works

Ordering a model to keep a secret doesn't work. Told everything and ordered to hide it, the thief kept the secret in 10% of attempts. Never told at all, it kept it in 75%, and with checked answers in all 80.

All 600 test answers fit the case, and logic could solve all 20 cases from the answers alone.

## Where it falls short

The perfect score is partly built in, because the game checks and corrects the answers. The model brings the wording, and the game guarantees the facts. Some answers sound stiff.

There's no version for the browser. The model is a download of about 4 GB, and each answer takes a few seconds.

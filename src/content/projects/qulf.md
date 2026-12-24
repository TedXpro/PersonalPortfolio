---
title: Qulf
summary: A programming language as easy to write as Python. It finds your mistakes before the program runs, and you can write it in English or Amharic.
group: products
order: 5
when: December 2026
part: The language and its compiler
built: [TypeScript, MIPS32 assembly]
scene: lock
playground: true
proof: 301 tests, and a compiler you can try here
links:
  - { label: See the code, url: "https://github.com/TedXpro/Qulf" }
---

## It explains mistakes before they happen

You never write down what a name holds. Qulf works it out, line by line, and tells you when two things can't go together.

## What I built

A compiler with five phases, a runtime, and a simulator that runs the result. The page above uses the real compiler, so nothing you type leaves your browser.

## How it was tested

- About 5,000 random programs printed exactly the same as in Python.
- The same assembly gave the same results in MARS, a MIPS simulator used in teaching.
- 301 automated tests.

## Where it falls short

- Memory isn't reused, so a program that runs for a long time can run out.
- A program is one file, and it can't catch errors.
- `together` overlaps waiting. It doesn't make calculations faster.
- Whole numbers go up to 2,147,483,647.

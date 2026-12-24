---
title: Qulf
summary: A programming language as easy to write as Python. It finds your mistakes before the program runs, and you can write it in English or Amharic.
group: products
order: 5
when: December 2026
part: I designed the language and wrote the compiler, the runtime and the simulator.
built: [TypeScript, MIPS32 assembly]
scene: lock
playground: true
proof: 301 tests, and a compiler you can try here
links:
  - { label: See the code, url: "https://github.com/TedXpro/Qulf" }
  - { label: The language guide, url: "https://github.com/TedXpro/Qulf/blob/main/docs/LANGUAGE.md" }
  - { label: How the compiler works, url: "https://github.com/TedXpro/Qulf/blob/main/docs/HOW_IT_WORKS.md" }
  - { label: Every word in both languages, url: "https://github.com/TedXpro/Qulf/blob/main/docs/KEYWORDS.md" }
---

## The idea

Python is easy to write, but a mistake such as joining text and a number only shows up when the program reaches that line. Qulf keeps the easy part and looks for those mistakes first. The name is Amharic for "lock".

## It explains mistakes before they happen

You never write down what a name holds. Qulf works it out, line by line, and tells you when two things can't go together. The message shows the line, says what each side is, and suggests a fix.

## What I built

A compiler with five phases, a runtime, and a simulator that runs the result. The page above uses the real compiler, so nothing you type leaves your browser.

- **The compiler** finds out what every value is, then turns the program into simple steps and those into MIPS32 assembly.
- **The runtime** adds what the processor doesn't have: text, lists, dictionaries, objects, and a way to do two things at once.
- **The simulator** is a small MIPS32 computer written in TypeScript, so the result can run in a terminal or a web page.

## Choices I made

- **One word for doing things together.** There are no locks to learn. The compiler has to prove that the lines don't disturb each other, and refuses when it can't.
- **English and Amharic are equal.** Every reserved word has both spellings, and one program can mix them. Both share one word order, so a few Amharic words come earlier than they would in a sentence.
- **A number that grows too large stops the program.** A clear failure is better than a wrong number nobody notices.
- **Counting includes the end.** `1 to 10` means 1 to 10.

## How it was tested

- About 5,000 random programs printed exactly the same as in Python.
- The same assembly gave the same results in MARS, a MIPS simulator used in teaching.
- 301 automated tests, including a small program for every message the compiler can give.

The comparison with Python earned its place. It found a failure being blamed on the wrong part of a program, which none of the tests I wrote by hand had caught.

## Run it on your own computer

You need Node 22.7 or newer.

```sh
git clone https://github.com/TedXpro/Qulf.git
cd Qulf
npm install
npm run -s qulf run examples/en/hello.qulf
```

Change `run` to `check` to look for mistakes only, or to `tokens`, `tree`, `ir` or `asm` to see what each phase makes of the program.

## Where it falls short

- Memory isn't reused, so a program that runs for a long time can run out.
- A program is one file, and it can't catch errors.
- `together` overlaps waiting. It doesn't make calculations faster.
- Whole numbers go up to 2,147,483,647.

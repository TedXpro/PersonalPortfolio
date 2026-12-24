---
title: A bookshop run from the command line
summary: Stock, sales and pricing for shops that sell new, used and rare books side by side, without the spreadsheet.
group: products
order: 4
when: December 2026
part: I was tech lead in a group of five, and wrote the import, undo and the guided mode.
shared: true
built: [Python, argparse, pytest, GitHub Actions]
scene: shelf
proof: 538 tests
links:
  - { label: See the code, url: "https://github.com/TedXpro/BookStore" }
  - { label: The tests, url: "https://github.com/TedXpro/BookStore/tree/main/tests" }
  - { label: The import code, url: "https://github.com/TedXpro/BookStore/blob/main/src/bookstore/cleaning.py" }
replay: true
blueprint:
  title: How a change is saved safely
  stages:
    - id: file
      name: Messy spreadsheet
      col: 1
      row: 1
      detail: It accepts files from Excel, LibreOffice or Google Sheets, with commas, semicolons or tabs, and understands common column names such as "Shelf Code" or "Cost (€)".
    - id: typed
      name: Typed command
      col: 1
      row: 2
      detail: Eleven commands, plus a guided mode that asks one question at a time for people who don't want to remember them.
      tech: argparse
    - id: tidy
      name: Tidy the cells
      col: 2
      row: 1
      detail: "It undoes what spreadsheets do to values: extra spaces, euro signs, decimal commas, and dates written day first."
    - id: check
      name: Same checks for both
      col: 3
      row: 1
      kind: guard
      detail: Imported rows go through exactly the same checks as typed ones. A row that is still wrong is rejected with the line number and the reason, and repeats are removed.
    - id: copy
      name: Keep a copy
      col: 4
      row: 1
      kind: store
      detail: Before anything changes, the whole shop is copied along with a note of what is about to happen. That copy is what undo puts back, so a full import comes out in one go.
      tech: undo.json
    - id: save
      name: Write in one step
      col: 4
      row: 2
      kind: store
      detail: The new data goes to a temporary file, which then replaces the old one in a single move. If the program is stopped halfway, the old file is still whole.
      tech: records.json
  flows: [[file, tidy], [tidy, check], [typed, check], [check, copy], [copy, save]]
tests:
  note: The tests, formatting and style checks run on every pull request before it can be merged.
  rows:
    - { part: Automated tests, on: "Every command, check and file problem", against: "Run on each pull request", result: "538 tests" }
    - { part: Bad input, on: "Thousands of generated commands", against: "Every wrong value in every option", result: "One clear message each" }
    - { part: Size, on: "A shop of 20,000 books", against: "The sample shop has 36", result: "Still works" }
causes:
  - title: Only the last change can be undone
    why: It keeps one copy of the shop, taken just before each change.
    fix: Keep a numbered history of changes, so undo can go back further.
  - title: It suits one person at a time
    why: Everything lives in one file, which each command reads and rewrites in full.
    fix: Move the records into a small database such as SQLite, which handles several people and saves only what changed.
---

## The problem

A small bookshop might sell a new paperback, a worn second-hand copy and a signed first edition of the same title. Each needs a different price, and they often end up in one messy spreadsheet.

## What I built

As tech lead I looked after the command line, the automated checks and how everyone's work fitted together. I also wrote:

- **Importing a messy spreadsheet,** with a report of what was fixed, rejected or repeated.
- **Undo** for any change, including a whole import.
- **A guided mode** for people who don't want to remember commands.

## Trying to break it

We ran thousands of commands with bad values, damaged files and a shop of 20,000 books. Every problem gives one clear message, and the data is never left half-saved, even if the program is stopped in the middle.

---
title: Finding the right tender among 15,952
summary: A search engine for public tenders that matches meaning rather than exact words, trained on the notices themselves.
group: ai
order: 2
when: Autumn 2026
part: I prepared the data, trained the model, and read the results to check them.
built: [Python, PySpark, Spark MLlib, Word2Vec]
scene: search
proof: 39 of the first 50 results matched
links:
  - { label: See the code and results, url: "https://github.com/TedXpro/rfp-semantic-search" }
compare:
  title: Matching results in the first 50
  note: Picking 50 notices at random would give about two, one and none.
  max: 50
  rows:
    - { label: Cloud migration, value: 39, mine: true }
    - { label: Cybersecurity, value: 31, mine: true }
    - { label: Data protection, value: 13, mine: true }
blueprint:
  title: How a search finds its notices
  stages:
    - id: clean
      name: Clean the notices
      col: 1
      row: 1
      detail: Notices with the same title are kept once, which leaves 15,540 of the 15,952.
      tech: "EU notices from October 2025 to September 2026, in Spark"
    - id: split
      name: Split into words
      col: 2
      row: 1
      detail: Each title and description becomes a list of words. Words that say little, such as "the", are removed.
    - id: learn
      name: Learn what words mean
      col: 3
      row: 1
      detail: Words used in similar places end up close together. After ten passes, the words nearest to "security" include "cybersecurity" and "threat".
      tech: Word2Vec in Spark MLlib
    - id: notices
      name: Place every notice
      col: 4
      row: 1
      kind: store
      detail: A notice becomes the average of its words, so notices about the same thing sit near each other.
    - id: ask
      name: A question
      col: 1
      row: 2
      detail: Any description will do, such as "cloud migration database infrastructure management".
    - id: same
      name: Place the question
      col: 3
      row: 2
      detail: The question goes through the same steps, so it can be compared with the notices.
    - id: closest
      name: The closest 50
      col: 4
      row: 2
      detail: The nearest notices come back in order, as a shortlist for a person to read.
      tech: Cosine similarity
  flows: [[clean, split], [split, learn], [learn, notices], [ask, same], [same, closest], [notices, closest]]
tests:
  note: A result counts as a match when the notice contains one of the topic's terms, which I chose myself. I also read the titles, and that is the stricter number.
  rows:
    - { part: Cybersecurity, on: The first 50 results, against: "One training pass, 4 matches", result: "31 matches, about 31 when read" }
    - { part: Cloud migration, on: The first 50 results, against: "One training pass, 32 matches", result: "39 matches, about 21 when read" }
    - { part: Data protection, on: The first 50 results, against: "One training pass, 10 matches", result: "13 matches, 5 to 9 when read" }
causes:
  - title: The cloud result looks better than it is
    why: Its terms also match general IT systems, such as software for customers, staff and printing.
    fix: Have someone mark a sample of results by hand, and score the search on that.
  - title: Few notices are about data protection
    why: Only 0.6% of them mention it, so most of the 50 places go to nearby topics.
    fix: Show fewer results when the closest ones are already far away.
---

## The problem

Sales engineers win work by learning from past tenders, but finding a similar one means guessing the exact words someone else used. Keyword search misses a notice about "threat monitoring" when you type "cybersecurity".

## What I built

A Spark pipeline that cleans 15,952 EU procurement notices, removes repeats, and learns how words relate to each other from the notices themselves. Any question is turned into the same kind of numbers, and the 50 closest notices come back in order.

Training it for longer made the biggest difference. After one pass, the cybersecurity search found 4 matching notices in its first 50. After ten passes, it found 31.

It's meant as a shortlist. The notices stand in for a company's own past proposals, which are private, and the same steps would work on those.

## Where it falls short

- It averages the words in a notice, so context gets lost. A search about security also brings back guarding and travel safety.
- A match only means that a notice contains one of the right terms. When I read the 50 cloud results myself, about 21 truly fit, not 39.
- The similarity score helps build a shortlist. It doesn't say how good an answer is.

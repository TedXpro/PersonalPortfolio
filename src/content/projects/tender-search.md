---
title: Finding the right tender among 15,952
summary: A search engine for public tenders that matches meaning rather than exact words, trained on the notices themselves.
group: ai
order: 2
when: Autumn 2026
part: Everything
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
---

## The problem

Sales engineers win work by learning from past tenders, but finding a similar one means guessing the exact words someone else used. Keyword search misses a notice about "threat monitoring" when you type "cybersecurity".

## What I built

A Spark pipeline that cleans 15,952 EU procurement notices, removes repeats, and learns how words relate to each other from the notices themselves. Any question is turned into the same kind of numbers, and the 50 closest notices come back in order.

Training it for longer made the biggest difference. After one pass, the cybersecurity search found 4 matching notices in its first 50. After ten passes, it found 31.

## Where it falls short

- It averages the words in a notice, so context gets lost. A search about security also brings back guarding and travel safety.
- A match is judged by whether a notice contains the right terms, not by a person reading it.
- The similarity score helps build a shortlist. It doesn't say how good an answer is.

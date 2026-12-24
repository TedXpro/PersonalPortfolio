---
title: An assistant that admits when it can't answer
summary: Answers questions from five landmark AI papers, cites where each answer came from, and declines when they don't cover the topic.
group: ai
order: 5
when: Autumn 2026
part: I built the search, the agent that decides when to use it, and the tests that score its answers.
built: [Python, FAISS, BM25, Cross-encoder reranking, Qwen3-4B, RAGAs]
scene: pages
proof: Cites its sources, or declines
links:
  - { label: See the code and results, url: "https://github.com/TedXpro/agentic-hybrid-rag" }
compare:
  title: Scores from an AI judge, out of 1
  note: Measured on three questions, so treat this as an early sign rather than a final grade.
  max: 1
  rows:
    - { label: Sticks to the source, value: 0.89, mine: true }
    - { label: Answers the question, value: 0.87, mine: true }
blueprint:
  title: How a question becomes an answer
  stages:
    - id: ask
      name: Does it need the papers?
      col: 1
      row: 1
      kind: guard
      detail: The assistant decides whether to search, what to search for, and which publisher and years to keep. A greeting skips the search.
      tech: "Qwen3-4B, with a simple rule that takes over if its reply can't be read"
    - id: filter
      name: Keep the right papers
      col: 2
      row: 1
      kind: store
      detail: Passages from other publishers and years are left out before the search starts, so they can't crowd out the right ones.
      tech: "798 passages of about 150 words, from five papers"
    - id: meaning
      name: Search by meaning
      col: 3
      row: 1
      detail: Finds passages that say something similar, even in different words.
      tech: "all-mpnet-base-v2 embeddings in FAISS"
    - id: exact
      name: Search by exact words
      col: 3
      row: 2
      detail: Finds names and terms that a search by meaning can miss, such as SwiGLU.
      tech: BM25
    - id: best
      name: Put the best on top
      col: 4
      row: 1
      detail: A second model reads the question next to each passage and keeps the best four.
      tech: "Cross-encoder, ms-marco-MiniLM-L-6-v2"
    - id: enough
      name: Is it good enough?
      col: 4
      row: 2
      kind: guard
      detail: If even the best passage scores too low, the assistant says it doesn't know. Otherwise it answers from those passages only, and names them.
  flows: [[ask, filter], [filter, meaning], [filter, exact], [meaning, best], [exact, best], [best, enough]]
tests:
  note: Seven questions, each taking a different path. An AI judge could score the first three, because the others are meant to end without an answer from the papers.
  rows:
    - { part: A plain question, on: Which activation function LLaMA uses, against: Search by meaning alone missed it, result: Answered and cited }
    - { part: A paper and a year, on: "How BERT was trained, in Google AI's 2018 paper", against: The passage it found, result: "Right, but half of it wasn't in the passage" }
    - { part: A range of years, on: Reinforcement learning in papers after 2024, against: The passages it found, result: Answered and cited }
    - { part: A paper that isn't there, on: What DeepSeek published in 2018, against: No paper matches, result: Said it doesn't know }
    - { part: Something else entirely, on: The capital of Australia, against: No passage scores high enough, result: Said it doesn't know }
    - { part: A product question, on: A phone's battery, against: Not in the papers, result: Said it has no information }
    - { part: A greeting, on: Hello, against: No search needed, result: Answered without searching }
causes:
  - title: One answer leaned on memory
    why: The passage about BERT was cut off after the first of two tasks, and the model filled in the second one itself.
    fix: Pass on the neighbouring passages too, so an explanation isn't cut in half.
  - title: Three scored questions are too few
    why: They show that the parts work together, not how often the assistant is right.
    fix: Write a larger set of questions with known answers, and score those.
---

## The problem

Ask a general AI model about a research paper and it will answer confidently, whether or not it has read it. I wanted one that shows its source, and stays quiet when it doesn't have one.

## What I built

The assistant first decides whether it needs to search at all. If it does, it looks for passages by meaning and by exact words, then a second model puts the best ones on top. Answers are written only from those passages, with the source attached.

Using both kinds of search mattered. Searching by meaning alone missed the passage that explains one of the design choices in the LLaMA paper. Adding exact words and the second model moved it to first place.

## Where it falls short

One answer about the BERT paper scored 0.67 for sticking to the source. The passage it found was cut off halfway through the explanation, and the model filled in the rest from memory. It was correct, but it wasn't in the source, which is exactly what this assistant is meant to avoid.

---
title: An assistant that admits when it can't answer
summary: Answers questions from five landmark AI papers, cites where each answer came from, and declines when they don't cover the topic.
group: ai
order: 5
when: Autumn 2026
part: Everything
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
---

## The problem

Ask a general AI model about a research paper and it will answer confidently, whether or not it has read it. I wanted one that shows its source, and stays quiet when it doesn't have one.

## What I built

The assistant first decides whether it needs to search at all. If it does, it looks for passages by meaning and by exact words, then a second model puts the best ones on top. Answers are written only from those passages, with the source attached.

Using both kinds of search mattered. Searching by meaning alone missed the passage that explains one of the design choices in the LLaMA paper. Adding exact words and the second model moved it to first place.

## Where it falls short

One answer about the BERT paper scored 0.67 for sticking to the source. The passage it found was cut off halfway through the explanation, and the model filled in the rest from memory. It was correct, but it wasn't in the source, which is exactly what this assistant is meant to avoid.

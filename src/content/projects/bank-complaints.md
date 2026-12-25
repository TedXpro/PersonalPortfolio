---
title: Thirteen thousand complaints in one week
summary: Reads 60,000 bank complaints, sends each one to the right team, raises an alarm when a problem surges, and explains what went wrong.
group: ai
order: 1
when: Autumn 2026
part: This was a group project of three. I wrote all the code, from cleaning the complaints to the agent that explains a surge.
shared: true
built: [Python, Word2Vec, scikit-learn, FAISS, LDA, Qwen3-4B, RAGAs]
scene: surge
proof: 78% sorted correctly, against 73% for GPT-4o-mini
links:
  - { label: See the code, url: "https://github.com/TedXpro/bank-complaint-intelligence" }
  - { label: All the result tables, url: "https://github.com/TedXpro/bank-complaint-intelligence/tree/main/results" }
  - { label: The full notebook, url: "https://github.com/TedXpro/bank-complaint-intelligence/blob/main/notebooks/complaint_intelligence.ipynb" }
compare:
  title: Complaints sent to the right team
  note: The same 300 complaints, held back for testing. On the full test of 8,722, my model gets 82% right and keyword rules get 72%.
  max: 100
  unit: "%"
  rows:
    - { label: Keyword rules, value: 67 }
    - { label: GPT-4o-mini, value: 73 }
    - { label: My model, value: 78, mine: true }
blueprint:
  title: How a complaint moves through it
  stages:
    - id: in
      name: Complaints arrive
      col: 1
      row: 2
      kind: store
      detail: A random sample of 60,000 complaints from 2025, across five kinds of bank product. The regulator removes names and account numbers before publishing.
      tech: "CFPB complaint narratives, 60,000 of 183,544 in scope, fixed random seed"
    - id: copies
      name: Group copied letters
      col: 2
      row: 2
      detail: Two complaints count as copies only if they mean the same thing and share at least half their wording. One letter from each group is kept for training, so the model is never tested on text it has already seen.
      tech: "Sentence embeddings in FAISS, cosine similarity of 0.95 or more, plus a wording check"
    - id: sort
      name: Send to a team
      col: 3
      row: 1
      detail: Each complaint becomes the average of its word meanings, learned from the complaints themselves, so "zelle" ends up near "scam". A simple classifier then picks one of five teams.
      tech: "Word2Vec with 100 dimensions and a 10-word window, then logistic regression"
    - id: pay
      name: Flag likely payouts
      col: 3
      row: 2
      detail: Only about 1 complaint in 13 ends in a payout, so plain accuracy would mislead. The model is judged on how many payouts sit in the riskiest fifth. It sets the reading order and never decides a payout.
      tech: "Word2Vec text, product and length, logistic regression with balanced classes"
    - id: watch
      name: Watch the topics
      col: 3
      row: 3
      detail: Complaints are grouped into ten topics and counted each week. A topic raises an alarm at three times its normal level. Company names are removed first, so topics describe problems, not banks.
      tech: "LDA with 10 topics, tuned on topic coherence and agreement with official issue labels"
    - id: queue
      name: Review queue
      col: 4
      row: 1
      detail: Staff see the suggested team, the payout risk and five similar past cases with how each one ended. A person confirms every step.
    - id: explain
      name: Explain the surge
      col: 4
      row: 3
      kind: guard
      detail: A small open model turns a question into search filters, then writes a short summary from the complaints it finds, with sources. If nothing matches, it says it doesn't know.
      tech: "Qwen3-4B, filtered FAISS and BM25 search, cross-encoder reranking"
  flows: [[in, copies], [copies, sort], [copies, pay], [copies, watch], [sort, queue], [pay, queue], [watch, explain]]
tests:
  note: Settings were chosen on separate validation data, and the test set was used once, at the end. The summaries are the exception, explained below. Brackets show the 95% range.
  rows:
    - { part: Sorting, on: "8,722 unseen complaints", against: "Keyword rules, 72%", result: "82% (81 to 83)" }
    - { part: Likely payouts, on: "The same 8,722, with 894 payouts", against: "Product type alone, 34%", result: "57% caught in the riskiest fifth (53 to 60)" }
    - { part: Fairness, on: "Older people and servicemembers", against: "Everyone else, 56% caught", result: "63% and 59% caught" }
    - { part: Copied letters, on: "20 pairs read by a person", against: "Exact matching finds 10,906", result: "19 of 20 right, 16,392 found" }
    - { part: Alarms, on: "Every week of 2025", against: "Counting all complaints flags 2 weeks", result: "7 weeks flagged, all explained" }
    - { part: Search, on: "400 unseen complaints", against: "Keyword search, 0.36", result: "0.40 of the top five share the issue" }
    - { part: Turning questions into filters, on: "8 questions written afterwards", against: "First version, 88%", result: "100%" }
    - { part: Summaries, on: "21 summaries, scored by an AI judge", against: "First version, 0.93", result: "0.98 for sticking to the source" }
causes:
  - title: The summaries sometimes name the wrong company
    why: Copies of the same letter are kept only once before a summary is written. In three of the four misses, one company was behind 83% to 96% of the surge, and most of those complaints were copied letters. They shrank to a handful, and other companies took their place.
    fix: Give the summary the company counts straight from the database, the same way it already gets the number of complaints.
  - title: Search finds the same issue only two times in five
    why: Customers choose the issue label themselves, so two similar complaints often carry different labels.
    fix: Have a person judge a sample of results, so search is scored on real similarity and not on the label.
  - title: The alarms can't run live yet
    why: A normal week is worked out from the whole year, including weeks that haven't happened yet.
    fix: Compare each week only with the months before it.
  - title: The summary scores may be a little generous
    why: The instructions were improved after reading summaries of these same alarms.
    fix: Score them again on surges they were never tuned on.
---

## The problem

People in the US can complain about their bank to a public regulator. When something breaks, thousands of complaints arrive within days, and many are copies of the same letter. Someone has to work out which team each one belongs to, which ones are likely to end in a payout, and whether a new problem has just started.

## What I built

Five steps, each tested separately:

1. **Finding copied letters.** It groups complaints that share the same wording, even when a few words change. It found 16,392 copies, where exact matching finds 10,906. A person checked 20 of the matches, and 19 were right.
2. **Sorting.** It sends each complaint to one of five teams.
3. **Flagging likely payouts.** The riskiest fifth of complaints contains 57% of all payouts. Using the product type alone finds 34%.
4. **Raising alarms.** It sorts complaints into topics each week and watches for jumps. It raised 17 alarms over the year, and every one traced back to a dated event or a campaign of copied letters. Three of them were invisible in the overall totals.
5. **Explaining.** An AI agent turns a question into search filters, finds the relevant complaints and writes a short summary from them.

## How well it works

The sorting model is small, yet it beats both the keyword rules and a general-purpose AI model on the same complaints. The written summaries score 0.98 out of 1 for sticking to what the complaints actually say.

## Where it falls short

- The summaries name the right company 76% of the time. The goal was 80%.
- Search is the weakest step. On average, two of its top five results share the same issue as the question, which is only slightly better than keyword search.

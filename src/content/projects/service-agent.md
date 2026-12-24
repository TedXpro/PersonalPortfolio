---
title: Repairing a customer service agent
summary: Found out why an AI support agent kept giving up, rewrote its instructions, and proved the fix with repeatable tests.
group: ai
order: 4
when: Autumn 2026
part: I found the faults, rewrote the instructions, and added three of the nine tests.
shared: true
built: [Python, GPT-4.1, Tool calling, Automated tests]
scene: bubble
proof: Test pass rate up from 89% to 96%
links:
  - { label: See the notebook, url: "https://github.com/TedXpro/Introduction-To-Artificial-Intelligence-and-Machine-Learning-/tree/main/AssignmentIV" }
compare:
  title: Checks passed
  note: Nine test conversations, run three times for each version with the same result every time.
  max: 100
  unit: "%"
  rows:
    - { label: Original instructions, value: 89 }
    - { label: My instructions, value: 96, mine: true }
tests:
  note: Each conversation is checked for things a program can see, such as whether the agent searched, cited the right document or greeted the customer. Both versions ran three times, with the same result every time.
  rows:
    - { part: Everyday requests, on: "Seven conversations: roaming, bills, banned topics, asking for a person", against: "Original, 100%", result: "100%" }
    - { part: Two questions at once, on: Cancelling a plan and upgrading a phone, against: "Original, 67%", result: "83%" }
    - { part: A search that fails first, on: A late fee, against: "Original, 50%", result: "100%" }
causes:
  - title: Only single messages were tested
    why: Each test sends one message, so nothing checks what the agent does later in a conversation.
    fix: Replay whole conversations, and check that it greets once and uses a phone number given later.
  - title: It would trust anyone with a phone number
    why: The account lookup returns the details to whoever types the number.
    fix: Ask for proof of identity first, and test that the agent refuses without it.
  - title: It can't hand over to a person
    why: The original told customers it was connecting them, but it was never given a way to do that.
    fix: Give it a real handover, so the promise is true.
---

## The problem

The starting point was a support agent for a fictional phone company, taken from a public prompting guide. It looked fine until you pushed it. Asked about a late fee, it searched once, got an error, and told the customer the information didn't exist. It did.

## What I changed

- **It gave up after one try.** I added a rule to search again after an error, and an example that shows it doing so.
- **It searched with the wrong words.** A short list of topic keywords fixed the failed lookups in the tests.
- **Its instructions argued with each other.** They asked for a professional tone, then ended with an example full of emojis. The agent followed the example. I rebuilt the instructions so each rule lives in one place and the most important one comes last.

## What the tests caught

My first rewrite scored worse than the original, because it had stopped greeting people. The tests found that before anyone else did. That's the main thing I took from this project: "it looks better" isn't evidence.

## Where it falls short

- One check still fails for both versions, because a complete answer to a two-part question runs over the word limit.
- No test checks that the prices in an answer are right. That still needs a person.
- The keyword list depends on the current documents, so the lasting fix belongs in the search code.

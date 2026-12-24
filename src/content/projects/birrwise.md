---
title: BirrWise
summary: Personal finance for people who earn and spend in more than one currency. My own product, from idea to launch.
group: products
order: 1
when: January 2026 to now
part: I'm the founder and only engineer. I designed it, built it and keep it running.
built: [Next.js, TypeScript, PostgreSQL, Supabase, Redis, Tailwind CSS]
proof: My own product, live today
links:
  - { label: Visit BirrWise, url: "https://www.birrwise.com/" }
  - { label: Release notes, url: "https://www.birrwise.com/changelog" }
image:
  src: /img/plinth-birrwise.webp
  alt: The BirrWise home page in a gold frame, standing on a marble plinth in window light
blueprint:
  title: How an expense becomes part of the ledger
  stages:
    - id: entry
      name: Photo, message or typing
      col: 1
      row: 1
      detail: An expense can start as a photo of a receipt, a bank text message or a typed entry. Photos are made smaller on the phone first, which keeps scanning quick and cheap.
    - id: reader
      name: Read the receipt
      col: 2
      row: 1
      detail: It finds the shop, date, VAT and total, in Amharic or Latin script, and can split one receipt across several categories.
      tech: Image recognition with a cap on the cost of each scan
    - id: offline
      name: Show it at once
      col: 2
      row: 2
      detail: The entry appears on screen straight away and is saved in the background. Without a connection it waits in line, and if saving fails it is rolled back.
      tech: React 19 optimistic updates with rollback
    - id: check
      name: Checked database function
      col: 3
      row: 1
      kind: guard
      detail: This is the only way to change a balance. Direct changes are blocked, and every accepted one is logged with the time it happened.
      tech: PostgreSQL functions
    - id: ledger
      name: The ledger
      col: 4
      row: 1
      kind: store
      detail: Each person's records are kept apart by the database itself, so a mistake in the app can't show someone else's money.
      tech: PostgreSQL with row-level security
    - id: rates
      name: Exchange rates
      col: 3
      row: 2
      kind: store
      detail: Rates are kept for 12 hours so the app stays fast. Each entry also keeps the rate from the moment it happened, so old totals don't shift.
      tech: Redis cache, which also limits how often scanning can be called
    - id: views
      name: Totals and forecast
      col: 4
      row: 2
      detail: One balance across every currency, budgets that warn before they run out, and how many months your savings will last.
  flows: [[entry, reader], [entry, offline], [reader, check], [offline, check], [check, ledger], [ledger, views], [rates, views]]
causes:
  - title: There is no published accuracy for receipts yet
    why: The scanner handles two scripts and many receipt layouts, and a few good examples don't prove it works on all of them.
    fix: Collect a fixed set of real receipts with the right answers written down, then score the shop, date, VAT and total separately.
---

## The problem

Most budgeting apps assume you live in one currency. If you're paid in dollars, rent in euros and support family in birr, it's hard to see one true total.

## What I built

- **One ledger** for more than 30 currencies, with everything converted into one balance.
- **Receipt scanning.** Photograph a receipt and it becomes an entry with the shop, date, tax and total.
- **Budgets and forecasts.** It warns you before you overspend, and shows how long your money will last at your current pace.
- **An assistant** that answers questions about your own spending and can log an entry for you.

## What I was careful about

Money software has to be trusted. Balances can't simply be overwritten, and each person's records are kept apart by the database itself, not only by the app on top of it.

## Where it stands

BirrWise is live and has more than 20 active users.

---
title: Hawir
summary: An Expedia-style bus travel platform connecting travellers with intercity and cross-border bus agencies in Ethiopia — with live Google Maps fleet tracking, Chapa payments, and agency revenue dashboards.
group: products
order: 3
when: November 2024 to September 2025
part: I was one of two backend engineers in a team of four.
shared: true
built: [Go, Gin, MongoDB, React, Google Maps API, Chapa Payments, JWT]
proof: Go backend, live maps & Chapa payments
links:
  - { label: See the code, url: "https://github.com/yigebis/Hawir" }
image:
  src: /img/plinth-hawir.webp
  alt: The Hawir agency dashboard in a gold frame, standing on a marble plinth in window light
blueprint:
  title: How a seat is booked and a bus is followed
  stages:
    - id: seat
      name: Choose a seat
      col: 1
      row: 1
      detail: The seat is checked, then marked as taken for a short time, so other travellers see that it's gone while this one fills in their details.
    - id: book
      name: Book it
      col: 2
      row: 1
      kind: store
      detail: The booking is saved as pending, with its own reference and a time limit for paying. The same name can't be booked twice on one trip.
      tech: MongoDB
    - id: pay
      name: Confirm the payment
      col: 3
      row: 1
      kind: guard
      detail: A successful payment confirms the booking. After a failed one the booking stays open under a new reference, so the traveller can try again, and the old reference is kept.
    - id: remind
      name: Send a reminder
      col: 4
      row: 1
      detail: Every 15 minutes, a job looks for confirmed trips in the next 24 hours and sends each traveller one reminder on their phone.
      tech: Scheduled job and Firebase Cloud Messaging
    - id: driver
      name: The driver sets off
      col: 1
      row: 2
      kind: guard
      detail: Only the driver assigned to a trip can start it. From then on, the bus sends its position over a connection that stays open.
      tech: WebSocket
    - id: share
      name: Save and pass on
      col: 2
      row: 2
      detail: Each position is saved with the time it arrived, then sent on at once to everyone who is watching.
    - id: agency
      name: The agency's reports
      col: 4
      row: 2
      detail: Revenue, new customers, the most popular destinations and the busiest days, worked out from the same bookings.
  flows: [[seat, book], [book, pay], [pay, remind], [driver, share], [pay, agency]]
causes:
  - title: Two people could take the same seat
    why: The code checks that a seat is free and marks it as taken in two separate steps. Two requests at the same instant can both pass the check.
    fix: Mark the seat in one database step that only succeeds if it's still free.
  - title: Everyone watching receives every bus
    why: All positions go through one shared channel, which passes each of them to every open connection.
    fix: Give each trip its own channel, so a traveller only receives the bus they're on.
  - title: The backend has no automated tests
    why: The rules for seats and payments are checked by hand, so a later change could break them unnoticed.
    fix: Start with tests for booking, where a mistake costs someone a seat or money.
---

## The idea

Hawir is like Expedia for bus travel in Ethiopia. Instead of visiting a station in person to hunt for tickets, travellers can discover and compare bus trips across agencies travelling between cities and even across borders — then book, pay, and follow their ride live from one place.

## What we built

- **Traveller booking & Chapa payments:** Search intercity and cross-border departures across partner agencies, pick and hold a seat, pay securely with **Chapa payment integration**, manage changes or cancellations, leave reviews, and receive trip reminders.
- **Live fleet tracking on Google Maps:** Integrated live GPS device tracking with **Google Maps**, streaming real-time bus positions onto the map so both passengers and operators can see where each bus is along its route.
- **Travel agency dashboard:** Gives agencies one place to publish trips, monitor active buses live, track their **revenue streams**, ticket sales, and operational reports.

## My part in the backend

Two of us built the Go backend using Gin and MongoDB, split into clean layers so booking, payment, and trip rules stay independent of the database and HTTP handlers. My work covered:

- **Booking & payments:** seat selection, holds, Chapa payment flows, changes, and cancellations.
- **Trips & fleet operations:** creating and editing agency departures, alongside live bus status and location updates.
- **Accounts:** sign-in by phone or email, role-based access, and profile management.
- **Analytics & communication:** reviews, agency revenue/trip reports, and pre-departure reminders.

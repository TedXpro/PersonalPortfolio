---
title: Hawir
summary: Travellers in Ethiopia book a bus seat, pay for it and follow the bus on a map. Travel agencies run their trips and see their revenue in one place.
group: products
order: 3
when: November 2024 to September 2025
part: I was one of two backend engineers in a team of four.
shared: true
built: [Go, Gin, MongoDB, React, Google Maps API, Chapa Payments, JWT]
proof: Go backend, live maps and Chapa payments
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

You shouldn't have to go to the station to get a bus ticket. Hawir brings bus agencies together in one place. Travellers compare trips between cities and across borders, book a seat, pay for it and follow the bus on a map.

## What we built

- **Booking.** Travellers search the agencies' trips, hold a seat and pay through Chapa. They can change or cancel a booking, leave a review and get a reminder before they leave.
- **Live map.** Each bus sends its position while it drives. Travellers and agencies see it move on Google Maps.
- **Agency dashboard.** Agencies publish their trips, follow their buses, and see their ticket sales and revenue.

## My part in the backend

Two of us wrote the backend in Go, with Gin and MongoDB. The code is split into layers, so the rules for booking and payment don't depend on the database or the web framework. My part covered:

- **Booking and payments:** choosing and holding a seat, paying through Chapa, changing and cancelling.
- **Trips:** creating and editing departures, and the status and position of each bus.
- **Accounts:** sign-in by phone or email, what each kind of user may do, and profile changes.
- **Reviews, reports and reminders:** including the agencies' revenue reports and a message before each trip.

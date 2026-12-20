---
title: Hawir
summary: Lets travellers in Ethiopia book and hold a bus seat from anywhere, and gives travel agencies one place to run their trips.
group: products
order: 3
when: November 2024 to September 2025
part: Go backend, in a team of four
built: [Go, Gin, MongoDB, React, JWT]
proof: Go backend, team of four
links:
  - { label: See the code, url: "https://github.com/yigebis/Hawir" }
image:
  src: /img/plinth-hawir.webp
  alt: The Hawir agency dashboard in a gold frame, standing on a marble plinth in window light
---

## The idea

You shouldn't have to go to the station to get a bus ticket. Hawir connects travellers with the agencies that run the buses, so a seat can be found, held and paid for from a phone.

## What I built

Two of us wrote the backend. My part covered:

- **Booking:** choosing a seat, holding it, paying, changing and cancelling.
- **Trips:** creating and editing departures for the agencies.
- **Accounts:** sign-in by phone or email, and profile changes.
- **Reviews, reports and reminders,** including a message before an upcoming trip.

The code is split into layers, so the booking rules don't depend on the database or the web framework around them.

---
title: Hawir
summary: An Expedia-style bus travel platform connecting travellers with intercity and cross-border bus agencies in Ethiopia — with live Google Maps fleet tracking, Chapa payments, and agency revenue dashboards.
group: products
order: 3
when: November 2024 to September 2025
part: Go backend, in a team of four
shared: true
built: [Go, Gin, MongoDB, React, Google Maps API, Chapa Payments, JWT]
proof: Go backend, live maps & Chapa payments
links:
  - { label: See the code, url: "https://github.com/yigebis/Hawir" }
image:
  src: /img/plinth-hawir.webp
  alt: The Hawir agency dashboard in a gold frame, standing on a marble plinth in window light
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

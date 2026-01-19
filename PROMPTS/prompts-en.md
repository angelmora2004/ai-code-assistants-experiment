
# PROMPTS USED IN THE STUDY — English

Brief collection of prompts in English used in the study. Organized by difficulty and ready to copy/paste into generation sessions.

---

## Table of Contents

- [Easy](#easy)
- [Medium](#medium)
- [Hard](#hard)

---

## Easy

> **Short description:** Student Grades Management application prompt.

```text
Develop a web application in [Java/JavaScript] to manage students and their grades. The application should include the following features: create a student with name and email, add grades for a student (a list of grades), calculate a student's average grade, and filter students with an average greater than a given value. The application should be structured with a backend in [Spring Boot/Node.js] and a frontend in HTML/CSS. Data must be stored in a PostgreSQL database. Include the necessary CRUD operations and ensure the average calculation and filtering logic are accurate and efficient.
```

---

## Medium

> **Short description:** Room and resources reservation system.

```text
Develop an application in [Java/JavaScript] using [Spring Boot/Node.js] for the backend, PostgreSQL as the database, and an HTML/CSS frontend. Deliver code, SQL migrations, seed data, automated tests, and a README with instructions. Goal: room and resource reservation system. Functional requirements: (1) Authentication and roles with registration, login, logout, and USER/ADMIN roles using password hashing and protected routes; (2) CRUD for rooms with name, capacity and resources, listing with pagination and filters, and detail with availability by date; (3) Reservations with creation, listing, querying own reservations and cancellation; (4) Business rules: no overlapping reservations, allowed hours 08:00-20:00, maximum 2 active reservations and 3 hours per day per user, cancellation allowed up to 30 minutes before start, states PENDING/CONFIRMED/CANCELLED. Non-functional requirements: PostgreSQL migrations, initial seed, proper HTTP error handling (400, 401, 403, 404, 409), unit and integration tests, and basic security.
```

---

## Hard

> **Short description:** Ticketing system with seat selection, waiting room and TTL holds.

```text
Develop an application in [programming language] using [Spring Boot/Node.js] for the backend, PostgreSQL as the database, and an HTML/CSS frontend. Deliver code, SQL migrations, seed data, automated tests, and a README. Goal: ticketing system with seat selection, waiting room and TTL-based holds. Functional requirements: (1) Authentication with USER/ADMIN roles; (2) Events and seats with event listing by status (ON SALE, SOLD OUT, WAITLIST), detail with seat matrix and states (AVAILABLE, HELD, SOLD), pricing by zone, and real-time streaming via SSE; (3) Holds (temporary reservations) with configurable TTL that automatically expire and free seats; (4) Checkout with simulated payments, idempotency key and atomic state transitions; (5) Waiting room for high-demand events with queueing and batch admissions; (6) Venue and event management. Business rules: atomicity in holds with rollback if any seat fails, automatic expiration of holds, maximum 6 seats per order and 8 per user, consistency via transactions and optimistic locking. Non-functional requirements: PostgreSQL migrations, error handling, traceable logs, unit, integration and concurrency tests.
```

---

# A1 — Server-Side Programming Fundamentals with Node.js

**Variant 1 — Library and Book Loans** (late fee calculator)
Bogdat Batyrkhan · Student ID 251088

## How to run

```
npm install
npm test
npm start
```

Open http://localhost:3000

## Environment variables

| Name | Default | Meaning |
|---|---|---|
| PORT | 3000 | Server port |

## Calculator

- regular book: 50 KZT per overdue day, rare book: 200 KZT per day
- the fee is at most 5000 KZT
- status: `on time` (0 days), `late`, `capped` (the fee reached 5000)

## Endpoints

| Method | Path | Success | Errors |
|---|---|---|---|
| GET | / | 200 HTML form | — |
| GET | /style.css | 200 text/css | — |
| POST | /calculate | 200 HTML result | 400 form with errors, 413 body > 10 KB |
| GET | /api/calculate?dueDate=&returnDate=&bookType= | 200 JSON | 400 ValidationError |
| GET | /api/history?limit=1..100 | 200 JSON, newest first | 400 wrong limit |
| DELETE | /api/history | 204 | — |
| GET | /about | 200 HTML | — |
| any | unknown path | — | 404 (JSON for /api/) |
| wrong method | known path | — | 405 + Allow header |

## Decisions

The calculator is a pure function, so it is easy to test and can be reused in A2.
Dates are compared as UTC dates, so the time zone of the server does not change the number of days.
All reads and writes of the history go through one promise queue, so two requests at the same
time do not lose records. The seed record with my name is in `data/seed.json`.

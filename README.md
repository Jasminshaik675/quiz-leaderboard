# Quiz Leaderboard System

> Internship Assignment — Bajaj Finserv Health / SRM Quiz Task

Polls a validator API 10 times, deduplicates events, aggregates scores, and submits the correct leaderboard — all in vanilla Node.js with **zero dependencies**.

---

## Problem Summary

A quiz validator API streams participant scores across 10 polls. The same score event may appear in multiple polls (simulating real-world duplicate delivery). The task is to:

1. Poll the API 10 times (poll index 0–9), with a **mandatory 5-second delay** between each request
2. **Deduplicate** events using the composite key `roundId + participant`
3. Aggregate scores per participant
4. Sort participants by `totalScore` descending
5. **Submit the leaderboard exactly once**

---

## Project Structure

```
quiz-leaderboard/
├── src/
│   ├── index.js          # Entry point — orchestrates the full flow
│   ├── poller.js         # Polls API 10 times with 5s delay
│   ├── deduplicator.js   # Removes duplicate (roundId+participant) events
│   ├── leaderboard.js    # Aggregates scores, sorts leaderboard
│   ├── submitter.js      # POSTs the leaderboard once
│   ├── logger.js         # Simple console logger utility
│   └── test.js           # Local unit tests (no API calls)
├── package.json
└── README.md
```

---

## Setup & Usage

### Prerequisites

- Node.js v14 or higher
- No npm packages required (uses only Node.js built-ins: `https`, `url`)

### 1. Clone the repository

```bash
git clone https://github.com/your-username/quiz-leaderboard.git
cd quiz-leaderboard
```

### 2. Set your registration number

Open `src/index.js` and update line 4:

```js
const REG_NO = "2024CS101"; // <-- Replace with your actual reg number
```

### 3. Run the program

```bash
node src/index.js
```

The program will:
- Poll `/quiz/messages?regNo=...&poll=0` through `poll=9`
- Wait 5 seconds between each poll
- Print deduplication details
- Print the final leaderboard
- Submit to `/quiz/submit` and print the result

**Total runtime: ~45 seconds** (10 polls × 5s delay)

### 4. Run unit tests (optional)

Tests run locally with no API calls:

```bash
node src/test.js
```

---

## How Deduplication Works

Each event object from the API has a `roundId` and `participant` field. The same `(roundId, participant)` pair appearing in multiple polls is a duplicate delivery — the score must be counted **only once**.

```
Poll 0 → { roundId: "R1", participant: "Alice", score: 10 }  ← kept
Poll 3 → { roundId: "R1", participant: "Alice", score: 10 }  ← DUPLICATE, ignored
```

The deduplicator builds a `Set` of composite keys `"roundId::participant"`. The **first occurrence** wins; all subsequent ones are discarded.

---

## API Reference

**Base URL:** `https://devapigw.vidalhealthtpa.com/srm-quiz-task`

### GET `/quiz/messages`

| Param   | Type   | Description              |
|---------|--------|--------------------------|
| `regNo` | string | Your registration number |
| `poll`  | number | Poll index (0–9)         |

**Response:**
```json
{
  "regNo": "2024CS101",
  "setId": "SET_1",
  "pollIndex": 0,
  "events": [
    { "roundId": "R1", "participant": "Alice", "score": 10 },
    { "roundId": "R1", "participant": "Bob",   "score": 20 }
  ]
}
```

### POST `/quiz/submit`

**Request body:**
```json
{
  "regNo": "2024CS101",
  "leaderboard": [
    { "participant": "Bob",   "totalScore": 120 },
    { "participant": "Alice", "totalScore": 100 }
  ]
}
```

**Response:**
```json
{
  "isCorrect": true,
  "isIdempotent": true,
  "submittedTotal": 220,
  "expectedTotal": 220,
  "message": "Correct!"
}
```

---

## Example Output

```
=== Quiz Leaderboard System ===
Registration Number: 2024CS101

[Step 1] Polling API 10 times...

Poll 1/10 (poll index: 0)
  → GET https://devapigw.vidalhealthtpa.com/srm-quiz-task/quiz/messages?regNo=2024CS101&poll=0
  ← setId: SET_1, pollIndex: 0, events: 4
  ⏳ Waiting 5s before next poll...
...

Total raw events collected: 38

[Step 2] Deduplicating events...
  Duplicate events detected and removed:
    - [R1::Alice] score=10 (from poll 3)
    - [R2::Bob] score=25 (from poll 5)
Unique events after deduplication: 24
Duplicates removed: 14

[Step 3] Building leaderboard...

Leaderboard:
  1. Bob: 120
  2. Alice: 100
  3. Charlie: 80

Combined Total Score: 300

[Step 4] Submitting leaderboard...

=== Submission Result ===
isCorrect    : true
isIdempotent : true
submittedTotal: 300
expectedTotal : 300
message      : Correct!

✅ SUCCESS! Leaderboard submitted correctly.
```

---

## Design Decisions

| Decision | Rationale |
|----------|-----------|
| Zero dependencies | Uses only Node.js `https` built-in — no `npm install` needed |
| First-occurrence deduplication | Consistent with idempotency: the first delivery of an event is canonical |
| Alphabetical tie-breaking | Ensures deterministic leaderboard ordering when scores are equal |
| Continue on poll failure | A single failed poll doesn't abort the entire run; data from other polls is preserved |
| 5s delay enforced | Matches the mandatory API constraint exactly |

---

## License

MIT

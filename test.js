/**
 * Local unit tests — no API calls required.
 * Run with: node src/test.js
 */

const { deduplicateEvents } = require("./deduplicator");
const { buildLeaderboard } = require("./leaderboard");

let passed = 0;
let failed = 0;

function assert(condition, testName) {
  if (condition) {
    console.log(`  ✅ PASS: ${testName}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${testName}`);
    failed++;
  }
}

// ─── Test 1: Deduplication removes exact duplicates ───────────────────────
console.log("\nTest Suite 1: Deduplication");

const rawEvents = [
  { roundId: "R1", participant: "Alice", score: 10, _sourcePoll: 0 },
  { roundId: "R1", participant: "Bob",   score: 20, _sourcePoll: 0 },
  { roundId: "R1", participant: "Alice", score: 10, _sourcePoll: 3 }, // duplicate
  { roundId: "R2", participant: "Alice", score: 15, _sourcePoll: 1 },
  { roundId: "R1", participant: "Bob",   score: 20, _sourcePoll: 5 }, // duplicate
];

const unique = deduplicateEvents(rawEvents);

assert(unique.length === 3, "Removes 2 duplicates from 5 events");
assert(
  unique.every(
    (e, i, arr) =>
      arr.findIndex(
        (x) => x.roundId === e.roundId && x.participant === e.participant
      ) === i
  ),
  "No duplicate (roundId+participant) pairs remain"
);

// ─── Test 2: Leaderboard aggregation ──────────────────────────────────────
console.log("\nTest Suite 2: Leaderboard building");

const leaderboard = buildLeaderboard(unique);

assert(leaderboard.length === 2, "Two participants in leaderboard");

const alice = leaderboard.find((x) => x.participant === "Alice");
const bob   = leaderboard.find((x) => x.participant === "Bob");

assert(alice && alice.totalScore === 25, "Alice total = R1(10) + R2(15) = 25");
assert(bob   && bob.totalScore   === 20, "Bob total = R1(20) = 20");

assert(leaderboard[0].participant === "Alice", "Alice is ranked #1 (highest score)");
assert(leaderboard[1].participant === "Bob",   "Bob is ranked #2");

// ─── Test 3: Total score ───────────────────────────────────────────────────
console.log("\nTest Suite 3: Combined total score");

const total = leaderboard.reduce((s, p) => s + p.totalScore, 0);
assert(total === 45, "Combined total = 25 + 20 = 45");

// ─── Test 4: Tie-breaking (alphabetical) ──────────────────────────────────
console.log("\nTest Suite 4: Tie-breaking");

const tieEvents = [
  { roundId: "R1", participant: "Zara",  score: 50, _sourcePoll: 0 },
  { roundId: "R1", participant: "Aaron", score: 50, _sourcePoll: 0 },
];
const tieLB = buildLeaderboard(deduplicateEvents(tieEvents));
assert(tieLB[0].participant === "Aaron", "Ties broken alphabetically (Aaron before Zara)");

// ─── Summary ──────────────────────────────────────────────────────────────
console.log(`\n══════════════════════════════`);
console.log(`Results: ${passed} passed, ${failed} failed`);
if (failed === 0) {
  console.log("All tests passed ✅");
} else {
  console.log("Some tests failed ❌");
  process.exit(1);
}

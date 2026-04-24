const { pollAllRounds } = require("./poller");
const { deduplicateEvents } = require("./deduplicator");
const { buildLeaderboard } = require("./leaderboard");
const { submitLeaderboard } = require("./submitter");
const logger = require("./logger");
console.log(logger);
const REG_NO = "AP23110010013"; // <-- Replace with your actual registration number

async function main() {
  logger.info("=== Quiz Leaderboard System ===");
  logger.info(`Registration Number: ${REG_NO}`);

  // Step 1: Poll the API 10 times (poll 0–9) with 5-second delays
  logger.info("\n[Step 1] Polling API 10 times...");
  const allEvents = await pollAllRounds(REG_NO);

  logger.info(`\nTotal raw events collected: ${allEvents.length}`);

  // Step 2: Deduplicate events using (roundId + participant) as unique key
  logger.info("\n[Step 2] Deduplicating events...");
  const uniqueEvents = deduplicateEvents(allEvents);

  logger.info(`Unique events after deduplication: ${uniqueEvents.length}`);
  logger.info(`Duplicates removed: ${allEvents.length - uniqueEvents.length}`);

  // Step 3: Build leaderboard sorted by totalScore descending
  logger.info("\n[Step 3] Building leaderboard...");
  const leaderboard = buildLeaderboard(uniqueEvents);

  const totalScore = leaderboard.reduce((sum, p) => sum + p.totalScore, 0);
  logger.info("\nLeaderboard:");
  leaderboard.forEach((entry, i) => {
    logger.info(`  ${i + 1}. ${entry.participant}: ${entry.totalScore}`);
  });
  logger.info(`\nCombined Total Score: ${totalScore}`);

  // Step 4: Submit leaderboard once
  logger.info("\n[Step 4] Submitting leaderboard...");
  const result = await submitLeaderboard(REG_NO, leaderboard);

  logger.info("\n=== Submission Result ===");
  logger.info(`isCorrect    : ${result.isCorrect}`);
  logger.info(`isIdempotent : ${result.isIdempotent}`);
  logger.info(`submittedTotal: ${result.submittedTotal}`);
  logger.info(`expectedTotal : ${result.expectedTotal}`);
  logger.info(`message      : ${result.message}`);

  if (result.isCorrect) {
    console.log("\n✅ SUCCESS! Leaderboard submitted correctly.");
  } else {
    logger.error("\n❌ Submission incorrect. Check deduplication logic.");
  }
}

main().catch((err) => {
  logger.error("Fatal error:", err.message);
  process.exit(1);
});

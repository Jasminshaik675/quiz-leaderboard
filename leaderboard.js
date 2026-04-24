const logger = require("./logger");

/**
 * Aggregates scores per participant and returns a leaderboard
 * sorted by totalScore in descending order.
 *
 * @param {Array} uniqueEvents - Deduplicated events
 * @returns {Array} Leaderboard: [{ participant, totalScore }] sorted desc
 */
function buildLeaderboard(uniqueEvents) {
  const scoreMap = new Map();

  for (const event of uniqueEvents) {
    const { participant, score } = event;
    const current = scoreMap.get(participant) || 0;
    scoreMap.set(participant, current + score);
  }

  const leaderboard = Array.from(scoreMap.entries()).map(
    ([participant, totalScore]) => ({
      participant,
      totalScore,
    })
  );

  // Sort by totalScore descending; ties broken alphabetically
  leaderboard.sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    return a.participant.localeCompare(b.participant);
  });

  return leaderboard;
}

module.exports = { buildLeaderboard };

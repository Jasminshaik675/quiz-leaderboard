const logger = require("./logger");


/**
 * Deduplicates quiz events using the composite key: roundId + participant.
 *
 * In distributed systems, the same event can be delivered multiple times
 * across different polls. This function ensures each (roundId, participant)
 * combination is counted exactly once — using the FIRST occurrence seen.
 *
 * @param {Array} events - Raw events array (may contain duplicates)
 * @returns {Array} Deduplicated events
 */
function deduplicateEvents(events) {
  const seen = new Set();
  const unique = [];
  const duplicates = [];

  for (const event of events) {
    const key = `${event.roundId}::${event.participant}`;

    if (seen.has(key)) {
      duplicates.push({ ...event, _dedupeKey: key });
    } else {
      seen.add(key);
      unique.push(event);
    }
  }

  if (duplicates.length > 0) {
    logger.info(`\n  Duplicate events detected and removed:`);
    duplicates.forEach((d) => {
      logger.info(
        `    - [${d._dedupeKey}] score=${d.score} (from poll ${d._sourcePoll})`
      );
    });
  }

  return unique;
}

module.exports = { deduplicateEvents };

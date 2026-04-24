const logger = require("./logger");
const https = require("https");
//const { logger } = require("./logger");

const BASE_URL = "https://devapigw.vidalhealthtpa.com/srm-quiz-task";
const POLL_COUNT = 10;
const POLL_DELAY_MS = 5000; // 5 seconds mandatory delay

/**
 * Makes a GET request to the quiz messages endpoint.
 * @param {string} regNo - Registration number
 * @param {number} pollIndex - Poll index (0–9)
 * @returns {Promise<Object>} Parsed JSON response
 */
function fetchPoll(regNo, pollIndex) {
  return new Promise((resolve, reject) => {
    const url = `${BASE_URL}/quiz/messages?regNo=${encodeURIComponent(regNo)}&poll=${pollIndex}`;
    // logger.info(`  → GET ${url}`);
    console

    https
      .get(url, (res) => {
        let data = "";

        res.on("data", (chunk) => {
          data += chunk;
        });

        res.on("end", () => {
          if (res.statusCode < 200 || res.statusCode >= 300) {
            return reject(
              new Error(
                `HTTP ${res.statusCode} for poll=${pollIndex}: ${data}`
              )
            );
          }
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(new Error(`JSON parse error for poll=${pollIndex}: ${e.message}`));
          }
        });
      })
      .on("error", (err) => {
        reject(new Error(`Network error for poll=${pollIndex}: ${err.message}`));
      });
  });
}

/**
 * Waits for a given number of milliseconds.
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Polls the API POLL_COUNT times with mandatory delay between each call.
 * Collects all events from all responses.
 * @param {string} regNo - Registration number
 * @returns {Promise<Array>} All events collected (may contain duplicates)
 */
async function pollAllRounds(regNo) {
  const allEvents = [];

  for (let i = 0; i < POLL_COUNT; i++) {
    logger.info(`\nPoll ${i + 1}/${POLL_COUNT} (poll index: ${i})`);

    try {
      const response = await fetchPoll(regNo, i);
      const events = response.events || [];

      logger.info(
        `  ← setId: ${response.setId}, pollIndex: ${response.pollIndex}, events: ${events.length}`
      );

      // Tag each event with its source poll for debugging
      const taggedEvents = events.map((e) => ({
        ...e,
        _sourcePoll: i,
      }));

      allEvents.push(...taggedEvents);
    } catch (err) {
      logger.error(`  ✗ Failed poll ${i}: ${err.message}`);
      // Continue with remaining polls even if one fails
    }

    // Mandatory 5-second delay between polls (skip after last poll)
    if (i < POLL_COUNT - 1) {
      logger.info(`  ⏳ Waiting ${POLL_DELAY_MS / 1000}s before next poll...`);
      await sleep(POLL_DELAY_MS);
    }
  }

  return allEvents;
}

module.exports = { pollAllRounds };

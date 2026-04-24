const logger = require("./logger");
const https = require("https");

const BASE_URL = "https://devapigw.vidalhealthtpa.com/srm-quiz-task";

/**
 * Submits the leaderboard to the validator API exactly once.
 *
 * @param {string} regNo - Registration number
 * @param {Array} leaderboard - [{participant, totalScore}] sorted desc
 * @returns {Promise<Object>} Server response JSON
 */
function submitLeaderboard(regNo, leaderboard) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ regNo, leaderboard });

    const urlObj = new URL(`${BASE_URL}/quiz/submit`);
    const options = {
      hostname: urlObj.hostname,
      path: urlObj.pathname,
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(body),
      },
    };

    const req = https.request(options, (res) => {
      let data = "";

      res.on("data", (chunk) => {
        data += chunk;
      });

      res.on("end", () => {
        if (res.statusCode < 200 || res.statusCode >= 300) {
          return reject(
            new Error(`HTTP ${res.statusCode} on submit: ${data}`)
          );
        }
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error(`JSON parse error on submit: ${e.message}`));
        }
      });
    });

    req.on("error", (err) => {
      reject(new Error(`Network error on submit: ${err.message}`));
    });

    req.write(body);
    req.end();
  });
}

module.exports = { submitLeaderboard };

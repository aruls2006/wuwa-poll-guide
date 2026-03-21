const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const POLL_DB_PATH = path.join(__dirname, '..', 'wuwa-poll.db');

let pollDb = null;
let sqlPromise = null;

async function getPollDb() {
  if (pollDb) return pollDb;

  if (!sqlPromise) {
    sqlPromise = initSqlJs();
  }

  const SQL = await sqlPromise;

  if (fs.existsSync(POLL_DB_PATH)) {
    const buffer = fs.readFileSync(POLL_DB_PATH);
    pollDb = new SQL.Database(buffer);
  } else {
    pollDb = new SQL.Database();
    // Create poll tables in the new database
    pollDb.run(`
      CREATE TABLE IF NOT EXISTS poll_questions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        character_name TEXT NOT NULL,
        question_text TEXT NOT NULL
      )
    `);
    pollDb.run(`
      CREATE TABLE IF NOT EXISTS poll_options (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        poll_id INTEGER NOT NULL,
        option_text TEXT NOT NULL,
        votes INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (poll_id) REFERENCES poll_questions(id)
      )
    `);
  }

  return pollDb;
}

function savePollDb() {
  if (pollDb) {
    const data = pollDb.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(POLL_DB_PATH, buffer);
  }
}

module.exports = { getPollDb, savePollDb };

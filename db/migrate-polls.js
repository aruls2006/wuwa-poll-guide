const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const MAIN_DB_PATH = path.join(__dirname, '..', 'wuwa.db');
const POLL_DB_PATH = path.join(__dirname, '..', 'wuwa-poll.db');

async function migrate() {
  const SQL = await initSqlJs();

  // Open main database
  const mainBuf = fs.readFileSync(MAIN_DB_PATH);
  const mainDb = new SQL.Database(mainBuf);

  // Create new poll database
  const pollDb = new SQL.Database();

  // Create poll tables
  pollDb.run(`
    CREATE TABLE poll_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      character_id INTEGER NOT NULL,
      question_text TEXT NOT NULL
    )
  `);

  pollDb.run(`
    CREATE TABLE poll_options (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      poll_id INTEGER NOT NULL,
      option_text TEXT NOT NULL,
      votes INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (poll_id) REFERENCES poll_questions(id)
    )
  `);

  // Copy poll_questions from main db
  const questions = mainDb.exec("SELECT id, character_id, question_text FROM poll_questions ORDER BY id");
  if (questions.length > 0) {
    const insertQ = pollDb.prepare("INSERT INTO poll_questions (id, character_id, question_text) VALUES (?, ?, ?)");
    questions[0].values.forEach(row => {
      insertQ.run(row);
    });
    insertQ.free();
  }

  // Copy poll_options from main db
  const options = mainDb.exec("SELECT id, poll_id, option_text, votes FROM poll_options ORDER BY id");
  if (options.length > 0) {
    const insertO = pollDb.prepare("INSERT INTO poll_options (id, poll_id, option_text, votes) VALUES (?, ?, ?, ?)");
    options[0].values.forEach(row => {
      insertO.run(row);
    });
    insertO.free();
  }

  // Save poll database to disk
  const pollData = pollDb.export();
  fs.writeFileSync(POLL_DB_PATH, Buffer.from(pollData));

  // Count what was migrated
  const qCount = pollDb.exec("SELECT COUNT(*) FROM poll_questions")[0].values[0][0];
  const oCount = pollDb.exec("SELECT COUNT(*) FROM poll_options")[0].values[0][0];
  const vCount = pollDb.exec("SELECT SUM(votes) FROM poll_options")[0].values[0][0];

  console.log('✅ Migration complete!');
  console.log(`   Poll questions migrated: ${qCount}`);
  console.log(`   Poll options migrated:   ${oCount}`);
  console.log(`   Total votes preserved:   ${vCount}`);
  console.log(`   Saved to: ${POLL_DB_PATH}`);

  pollDb.close();
  mainDb.close();
}

migrate().catch(err => {
  console.error('❌ Migration failed:', err);
  process.exit(1);
});

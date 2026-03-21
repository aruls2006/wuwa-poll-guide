const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const MAIN_DB_PATH = path.join(__dirname, '..', 'wuwa.db');
const POLL_DB_PATH = path.join(__dirname, '..', 'wuwa-poll.db');

async function migrate() {
  const SQL = await initSqlJs();

  // Open main database just to get character names mapped to IDs
  const mainBuf = fs.readFileSync(MAIN_DB_PATH);
  const mainDb = new SQL.Database(mainBuf);
  const charIdToName = {};
  const chars = mainDb.exec("SELECT id, name FROM characters");
  if (chars.length > 0) {
    chars[0].values.forEach(row => {
      charIdToName[row[0]] = row[1];
    });
  }
  mainDb.close();

  // Open poll database
  const pollBuf = fs.readFileSync(POLL_DB_PATH);
  const pollDb = new SQL.Database(pollBuf);

  // 1. Create a temporary table for questions with character_name instead of character_id
  pollDb.run(`
    CREATE TABLE poll_questions_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      character_name TEXT NOT NULL,
      question_text TEXT NOT NULL
    )
  `);

  // 2. Insert data into the new table, replacing character_id with character_name
  const questions = pollDb.exec("SELECT id, character_id, question_text FROM poll_questions ORDER BY id");
  if (questions.length > 0) {
    const insertQ = pollDb.prepare("INSERT INTO poll_questions_new (id, character_name, question_text) VALUES (?, ?, ?)");
    questions[0].values.forEach(row => {
      const id = row[0];
      const charId = row[1];
      const questionText = row[2];
      const charName = charIdToName[charId] || 'Unknown';
      insertQ.run([id, charName, questionText]);
    });
    insertQ.free();
  }

  // 3. Drop old table, rename new table
  pollDb.run("DROP TABLE poll_questions");
  pollDb.run("ALTER TABLE poll_questions_new RENAME TO poll_questions");

  // Save poll database to disk
  const pollData = pollDb.export();
  fs.writeFileSync(POLL_DB_PATH, Buffer.from(pollData));

  // Verify
  const qCount = pollDb.exec("SELECT COUNT(*) FROM poll_questions")[0].values[0][0];
  const sample = pollDb.exec("SELECT id, character_name, question_text FROM poll_questions LIMIT 3");
  
  console.log('✅ Migration to character_name complete!');
  console.log(`   Poll questions migrated: ${qCount}`);
  if (sample.length) {
    console.log('   Sample data:');
    sample[0].values.forEach(row => console.log(`     ${row[0]} | ${row[1]} | ${row[2]}`));
  }

  pollDb.close();
}

migrate().catch(err => {
  console.error('❌ Migration failed:', err);
  process.exit(1);
});

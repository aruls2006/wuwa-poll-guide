require('dotenv').config();
const { Pool } = require('pg');
const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const MAIN_DB_PATH = path.join(__dirname, '..', 'wuwa.db');
const POLL_DB_PATH = path.join(__dirname, '..', 'wuwa-poll.db');

if (!process.env.DATABASE_URL) {
  console.error("❌ ERROR: DATABASE_URL not found in .env");
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function migrateToPg() {
  console.log("🚀 Starting migration to PostgreSQL...");
  
  // 1. Create tables in PostgreSQL
  console.log("📋 Creating tables in PostgreSQL...");
  await pool.query(`
    CREATE TABLE IF NOT EXISTS characters (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      element TEXT NOT NULL,
      weapon TEXT NOT NULL,
      rarity INTEGER NOT NULL DEFAULT 5,
      description TEXT,
      best_echoes TEXT,
      skill_priority TEXT,
      recommended_build TEXT,
      portrait_url TEXT
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS poll_questions (
      id SERIAL PRIMARY KEY,
      character_name TEXT NOT NULL,
      question_text TEXT NOT NULL
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS poll_options (
      id SERIAL PRIMARY KEY,
      poll_id INTEGER NOT NULL REFERENCES poll_questions(id) ON DELETE CASCADE,
      option_text TEXT NOT NULL,
      votes INTEGER NOT NULL DEFAULT 0
    );
  `);
  
  // 2. Clear existing tables (optional, clean slate)
  await pool.query(`TRUNCATE TABLE poll_options, poll_questions, characters RESTART IDENTITY;`);

  const SQL = await initSqlJs();

  // 3. Migrate Characters
  console.log("🚚 Migrating characters...");
  const mainBuf = fs.readFileSync(MAIN_DB_PATH);
  const mainDb = new SQL.Database(mainBuf);
  const chars = mainDb.exec("SELECT id, name, element, weapon, rarity, description, best_echoes, skill_priority, recommended_build, portrait_url FROM characters ORDER BY id ASC");
  
  let charCount = 0;
  if (chars.length > 0) {
    const insertCharQuery = 'INSERT INTO characters (id, name, element, weapon, rarity, description, best_echoes, skill_priority, recommended_build, portrait_url) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id';
    for (const row of chars[0].values) {
      await pool.query(insertCharQuery, row);
      charCount++;
    }
    // Update sequences for SERIAL to continue correctly (since we inserted explicit IDs)
    await pool.query(`SELECT setval('characters_id_seq', (SELECT MAX(id) FROM characters));`);
  }
  mainDb.close();
  
  // 4. Migrate Polls
  console.log("🚚 Migrating polls...");
  if (fs.existsSync(POLL_DB_PATH)) {
    const pollBuf = fs.readFileSync(POLL_DB_PATH);
    const pollDb = new SQL.Database(pollBuf);
    
    // Check if character_name column exists in poll_questions
    let useCharName = true;
    try {
      pollDb.exec("SELECT character_name FROM poll_questions LIMIT 1");
    } catch (e) {
      useCharName = false;
    }

    const qQuery = useCharName 
      ? "SELECT id, character_name, question_text FROM poll_questions ORDER BY id ASC"
      : "SELECT id, character_id as character_name, question_text FROM poll_questions ORDER BY id ASC";
    
    const questions = pollDb.exec(qQuery);
    let qCount = 0;
    if (questions.length > 0) {
      const insertQQuery = 'INSERT INTO poll_questions (id, character_name, question_text) VALUES ($1, $2, $3)';
      for (const row of questions[0].values) {
        // If it was character_id, we should theoretically map to name, but we fallback gracefully
        const mappedName = typeof row[1] === 'number' ? `Character_${row[1]}` : row[1];
        await pool.query(insertQQuery, [row[0], mappedName, row[2]]);
        qCount++;
      }
      await pool.query(`SELECT setval('poll_questions_id_seq', (SELECT MAX(id) FROM poll_questions));`);
    }

    const options = pollDb.exec("SELECT id, poll_id, option_text, votes FROM poll_options ORDER BY id ASC");
    let oCount = 0;
    if (options.length > 0) {
      const insertOQuery = 'INSERT INTO poll_options (id, poll_id, option_text, votes) VALUES ($1, $2, $3, $4)';
      for (const row of options[0].values) {
        await pool.query(insertOQuery, row);
        oCount++;
      }
      await pool.query(`SELECT setval('poll_options_id_seq', (SELECT MAX(id) FROM poll_options));`);
    }

    console.log(`✅ Characters migrated: ${charCount}`);
    console.log(`✅ Poll questions migrated: ${qCount}`);
    console.log(`✅ Poll options migrated: ${oCount}`);
    
    pollDb.close();
  } else {
    console.log("⚠️ wuwa-poll.db not found, skipping poll migration.");
  }

  console.log("🎉 Migration completed successfully!");
  process.exit(0);
}

migrateToPg().catch(err => {
  console.error("❌ Migration failed:", err);
  process.exit(1);
});

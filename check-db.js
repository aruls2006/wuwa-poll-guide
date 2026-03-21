const fs = require('fs');
const initSqlJs = require('sql.js');

(async () => {
  const SQL = await initSqlJs();
  const buf = fs.readFileSync('wuwa.db');
  const db = new SQL.Database(buf);

  // Show all tables
  console.log('========================================');
  console.log('  ALL TABLES IN wuwa.db');
  console.log('========================================');
  const tables = db.exec("SELECT name FROM sqlite_master WHERE type='table'");
  tables[0].values.forEach(v => console.log('  -> ' + v[0]));

  // Show poll_questions
  console.log('\n========================================');
  console.log('  poll_questions (first 5 rows)');
  console.log('========================================');
  const pq = db.exec('SELECT pq.id, pq.character_id, c.name, pq.question_text FROM poll_questions pq JOIN characters c ON c.id = pq.character_id LIMIT 5');
  if (pq.length) {
    console.log('  ' + pq[0].columns.join(' | '));
    console.log('  ' + '-'.repeat(60));
    pq[0].values.forEach(r => console.log('  ' + r.join(' | ')));
  }

  // Show poll_options
  console.log('\n========================================');
  console.log('  poll_options (first 10 rows)');
  console.log('========================================');
  const po = db.exec('SELECT id, poll_id, option_text, votes FROM poll_options LIMIT 10');
  if (po.length) {
    console.log('  ' + po[0].columns.join(' | '));
    console.log('  ' + '-'.repeat(60));
    po[0].values.forEach(r => console.log('  ' + r.join(' | ')));
  }

  // Totals
  console.log('\n========================================');
  console.log('  TOTALS');
  console.log('========================================');
  const totalQ = db.exec('SELECT COUNT(*) FROM poll_questions');
  const totalO = db.exec('SELECT COUNT(*) FROM poll_options');
  const totalV = db.exec('SELECT SUM(votes) FROM poll_options');
  console.log('  Total poll questions: ' + totalQ[0].values[0][0]);
  console.log('  Total poll options:   ' + totalO[0].values[0][0]);
  console.log('  Total votes stored:   ' + totalV[0].values[0][0]);

  db.close();
})();

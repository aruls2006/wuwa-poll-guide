const express = require('express');
const router = express.Router();
const { getDb, saveDb } = require('../db/connection');

// Helper: convert sql.js result to array of objects
function toObjects(result) {
  if (result.length === 0) return [];
  const columns = result[0].columns;
  return result[0].values.map(row => {
    const obj = {};
    columns.forEach((col, i) => obj[col] = row[i]);
    return obj;
  });
}

// GET /api/polls — get ALL polls with character info (admin/results view)
router.get('/', async (req, res) => {
  try {
    const db = await getDb();

    const pollResult = db.exec(`
      SELECT pq.id, pq.question_text, pq.character_id, c.name as character_name, c.element
      FROM poll_questions pq
      JOIN characters c ON c.id = pq.character_id
      ORDER BY c.name ASC, pq.id ASC
    `);
    const polls = toObjects(pollResult);

    const result = polls.map(poll => {
      const optResult = db.exec("SELECT id, option_text, votes FROM poll_options WHERE poll_id = " + poll.id + " ORDER BY votes DESC");
      const options = toObjects(optResult);
      const totalVotes = options.reduce((sum, o) => sum + o.votes, 0);
      return {
        ...poll,
        total_votes: totalVotes,
        options
      };
    });

    // Group by character
    const grouped = {};
    result.forEach(poll => {
      if (!grouped[poll.character_id]) {
        grouped[poll.character_id] = {
          character_id: poll.character_id,
          character_name: poll.character_name,
          element: poll.element,
          polls: []
        };
      }
      grouped[poll.character_id].polls.push(poll);
    });

    res.json({ success: true, data: Object.values(grouped) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/polls/:characterId — get all polls for a character
router.get('/:characterId', async (req, res) => {
  try {
    const db = await getDb();
    const charId = parseInt(req.params.characterId);

    const pollResult = db.exec("SELECT id, question_text FROM poll_questions WHERE character_id = " + charId);
    const polls = toObjects(pollResult);

    const result = polls.map(poll => {
      const optResult = db.exec("SELECT id, option_text, votes FROM poll_options WHERE poll_id = " + poll.id + " ORDER BY id ASC");
      return {
        ...poll,
        options: toObjects(optResult)
      };
    });

    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/polls/vote — cast a vote
router.post('/vote', async (req, res) => {
  try {
    const { optionId } = req.body;

    if (!optionId) {
      return res.status(400).json({ success: false, error: 'optionId is required' });
    }

    const db = await getDb();
    const id = parseInt(optionId);

    // Verify option exists
    const optResult = db.exec("SELECT * FROM poll_options WHERE id = " + id);
    if (optResult.length === 0 || optResult[0].values.length === 0) {
      return res.status(404).json({ success: false, error: 'Poll option not found' });
    }

    const optionRow = {};
    optResult[0].columns.forEach((col, i) => optionRow[col] = optResult[0].values[0][i]);

    // Increment vote
    db.run("UPDATE poll_options SET votes = votes + 1 WHERE id = " + id);

    // Save to disk
    saveDb();

    // Return updated poll data
    const pollId = optionRow.poll_id;
    const updatedOpts = db.exec("SELECT id, option_text, votes FROM poll_options WHERE poll_id = " + pollId + " ORDER BY id ASC");
    const pollInfo = db.exec("SELECT id, question_text FROM poll_questions WHERE id = " + pollId);

    const poll = {};
    pollInfo[0].columns.forEach((col, i) => poll[col] = pollInfo[0].values[0][i]);

    res.json({
      success: true,
      data: {
        ...poll,
        options: toObjects(updatedOpts)
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;

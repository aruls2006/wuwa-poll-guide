const express = require('express');
const router = express.Router();
const { getDb } = require('../db/connection');
const { getPollDb, savePollDb } = require('../db/poll-connection');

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
    const pollDb = await getPollDb();

    const pollResult = pollDb.exec(`
      SELECT id, character_name, question_text
      FROM poll_questions
      ORDER BY character_name ASC, id ASC
    `);
    const polls = toObjects(pollResult);

    const result = polls.map(poll => {
      // Get character info from main db (for the element)
      const charNameEscaped = poll.character_name.replace(/'/g, "''");
      const charResult = db.exec(`SELECT element FROM characters WHERE name = '${charNameEscaped}'`);
      const charElement = charResult.length && charResult[0].values.length ? charResult[0].values[0][0] : '';

      // Get options from poll db
      const optResult = pollDb.exec("SELECT id, option_text, votes FROM poll_options WHERE poll_id = " + poll.id + " ORDER BY votes DESC");
      const options = toObjects(optResult);
      const totalVotes = options.reduce((sum, o) => sum + o.votes, 0);

      return {
        ...poll,
        element: charElement,
        total_votes: totalVotes,
        options
      };
    });

    // Group by character_name
    const grouped = {};
    result.forEach(poll => {
      const cName = poll.character_name;
      if (!grouped[cName]) {
        grouped[cName] = {
          character_name: cName,
          element: poll.element,
          polls: []
        };
      }
      grouped[cName].polls.push(poll);
    });

    res.json({ success: true, data: Object.values(grouped) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/polls/:characterName — get all polls for a character
router.get('/:characterName', async (req, res) => {
  try {
    const pollDb = await getPollDb();
    const charNameEscaped = req.params.characterName.replace(/'/g, "''");

    const pollResult = pollDb.exec(`SELECT id, question_text FROM poll_questions WHERE character_name = '${charNameEscaped}'`);
    const polls = toObjects(pollResult);

    const result = polls.map(poll => {
      const optResult = pollDb.exec("SELECT id, option_text, votes FROM poll_options WHERE poll_id = " + poll.id + " ORDER BY id ASC");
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

    const pollDb = await getPollDb();
    const id = parseInt(optionId);

    // Verify option exists
    const optResult = pollDb.exec("SELECT * FROM poll_options WHERE id = " + id);
    if (optResult.length === 0 || optResult[0].values.length === 0) {
      return res.status(404).json({ success: false, error: 'Poll option not found' });
    }

    const optionRow = {};
    optResult[0].columns.forEach((col, i) => optionRow[col] = optResult[0].values[0][i]);

    // Increment vote
    pollDb.run("UPDATE poll_options SET votes = votes + 1 WHERE id = " + id);

    // Save to disk (wuwa-poll.db)
    savePollDb();

    // Return updated poll data
    const pollId = optionRow.poll_id;
    const updatedOpts = pollDb.exec("SELECT id, option_text, votes FROM poll_options WHERE poll_id = " + pollId + " ORDER BY id ASC");
    const pollInfo = pollDb.exec("SELECT id, question_text FROM poll_questions WHERE id = " + pollId);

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

const express = require('express');
const router = express.Router();
const { pool } = require('../db/pg-connection');

// GET /api/polls — get ALL polls with character info (admin/results view)
router.get('/', async (req, res) => {
  try {
    const pollResult = await pool.query(`
      SELECT id, character_name, question_text
      FROM poll_questions
      ORDER BY character_name ASC, id ASC
    `);
    
    // We get all characters element in one go for efficiency or map one by one
    const charElementsResult = await pool.query("SELECT name, element FROM characters");
    const elementsMap = {};
    charElementsResult.rows.forEach(c => elementsMap[c.name] = c.element);

    const polls = pollResult.rows;

    const result = await Promise.all(polls.map(async poll => {
      const charElement = elementsMap[poll.character_name] || '';

      // Get options from poll db
      const optResult = await pool.query("SELECT id, option_text, votes FROM poll_options WHERE poll_id = $1 ORDER BY votes DESC", [poll.id]);
      const options = optResult.rows;
      const totalVotes = options.reduce((sum, o) => sum + o.votes, 0);

      return {
        ...poll,
        element: charElement,
        total_votes: totalVotes,
        options
      };
    }));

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
    const charName = req.params.characterName;

    const pollResult = await pool.query(`SELECT id, question_text FROM poll_questions WHERE character_name = $1`, [charName]);
    const polls = pollResult.rows;

    const result = await Promise.all(polls.map(async poll => {
      const optResult = await pool.query("SELECT id, option_text, votes FROM poll_options WHERE poll_id = $1 ORDER BY id ASC", [poll.id]);
      return {
        ...poll,
        options: optResult.rows
      };
    }));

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

    const id = parseInt(optionId);

    // Verify option exists
    const optResult = await pool.query("SELECT * FROM poll_options WHERE id = $1", [id]);
    if (optResult.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Poll option not found' });
    }

    const optionRow = optResult.rows[0];

    // Increment vote atomically
    await pool.query("UPDATE poll_options SET votes = votes + 1 WHERE id = $1", [id]);

    // Return updated poll data
    const pollId = optionRow.poll_id;
    const updatedOpts = await pool.query("SELECT id, option_text, votes FROM poll_options WHERE poll_id = $1 ORDER BY id ASC", [pollId]);
    const pollInfo = await pool.query("SELECT id, question_text FROM poll_questions WHERE id = $1", [pollId]);

    const poll = pollInfo.rows[0];

    res.json({
      success: true,
      data: {
        ...poll,
        options: updatedOpts.rows
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;

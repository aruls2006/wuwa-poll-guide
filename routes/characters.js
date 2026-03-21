const express = require('express');
const router = express.Router();
const { pool } = require('../db/pg-connection');

// GET /api/characters — list all characters (summary)
router.get('/', async (req, res) => {
  try {
    const result = await pool.query("SELECT id, name, element, weapon, rarity, portrait_url FROM characters ORDER BY name ASC");
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/characters/:id — full character details
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query("SELECT * FROM characters WHERE id = $1", [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Character not found' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;

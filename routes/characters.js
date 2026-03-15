const express = require('express');
const router = express.Router();
const { getDb } = require('../db/connection');

// GET /api/characters — list all characters (summary)
router.get('/', async (req, res) => {
  try {
    const db = await getDb();
    const result = db.exec("SELECT id, name, element, weapon, rarity, portrait_url FROM characters ORDER BY name ASC");

    if (result.length === 0) {
      return res.json({ success: true, data: [] });
    }

    const columns = result[0].columns;
    const characters = result[0].values.map(row => {
      const obj = {};
      columns.forEach((col, i) => obj[col] = row[i]);
      return obj;
    });

    res.json({ success: true, data: characters });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/characters/:id — full character details
router.get('/:id', async (req, res) => {
  try {
    const db = await getDb();
    const result = db.exec("SELECT * FROM characters WHERE id = " + parseInt(req.params.id));

    if (result.length === 0 || result[0].values.length === 0) {
      return res.status(404).json({ success: false, error: 'Character not found' });
    }

    const columns = result[0].columns;
    const row = result[0].values[0];
    const character = {};
    columns.forEach((col, i) => character[col] = row[i]);

    res.json({ success: true, data: character });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;

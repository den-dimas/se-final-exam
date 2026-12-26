const express = require('express');
const { prepare } = require('../db');
const { HttpError, parseInteger } = require('../validation');

module.exports = (db) => {
  const router = express.Router();
  const history = prepare(db, 'system-history');

  router.get('/systems/:id', (req, res) => {
    const id = parseInteger(req.params.id, { name: 'System' });
    const rows = history.all({ systemId: id });
    if (rows.length === 0) throw new HttpError(404, `System ${id} does not exist.`);
    res.page('systems', { title: `System ${id}`, rows });
  });

  return router;
};

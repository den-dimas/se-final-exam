const express = require('express');
const { prepare } = require('../db');

module.exports = (db) => {
  const router = express.Router();
  const summary = prepare(db, 'summary');

  router.get('/', (req, res) => {
    res.page('home', { title: 'Overview', summary: summary.get() });
  });

  return router;
};

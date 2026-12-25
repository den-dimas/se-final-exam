const express = require('express');
const { prepare } = require('../db');
const { pickById } = require('../validation');

const path = '/regions';
const title = 'Speed by region';
const summary = 'Average peak speed of each region in each list.';

function route(db) {
  const router = express.Router();
  const lists = prepare(db, 'lists');
  const averages = prepare(db, 'region-averages');

  router.get(path, (req, res) => {
    const allLists = lists.all();
    const list = pickById(allLists, req.query.list, { name: 'List' });
    const rows = averages.all({ listId: list?.id ?? null });
    res.page('regions', { title, lists: allLists, list, rows });
  });

  return router;
}

module.exports = { path, title, summary, route };

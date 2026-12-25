const express = require('express');
const { prepare } = require('../db');
const { pickById } = require('../validation');

const path = '/continents';
const title = 'Systems by continent';
const summary = 'Number of systems on each continent in one list.';

function route(db) {
  const router = express.Router();
  const lists = prepare(db, 'lists');
  const counts = prepare(db, 'continent-counts');

  router.get(path, (req, res) => {
    const allLists = lists.all();
    const list = pickById(allLists, req.query.list, { name: 'List', fallback: allLists[0] });
    res.page('continents', { title, lists: allLists, list, rows: counts.all({ listId: list.id }) });
  });

  return router;
}

module.exports = { path, title, summary, route };

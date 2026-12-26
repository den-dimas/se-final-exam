const express = require('express');
const { prepare } = require('../db');
const { pickById } = require('../validation');

const path = '/compare';
const title = 'Compare lists';
const summary = 'New, dropped and moved systems between two lists.';

function route(db) {
  const router = express.Router();
  const lists = prepare(db, 'lists');
  const added = prepare(db, 'compare-new');
  const dropped = prepare(db, 'compare-dropped');
  const moved = prepare(db, 'compare-moved');

  router.get(path, (req, res) => {
    const allLists = lists.all();
    const [latest, previous] = allLists;
    const from = pickById(allLists, req.query.from, { name: 'First list', fallback: previous });
    const to = pickById(allLists, req.query.to, { name: 'Second list', fallback: latest });
    const ids = { fromId: from.id, toId: to.id };
    res.page('compare', {
      title,
      lists: allLists,
      from,
      to,
      added: added.all(ids),
      dropped: dropped.all(ids),
      moved: moved.all(ids),
    });
  });

  return router;
}

module.exports = { path, title, summary, route };

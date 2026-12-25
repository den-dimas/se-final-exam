const express = require('express');
const { prepare } = require('../db');
const { HttpError, parseInteger, pickById } = require('../validation');

const path = '/search';
const title = 'Search by rank';
const summary = 'Systems of one list between two ranks.';
const RANK_LIMITS = { min: 1, max: 500 };
const DEFAULT_RANGE = { min: '1', max: '10' };

function route(db) {
  const router = express.Router();
  const lists = prepare(db, 'lists');
  const search = prepare(db, 'rank-search');

  router.get(path, (req, res) => {
    const allLists = lists.all();
    const list = pickById(allLists, req.query.list, { name: 'List', fallback: allLists[0] });
    const { min: rawMin, max: rawMax } = { ...DEFAULT_RANGE, ...req.query };
    const min = parseInteger(rawMin, { name: 'Lowest rank', ...RANK_LIMITS });
    const max = parseInteger(rawMax, { name: 'Highest rank', ...RANK_LIMITS });
    if (min > max) {
      throw new HttpError(400, `Lowest rank ${min} is after highest rank ${max}. Swap the two numbers.`);
    }
    const rows = search.all({ listId: list.id, min, max });
    res.page('search', { title, lists: allLists, list, min, max, rows });
  });

  return router;
}

module.exports = { path, title, summary, route };

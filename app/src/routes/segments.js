const express = require('express');
const { prepare } = require('../db');
const { pickById } = require('../validation');

const path = '/segments';
const title = 'Cores by segment';
const summary = 'Total cores of each segment for one country and list.';

function route(db) {
  const router = express.Router();
  const lists = prepare(db, 'lists');
  const countries = prepare(db, 'countries');
  const cores = prepare(db, 'segment-cores');

  router.get(path, (req, res) => {
    const allLists = lists.all();
    const allCountries = countries.all();
    const list = pickById(allLists, req.query.list, { name: 'List', fallback: allLists[0] });
    const country = pickById(allCountries, req.query.country, { name: 'Country' });
    const rows = country ? cores.all({ listId: list.id, countryId: country.id }) : [];
    res.page('segments', { title, lists: allLists, countries: allCountries, list, country, rows });
  });

  return router;
}

module.exports = { path, title, summary, route };

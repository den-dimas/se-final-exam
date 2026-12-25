const express = require('express');
const { prepare } = require('../db');
const { pickById } = require('../validation');

const path = '/countries';
const title = 'Countries by continent';
const summary = 'Countries of one continent that appear in the lists.';

function route(db) {
  const router = express.Router();
  const continents = prepare(db, 'continents');
  const countries = prepare(db, 'continent-countries');

  router.get(path, (req, res) => {
    const allContinents = continents.all();
    const continent = pickById(allContinents, req.query.continent, { name: 'Continent' });
    const rows = continent ? countries.all({ continentId: continent.id }) : [];
    res.page('countries', { title, continents: allContinents, continent, rows });
  });

  return router;
}

module.exports = { path, title, summary, route };

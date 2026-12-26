const express = require('express');
const { buildBarChart } = require('../chart');
const { prepare } = require('../db');
const { formatCount, formatPflops, listLabel } = require('../format');
const { pickById } = require('../validation');

const path = '/trends';
const title = 'Country trends';
const summary = 'System count and total speed of one country over time.';
const SHORT_YEAR = -2;

function toChart(rows, key, format) {
  return buildBarChart(
    rows.map((row) => ({
      value: row[key],
      text: format(row[key]),
      tick: `${row.month}/${String(row.year).slice(SHORT_YEAR)}`,
      tooltip: `${listLabel(row)}: ${format(row[key])}`,
    })),
  );
}

function route(db) {
  const router = express.Router();
  const countries = prepare(db, 'countries');
  const trend = prepare(db, 'country-trend');

  router.get(path, (req, res) => {
    const allCountries = countries.all();
    const country = pickById(allCountries, req.query.country, { name: 'Country' });
    const rows = country ? trend.all({ countryId: country.id }) : [];
    const charts = country
      ? [
          { heading: 'Number of systems', ...toChart(rows, 'systems', formatCount) },
          { heading: 'Total Rmax (PFlop/s)', ...toChart(rows, 'rmax_gflops', formatPflops) },
        ]
      : [];
    res.page('trends', { title, countries: allCountries, country, rows, charts });
  });

  return router;
}

module.exports = { path, title, summary, route };

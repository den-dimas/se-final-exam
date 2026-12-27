const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const features = require('./features');
const format = require('./format');
const home = require('./routes/home');
const systems = require('./routes/systems');
const { HttpError } = require('./validation');

const PUBLIC_DIR = path.join(__dirname, '../public');
const HTMX_FILE = require.resolve('htmx.org/dist/htmx.min.js');

const securityHeaders = helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", 'data:'],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
    },
  },
  strictTransportSecurity: false,
});

function addPageRenderer(req, res, next) {
  const isPartial = req.get('HX-Request') === 'true' && !req.get('HX-History-Restore-Request');
  res.locals.currentPath = req.path;
  res.page = (name, data) => {
    res.vary('HX-Request');
    res.render(`${isPartial ? 'results' : 'pages'}/${name}`, data);
  };
  next();
}

function showError(err, req, res, next) {
  if (res.headersSent) return next(err);
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  const message = status >= 500 ? 'Something went wrong on the server.' : err.message;
  res.status(status).page('error', { title: `Error ${status}`, message });
}

/** Builds the web application on top of an open database. */
function createApp(db) {
  const app = express();
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, '../views'));
  Object.assign(app.locals, format, { features });

  app.use(securityHeaders);
  app.use(express.static(PUBLIC_DIR));
  app.get('/htmx.min.js', (req, res) => res.sendFile(HTMX_FILE));
  app.use(addPageRenderer);
  app.use(home(db));
  app.use(systems(db));
  for (const feature of features) app.use(feature.route(db));
  app.use((req) => {
    throw new HttpError(404, `No page at ${req.path}.`);
  });
  app.use(showError);
  return app;
}

module.exports = { createApp };

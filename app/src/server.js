const { createApp } = require('./app');
const { openDb } = require('./db');

const DEFAULT_PORT = 3000;

const port = Number(process.env.PORT || DEFAULT_PORT);
const db = openDb();
const server = createApp(db).listen(port, (err) => {
  if (err) throw err;
  console.log(`Listening on port ${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => db.close());
    server.closeIdleConnections();
  });
}

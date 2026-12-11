require('dotenv').config();

const app = require('./app');
const pool = require('./config/database');

const port = Number(process.env.PORT) || 3000;
const server = app.listen(port, () => {
  console.log(`E-Commerce Store listening on port ${port}`);
});

function shutdown() {
  server.close((error) => {
    if (error) {
      console.error('Unable to close the HTTP server cleanly:', error);
      process.exitCode = 1;
    }
    pool.end().catch((poolError) => {
      console.error('Unable to close the PostgreSQL pool cleanly:', poolError);
      process.exitCode = 1;
    });
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

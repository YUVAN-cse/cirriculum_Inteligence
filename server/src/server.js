const app = require('./app');
const connectDB = require('./config/db');
const { PORT } = require('./config/env');

async function start() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`[server] Listening on http://localhost:${PORT}`);
  });
}

start();
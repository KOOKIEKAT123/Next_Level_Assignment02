import app from "./app";
import { initDb } from "./config/db";
import { env } from "./config/env";

// connects the database, then starts listening
async function start() {
  await initDb();
  app.listen(env.port, () => {
    console.log("server running on port " + env.port);
  });
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});

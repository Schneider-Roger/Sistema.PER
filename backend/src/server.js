import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { pool } from "./config/db.js";

async function start() {
  // testa conexão
  await pool.query("SELECT 1");
  console.log("✅ MySQL conectado");

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`✅ API rodando em http://localhost:${env.port}`);
  });
}

start().catch((err) => {
  console.error("❌ Falha ao iniciar API:", err);
  process.exit(1);
});

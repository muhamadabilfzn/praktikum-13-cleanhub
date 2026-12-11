const fs = require('node:fs'),
  crypto = require('node:crypto');
if (!fs.existsSync('.env')) fs.copyFileSync('.env.example', '.env');
const env = fs.readFileSync('.env', 'utf8');
if (/^JWT_SECRET=\r?$/m.test(env))
  fs.writeFileSync(
    '.env',
    env.replace(
      /^JWT_SECRET=\r?$/m,
      'JWT_SECRET=' + crypto.randomBytes(48).toString('hex'),
    ),
  );
process.loadEnvFile();
const {
  DB_HOST: host,
  DB_PORT: port,
  DB_USERNAME: user,
  DB_PASSWORD: password,
  DB_DATABASE: db,
} = process.env;
if (!/^[a-zA-Z0-9_]+$/.test(db || '')) throw Error('Periksa DB_DATABASE');
async function setup() {
  const c = await require('mysql2/promise').createConnection({
    host,
    port: Number(port),
    user,
    password,
  });
  try {
    await c.query(
      'CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci',
      [db],
    );
    console.log('Database siap:', db);
  } finally {
    await c.end();
  }
}
setup().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});

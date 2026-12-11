process.loadEnvFile();
const assert = require('node:assert/strict');
(async () => {
  const url = process.env.APP_URL + '/api';
  const r = await fetch(url + '/auth/me');
  assert.equal(r.status, 401);
  const q = await fetch(url + '/statistik', {
    headers: { Origin: process.env.FRONTEND_URL },
  });
  assert.equal(q.status, 200);
  assert.equal(
    q.headers.get('access-control-allow-origin'),
    process.env.FRONTEND_URL,
  );
  console.log('API publik, CORS dan proteksi profil lulus');
})();

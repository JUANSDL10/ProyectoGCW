const base = 'http://localhost:3000';
async function post(url, body) {
  const res = await fetch(base + url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const text = await res.text();
  console.log('POST', url, res.status, text);
}
async function get(url) {
  const res = await fetch(base + url);
  const text = await res.text();
  console.log('GET', url, res.status, text);
}
(async () => {
  await post('/scores', { username: 'player1', level: '1-1', time_taken: 42.5, score: 9000 });
  await post('/scores', { username: 'player2', level: '1-2', time_taken: 37.2, score: 12345 });
  await get('/users');
  await get('/scores');
  process.exit(0);
})().catch((e) => { console.error('Seed error:', e); process.exit(1); });

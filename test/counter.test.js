import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, migrate } from '../server/db.js';
import { createApp } from '../server/app.js';

async function listen(app) {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  return { server, url: `http://127.0.0.1:${server.address().port}` };
}

test('every copy of the API reports the same Leads today count (IST day)', async (ctx) => {
  const db = openDb(':memory:');
  migrate(db);
  const insert = db.prepare("INSERT INTO leads (name, email, message, created_at) VALUES ('A', 'a@mail.example', 'Hi', ?)");
  insert.run('2026-03-09T18:29:00.000Z'); // yesterday in IST
  insert.run('2026-03-09T18:31:00.000Z'); // today in IST
  insert.run('2026-03-10T04:00:00.000Z'); // today in IST
  const clock = () => new Date('2026-03-10T05:00:00Z');

  for (const copy of [createApp({ db, clock }), createApp({ db, clock })]) {
    const { server, url } = await listen(copy);
    ctx.after(() => server.close());
    const body = await (await fetch(`${url}/api/stats`)).json();
    assert.equal(body.leadsToday, 2);
  }
});

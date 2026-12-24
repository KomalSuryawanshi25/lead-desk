import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb, migrate } from '../server/db.js';
import { startTestServer } from './helpers.js';

test('a double tap on Send creates one lead and one email', async (ctx) => {
  const t = await startTestServer();
  ctx.after(t.close);
  const body = { name: 'A', email: 'a@mail.example', message: 'Hi', submission_id: 'abc' };
  const send = () => t.request('/api/leads', { method: 'POST', body });

  const [first, second] = await Promise.all([send(), send()]);

  assert.equal(first.body.id, second.body.id);
  assert.equal(t.db.prepare('SELECT COUNT(*) AS n FROM leads').get().n, 1);
  assert.equal(t.db.prepare('SELECT COUNT(*) AS n FROM outbox').get().n, 1);
});

test('the unique index applies to a database that already has duplicates', () => {
  const db = openDb(':memory:');
  const older = mkdtempSync(join(tmpdir(), 'migrations-'));
  for (const f of readdirSync('server/migrations').filter((f) => f < '006')) {
    cpSync(join('server/migrations', f), join(older, f));
  }
  migrate(db, older);
  db.exec(`INSERT INTO leads (name, email, message, submission_id)
           VALUES ('A', 'a@mail.example', 'Hi', 'abc'), ('A', 'a@mail.example', 'Hi', 'abc')`);

  migrate(db);

  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM leads').get().n, 2); // nothing is deleted
  assert.throws(() => db.exec("INSERT INTO leads (name, email, message, submission_id) VALUES ('B', 'b@mail.example', 'Hi', 'abc')"));
});

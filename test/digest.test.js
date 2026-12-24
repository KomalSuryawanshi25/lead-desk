process.env.TZ = 'UTC'; // AWS Lambda's clock
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, migrate } from '../server/db.js';
import { runDigest } from '../server/lib/digest.js';

test('summary covers the whole IST day on a UTC server', async () => {
  const db = openDb(':memory:');
  migrate(db);
  const insert = db.prepare("INSERT INTO leads (name, email, message, created_at) VALUES (?, 'a@mail.example', 'Hi', ?)");
  insert.run('before', '2026-03-09T18:29:59.999Z'); // 9 Mar 23:59 IST
  insert.run('first', '2026-03-09T18:30:00.000Z'); // 10 Mar 00:00 IST
  insert.run('last', '2026-03-10T18:29:59.999Z'); // 10 Mar 23:59 IST
  insert.run('after', '2026-03-10T18:30:00.000Z'); // 11 Mar 00:00 IST

  const result = await runDigest(db, { send: async () => {} }, new Date('2026-03-11T03:30:00Z'));

  assert.deepEqual(result.leads.map((l) => l.name), ['first', 'last']);
});

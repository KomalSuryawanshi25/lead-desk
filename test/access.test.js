import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

test("a sales manager cannot list, open or add notes to the accounts team's leads", async (ctx) => {
  const t = await startTestServer();
  ctx.after(t.close);
  addUser(t.db, { id: 2, role: 'manager', team: 'sales' });
  const insert = t.db.prepare("INSERT INTO leads (id, name, email, message, team) VALUES (?, 'A', 'a@mail.example', 'Hi', ?)");
  insert.run(1, 'sales');
  insert.run(2, 'accounts');

  const list = await t.request('/api/leads', { userId: 2 });
  assert.deepEqual(list.body.map((l) => l.id), [1]);
  assert.equal((await t.request('/api/leads/1', { userId: 2 })).status, 200);
  assert.equal((await t.request('/api/leads/2', { userId: 2 })).status, 404);
  const note = await t.request('/api/leads/2/notes', { method: 'POST', userId: 2, body: { text: 'x' } });
  assert.equal(note.status, 404);
});

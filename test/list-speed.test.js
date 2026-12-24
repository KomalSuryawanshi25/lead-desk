import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

test('listing leads uses the same number of queries for 1 lead or 50', async (ctx) => {
  const t = await startTestServer();
  ctx.after(t.close);
  addUser(t.db, { id: 1, role: 'admin', team: 'sales' });
  const insert = t.db.prepare("INSERT INTO leads (name, email, message, owner_id) VALUES ('A', 'a@mail.example', 'Hi', 1)");

  let queries = 0;
  const prepare = t.db.prepare.bind(t.db);
  t.db.prepare = (sql) => {
    const statement = prepare(sql);
    const counted = (method) => (...args) => {
      queries += 1;
      return statement[method](...args);
    };
    return { all: counted('all'), get: counted('get'), run: counted('run') };
  };
  const countFor = async () => {
    queries = 0;
    const res = await t.request('/api/leads', { userId: 1 });
    return { queries, leads: res.body };
  };

  insert.run();
  const one = await countFor();
  for (let i = 0; i < 49; i++) insert.run();
  const fifty = await countFor();

  assert.equal(fifty.queries, one.queries);
  assert.equal(fifty.leads.length, 50);
  assert.equal(fifty.leads[0].owner_name, 'User 1');
  assert.equal(fifty.leads[0].notes_count, 0);
});

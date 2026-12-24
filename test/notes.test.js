import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb, migrate } from '../server/db.js';

const only = (...files) => {
  const dir = mkdtempSync(join(tmpdir(), 'migrations-'));
  for (const f of files) cpSync(join('server/migrations', f), join(dir, f));
  return dir;
};

test('notes written before migration 003 keep their text', () => {
  const db = openDb(':memory:');
  migrate(db, only('001_init.sql', '002_notes.sql'));
  db.exec(`INSERT INTO users VALUES (1, 'A', 'a@test.example', 'admin', 'sales');
           INSERT INTO leads (id, name, email, message) VALUES (1, 'L', 'l@mail.example', 'Hi');
           INSERT INTO notes (lead_id, author_id, body) VALUES (1, 1, 'Called them');`);
  migrate(db, only('001_init.sql', '002_notes.sql', '003_notes_content.sql')); // production today

  migrate(db);

  assert.equal(db.prepare('SELECT content FROM notes').get().content, 'Called them');
});

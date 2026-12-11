import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

export function sqliteFixture() {
  const filename = join(mkdtempSync(resolve('.tmp-test/sqlite-')), 'fixture.db');
  function execute(sql, args = [], mode = 'query') {
    const result = spawnSync(process.platform === 'win32' ? 'python' : 'python3', ['-X', 'utf8', 'test/sqlite-bridge.py'], {
      input: JSON.stringify({ filename, sql, args, mode }), encoding: 'utf8'
    });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(result.stderr);
    return JSON.parse(result.stdout);
  }
  const DB = { prepare(sql) {
    const statement = (args = []) => ({
      bind(...values) { return statement(values); },
      async run() { return execute(sql, args); },
      async all() { return execute(sql, args); },
      async first(column) { const row = execute(sql, args).results[0] ?? null; return column && row ? row[column] : row; }
    });
    return statement();
  } };
  const migrations = readdirSync('migrations').filter((name) => name.endsWith('.sql')).sort();
  function migrate(names = migrations) { for (const name of names) execute(readFileSync(join('migrations', name), 'utf8'), [], 'script'); }
  return { DB, execute, migrate, migrations };
}

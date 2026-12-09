import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const modules = fileURLToPath(new URL('../src/', import.meta.url))

function run(args, dataDir) {
  return spawnSync(process.execPath, args, {
    cwd: modules, encoding: 'utf8', env: { ...process.env, DATA_DIR: dataDir, DEMO_MODE: 'false', SEED_DEMO: 'false' },
  })
}

test('the previous SQLite schema migrates in place and backups restore to a new directory', async t => {
  const root = await mkdtemp(join(tmpdir(), 'la-beauty-migration-'))
  t.after(() => rm(root, { recursive: true }))
  const originalFile = join(root, 'store.sqlite')
  const old = new DatabaseSync(originalFile)
  old.exec(`
    CREATE TABLE products (
      id INTEGER PRIMARY KEY, sku TEXT NOT NULL UNIQUE COLLATE NOCASE,
      name TEXT NOT NULL, brand TEXT NOT NULL, category TEXT NOT NULL,
      price INTEGER NOT NULL, originalPrice INTEGER NOT NULL, stock INTEGER NOT NULL CHECK(stock >= 0),
      image TEXT NOT NULL, size TEXT NOT NULL, tags TEXT NOT NULL, description TEXT NOT NULL,
      active INTEGER NOT NULL, featured INTEGER NOT NULL, rating REAL NOT NULL
    );
    CREATE TABLE orders (
      id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, requestId TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL, phone TEXT NOT NULL, address TEXT NOT NULL, note TEXT NOT NULL,
      subtotal INTEGER NOT NULL, shipping INTEGER NOT NULL, total INTEGER NOT NULL, createdAt TEXT NOT NULL
    );
    CREATE TABLE order_items (
      orderId INTEGER NOT NULL REFERENCES orders(id), productId INTEGER NOT NULL REFERENCES products(id),
      name TEXT NOT NULL, quantity INTEGER NOT NULL, price INTEGER NOT NULL, PRIMARY KEY (orderId, productId)
    );
    INSERT INTO products VALUES (1, 'OLD-001', 'Product', 'Brand', 'sun', 120000, 0, 4, '/media/uploads/test.webp', '', '', '', 1, 0, 0);
    INSERT INTO orders VALUES (1, 'LA-ABCDEF010101', 'aaaa0000-0000-4000-8000-123456789abc', 'Customer', '0900000000', 'Test address', '', 120000, 25000, 145000, '2026-01-01T00:00:00Z');
    INSERT INTO order_items VALUES (1, 1, 'Product', 1, 120000);
  `)
  old.close()
  for (let restart = 0; restart < 2; restart++) {
    const result = run(['--input-type=module', '-e', "await import('./app.js')"], root)
    assert.equal(result.status, 0, result.stderr)
  }
  await writeFile(join(root, 'uploads', 'test.webp'), 'test image')
  const backupDir = join(root, 'snapshot')
  const backup = run(['database/maintenance.js', 'backup', backupDir], root)
  assert.equal(backup.status, 0, backup.stderr)
  const target = join(root, 'restored')
  const restore = run(['database/maintenance.js', 'restore', backupDir], target)
  assert.equal(restore.status, 0, restore.stderr)
  assert.equal(run(['database/maintenance.js', 'restore', backupDir], target).status, 1)
  assert.equal(await readFile(join(target, 'uploads', 'test.webp'), 'utf8'), 'test image')
  const restored = new DatabaseSync(join(target, 'store.sqlite'), { readOnly: true })
  try {
    assert.equal(restored.prepare('PRAGMA user_version').get().user_version, 5)
    assert.equal(restored.prepare('SELECT COUNT(*) AS count FROM products').get().count, 1)
    assert.equal(restored.prepare('SELECT version FROM products WHERE sku = ?').get('OLD-001').version, 1)
    const oldOrder = restored.prepare('SELECT status, promoCode, discount, total FROM orders WHERE id = 1').get()
    assert.deepEqual({ ...oldOrder }, { status: 'pending', promoCode: null, discount: 0, total: 145000 })
    assert.equal(restored.prepare('SELECT COUNT(*) AS count FROM order_status_events').get().count, 1)
    assert.equal(restored.prepare('SELECT quantity FROM inventory_movements').get().quantity, 4)
    assert.equal(restored.prepare('SELECT note FROM inventory_movements').get().note, '')
    assert.equal(restored.prepare('SELECT quantity FROM order_items').get().quantity, 1)
    assert.deepEqual(restored.prepare('PRAGMA foreign_key_check').all(), [])
  } finally { restored.close() }
})

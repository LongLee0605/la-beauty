import { categories } from '../catalog.js'

function initialSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, image TEXT NOT NULL,
      position INTEGER NOT NULL UNIQUE
    );
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY, sku TEXT NOT NULL UNIQUE COLLATE NOCASE,
      name TEXT NOT NULL, brand TEXT NOT NULL, category TEXT NOT NULL REFERENCES categories(id),
      price INTEGER NOT NULL CHECK(price > 0),
      originalPrice INTEGER NOT NULL CHECK(originalPrice = 0 OR originalPrice > price),
      stock INTEGER NOT NULL CHECK(stock >= 0),
      image TEXT NOT NULL, size TEXT NOT NULL, tags TEXT NOT NULL, description TEXT NOT NULL,
      active INTEGER NOT NULL CHECK(active IN (0, 1)), featured INTEGER NOT NULL CHECK(featured IN (0, 1)),
      rating REAL NOT NULL, version INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, requestId TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL, phone TEXT NOT NULL, address TEXT NOT NULL, note TEXT NOT NULL,
      subtotal INTEGER NOT NULL, shipping INTEGER NOT NULL, total INTEGER NOT NULL, createdAt TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS order_items (
      orderId INTEGER NOT NULL REFERENCES orders(id), productId INTEGER NOT NULL REFERENCES products(id),
      name TEXT NOT NULL, quantity INTEGER NOT NULL CHECK(quantity > 0), price INTEGER NOT NULL CHECK(price > 0),
      PRIMARY KEY (orderId, productId)
    );
  `)
  if (!db.prepare('PRAGMA table_info(products)').all().some(column => column.name === 'version')) {
    db.exec('ALTER TABLE products ADD COLUMN version INTEGER NOT NULL DEFAULT 1')
  }
  const insertCategory = db.prepare('INSERT INTO categories (id, name, image, position) VALUES (?, ?, ?, ?)')
  categories.forEach(({ id, name, image }, position) => insertCategory.run(id, name, image, position))
}

function orderWorkflow(db) {
  db.exec(`
    ALTER TABLE orders ADD COLUMN status TEXT NOT NULL DEFAULT 'pending'
      CHECK(status IN ('pending', 'confirmed', 'shipping', 'completed', 'cancelled'));
    ALTER TABLE orders ADD COLUMN version INTEGER NOT NULL DEFAULT 1;
    CREATE TABLE order_status_events (
      orderId INTEGER NOT NULL REFERENCES orders(id), version INTEGER NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('pending', 'confirmed', 'shipping', 'completed', 'cancelled')),
      createdAt TEXT NOT NULL, PRIMARY KEY (orderId, version)
    );
    INSERT INTO order_status_events SELECT id, version, status, createdAt FROM orders;
    CREATE TABLE inventory_movements (
      id INTEGER PRIMARY KEY, productId INTEGER NOT NULL REFERENCES products(id),
      orderId INTEGER REFERENCES orders(id), quantity INTEGER NOT NULL CHECK(quantity <> 0),
      reason TEXT NOT NULL CHECK(reason IN ('initial', 'adjustment', 'order', 'cancellation')),
      createdAt TEXT NOT NULL
    );
    INSERT INTO inventory_movements (productId, quantity, reason, createdAt)
      SELECT id, stock, 'initial', strftime('%Y-%m-%dT%H:%M:%fZ', 'now') FROM products WHERE stock > 0;
    CREATE INDEX inventory_movements_product_idx ON inventory_movements(productId, id);
    CREATE INDEX products_storefront_idx ON products(active, featured DESC, id);
  `)
}

function adminSessions(db) {
  db.exec(`
    CREATE TABLE admin_sessions (tokenHash TEXT PRIMARY KEY NOT NULL, expiresAt INTEGER NOT NULL);
    CREATE INDEX admin_sessions_expiration_idx ON admin_sessions(expiresAt);
  `)
}

function promotions(db) {
  db.exec(`
    CREATE TABLE promotions (
      code TEXT PRIMARY KEY NOT NULL, type TEXT NOT NULL CHECK(type IN ('fixed', 'percent')),
      amount INTEGER NOT NULL CHECK(amount > 0 AND (type = 'fixed' OR amount <= 100)),
      minSubtotal INTEGER NOT NULL CHECK(minSubtotal >= 0),
      expiresOn TEXT, usageLimit INTEGER CHECK(usageLimit > 0),
      active INTEGER NOT NULL CHECK(active IN (0, 1)), version INTEGER NOT NULL DEFAULT 1
    );
    ALTER TABLE orders ADD COLUMN promoCode TEXT REFERENCES promotions(code);
    ALTER TABLE orders ADD COLUMN discount INTEGER NOT NULL DEFAULT 0 CHECK(discount >= 0 AND discount <= subtotal);
    CREATE INDEX orders_promotion_idx ON orders(promoCode, status) WHERE promoCode IS NOT NULL;
  `)
}

function inventoryNotes(db) {
  db.exec("ALTER TABLE inventory_movements ADD COLUMN note TEXT NOT NULL DEFAULT ''")
}

const migrations = [initialSchema, orderWorkflow, adminSessions, promotions, inventoryNotes]

export function migrate(db, transaction) {
  transaction(() => {
    const current = db.prepare('PRAGMA user_version').get().user_version
    if (current > migrations.length) throw new Error('Phiên bản cơ sở dữ liệu mới hơn ứng dụng.')
    for (let index = current; index < migrations.length; index++) {
      migrations[index](db)
      db.exec('PRAGMA user_version = ' + (index + 1))
    }
  })
}

import { openDatabaseAsync, SQLiteDatabase } from "expo-sqlite";

const DB_NAME = "trade_sphere.db";
let dbPromise: Promise<SQLiteDatabase> | null = null;
let initPromise: Promise<void> | null = null;
let opQueue: Promise<void> = Promise.resolve();

const withDbLock = async <T>(work: () => Promise<T>) => {
  const run = opQueue.then(work, work);
  opQueue = run.then(() => undefined, () => undefined);
  return run;
};

const getDbInternal = async () => {
  if (!dbPromise) {
    dbPromise = openDatabaseAsync(DB_NAME);
  }
  return dbPromise;
};

const initSchema = async (db: SQLiteDatabase) => {
  await db.execAsync("PRAGMA journal_mode = WAL;");
  await db.execAsync("PRAGMA busy_timeout = 5000;");
  await db.execAsync(
    `CREATE TABLE IF NOT EXISTS products (
      sku TEXT PRIMARY KEY,
      id TEXT,
      name TEXT,
      price REAL,
      isSerialize INTEGER,
      isAirtime INTEGER,
      unit_discount REAL,
      uomcd TEXT,
      itemtypecd TEXT,
      loyaltyitemcd TEXT,
      base_price REAL,
      base_price_incltax REAL,
      currencycd TEXT
    );`
  );
  await db.execAsync(`CREATE INDEX IF NOT EXISTS idx_products_name ON products (name);`);
  await db.execAsync(`CREATE INDEX IF NOT EXISTS idx_products_sku ON products (sku);`);

  await db.execAsync(
    `CREATE TABLE IF NOT EXISTS customers (
      customercd TEXT PRIMARY KEY,
      customername TEXT,
      customergrpcd TEXT,
      customergrpname TEXT,
      delivery_address TEXT,
      email TEXT,
      paymenttermcd TEXT,
      activestatus TEXT,
      createdat TEXT,
      updatedat TEXT
    );`
  );
  await db.execAsync(`CREATE INDEX IF NOT EXISTS idx_customers_name ON customers (customername);`);
  await db.execAsync(`CREATE INDEX IF NOT EXISTS idx_customers_cd ON customers (customercd);`);

  await db.execAsync(
    `CREATE TABLE IF NOT EXISTS inventory (
      shopcd TEXT,
      locationcd TEXT,
      itemcd TEXT,
      itemname TEXT,
      onhandqty REAL,
      isserialize INTEGER,
      isairtime INTEGER,
      PRIMARY KEY (shopcd, locationcd, itemcd)
    );`
  );
  try {
    await db.execAsync(`ALTER TABLE inventory ADD COLUMN isserialize INTEGER;`);
  } catch {}
  try {
    await db.execAsync(`ALTER TABLE inventory ADD COLUMN isairtime INTEGER;`);
  } catch {}
  await db.execAsync(
    `CREATE INDEX IF NOT EXISTS idx_inventory_shop_loc_item ON inventory (shopcd, locationcd, itemcd);`
  );

  await db.execAsync(
    `CREATE TABLE IF NOT EXISTS sync_meta (
      key TEXT PRIMARY KEY,
      value TEXT
    );`
  );
};

export const getDb = async () => {
  const db = await getDbInternal();
  if (!initPromise) {
    initPromise = initSchema(db);
  }
  await initPromise;
  return db;
};

export const runQuery = async <T = any>(sql: string, params: any[] = []) => {
  return withDbLock(async () => {
    const db = await getDb();
    const stmt = await db.prepareAsync(sql);
    try {
      const res = await stmt.executeAsync(...params);
      const rows = await res.getAllAsync();
      return rows as T[];
    } finally {
      await stmt.finalizeAsync();
    }
  });
};

export const runExecute = async (sql: string, params: any[] = []) => {
  return withDbLock(async () => {
    const db = await getDb();
    const stmt = await db.prepareAsync(sql);
    try {
      await stmt.executeAsync(...params);
    } finally {
      await stmt.finalizeAsync();
    }
  });
};

export const runTransaction = async (statements: Array<{ sql: string; params?: any[] }>) => {
  return withDbLock(async () => {
    const db = await getDb();
    await db.execAsync("BEGIN;");
    try {
      for (const { sql, params = [] } of statements) {
        const stmt = await db.prepareAsync(sql);
        try {
          await stmt.executeAsync(...params);
        } finally {
          await stmt.finalizeAsync();
        }
      }
      await db.execAsync("COMMIT;");
    } catch (error) {
      await db.execAsync("ROLLBACK;");
      throw error;
    }
  });
};

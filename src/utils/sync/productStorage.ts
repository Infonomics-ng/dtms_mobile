import AsyncStorage from "@react-native-async-storage/async-storage";
import { runQuery, runExecute, runTransaction } from "../../storage/sqlite";

const PRODUCTS_STORAGE_KEY = "products";
const PRODUCTS_META_KEY = "products_metadata";
const PRODUCTS_LAST_SYNC_KEY = "products_last_sync";

export interface LocalProduct {
  id: string;
  name: string;
  price: number;
  sku: string;
  isSerialize: boolean;
  isAirtime: boolean;
  unit_discount?: number;
  uomcd?: string;
  itemtypecd?: string;
  loyaltyitemcd?: string;
  base_price?: number;
  base_price_incltax?: number;
  currencycd?: string;
}

export interface ApiProduct {
  id: number;
  cd: string;
  name: string;
  price: string;
  base_price?: string;
  base_price_incltax?: string;
  isairtime: number;
  isserialize: number;
  isinventoryitem: number;
  activestatus?: number;
  uomcd?: string;
  itemtypecd?: string;
  loyaltyitemcd?: string;
  currencycd?: string;
  [key: string]: any;
}

const transformApiProduct = (apiProduct: ApiProduct): LocalProduct => ({
  id: apiProduct.id.toString(),
  name: apiProduct.name,
  price: parseFloat(apiProduct.price),
  sku: apiProduct.cd,
  isSerialize: apiProduct.isserialize === 1,
  isAirtime: apiProduct.isairtime === 1,
  unit_discount:
    apiProduct.discount !== undefined && apiProduct.discount !== null
      ? parseFloat(String(apiProduct.discount))
      : undefined,
  uomcd: apiProduct.uomcd,
  itemtypecd: apiProduct.itemtypecd,
  loyaltyitemcd: apiProduct.loyaltyitemcd,
  base_price: apiProduct.base_price ? parseFloat(apiProduct.base_price) : undefined,
  base_price_incltax: apiProduct.base_price_incltax ? parseFloat(apiProduct.base_price_incltax) : undefined,
  currencycd: apiProduct.currencycd,
});

const migrateFromAsyncStorage = async () => {
  try {
    const jsonString = await AsyncStorage.getItem(PRODUCTS_STORAGE_KEY);
    if (!jsonString) return;
    const parsed = JSON.parse(jsonString);
    const items = Array.isArray(parsed)
      ? parsed
      : parsed?.data && Array.isArray(parsed.data)
      ? parsed.data
      : [];
    if (items.length === 0) return;

    const statements = items.map((p: LocalProduct) => ({
      sql: `INSERT OR REPLACE INTO products
        (sku,id,name,price,isSerialize,isAirtime,unit_discount,uomcd,itemtypecd,loyaltyitemcd,base_price,base_price_incltax,currencycd)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      params: [
        p.sku,
        p.id,
        p.name,
        p.price,
        p.isSerialize ? 1 : 0,
        p.isAirtime ? 1 : 0,
        p.unit_discount ?? null,
        p.uomcd ?? null,
        p.itemtypecd ?? null,
        p.loyaltyitemcd ?? null,
        p.base_price ?? null,
        p.base_price_incltax ?? null,
        p.currencycd ?? null,
      ],
    }));
    await runTransaction(statements);
    await AsyncStorage.removeItem(PRODUCTS_STORAGE_KEY);
  } catch (error) {
    console.warn("Product migration skipped:", error);
  }
};

export const upsertProducts = async (
  apiProducts: ApiProduct[],
  options?: { serverTime?: string }
): Promise<void> => {
  await migrateFromAsyncStorage();

  const inactiveSkus = new Set<string>();
  const transformed: LocalProduct[] = [];

  apiProducts.forEach((apiProduct) => {
    if (!apiProduct.cd) return;
    if (Number(apiProduct.activestatus) === 0) {
      inactiveSkus.add(apiProduct.cd);
      return;
    }
    transformed.push(transformApiProduct(apiProduct));
  });

  const statements: Array<{ sql: string; params?: any[] }> = [];

  if (inactiveSkus.size > 0) {
    statements.push({
      sql: `DELETE FROM products WHERE sku IN (${Array(inactiveSkus.size).fill("?").join(",")})`,
      params: Array.from(inactiveSkus),
    });
  }

  transformed.forEach((p) => {
    statements.push({
      sql: `INSERT OR REPLACE INTO products
        (sku,id,name,price,isSerialize,isAirtime,unit_discount,uomcd,itemtypecd,loyaltyitemcd,base_price,base_price_incltax,currencycd)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      params: [
        p.sku,
        p.id,
        p.name,
        p.price,
        p.isSerialize ? 1 : 0,
        p.isAirtime ? 1 : 0,
        p.unit_discount ?? null,
        p.uomcd ?? null,
        p.itemtypecd ?? null,
        p.loyaltyitemcd ?? null,
        p.base_price ?? null,
        p.base_price_incltax ?? null,
        p.currencycd ?? null,
      ],
    });
  });

  if (statements.length > 0) {
    await runTransaction(statements);
  }

  const totalRows = await runQuery<{ count: number }>("SELECT COUNT(1) as count FROM products");
  const syncedAt = options?.serverTime || new Date().toISOString();
  const meta = {
    lastSync: syncedAt,
    totalProducts: totalRows?.[0]?.count ?? 0,
    syncedAt,
  };
  await runExecute("INSERT OR REPLACE INTO sync_meta (key, value) VALUES (?, ?)", [
    PRODUCTS_META_KEY,
    JSON.stringify(meta),
  ]);
  await runExecute("INSERT OR REPLACE INTO sync_meta (key, value) VALUES (?, ?)", [
    PRODUCTS_LAST_SYNC_KEY,
    syncedAt,
  ]);
};

export const getLocalProducts = async (): Promise<LocalProduct[]> => {
  await migrateFromAsyncStorage();
  const rows = await runQuery<any>("SELECT * FROM products ORDER BY name");
  return rows.map((r) => ({
    ...r,
    price: Number(r.price || 0),
    isSerialize: Number(r.isSerialize) === 1,
    isAirtime: Number(r.isAirtime) === 1,
    unit_discount: r.unit_discount ?? undefined,
    base_price: r.base_price ?? undefined,
    base_price_incltax: r.base_price_incltax ?? undefined,
  }));
};

export const getLocalProductsPaged = async (
  limit: number,
  offset: number,
  term?: string
): Promise<LocalProduct[]> => {
  await migrateFromAsyncStorage();
  const search = (term || "").trim();
  const where = search ? "WHERE name LIKE ? OR sku LIKE ?" : "";
  const params = search ? [`%${search}%`, `%${search}%`, limit, offset] : [limit, offset];
  const rows = await runQuery<any>(
    `SELECT * FROM products ${where} ORDER BY name LIMIT ? OFFSET ?`,
    params
  );
  return rows.map((r) => ({
    ...r,
    price: Number(r.price || 0),
    isSerialize: Number(r.isSerialize) === 1,
    isAirtime: Number(r.isAirtime) === 1,
    unit_discount: r.unit_discount ?? undefined,
    base_price: r.base_price ?? undefined,
    base_price_incltax: r.base_price_incltax ?? undefined,
  }));
};

export const getProductBySku = async (sku: string): Promise<LocalProduct | null> => {
  const rows = await runQuery<any>("SELECT * FROM products WHERE sku = ? LIMIT 1", [sku]);
  if (!rows[0]) return null;
  const r = rows[0];
  return {
    ...r,
    price: Number(r.price || 0),
    isSerialize: Number(r.isSerialize) === 1,
    isAirtime: Number(r.isAirtime) === 1,
  };
};

export const clearProducts = async (): Promise<void> => {
  await runExecute("DELETE FROM products");
  await runExecute("DELETE FROM sync_meta WHERE key = ?", [PRODUCTS_META_KEY]);
  await runExecute("DELETE FROM sync_meta WHERE key = ?", [PRODUCTS_LAST_SYNC_KEY]);
};

export const getProductsMetadata = async (): Promise<{
  lastSync: string | null;
  totalProducts: number;
  syncedAt: string | null;
}> => {
  const rows = await runQuery<{ value: string }>("SELECT value FROM sync_meta WHERE key = ?", [
    PRODUCTS_META_KEY,
  ]);
  if (!rows[0]) {
    return { lastSync: null, totalProducts: 0, syncedAt: null };
  }
  try {
    return JSON.parse(rows[0].value);
  } catch {
    return { lastSync: null, totalProducts: 0, syncedAt: null };
  }
};

export const getProductsLastSync = async (): Promise<string | null> => {
  const rows = await runQuery<{ value: string }>("SELECT value FROM sync_meta WHERE key = ?", [
    PRODUCTS_LAST_SYNC_KEY,
  ]);
  return rows[0]?.value ?? null;
};

export const setProductsLastSync = async (serverTime: string): Promise<void> => {
  await runExecute("INSERT OR REPLACE INTO sync_meta (key, value) VALUES (?, ?)", [
    PRODUCTS_LAST_SYNC_KEY,
    serverTime,
  ]);
};

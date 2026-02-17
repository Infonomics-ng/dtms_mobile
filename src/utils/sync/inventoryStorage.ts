import AsyncStorage from "@react-native-async-storage/async-storage";
import { runQuery, runExecute, runTransaction } from "../../storage/sqlite";

const INVENTORY_STORAGE_KEY = "inventory";

export interface InventoryRow {
  shopcd: string;
  locationcd: string;
  itemcd: string;
  itemname?: string;
  onhandqty: number;
  isserialize?: number;
  isairtime?: number;
}

const migrateFromAsyncStorage = async () => {
  try {
    const jsonString = await AsyncStorage.getItem(INVENTORY_STORAGE_KEY);
    if (!jsonString) return;
    const parsed = JSON.parse(jsonString);
    const items = Array.isArray(parsed)
      ? parsed
      : parsed?.data && Array.isArray(parsed.data)
      ? parsed.data
      : [];
    if (items.length === 0) return;

    const statements = items.map((r: InventoryRow) => ({
      sql: `INSERT OR REPLACE INTO inventory
        (shopcd,locationcd,itemcd,itemname,onhandqty,isserialize,isairtime)
        VALUES (?,?,?,?,?,?,?)`,
      params: [
        r.shopcd,
        r.locationcd,
        r.itemcd,
        r.itemname || "",
        Number(r.onhandqty || 0),
        Number(r.isserialize || 0),
        Number(r.isairtime || 0),
      ],
    }));
    await runTransaction(statements);
    await AsyncStorage.removeItem(INVENTORY_STORAGE_KEY);
  } catch (error) {
    console.warn("Inventory migration skipped:", error);
  }
};

export const replaceInventory = async (
  rows: InventoryRow[],
  shopcd: string,
  locationcd: string
): Promise<void> => {
  await migrateFromAsyncStorage();

  const statements: Array<{ sql: string; params?: any[] }> = [
    {
      sql: "DELETE FROM inventory WHERE shopcd = ? AND locationcd = ?",
      params: [shopcd, locationcd],
    },
  ];

  rows.forEach((r) => {
    statements.push({
      sql: `INSERT OR REPLACE INTO inventory
        (shopcd,locationcd,itemcd,itemname,onhandqty,isserialize,isairtime)
        VALUES (?,?,?,?,?,?,?)`,
      params: [
        r.shopcd,
        r.locationcd,
        r.itemcd,
        r.itemname || "",
        Number(r.onhandqty || 0),
        Number(r.isserialize || 0),
        Number(r.isairtime || 0),
      ],
    });
  });

  await runTransaction(statements);
};

export const upsertInventoryItem = async (row: InventoryRow): Promise<void> => {
  await migrateFromAsyncStorage();
  await runExecute(
    `INSERT OR REPLACE INTO inventory
      (shopcd,locationcd,itemcd,itemname,onhandqty,isserialize,isairtime)
      VALUES (?,?,?,?,?,?,?)`,
    [
      row.shopcd,
      row.locationcd,
      row.itemcd,
      row.itemname || "",
      Number(row.onhandqty || 0),
      Number(row.isserialize || 0),
      Number(row.isairtime || 0),
    ]
  );
};

export const getLocalInventory = async (
  shopcd: string,
  locationcd: string
): Promise<InventoryRow[]> => {
  await migrateFromAsyncStorage();
  const rows = await runQuery<InventoryRow>(
    "SELECT * FROM inventory WHERE shopcd = ? AND locationcd = ? ORDER BY itemcd",
    [shopcd, locationcd]
  );
  return rows.map((r) => ({
    ...r,
    onhandqty: Number(r.onhandqty || 0),
    isserialize: Number(r.isserialize || 0),
    isairtime: Number(r.isairtime || 0),
  }));
};

export const getLocalInventoryPaged = async (
  shopcd: string,
  locationcd: string,
  limit: number,
  offset: number,
  term?: string
): Promise<InventoryRow[]> => {
  await migrateFromAsyncStorage();
  const search = (term || "").trim();
  const where = search ? "AND (itemcd LIKE ? OR itemname LIKE ?)" : "";
  const params = search
    ? [shopcd, locationcd, `%${search}%`, `%${search}%`, limit, offset]
    : [shopcd, locationcd, limit, offset];
  const rows = await runQuery<InventoryRow>(
    `SELECT * FROM inventory WHERE shopcd = ? AND locationcd = ? ${where} ORDER BY itemcd LIMIT ? OFFSET ?`,
    params
  );
  return rows.map((r) => ({
    ...r,
    onhandqty: Number(r.onhandqty || 0),
    isserialize: Number(r.isserialize || 0),
    isairtime: Number(r.isairtime || 0),
  }));
};

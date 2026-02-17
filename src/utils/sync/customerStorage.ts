import AsyncStorage from "@react-native-async-storage/async-storage";
import { runQuery, runExecute, runTransaction } from "../../storage/sqlite";

const CUSTOMERS_STORAGE_KEY = "customers";
const CUSTOMERS_META_KEY = "customers_metadata";
const CUSTOMERS_LAST_SYNC_KEY = "customers_last_sync";

const getCustomersLastSyncKey = (shopcd?: string) =>
  shopcd ? `${CUSTOMERS_LAST_SYNC_KEY}:${shopcd}` : CUSTOMERS_LAST_SYNC_KEY;


export interface LocalCustomer {
  id: string;
  customercd: string;
  customername: string;
  customergrpcd?: string;
  customergrpname?: string;
  delivery_address?: string;
  postalcode?: string;
  email?: string;
  paymenttermcd?: string | null;
  activestatus?: string | number;
  createdat?: string;
  updatedat?: string;
  customertype?: string;
}

export interface ApiCustomer {
  id: number;
  customercd: string;
  customername: string;
  customergrpcd?: string;
  customergrpname?: string;
  delivery_address?: string;
  postalcode?: string;
  email?: string;
  paymenttermcd?: string | null;
  activestatus?: string | number;
  createdat?: string;
  updatedat?: string;
  customertype?: string;
  [key: string]: any;
}

const transformApiCustomer = (apiCustomer: ApiCustomer): LocalCustomer => ({
  id: apiCustomer.id?.toString?.() ?? String(apiCustomer.id),
  customercd: apiCustomer.customercd,
  customername: apiCustomer.customername,
  customergrpcd: apiCustomer.customergrpcd,
  customergrpname: apiCustomer.customergrpname,
  delivery_address: apiCustomer.delivery_address,
  postalcode: apiCustomer.postalcode,
  email: apiCustomer.email,
  paymenttermcd: apiCustomer.paymenttermcd ?? null,
  activestatus: apiCustomer.activestatus,
  createdat: apiCustomer.createdat,
  updatedat: apiCustomer.updatedat,
  customertype: apiCustomer.customertype,
});

const migrateFromAsyncStorage = async () => {
  try {
    const jsonString = await AsyncStorage.getItem(CUSTOMERS_STORAGE_KEY);
    if (!jsonString) return;
    const parsed = JSON.parse(jsonString);
    const items = Array.isArray(parsed)
      ? parsed
      : parsed?.data && Array.isArray(parsed.data)
      ? parsed.data
      : [];
    if (items.length === 0) return;

    const statements = items.map((c: LocalCustomer) => ({
      sql: `INSERT OR REPLACE INTO customers
        (customercd,customername,customergrpcd,customergrpname,delivery_address,email,paymenttermcd,activestatus,createdat,updatedat)
        VALUES (?,?,?,?,?,?,?,?,?,?)`,
      params: [
        c.customercd,
        c.customername,
        c.customergrpcd ?? null,
        c.customergrpname ?? null,
        c.delivery_address ?? null,
        c.email ?? null,
        c.paymenttermcd ?? null,
        c.activestatus ?? null,
        c.createdat ?? null,
        c.updatedat ?? null,
      ],
    }));
    await runTransaction(statements);
    await AsyncStorage.removeItem(CUSTOMERS_STORAGE_KEY);
  } catch (error) {
    console.warn("Customer migration skipped:", error);
  }
};

export const upsertCustomers = async (
  apiCustomers: ApiCustomer[],
  options?: { serverTime?: string; shopcd?: string }
): Promise<void> => {
  await migrateFromAsyncStorage();

  const inactiveCodes = new Set<string>();
  const transformed: LocalCustomer[] = [];

  apiCustomers.forEach((apiCustomer) => {
    if (!apiCustomer.customercd) return;
    if (Number(apiCustomer.activestatus) === 0 || apiCustomer.activestatus === "0") {
      inactiveCodes.add(apiCustomer.customercd);
      return;
    }
    transformed.push(transformApiCustomer(apiCustomer));
  });

  const statements: Array<{ sql: string; params?: any[] }> = [];

  if (inactiveCodes.size > 0) {
    statements.push({
      sql: `DELETE FROM customers WHERE customercd IN (${Array(inactiveCodes.size)
        .fill("?")
        .join(",")})`,
      params: Array.from(inactiveCodes),
    });
  }

  transformed.forEach((c) => {
    statements.push({
      sql: `INSERT OR REPLACE INTO customers
        (customercd,customername,customergrpcd,customergrpname,delivery_address,email,paymenttermcd,activestatus,createdat,updatedat)
        VALUES (?,?,?,?,?,?,?,?,?,?)`,
      params: [
        c.customercd,
        c.customername,
        c.customergrpcd ?? null,
        c.customergrpname ?? null,
        c.delivery_address ?? null,
        c.email ?? null,
        c.paymenttermcd ?? null,
        c.activestatus ?? null,
        c.createdat ?? null,
        c.updatedat ?? null,
      ],
    });
  });

  if (statements.length > 0) {
    await runTransaction(statements);
  }

  const totalRows = await runQuery<{ count: number }>("SELECT COUNT(1) as count FROM customers");
  const syncedAt = options?.serverTime || new Date().toISOString();
  const meta = {
    lastSync: syncedAt,
    totalCustomers: totalRows?.[0]?.count ?? 0,
    syncedAt,
  };
  await runExecute("INSERT OR REPLACE INTO sync_meta (key, value) VALUES (?, ?)", [
    CUSTOMERS_META_KEY,
    JSON.stringify(meta),
  ]);
  await runExecute("INSERT OR REPLACE INTO sync_meta (key, value) VALUES (?, ?)", [
    getCustomersLastSyncKey(options?.shopcd),
    syncedAt,
  ]);
};

export const replaceCustomers = async (
  apiCustomers: ApiCustomer[],
  options?: { serverTime?: string; shopcd?: string }
): Promise<void> => {
  await migrateFromAsyncStorage();

  const statements: Array<{ sql: string; params?: any[] }> = [
    { sql: "DELETE FROM customers" },
  ];

  apiCustomers.forEach((apiCustomer) => {
    if (!apiCustomer.customercd) return;
    if (Number(apiCustomer.activestatus) === 0 || apiCustomer.activestatus === "0") return;
    const c = transformApiCustomer(apiCustomer);
    statements.push({
      sql: `INSERT OR REPLACE INTO customers
        (customercd,customername,customergrpcd,customergrpname,delivery_address,email,paymenttermcd,activestatus,createdat,updatedat)
        VALUES (?,?,?,?,?,?,?,?,?,?)`,
      params: [
        c.customercd,
        c.customername,
        c.customergrpcd ?? null,
        c.customergrpname ?? null,
        c.delivery_address ?? null,
        c.email ?? null,
        c.paymenttermcd ?? null,
        c.activestatus ?? null,
        c.createdat ?? null,
        c.updatedat ?? null,
      ],
    });
  });

  await runTransaction(statements);

  const totalRows = await runQuery<{ count: number }>("SELECT COUNT(1) as count FROM customers");
  const syncedAt = options?.serverTime || new Date().toISOString();
  const meta = {
    lastSync: syncedAt,
    totalCustomers: totalRows?.[0]?.count ?? 0,
    syncedAt,
  };
  await runExecute("INSERT OR REPLACE INTO sync_meta (key, value) VALUES (?, ?)", [
    CUSTOMERS_META_KEY,
    JSON.stringify(meta),
  ]);
  await runExecute("INSERT OR REPLACE INTO sync_meta (key, value) VALUES (?, ?)", [
    getCustomersLastSyncKey(options?.shopcd),
    syncedAt,
  ]);
};

export const getLocalCustomers = async (): Promise<LocalCustomer[]> => {
  await migrateFromAsyncStorage();
  return runQuery<LocalCustomer>("SELECT * FROM customers ORDER BY customername");
};

export const getLocalCustomersPaged = async (
  limit: number,
  offset: number,
  term?: string
): Promise<LocalCustomer[]> => {
  await migrateFromAsyncStorage();
  const search = (term || "").trim();
  const where = search ? "WHERE customername LIKE ? OR customercd LIKE ?" : "";
  const params = search ? [`%${search}%`, `%${search}%`, limit, offset] : [limit, offset];
  return runQuery<LocalCustomer>(
    `SELECT * FROM customers ${where} ORDER BY customername LIMIT ? OFFSET ?`,
    params
  );
};

export const removeLocalCustomer = async (customercd: string): Promise<void> => {
  await runExecute("DELETE FROM customers WHERE customercd = ?", [customercd]);
  const totalRows = await runQuery<{ count: number }>("SELECT COUNT(1) as count FROM customers");
  const syncedAt = new Date().toISOString();
  const meta = {
    lastSync: syncedAt,
    totalCustomers: totalRows?.[0]?.count ?? 0,
    syncedAt,
  };
  await runExecute("INSERT OR REPLACE INTO sync_meta (key, value) VALUES (?, ?)", [
    CUSTOMERS_META_KEY,
    JSON.stringify(meta),
  ]);
  await runExecute("INSERT OR REPLACE INTO sync_meta (key, value) VALUES (?, ?)", [
    getCustomersLastSyncKey(),
    syncedAt,
  ]);
};

export const getCustomersLastSync = async (shopcd?: string): Promise<string | null> => {
  const rows = await runQuery<{ value: string }>("SELECT value FROM sync_meta WHERE key = ?", [
    getCustomersLastSyncKey(shopcd),
  ]);
  return rows[0]?.value ?? null;
};

export const setCustomersLastSync = async (
  serverTime: string,
  shopcd?: string
): Promise<void> => {
  await runExecute("INSERT OR REPLACE INTO sync_meta (key, value) VALUES (?, ?)", [
    getCustomersLastSyncKey(shopcd),
    serverTime,
  ]);
};

import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { IBudget } from "~/types/budget";
import type { ICategory } from "~/types/category";
import type {
  IExpense,
  IRecurringExpense,
} from "~/types/expense";

// Define the database schema
export interface AppDB extends DBSchema {
  categories: {
    key: string;
    value: ICategory;
    indexes: {};
  };
  budgets: {
    key: string;
    value: IBudget;
    indexes: { monthIndex: string };
  };
  expenses: {
    key: string;
    value: IExpense;
    indexes: { dateIndex: string };
  };
  recurring_expenses: {
    key: string;
    value: IRecurringExpense;
    indexes: { nextDateIndex: string };
  };
}

const DB_NAME = import.meta.env.VITE_APP_DB_NAME;
// v3: recurring_expenses added, v4: expense_reminders removed
const DB_VERSION = Math.max(Number(import.meta.env.VITE_APP_DB_VERSION) || 0, 4);

let db: IDBPDatabase<AppDB> | null = null;

export const getDB = async (): Promise<IDBPDatabase<AppDB>> => {
  if (!db) {
    db = await openDB<AppDB>(DB_NAME, DB_VERSION, {
      upgrade(database) {
        if (!database.objectStoreNames.contains("budgets")) {
          const store = database.createObjectStore("budgets", {
            keyPath: "_id",
            autoIncrement: false,
          });
          store.createIndex("monthIndex", "month", { unique: true });
        }

        if (!database.objectStoreNames.contains("categories")) {
          database.createObjectStore("categories", {
            keyPath: "_id",
            autoIncrement: false,
          });
        }

        if (!database.objectStoreNames.contains("expenses")) {
          const store = database.createObjectStore("expenses", {
            keyPath: "_id",
            autoIncrement: false,
          });
          store.createIndex("dateIndex", "date", { unique: false });
        }

        // Reminders feature was removed in favour of recurring expenses
        if (database.objectStoreNames.contains("expense_reminders" as never)) {
          database.deleteObjectStore("expense_reminders" as never);
        }

        if (!database.objectStoreNames.contains("recurring_expenses")) {
          const store = database.createObjectStore("recurring_expenses", {
            keyPath: "_id",
            autoIncrement: false,
          });
          store.createIndex("nextDateIndex", "nextDate", { unique: false });
        }
      },
    });
  }
  return db;
};

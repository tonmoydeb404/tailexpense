import {
  addDays,
  addMonths,
  addWeeks,
  addYears,
  isAfter,
  startOfDay,
} from "date-fns";
import { nanoid } from "nanoid";
import { getDB } from "..";
import type { RecurringFrequency } from "~/types/expense";
import type { RecurringExpenseCreate, RecurringExpenseUpdate } from "../types";

// Safety cap so a very old start date can't create an unbounded number of rows
const MAX_OCCURRENCES_PER_RUN = 500;

export const getNextOccurrence = (
  date: Date,
  frequency: RecurringFrequency,
  anchor: Date
): Date => {
  switch (frequency) {
    case "DAILY":
      return addDays(date, 1);
    case "WEEKLY":
      return addWeeks(date, 1);
    case "MONTHLY": {
      // compute from the anchor so a 31st start doesn't drift to the 28th forever
      const months =
        (date.getFullYear() - anchor.getFullYear()) * 12 +
        (date.getMonth() - anchor.getMonth()) +
        1;
      return addMonths(anchor, months);
    }
    case "YEARLY":
      return addYears(anchor, date.getFullYear() - anchor.getFullYear() + 1);
  }
};

export const createRecurringExpense = async (item: RecurringExpenseCreate) => {
  const db = await getDB();
  const _id = nanoid();
  await db.add("recurring_expenses", {
    ...item,
    _id,
    nextDate: item.startDate,
    lastAppliedDate: null,
    isActive: true,
    pausedReason: null,
    createdAt: new Date().toISOString(),
  });
  return _id;
};

export const getRecurringExpenses = async () => {
  const db = await getDB();
  const items = await db.getAll("recurring_expenses");
  items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return items;
};

export const updateRecurringExpense = async (
  id: string,
  updates: RecurringExpenseUpdate
) => {
  const db = await getDB();
  const entity = await db.get("recurring_expenses", id);
  if (!entity) return null;
  const updated = { ...entity, ...updates };
  await db.put("recurring_expenses", updated);
  return updated;
};

/** Deletes the rule. Expenses that were already generated are kept. */
export const deleteRecurringExpense = async (id: string) => {
  const db = await getDB();
  await db.delete("recurring_expenses", id);
};

/**
 * Creates an expense for every occurrence of every active rule whose
 * date has arrived, then advances each rule's nextDate.
 * Returns the dates (ISO) of the expenses created.
 */
export const applyDueRecurringExpenses = async (now: Date = new Date()) => {
  const db = await getDB();
  const tx = db.transaction(["recurring_expenses", "expenses"], "readwrite");
  const rules = tx.objectStore("recurring_expenses");
  const expenses = tx.objectStore("expenses");

  const endOfToday = startOfDay(addDays(now, 1)).getTime() - 1;
  const createdDates: string[] = [];

  for (const rule of await rules.getAll()) {
    if (!rule.isActive) continue;

    const anchor = new Date(rule.startDate);
    const end = rule.endDate ? new Date(rule.endDate) : null;
    let next = new Date(rule.nextDate);
    let changed = false;
    let count = 0;

    while (
      next.getTime() <= endOfToday &&
      (!end || !isAfter(startOfDay(next), end)) &&
      count < MAX_OCCURRENCES_PER_RUN
    ) {
      await expenses.add({
        _id: nanoid(),
        title: rule.title,
        amount: rule.amount,
        category: rule.category,
        date: next.toISOString(),
        recurringId: rule._id,
      });
      createdDates.push(next.toISOString());
      rule.lastAppliedDate = next.toISOString();
      next = getNextOccurrence(next, rule.frequency, anchor);
      changed = true;
      count++;
    }

    if (changed) {
      rule.nextDate = next.toISOString();
      if (end && isAfter(startOfDay(next), end)) {
        rule.isActive = false;
        rule.pausedReason = "ENDED";
      }
      await rules.put(rule);
    }
  }

  await tx.done;
  return createdDates;
};

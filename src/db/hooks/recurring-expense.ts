import useSWR, { mutate } from "swr";
import useSWRMutationWithDefault from "~/hooks/use-swr-mutation-with-default";
import { checkBudgetThreshold } from "~/utils/budget-alert";
import {
  applyDueRecurringExpenses,
  createRecurringExpense,
  deleteRecurringExpense,
  getRecurringExpenses,
  updateRecurringExpense,
} from "../services/recurring-expense";
import type { RecurringExpenseCreate, RecurringExpenseUpdate } from "../types";

const KEY = "recurring_expenses";

export const revalidateRecurring = () =>
  mutate((key) => Array.isArray(key) && (key[0] === KEY || key[0] === "expenses"));

/**
 * Runs the scheduler, refreshes every view that shows expenses and
 * checks the budget of each month that received new expenses.
 * Returns the number of expenses created.
 */
export const runRecurringScheduler = async () => {
  const createdDates = await applyDueRecurringExpenses();
  if (createdDates.length === 0) {
    await revalidateRecurring();
    return 0;
  }

  // reports/budgets may also derive from expenses: revalidate everything
  await mutate(() => true);

  // one budget check per affected month (YYYY-MM, local time)
  const months = new Map<string, Date>();
  createdDates.forEach((iso) => {
    const d = new Date(iso);
    months.set(`${d.getFullYear()}-${d.getMonth()}`, d);
  });
  for (const date of months.values()) {
    await checkBudgetThreshold(date);
  }

  return createdDates.length;
};

export const useRecurringExpenses = () => {
  return useSWR([KEY], () => getRecurringExpenses());
};

type AddOptions = { arg: RecurringExpenseCreate };
export const useAddRecurringExpense = () => {
  return useSWRMutationWithDefault(
    `${KEY}/create`,
    async (_, { arg }: AddOptions) => {
      const id = await createRecurringExpense(arg);
      await runRecurringScheduler();
      return id;
    }
  );
};

type EditOptions = { arg: { id: string; updates: RecurringExpenseUpdate } };
export const useEditRecurringExpense = () => {
  return useSWRMutationWithDefault(
    `${KEY}/update`,
    async (_, { arg }: EditOptions) => {
      const res = await updateRecurringExpense(arg.id, arg.updates);
      await runRecurringScheduler();
      return res;
    }
  );
};

type DeleteOptions = { arg: string };
export const useDeleteRecurringExpense = () => {
  return useSWRMutationWithDefault(
    `${KEY}/delete`,
    (_, { arg }: DeleteOptions) => deleteRecurringExpense(arg),
    { onSuccess: () => revalidateRecurring() }
  );
};

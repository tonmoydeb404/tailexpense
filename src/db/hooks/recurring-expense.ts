import useSWR, { mutate } from "swr";
import useSWRMutationWithDefault from "~/hooks/use-swr-mutation-with-default";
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

/** Runs the scheduler and refreshes every view that shows expenses. */
export const runRecurringScheduler = async () => {
  const created = await applyDueRecurringExpenses();
  if (created > 0) {
    // reports/budgets may also derive from expenses: revalidate everything
    await mutate(() => true);
  } else {
    await revalidateRecurring();
  }
  return created;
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

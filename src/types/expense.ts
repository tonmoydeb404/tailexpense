export interface IExpense {
  _id: string;
  title?: string;
  amount: number; // (store in lowest grade)
  category: string | null; // (ref to category collection)
  date: string; // (ISO)
  recurringId?: string | null; // ref to recurring_expenses (auto-generated)
}


export type RecurringFrequency = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";

export interface IRecurringExpense {
  _id: string;
  title?: string;
  amount: number; // (store in lowest grade)
  category: string | null;
  frequency: RecurringFrequency;
  startDate: string; // ISO - first occurrence
  endDate: string | null; // ISO - last allowed occurrence (inclusive)
  nextDate: string; // ISO - next occurrence to be applied
  lastAppliedDate: string | null;
  isActive: boolean;
  // why the rule stopped: MANUAL = user paused, ENDED = passed its end date
  pausedReason?: "MANUAL" | "ENDED" | null;
  createdAt: string;
}

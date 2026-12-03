import type { RecurringFrequency } from "~/types/expense";

export const frequencyOptions: { label: string; value: RecurringFrequency }[] = [
  { label: "Daily", value: "DAILY" },
  { label: "Weekly", value: "WEEKLY" },
  { label: "Monthly", value: "MONTHLY" },
  { label: "Yearly", value: "YEARLY" },
];

export const frequencyLabel = (f: RecurringFrequency) =>
  frequencyOptions.find((o) => o.value === f)?.label ?? f;

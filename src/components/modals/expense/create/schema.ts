import { z } from "zod";

export const Schema = z
  .object({
    title: z.string().default("").optional(),
    amount: z
      .number()
      .int("Amount must be an integer")
      .nonnegative("Amount must be a non-negative value"),
    category: z.string().nullable().default(null),
    date: z.date({ message: "Invalid date format" }),
    isRecurring: z.boolean().default(false),
    frequency: z.enum(["DAILY", "WEEKLY", "MONTHLY", "YEARLY"]).default("MONTHLY"),
    endDate: z.date().nullable().optional(),
  })
  .refine((v) => !v.isRecurring || !v.endDate || v.endDate >= v.date, {
    message: "End date must be on or after the start date",
    path: ["endDate"],
  });

export type SchemaType = z.infer<typeof Schema>;

import { z } from "zod";

export const Schema = z.object({
  name: z.string().nonempty(),
  currency: z.string().nonempty(),
  ageGroup: z.string().nullable().optional(),
});

export type SchemaType = z.infer<typeof Schema>;

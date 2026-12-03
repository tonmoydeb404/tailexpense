import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import {
  RHFDateField,
  RHFNumberField,
  RHFSelectField,
  RHFTextField,
} from "~/components/common/rhf";
import { Button } from "~/components/ui/button";
import { Form } from "~/components/ui/form";
import { ResponsiveModal } from "~/components/ui/responsive-modal";
import { useEditRecurringExpense } from "~/db/hooks/recurring-expense";
import type { IRecurringExpense } from "~/types/expense";
import CategoryField from "../expense/common/category-field";
import { frequencyOptions } from "./frequency";

const Schema = z
  .object({
    title: z.string().default("").optional(),
    amount: z
      .number()
      .int("Amount must be an integer")
      .nonnegative("Amount must be a non-negative value"),
    category: z.string().nullable().default(null),
    frequency: z.enum(["DAILY", "WEEKLY", "MONTHLY", "YEARLY"]),
    nextDate: z.date({ message: "Invalid date format" }),
    endDate: z.date().nullable().optional(),
  })
  .refine((v) => !v.endDate || v.endDate >= v.nextDate, {
    message: "End date must be on or after the next date",
    path: ["endDate"],
  });

type SchemaType = z.infer<typeof Schema>;

type Props = {
  data: IRecurringExpense | null;
  onClose: () => void;
};

export const RecurringUpdateModal = ({ data, onClose }: Props) => {
  const { trigger, isMutating } = useEditRecurringExpense();

  const defaultValues: SchemaType = useMemo(
    () => ({
      title: data?.title || "",
      amount: data ? data.amount / 100 : (undefined as unknown as number),
      category: data?.category || "",
      frequency: data?.frequency || "MONTHLY",
      nextDate: data ? new Date(data.nextDate) : new Date(),
      endDate: data?.endDate ? new Date(data.endDate) : null,
    }),
    [data]
  );

  const formOptions = useForm({ defaultValues, resolver: zodResolver(Schema) });
  const { handleSubmit, reset } = formOptions;

  useEffect(() => {
    reset(defaultValues);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultValues]);

  const onSubmit: SubmitHandler<SchemaType> = async (values) => {
    if (!data) return;
    const nextDate = values.nextDate.toISOString();
    // Re-anchor the schedule when its timing changes so future dates follow the new rhythm
    const endDate = values.endDate ? values.endDate.toISOString() : null;
    // A rule that stopped only because it passed its end date runs again
    // once the end date is extended (or removed). Manual pauses stay paused.
    const reactivate =
      !data.isActive &&
      data.pausedReason === "ENDED" &&
      (!values.endDate || values.endDate >= values.nextDate);
    const rescheduled =
      values.frequency !== data.frequency || nextDate !== data.nextDate;

    await trigger(
      {
        id: data._id,
        updates: {
          title: values.title,
          amount: values.amount * 100,
          category: values.category || null,
          frequency: values.frequency,
          nextDate,
          endDate,
          ...(reactivate ? { isActive: true, pausedReason: null } : {}),
          ...(rescheduled ? { startDate: nextDate } : {}),
        },
      },
      {
        onSuccess: () => {
          toast.success(
            reactivate
              ? "Recurring transaction updated and resumed!"
              : "Recurring transaction updated!"
          );
          onClose();
        },
        onError: () => toast.error("Recurring transaction update failed"),
      }
    );
  };

  return (
    <ResponsiveModal
      title="Update Recurring Transaction"
      description="Changes apply to upcoming transactions only. Ones already added stay as they are."
      contentProps={{ className: "md:max-w-[425px]" }}
      open={!!data}
      onOpenChange={() => onClose()}
      footer={
        <Button type="submit" form="recurring-update-form" disabled={isMutating}>
          Update
        </Button>
      }
    >
      <Form {...formOptions}>
        <form id="recurring-update-form" onSubmit={handleSubmit(onSubmit)}>
          <div className="mb-10 space-y-3">
            <RHFTextField name="title" label="Title" />
            <RHFNumberField name="amount" label="Amount" />
            <CategoryField />
            <RHFSelectField name="frequency" label="Repeat" options={frequencyOptions} />
            <RHFDateField name="nextDate" label="Next Date" />
            <RHFDateField
              name="endDate"
              label="End Date (optional)"
              description="Leave empty to repeat indefinitely."
            />
          </div>
        </form>
      </Form>
    </ResponsiveModal>
  );
};

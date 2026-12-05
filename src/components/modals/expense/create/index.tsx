import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { toast } from "sonner";
import { PriceComparisonBox } from "~/components/price-comparison-box";
import { Button } from "~/components/ui/button";
import { DialogFooter } from "~/components/ui/dialog";
import { Form } from "~/components/ui/form";
import { ResponsiveModal } from "~/components/ui/responsive-modal";
import { useAddExpense } from "~/db/hooks/expense";
import { useAddRecurringExpense } from "~/db/hooks/recurring-expense";
import { checkBudgetThreshold } from "~/utils/budget-alert";
import Fields from "./fields";
import { Schema, type SchemaType } from "./schema";
import { CpiBanner } from "~/components/cpi-banner";



const defaultValues: SchemaType = {
  amount: undefined as unknown as number,
  category: "",
  date: new Date(),
  title: "",
  isRecurring: false,
  frequency: "MONTHLY",
  endDate: null,
};

export const ExpenseCreateModal = () => {
  const [modal, setModal] = useState(false);
  const { trigger: addExpense, isMutating: isAdding } = useAddExpense();
  const { trigger: addRecurring, isMutating: isAddingRecurring } =
    useAddRecurringExpense();
  const isMutating = isAdding || isAddingRecurring;
  const formOptions = useForm({ defaultValues, resolver: zodResolver(Schema) });
  const { handleSubmit, reset, watch } = formOptions;
  const currentAmount = Number(watch("amount")) || 0;
  const currentDate = watch("date");

  const onSubmit: SubmitHandler<SchemaType> = async (values) => {
    const { isRecurring, frequency, endDate, ...expense } = values;
    const newAmountScaled = expense.amount * 100;

    const onError = () => toast.error("Transaction creation failed");

    if (isRecurring) {
      await addRecurring(
        {
          title: expense.title,
          category: expense.category,
          amount: newAmountScaled,
          frequency,
          startDate: expense.date.toISOString(),
          endDate: endDate ? endDate.toISOString() : null,
        },
        {
          onSuccess: async () => {
            // budget check runs in the scheduler for the expenses it adds
            toast.success("Recurring transaction created!");
            reset(defaultValues);
            setModal(false);
          },
          onError,
        }
      );
      return;
    }

    await addExpense(
      {
        ...expense,
        date: expense.date.toISOString(),
        amount: newAmountScaled,
      },
      {
        onSuccess: async () => {
          toast.success("Transaction created!");

          await checkBudgetThreshold(expense.date);

          reset(defaultValues);
          setModal(false);
        },
        onError,
      }
    );
  };

  return (
    <>
      <Button variant="secondary" onClick={() => setModal(true)}>
        Add New
      </Button>
      <ResponsiveModal
        title="New Transaction"
        description="Complete the form to create a new transaction."
        contentProps={{ className: "md:max-w-[425px]" }}
        open={modal}
        onOpenChange={setModal}
      >
        <Form {...formOptions}>
          <form onSubmit={handleSubmit(onSubmit)}>
            <Fields />
            <CpiBanner currentAmount={Number(currentAmount) || 0} targetDate={currentDate} />  
            <DialogFooter>
              <Button type="submit" disabled={isMutating}>
                Create
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </ResponsiveModal>
    </>
  );
};
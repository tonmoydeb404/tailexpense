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
import { getBudgets } from "~/db/services/budget";
import { getExpenses } from "~/db/services/expense";
import Fields from "./fields";
import { Schema, type SchemaType } from "./schema";

const defaultValues: SchemaType = {
  amount: undefined as unknown as number,
  category: "",
  date: new Date(),
  title: "",
};

const getMonthRange = (targetDate: Date) => {
  const start = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1, 0, 0, 0, 0);
  const end = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0, 23, 59, 59, 999);
  return { start: start.toISOString(), end: end.toISOString() };
};

export const ExpenseCreateModal = () => {
  const [modal, setModal] = useState(false);
  const { trigger, isMutating } = useAddExpense();
  const formOptions = useForm({ defaultValues, resolver: zodResolver(Schema) });
  const { handleSubmit, reset, watch } = formOptions;
  const currentAmount = Number(watch("amount")) || 0;

  const onSubmit: SubmitHandler<SchemaType> = async (values) => {
    const newAmountScaled = values.amount * 100;

    await trigger(
      {
        ...values,
        date: values.date.toISOString(),
        amount: newAmountScaled,
      },
      {
        onSuccess: async () => {
          toast.success("Transaction created!");

          // 예산 임계치(80%, 100%) 검사 및 알림
          try {
            const { start, end } = getMonthRange(values.date);
            const [budgets, monthlyExpenses] = await Promise.all([
              getBudgets(start, end),
              getExpenses(start, end),
            ]);

            if (budgets && budgets.length > 0) {
              const totalBudget = budgets.reduce((sum, b) => sum + b.amount, 0);
              const totalSpent = monthlyExpenses.reduce((sum, e) => sum + e.amount, 0);

              if (totalBudget > 0) {
                const usageRate = (totalSpent / totalBudget) * 100;

                if (usageRate >= 100) {
                  const overAmount = ((totalSpent - totalBudget) / 100).toLocaleString();
                  toast.error(
                    `예산 초과 경고! 이번 달 예산을 ${usageRate.toFixed(1)}% 사용했습니다. (초과 금액: ${overAmount})`,
                    { duration: 5000 }
                  );
                } else if (usageRate >= 80) {
                  toast.warning(
                    `예산 주의 알림! 이번 달 예산의 ${usageRate.toFixed(1)}%에 도달했습니다.`,
                    { duration: 4000 }
                  );
                }
              }
            }
          } catch (err) {
            console.error("예산 임계치 확인 중 오류 발생:", err);
          }

          reset(defaultValues);
          setModal(false);
        },
        onError: () => {
          toast.error("Transaction creation failed");
        },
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
            <PriceComparisonBox myAmount={currentAmount} />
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
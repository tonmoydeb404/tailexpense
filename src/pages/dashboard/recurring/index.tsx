import { format } from "date-fns";
import { Pause, Pencil, Play, Repeat, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { frequencyLabel } from "~/components/modals/recurring/frequency";
import { RecurringUpdateModal } from "~/components/modals/recurring/update";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Skeleton } from "~/components/ui/skeleton";
import { useAppContext } from "~/contexts/app";
import { useCategories } from "~/db/hooks/category";
import {
  useDeleteRecurringExpense,
  useEditRecurringExpense,
  useRecurringExpenses,
} from "~/db/hooks/recurring-expense";
import { getNextOccurrence } from "~/db/services/recurring-expense";
import { paths } from "~/router/config";
import type { IRecurringExpense } from "~/types/expense";
import { formatCurrency } from "~/utils/currency";
import Header from "../common/header";

const fmt = (iso: string | null) => (iso ? format(iso, "dd MMM yyyy") : "—");

const DashboardRecurringPage = () => {
  const { currency } = useAppContext();
  const { data, isLoading } = useRecurringExpenses();
  const { data: categories } = useCategories();
  const { trigger: edit, isMutating: isEditing } = useEditRecurringExpense();
  const { trigger: remove, isMutating: isDeleting } =
    useDeleteRecurringExpense();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editItem, setEditItem] = useState<IRecurringExpense | null>(null);

  const categoryName = (id: string | null) =>
    categories?.find((c) => c._id === id)?.name ?? "Uncategorized";

  const toggle = (item: IRecurringExpense) => {
    const resume = !item.isActive;
    if (resume && item.endDate && new Date(item.nextDate) > new Date(item.endDate)) {
      toast.error("This schedule has already ended");
      return;
    }
    // On resume, skip occurrences missed while paused instead of backfilling them
    let nextDate = item.nextDate;
    if (resume) {
      const anchor = new Date(item.startDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      let next = new Date(item.nextDate);
      while (next < today) next = getNextOccurrence(next, item.frequency, anchor);
      if (item.endDate && next > new Date(item.endDate)) {
        toast.error("This schedule has already ended");
        return;
      }
      nextDate = next.toISOString();
    }
    edit(
      {
        id: item._id,
        updates: {
          isActive: resume,
          nextDate,
          pausedReason: resume ? null : "MANUAL",
        },
      },
      {
        onSuccess: () =>
          toast.success(resume ? "Schedule resumed" : "Schedule paused"),
        onError: () => toast.error("Failed to update schedule"),
      }
    );
  };

  const onConfirmDelete = () => {
    if (!deleteId) return;
    remove(deleteId, {
      onSuccess: () => {
        toast.success("Recurring transaction deleted");
        setDeleteId(null);
      },
      onError: () => toast.error("Failed to delete"),
    });
  };

  return (
    <>
      <title>Recurring - TailExpenese</title>
      <Header
        title="Recurring"
        links={[
          { title: "Home", href: paths.dashboard.root },
          { title: "Recurring", href: paths.dashboard.recurring },
        ]}
      />

      <p className="text-sm text-muted-foreground mb-4">
        Recurring transactions are added to your expenses automatically when
        they come due. Create one from Expenses → Add New → “Repeat this
        expense”.
      </p>

      {isLoading && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-36" />
          ))}
        </div>
      )}

      {!isLoading && !data?.length && (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-10 text-muted-foreground">
            <Repeat />
            No recurring transactions yet.
          </CardContent>
        </Card>
      )}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {data?.map((item) => (
          <Card key={item._id} className={item.isActive ? "" : "opacity-60"}>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium truncate">
                    {item.title || "Untitled"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {categoryName(item.category)}
                  </p>
                </div>
                <p className="font-semibold whitespace-nowrap">
                  {formatCurrency(item.amount / 100, currency)}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">{frequencyLabel(item.frequency)}</Badge>
                <Badge variant={item.isActive ? "default" : "outline"}>
                  {item.isActive
                    ? "Active"
                    : item.pausedReason === "ENDED"
                      ? "Ended"
                      : "Paused"}
                </Badge>
              </div>

              <dl className="grid grid-cols-2 gap-1 text-xs">
                <dt className="text-muted-foreground">Next</dt>
                <dd>{item.isActive ? fmt(item.nextDate) : "—"}</dd>
                <dt className="text-muted-foreground">Last applied</dt>
                <dd>{fmt(item.lastAppliedDate)}</dd>
                <dt className="text-muted-foreground">Period</dt>
                <dd>
                  {fmt(item.startDate)} ~ {item.endDate ? fmt(item.endDate) : "∞"}
                </dd>
              </dl>

              <div className="flex justify-end gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEditItem(item)}
                >
                  <Pencil />
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isEditing}
                  onClick={() => toggle(item)}
                >
                  {item.isActive ? <Pause /> : <Play />}
                  {item.isActive ? "Pause" : "Resume"}
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => setDeleteId(item._id)}
                >
                  <Trash2 />
                  Delete
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <RecurringUpdateModal data={editItem} onClose={() => setEditItem(null)} />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this schedule?</AlertDialogTitle>
            <AlertDialogDescription>
              No more transactions will be added from it. Transactions already
              added stay in your expenses.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={isDeleting} onClick={onConfirmDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default DashboardRecurringPage;

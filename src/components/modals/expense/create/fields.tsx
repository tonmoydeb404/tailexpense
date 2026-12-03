import { useFormContext } from "react-hook-form";
import {
  RHFCheckboxField,
  RHFDateField,
  RHFNumberField,
  RHFSelectField,
  RHFTextField,
} from "~/components/common/rhf";
import { frequencyOptions } from "~/components/modals/recurring/frequency";
import CategoryField from "../common/category-field";

type Props = {};

const Fields = (_props: Props) => {
  const { watch } = useFormContext();
  const isRecurring = watch("isRecurring");

  return (
    <div className="mb-10 space-y-3">
      <RHFTextField name="title" label="Title" />
      <RHFNumberField name="amount" label="Amount" />
      <CategoryField />
      <RHFDateField
        name="date"
        label={isRecurring ? "Start Date" : "Date"}
      />
      <RHFCheckboxField
        name="isRecurring"
        label="Repeat this expense"
        description="Automatically add this transaction on a schedule."
      />
      {isRecurring && (
        <div className="space-y-3 rounded-md border p-3">
          <RHFSelectField
            name="frequency"
            label="Repeat"
            options={frequencyOptions}
          />
          <RHFDateField
            name="endDate"
            label="End Date (optional)"
            description="Leave empty to repeat indefinitely."
          />
        </div>
      )}
    </div>
  );
};

export default Fields;

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "~/components/ui/card";
import { Form } from "~/components/ui/form";
import { ageGroupLabel } from "~/api/kosis-household-api";
import { useAppContext } from "~/contexts/app";
import Fields from "./fields";
import { Schema, type SchemaType } from "./schema";

type Props = {};

const PersonalInfoSection = (_props: Props) => {
  const { currency, name, ageGroup, saveData } = useAppContext();

  const defaultValues = useMemo<SchemaType>(
    () => ({
      name: name || "",
      currency: currency || "",
      // 선택지에 없는 값(예: 이전 버전 값)은 미선택으로 표시
      ageGroup: ageGroupLabel(ageGroup) ? ageGroup : null,
    }),
    [name, currency, ageGroup]
  );
  const formOptions = useForm({ defaultValues, resolver: zodResolver(Schema) });
  const { handleSubmit, reset, formState } = formOptions;

  const onSubmit: SubmitHandler<SchemaType> = (values) => {
    saveData({ ...values, ageGroup: values.ageGroup || null });
    toast.success("Personal info updated");
  };

  const onReset = () => {
    reset(defaultValues);
  };

  useEffect(() => {
    reset(defaultValues);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultValues]);
  return (
    <Card className="max-w-xl w-full mb-10 shadow-none">
      <CardHeader>
        <CardDescription>Personal Info</CardDescription>
      </CardHeader>
      <Form {...formOptions}>
        <form onSubmit={handleSubmit(onSubmit)} onReset={onReset}>
          <CardContent>
            <Fields />
          </CardContent>
          <CardFooter className="gap-2 flex-wrap">
            <Button size={"sm"} type="submit">
              Update Details
            </Button>
            <Button
              size={"sm"}
              variant={"outline"}
              type="reset"
              disabled={!formState.isDirty}
            >
              Cancel Changes
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
};

export default PersonalInfoSection;

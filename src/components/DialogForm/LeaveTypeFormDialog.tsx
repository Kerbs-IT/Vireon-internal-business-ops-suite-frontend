import { useEffect, useState, type ReactElement } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import axios from "axios";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTrigger,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/errors";

export interface LeaveTypeRow {
  id: number;
  name: string;
  max_days_per_year: number | null;
  min_gap_days: number;
}

interface LeaveTypeFormDialogProps {
  trigger: ReactElement;
  leaveType?: LeaveTypeRow;
  onSuccess?: () => void;
}

// Inputs are kept as strings so an empty allowance can mean "unlimited".
const leaveTypeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Max 100 characters"),
  max_days_per_year: z
    .string()
    .refine(
      (v) =>
        v === "" || (/^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 366),
      "Enter a whole number from 1 to 366, or leave empty for unlimited",
    ),
  min_gap_days: z
    .string()
    .regex(/^\d+$/, "Enter 0 or more days")
    .refine((v) => Number(v) <= 365, "Max 365 days"),
});

type LeaveTypeFormValues = z.infer<typeof leaveTypeSchema>;

const EMPTY_VALUES: LeaveTypeFormValues = {
  name: "",
  max_days_per_year: "",
  min_gap_days: "0",
};

function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm font-medium text-destructive mt-1">{message}</p>;
}

export default function LeaveTypeFormDialog({
  trigger,
  leaveType,
  onSuccess,
}: LeaveTypeFormDialogProps) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const isEdit = !!leaveType;

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<LeaveTypeFormValues>({
    resolver: zodResolver(leaveTypeSchema),
    defaultValues: EMPTY_VALUES,
  });

  // load the row when the dialog opens, start blank when creating
  useEffect(() => {
    if (!open) return;
    reset(
      leaveType
        ? {
            name: leaveType.name,
            max_days_per_year:
              leaveType.max_days_per_year === null
                ? ""
                : String(leaveType.max_days_per_year),
            min_gap_days: String(leaveType.min_gap_days),
          }
        : EMPTY_VALUES,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, leaveType?.id, reset]);

  async function onSubmit(values: LeaveTypeFormValues) {
    setSubmitting(true);
    try {
      const payload = {
        name: values.name.trim(),
        max_days_per_year:
          values.max_days_per_year === ""
            ? null
            : Number(values.max_days_per_year),
        min_gap_days: Number(values.min_gap_days),
      };

      const res = isEdit
        ? await api.put(`/leave-types/${leaveType!.id}`, payload)
        : await api.post("/leave-types", payload);

      toast.add({
        type: "success",
        description:
          res.data.message ??
          (isEdit ? "Leave type updated." : "Leave type created."),
      });
      setOpen(false);
      onSuccess?.();
    } catch (error) {
      // show server-side field errors (e.g. duplicate name) under the field
      if (axios.isAxiosError(error) && error.response?.status === 422) {
        const fieldErrors = error.response.data?.errors as
          | Record<string, string[]>
          | undefined;
        if (fieldErrors) {
          Object.entries(fieldErrors).forEach(([key, messages]) =>
            setError(key as keyof LeaveTypeFormValues, {
              message: messages[0],
            }),
          );
          return;
        }
      }
      toast.add({ type: "error", description: getErrorMessage(error) });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit leave type" : "Add leave type"}
          </DialogTitle>
          <DialogDescription>
            Set how many days a year employees get and how far apart requests
            must be.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
          <Field className="mb-5">
            <FieldLabel>Name</FieldLabel>
            <Controller
              name="name"
              control={control}
              render={({ field }) => (
                <Input {...field} placeholder="e.g. Vacation Leave" />
              )}
            />
            <ErrorText message={errors.name?.message} />
          </Field>

          <div className="grid grid-cols-2 gap-6 mb-2">
            <Field>
              <FieldLabel>Days per year</FieldLabel>
              <Controller
                name="max_days_per_year"
                control={control}
                render={({ field }) => (
                  <Input
                    {...field}
                    inputMode="numeric"
                    placeholder="Unlimited"
                  />
                )}
              />
              <ErrorText message={errors.max_days_per_year?.message} />
            </Field>

            <Field>
              <FieldLabel>Days between requests</FieldLabel>
              <Controller
                name="min_gap_days"
                control={control}
                render={({ field }) => (
                  <Input {...field} inputMode="numeric" placeholder="0" />
                )}
              />
              <ErrorText message={errors.min_gap_days?.message} />
            </Field>
          </div>
          <p className="text-xs text-slate-500">
            Leave days per year empty for no limit. The allowance resets every
            January 1.
          </p>

          <DialogFooter className="mt-4">
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  className="hover:cursor-pointer"
                >
                  Cancel
                </Button>
              }
            />
            <Button
              type="submit"
              disabled={submitting}
              className="bg-linear-to-r from-orange-600 border-0 outline-0 to-orange-400 p-2"
            >
              {submitting ? "Saving..." : "Save leave type"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

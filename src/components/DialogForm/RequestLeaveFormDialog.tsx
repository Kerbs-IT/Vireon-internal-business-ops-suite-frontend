import React, { type ReactElement, useEffect, useMemo, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import axios from "axios";
import {
  addDays,
  differenceInCalendarDays,
  endOfYear,
  format,
  parseISO,
  subDays,
} from "date-fns";
import { CalendarIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTrigger,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "../ui/dialog";
import { Field, FieldLabel } from "../ui/field";
import { Button } from "../ui/button";
import { Textarea } from "../ui/textarea";
import { Skeleton } from "../ui/skeleton";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import api from "@/lib/api";

// one row of GET /leave-balances
interface LeaveBalance {
  leave_type_id: number;
  name: string;
  allowed: number | null; // null = unlimited
  used: number;
  remaining: number | null; // null = unlimited
  min_gap_days: number;
}

// one row of GET /leave-requests/booked
interface BookedRange {
  start_date: string;
  end_date: string;
}

interface EditableLeaveRequest {
  id: number;
  leave_type: { id: number; name: string } | null;
  start_date: string;
  end_date: string;
  reason: string;
}

interface RequestLeaveFormDialogProps {
  trigger: ReactElement;
  onSuccess?: () => void;
  leaveRequest?: EditableLeaveRequest;
}

const leaveSchema = z
  .object({
    leave_type_id: z.number({ error: "Select a leave type" }),
    start_date: z.date({ error: "Pick a start date" }),
    end_date: z.date({ error: "Pick an end date" }),
    reason: z
      .string()
      .min(1, "Reason is required")
      .max(255, "Max 255 characters"),
  })
  .refine((v) => v.end_date >= v.start_date, {
    message: "End date can't be before start date",
    path: ["end_date"],
  });

type LeaveFormValues = z.infer<typeof leaveSchema>;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm font-medium text-destructive mt-1">{message}</p>;
}

type DatePickerProps = {
  value?: Date;
  onChange: (date?: Date) => void;
  placeholder: string;
  disabled?: (date: Date) => boolean;
};

export function DatePicker({
  value,
  onChange,
  placeholder,
  disabled,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            className={cn(
              "h-10 w-full justify-between rounded-xl border-slate-200 bg-white px-3 text-sm font-normal shadow-none hover:bg-slate-50",
              value ? "text-slate-900" : "text-slate-400",
            )}
          />
        }
      >
        {value ? format(value, "MMM dd, yyyy") : placeholder}
        <CalendarIcon className="size-6 text-slate-400" />
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={value}
          defaultMonth={value}
          onSelect={(date) => {
            onChange(date);
            setOpen(false);
          }}
          disabled={disabled}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  );
}

export default function RequestLeaveFormDialog({
  trigger,
  onSuccess,
  leaveRequest,
}: RequestLeaveFormDialogProps) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [booked, setBooked] = useState<BookedRange[]>([]);
  const [loadingBalances, setLoadingBalances] = useState(false);
  const isEdit = !!leaveRequest;

  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<LeaveFormValues>({
    resolver: zodResolver(leaveSchema),
    defaultValues: {
      leave_type_id: undefined,
      start_date: undefined,
      end_date: undefined,
      reason: "",
    },
  });

  const leaveTypeId = watch("leave_type_id");
  const startDate = watch("start_date");
  const endDate = watch("end_date");

  // The allowance resets every year, so balances are for the year the leave starts in.
  const balanceYear = startDate
    ? startDate.getFullYear()
    : new Date().getFullYear();

  // reset the form when the dialog closes
  useEffect(() => {
    if (!open) reset();
  }, [open, reset]);

  // balances (and the leave types, which come with them). Reloads when the
  // start date moves into another year.
  useEffect(() => {
    if (!open) {
      setBalances([]); // show the skeleton again next time the dialog opens
      return;
    }

    let cancelled = false;
    setLoadingBalances(true);
    api
      .get<LeaveBalance[]>("/leave-balances", {
        params: { year: balanceYear, exclude: leaveRequest?.id },
      })
      .then((res) => {
        if (!cancelled) setBalances(res.data);
      })
      .catch(() => {
        toast.add({
          type: "error",
          description: "Failed to load leave types.",
        });
      })
      .finally(() => {
        if (!cancelled) setLoadingBalances(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, balanceYear, leaveRequest?.id]);

  // dates the user already has leave on. Not critical: the server checks too.
  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    api
      .get<BookedRange[]>("/leave-requests/booked", {
        params: { exclude: leaveRequest?.id },
      })
      .then((res) => {
        if (!cancelled) setBooked(res.data);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [open, leaveRequest?.id]);

  useEffect(() => {
    if (!open || !leaveRequest) return;
    reset({
      leave_type_id: leaveRequest.leave_type?.id,
      start_date: parseISO(leaveRequest.start_date.slice(0, 10)),
      end_date: parseISO(leaveRequest.end_date.slice(0, 10)),
      reason: leaveRequest.reason ?? "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, leaveRequest?.id, reset]);

  const bookedRanges = useMemo(
    () =>
      booked.map((b) => ({
        start: parseISO(b.start_date.slice(0, 10)),
        end: parseISO(b.end_date.slice(0, 10)),
      })),
    [booked],
  );

  const selectedType = balances.find((b) => b.leave_type_id === leaveTypeId);
  const gap = selectedType?.min_gap_days ?? 0;

  // true if [from, to] overlaps, or sits closer than `gap` days to, existing leave
  const conflictsWithBooked = (from: Date, to: Date) =>
    bookedRanges.some(
      (r) => from <= addDays(r.end, gap) && to >= subDays(r.start, gap),
    );

  // how many of the requested days fall in the year the balance was loaded for
  const requestedDays =
    startDate && endDate ? differenceInCalendarDays(endDate, startDate) + 1 : 0;
  const daysInBalanceYear =
    startDate && endDate
      ? differenceInCalendarDays(
          endDate < endOfYear(startDate) ? endDate : endOfYear(startDate),
          startDate,
        ) + 1
      : 0;
  const remaining = selectedType?.remaining ?? null;
  const exceedsBalance = remaining !== null && daysInBalanceYear > remaining;

  async function onSubmit(values: LeaveFormValues) {
    setSubmitting(true);
    try {
      const payload = {
        leave_type_id: values.leave_type_id,
        start_date: format(values.start_date, "yyyy-MM-dd"),
        end_date: format(values.end_date, "yyyy-MM-dd"),
        reason: values.reason,
      };

      const res = isEdit
        ? await api.put(`/leave-requests/${leaveRequest!.id}`, payload)
        : await api.post("/leaveRequests", payload);

      toast.add({
        type: "success",
        description:
          res.data.message ??
          (isEdit ? "Leave request updated." : "Leave request submitted."),
      });
      setOpen(false);
      onSuccess?.();
    } catch (error) {
      let description = "Something went wrong.";
      if (axios.isAxiosError(error)) {
        const data = error.response?.data;
        description =
          (data?.errors && Object.values<string[]>(data.errors)[0]?.[0]) ||
          data?.message ||
          description;

        // 409 = already reviewed while the form was open: close and refresh the list
        if (error.response?.status === 409) {
          toast.add({ type: "error", description });
          setOpen(false);
          onSuccess?.();
          return;
        }
      }
      toast.add({ type: "error", description });
    } finally {
      setSubmitting(false);
    }
  }

  const showSkeleton = loadingBalances && balances.length === 0;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Leave Request" : "Request Leave"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update your pending request"
              : "Submit a new time-off request"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
          <Field className="mb-5">
            <FieldLabel>Leave Type</FieldLabel>
            <Controller
              name="leave_type_id"
              control={control}
              render={({ field }) => (
                <div className="buttons flex flex-wrap gap-1">
                  {showSkeleton ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-9 w-28 rounded-md" />
                    ))
                  ) : balances.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No leave types available yet.
                    </p>
                  ) : (
                    balances.map((type) => {
                      const selected = field.value === type.leave_type_id;
                      // out of days: can't be picked (unless it's already the chosen one)
                      const exhausted = type.remaining === 0 && !selected;

                      return (
                        <Button
                          key={type.leave_type_id}
                          type="button"
                          disabled={exhausted}
                          onClick={() => field.onChange(type.leave_type_id)}
                          className={cn(
                            "py-2 px-3 border hover:bg-orange-200 hover:text-orange-600",
                            "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-slate-100 disabled:hover:text-black",
                            selected
                              ? "bg-orange-200 text-orange-600 border-orange-300"
                              : "bg-slate-100 border-slate-200 text-black",
                          )}
                        >
                          {type.name}
                          {type.remaining !== null
                            ? ` · ${type.remaining} left`
                            : ""}
                        </Button>
                      );
                    })
                  )}
                </div>
              )}
            />
            <ErrorText message={errors.leave_type_id?.message} />
          </Field>

          <div className="dates grid grid-cols-2 gap-6 mb-5">
            <Field>
              <FieldLabel>Start Date</FieldLabel>
              <Controller
                name="start_date"
                control={control}
                render={({ field }) => (
                  <DatePicker
                    value={field.value}
                    onChange={(date) => {
                      field.onChange(date);
                      // clear end date if it's now before the start date
                      // or would run into leave the user already has
                      const end = watch("end_date");
                      if (
                        date &&
                        end &&
                        (end < date || conflictsWithBooked(date, end))
                      )
                        setValue("end_date", undefined as never);
                    }}
                    placeholder="Mar 25, 2026"
                    disabled={(date) =>
                      date < new Date(new Date().setHours(0, 0, 0, 0)) ||
                      conflictsWithBooked(date, date)
                    }
                  />
                )}
              />
              <ErrorText message={errors.start_date?.message} />
            </Field>

            <Field>
              <FieldLabel>End Date</FieldLabel>
              <Controller
                name="end_date"
                control={control}
                render={({ field }) => (
                  <DatePicker
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Mar 28, 2026"
                    // the whole span can't swallow or touch existing leave
                    disabled={(date) =>
                      startDate
                        ? date < startDate ||
                          conflictsWithBooked(startDate, date)
                        : conflictsWithBooked(date, date)
                    }
                  />
                )}
              />
              <ErrorText message={errors.end_date?.message} />
            </Field>
          </div>

          {selectedType && (
            <div className="-mt-2 mb-5 space-y-0.5 text-sm text-slate-500">
              <p>
                {selectedType.allowed === null
                  ? "No yearly limit."
                  : `${selectedType.remaining} of ${selectedType.allowed} days left in ${balanceYear}.`}
              </p>
              {gap > 0 && (
                <p>
                  Keep {plural(gap, "day")} between this and your other leave.
                </p>
              )}
              {requestedDays > 0 && (
                <p
                  className={cn(
                    exceedsBalance && "font-medium text-destructive",
                  )}
                >
                  {exceedsBalance
                    ? `${plural(requestedDays, "day")} requested, but only ${remaining} left in ${balanceYear}.`
                    : `${plural(requestedDays, "day")} requested.`}
                </p>
              )}
            </div>
          )}

          <Field>
            <FieldLabel>Reason</FieldLabel>
            <Controller
              name="reason"
              control={control}
              render={({ field }) => (
                <Textarea
                  className="field-sizing-fixed w-full m-h-20 wrap-break-word"
                  {...field}
                  placeholder="Briefly describe your reason for leave..."
                />
              )}
            />
            <ErrorText message={errors.reason?.message} />
          </Field>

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
              disabled={submitting || exceedsBalance}
              className="bg-linear-to-r from-orange-600 border-0 outline-0 to-orange-400 p-2"
            >
              {submitting ? "Submitting..." : "Submit Request"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/errors";
import LeaveTypeFormDialog, { type LeaveTypeRow } from "../components/DialogForm/LeaveTypeFormDialog";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function LeaveTypes() {
  const [types, setTypes] = useState<LeaveTypeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<LeaveTypeRow | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get<LeaveTypeRow[]>("/leave-types");
      setTypes(res.data);
    } catch (error) {
      toast.add({ type: "error", description: getErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      const res = await api.delete(`/leave-types/${deleting.id}`);
      toast.add({
        type: "success",
        description: res.data.message ?? "Leave type deleted.",
      });
      setDeleting(null);
      load();
    } catch (error) {
      toast.add({ type: "error", description: getErrorMessage(error) });
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <p className="text-slate-500">
          The leave types employees can request, with their yearly allowance.
        </p>
        <LeaveTypeFormDialog
          onSuccess={load}
          trigger={
            <Button
              type="button"
              className="w-full bg-orange-500 hover:bg-orange-600 text-white px-3 py-2 lg:w-auto "
            >
              <Plus className="size-4 mr-1" />
              Add leave type
            </Button>
          }
        />
      </div>

      <div className="flex flex-col gap-3">
        {loading ? (
          Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))
        ) : types.length === 0 ? (
          <div className="rounded-xl bg-white shadow-sm px-6 py-10 text-center text-slate-500">
            No leave types yet. Add one so employees can request leave.
          </div>
        ) : (
          types.map((type) => (
            <div
              key={type.id}
              className="flex items-center justify-between rounded-xl bg-white shadow-sm px-6 py-4"
            >
              <div>
                <p className="font-semibold text-base text-black">
                  {type.name}
                </p>
                <p className="text-sm text-slate-500">
                  {type.max_days_per_year === null
                    ? "Unlimited days"
                    : `${plural(type.max_days_per_year, "day")} per year`}
                  {" · "}
                  {type.min_gap_days === 0
                    ? "No gap required"
                    : `${plural(type.min_gap_days, "day")} between requests`}
                </p>
              </div>

              <div className="flex items-center gap-1">
                <LeaveTypeFormDialog
                  leaveType={type}
                  onSuccess={load}
                  trigger={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${type.name}`}
                    >
                      <Pencil className="size-4 text-slate-500" />
                    </Button>
                  }
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete ${type.name}`}
                  onClick={() => setDeleting(type)}
                >
                  <Trash2 className="size-4 text-red-500" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      <Dialog
        open={!!deleting}
        onOpenChange={(isOpen) => {
          if (!isOpen) setDeleting(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete {deleting?.name}?</DialogTitle>
            <DialogDescription>
              Employees won't be able to request it anymore. Existing requests
              keep their leave type, so history stays intact.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleting(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteBusy}
              onClick={confirmDelete}
            >
              {deleteBusy ? "Deleting..." : "Delete leave type"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

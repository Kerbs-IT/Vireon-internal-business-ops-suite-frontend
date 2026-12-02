import { useCallback, useEffect, useState } from "react";
import RequestLeaveFormDialog from "@/components/DialogForm/RequestLeaveFormDialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import api from "@/lib/api";
import { CalendarDays, Eye, HeartPulse, Pencil, Plus, TreePalm } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { countDays, formatDate, statusStyles, type LeaveStatus } from "@/lib/leave";
import ViewLeaveRequestDialog from "@/components/ViewLeaveRequestDialog";
import LoadMoreButton from "@/components/LoadMoreButton";
import useLoadMore from "@/hooks/lists/useLoadMore";

interface LeaveRequest {
  id: number;
  start_date: string;
  end_date: string;
  reason: string; // new
  review_comment?: string | null; // new
  status: LeaveStatus;
  leave_type: { id: number; name: string } | null;
}

// icon depends on the leave type name
const typeIcons: Record<string, LucideIcon> = {
  "Sick Leave": HeartPulse,
  "Vacation Leave": TreePalm,
};

const STATUS_FILTERS = ["all", "pending", "approved", "rejected"] as const;



function RequestSkeleton() {
  return (
    <div className="bg-white shadow-sm p-5 rounded-lg w-full flex items-center justify-between">
      <div className="flex gap-3 items-center">
        <Skeleton className="h-10 w-10 rounded-sm" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-52" />
        </div>
      </div>
      <Skeleton className="h-7 w-20 rounded-2xl" />
    </div>
  );
}

export default function MyRequests() {
const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number]>("all");

const {
  items: requests,
  loading,
  loadingMore,
  hasMore,
  loadMore,
  refetch: fetchRequests, // same name your dialogs already use
} = useLoadMore<LeaveRequest>("/my-leave-request", {
  status: status === "all" ? undefined : status,
});

  return (
    <div className="page">
      <div className="header-part w-full flex flex-col gap-2 sm:flex-row justify-between my-5">
        <div className="flex gap-2 flex-wrap items-center">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={`text-xs px-3 py-1 rounded-full border capitalize hover:cursor-pointer ${
                status === s
                  ? "bg-orange-500 text-white border-orange-500"
                  : "bg-white text-slate-500"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        {/* <h3 className="text-slate-500">
          Your leave history and upcoming time off
        </h3> */}
        <RequestLeaveFormDialog
          onSuccess={fetchRequests}
          trigger={
            <Button className="bg-orange-500 hover:bg-orange-600 hover:cursor-pointer">
              <Plus />
              Request leave
            </Button>
          }
        />
      </div>

      <div className="main-content w-full flex flex-col gap-2">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => <RequestSkeleton key={i} />)
        ) : requests.length === 0 ? (
          <p className="text-center text-slate-500 py-10 bg-white rounded">
            No leave requests yet.
          </p>
        ) : (
          requests.map((req) => {
            const name = req.leave_type?.name ?? "Leave";
            const Icon = typeIcons[name] ?? CalendarDays;
            const days = countDays(req.start_date, req.end_date);

            return (
              <div
                key={req.id}
                className="item bg-white shadow-sm p-5 rounded-lg w-full flex items-center justify-between"
              >
                <div className="left-side flex gap-3 items-center">
                  <Icon className="bg-orange-100 text-orange-500 rounded-sm h-10 w-10 p-2" />
                  <div className="info">
                    <h1 className="title font-bold">{name}</h1>
                    <h3 className="text-slate-500 text-sm">
                      {formatDate(req.start_date)} - {formatDate(req.end_date)}{" "}
                      · {days} {days === 1 ? "day" : "days"}
                    </h3>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`text-xs p-2 rounded-2xl border capitalize ${statusStyles[req.status]}`}
                  >
                    {req.status}
                  </span>

                  <ViewLeaveRequestDialog
                    leaveRequest={req}
                    trigger={
                      <button
                        type="button"
                        aria-label="View request"
                        className="hover:cursor-pointer"
                      >
                        <Eye className="h-4 w-4 text-slate-500 hover:text-slate-800" />
                      </button>
                    }
                  />

                  {req.status === "pending" && (
                    <RequestLeaveFormDialog
                      leaveRequest={req}
                      onSuccess={fetchRequests}
                      trigger={
                        <button
                          type="button"
                          aria-label="Edit request"
                          className="hover:cursor-pointer"
                        >
                          <Pencil className="h-4 w-4 text-slate-500 hover:text-slate-800" />
                        </button>
                      }
                    />
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
      <LoadMoreButton
        hasMore={hasMore}
        loading={loadingMore}
        onClick={loadMore}
      />
    </div>
  );
}

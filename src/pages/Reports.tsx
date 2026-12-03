import EmployeeWorkload from "@/components/reportsComponents/EmployeeWorkload";
import FilterSelect from "@/components/reportsComponents/FilterSelect";
import LeaveByMonthChart from "@/components/reportsComponents/LeaveByMonthChart";
import MetricCard from "@/components/reportsComponents/MetricCard";
import ProjectProgress from "@/components/reportsComponents/ProjectProgress";
import StatusBar from "@/components/reportsComponents/StatusBar";
import { Button } from "@/components/ui/button";
import useDepartments from "@/hooks/useDepartments";
import useEmployees from "@/hooks/useEmployees";
import useProjects from "@/hooks/useProjects";
import { useMemo, useState } from "react";

import NeedAttention from "@/components/reportsComponents/NeedAttention";
import LeaveRecordItem from "@/components/reportsComponents/LeaveRecordItem";
import SummaryMetricsTable from "@/components/reportsComponents/SummaryMetricsTable";

import {
  useEmployeeTaskOverview,
  useLeaveByMonth,
  useLeaveOverview,
  useMetricCards,
  useNeedAttention,
  useProjectCompletion,
  useSummaryMetrics,
  useTaskByStatus,
  type ReportFilters,
} from "@/hooks/useReports";
import { Skeleton } from "@/components/ui/skeleton";
import { exportReportXlsx } from "@/lib/exportReportCsv";

const daysFilter = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  this_month: "This year",
};

function Reports() {
  const { departments } = useDepartments();
  const { projects } = useProjects();

  const [filters, setFilters] = useState<ReportFilters>({
    days: "30d",
    project: "All",
    department: "All",
  });

  const setFilter = (key: keyof ReportFilters) => (value: string) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const {
    data: metricCardData,
    isLoading,
    isError,
    refetch,
  } = useMetricCards(filters);
  const {
    data: statusCounts,
    isLoading: taskByStatusLoading,
    isError: taskByStatusError,
  } = useTaskByStatus(filters);

  const {
    data: employeeTaskOverview = [],
    isLoading: employeeTaskOverviewLoading,
    isError: employeeTaskOverviewError,
  } = useEmployeeTaskOverview(filters);

  const departmentFilter = useMemo<Record<string, string>>(
    () => ({
      All: "All employees",
      ...Object.fromEntries(departments.map((d) => [String(d.id), d.name])),
    }),
    [departments],
  );

  const projectFilter = useMemo<Record<string, string>>(
    () => ({
      All: "All projects",
      ...Object.fromEntries(projects.map((p) => [String(p.id), p.name])),
    }),
    [projects],
  );
  const {
    data: projectsList = [],
    isLoading: projectCompletionLoading,
    isError: projectCompletionIsError,
  } = useProjectCompletion(filters);

  const {
    data: leaveThisWeek = [],
    isLoading: leaveThisWeekLoading,
    isError: leaveThisWeekError,
  } = useLeaveOverview(filters);
  const {
    data: leaveByMonth = [],
    isLoading: leaveByMonthLoading,
    isError: leaveByMonthError,
  } = useLeaveByMonth(filters);

  const {
    data: needAttention = [],
    isLoading: needAttentionLoading,
    isError: needAttentionError,
  } = useNeedAttention(filters);

  const days = "30d";
  const { data: summaryMetrics = [], isLoading: summaryMetricsLoading } =
    useSummaryMetrics(filters);

  // report
  const periodRange = useMemo(() => {
    const n = parseInt(filters.days, 10);
    const to = new Date();
    const from = new Date();
    from.setDate(to.getDate() - (n - 1));
    const fmt = (d: Date) => d.toISOString().slice(0, 10);
    return `${fmt(from)} to ${fmt(to)}`;
  }, [filters.days]);

  const isLoadingAny =
    isLoading ||
    taskByStatusLoading ||
    employeeTaskOverviewLoading ||
    projectCompletionLoading ||
    leaveThisWeekLoading ||
    leaveByMonthLoading ||
    needAttentionLoading ||
    summaryMetricsLoading;

  const handleExport = () =>
    exportReportXlsx({
      filterLabels: {
        period: daysFilter[filters.days as keyof typeof daysFilter],
        project: projectFilter[filters.project],
        department: departmentFilter[filters.department],
      },
      periodRange,
      metricCards: metricCardData,
      summaryMetrics,
      statusCounts,
      projects: projectsList,
      employees: employeeTaskOverview,
      leaveByMonth,
      needAttention,
      leaveThisWeek,
    });
  return (
    <div className="page">
      <div className="header mb-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="lg:mb-2">
          <h1 className="text-xl mb-1 font-bold">Reports</h1>
          <p className="text-slate-400 text-xs">
            Oct 10 - Nov 9. 2026 - compared with te previous 30 days
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:mb-2 lg:flex lg:items-center">
          <FilterSelect
            list={daysFilter}
            value={filters.days}
            onChange={setFilter("days")}
            ariaLabel="Period"
          />
          <FilterSelect
            list={projectFilter}
            value={filters.project}
            onChange={setFilter("project")}
            ariaLabel="Project"
          />
          <FilterSelect
            list={departmentFilter}
            value={filters.department}
            onChange={setFilter("department")}
            ariaLabel="Department"
            className="col-span-2 sm:col-span-1"
          />
          <Button
            className="col-span-2 p-4.5 sm:col-span-3 lg:col-span-1"
            onClick={handleExport}
            disabled={isLoadingAny}
          >
            Export Excel
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="cards grid grid-cols-4 gap-2 mb-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-md p-3 bg-white border border-slate-200"
            >
              <Skeleton className="mb-2 h-3 w-4/5" />
              <Skeleton className="mb-2 h-12 w-20" />
              <Skeleton className="mb-1 h-3 w-4/5" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <p className="py-24 text-center text-sm text-red-500">
          Unable to load metric data.
        </p>
      ) : (
        <div className="cards mb-2 grid grid-cols-2 gap-2 lg:grid-cols-4">
          <MetricCard
            label="Tasks completed"
            value={metricCardData?.taskCompleted ?? "-"}
            rating={8}
          />
          <MetricCard
            label="Overdue tasks"
            value={metricCardData?.overdueTasks ?? "-"}
            rating={2}
          />
          <MetricCard
            label="Leave awaiting approval"
            value={metricCardData?.pendingLeaveRequest ?? "-"}
            rating={8}
          />
          <MetricCard
            label="Leave days taken"
            value={metricCardData?.leaveDaysTaken}
            rating={4}
          />
        </div>
      )}

      <div className="mb-2 grid grid-col2-1 xl:grid-cols-2 lg:grid-cols-2 gap-2 md:grid-cols-2">
        {/* task completion by project */}
        <div className="flex flex-col gap-2 bg-white min-h-70 p-5 overflow-y-auto rounded-2xl w-full border">
          {projectCompletionLoading ? (
            <div className="mb-2">
              <Skeleton className="h-3 w-50 mb-4" />
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="mb-3 w-full">
                  <div className="flex justify-between mb-1">
                    <Skeleton className="w-70 h-3 max-w-full" />
                    <Skeleton className="w-15 h-3 max-w-full" />
                  </div>
                  <Skeleton className="w-full h-3 mb-1 max-w-full" />
                </div>
              ))}
            </div>
          ) : projectCompletionIsError ? (
            <p className="py-24 text-center text-sm text-red-500">
              Unable to load project completion data.
            </p>
          ) : (
            <div className="flex flex-col">
              <h1 className="text-xl font-bold mb-3">
                Task completion by project
              </h1>
              {projectsList &&
                projectsList.map((project) => (
                  <ProjectProgress key={project.id} project={project} />
                ))}
            </div>
          )}
        </div>
        <div className="rounded-2xl border bg-white p-5">
          {taskByStatusLoading ? (
            <div>
              <Skeleton className="w-50 h-5 mb-5 max-w-full" />
              <Skeleton className="w-full h-5 mb-4 max-w-full" />
              <Skeleton className="w-100 h-4 max-w-full" />
            </div>
          ) : taskByStatusError ? (
            <p className="py-24 text-center text-sm text-red-500">
              Unable to load task by status data.
            </p>
          ) : (
            <div>
              <h2 className="mb-4 text-[15px] font-semibold">
                Tasks by status
              </h2>
              <StatusBar counts={statusCounts} />
            </div>
          )}
        </div>
      </div>
      <div className="mb-2 grid grid-cols-1 gap-2 lg:grid-cols-2">
        {employeeTaskOverviewLoading ? (
          <div className="flex flex-col gap-2 bg-white min-h-50 p-5 overflow-y-auto rounded-2xl w-full border">
            <Skeleton className="h-4 w-90 mb-4" />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="mb-2">
                <div className="mb-2 flex justify-between">
                  <Skeleton className="h-3 w-50 mb-2 max-w-full" />
                  <Skeleton className="h-3 w-20 mb-2 max-w-full" />
                </div>
                <Skeleton className="h-3 w-full" />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-2 bg-white min-h-50 p-5 overflow-y-auto rounded-2xl w-full border">
            <h1 className="text-xl font-bold mb-3">Workload by employee</h1>

            {employeeTaskOverviewError ? (
              <p className="py-10 text-center text-sm text-red-500">
                Unable to load employee workload.
              </p>
            ) : employeeTaskOverview.length > 0 ? (
              employeeTaskOverview
                .slice(0, 4)
                .map((employee) => (
                  <EmployeeWorkload key={employee.id} employee={employee} />
                ))
            ) : (
              <p className="py-10 text-center text-sm text-slate-400">
                No employee data available
              </p>
            )}
          </div>
        )}
        <div className="rounded-2xl border bg-white p-5">
          {leaveByMonthLoading ? (
            <div>
              <Skeleton className="h-4 w-80 mb-5" />
              <Skeleton className="h-64 w-full" />
            </div>
          ) : leaveByMonthError ? (
            <p className="py-24 text-center text-sm text-red-500">
              Unable to load leave data.
            </p>
          ) : (
            <div className="flex flex-col">
              <h2 className="mb-4 text-[15px] font-semibold">
                Leave Request by Month
              </h2>
              <LeaveByMonthChart data={leaveByMonth} />
            </div>
          )}
        </div>
      </div>
      {/* needs attention */}
      <div className="mb-2 grid grid-col2-1 xl:grid-cols-2 lg:grid-cols-2 gap-2  md:grid-cols-2">
        <div className="left bg-white min-h-50 p-5 overflow-y-auto rounded-2xl w-full border">
          {needAttentionLoading ? (
            <div className="space-y-4 pt-2">
              <Skeleton className="h-4 w-60 mb-5" />
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-44" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                  <div className="flex items-center gap-2">
                    <Skeleton className="size-8 rounded-full" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
              ))}
            </div>
          ) : needAttentionError ? (
            <p className="py-10 text-center text-sm text-red-500">
              Unable to load tasks.
            </p>
          ) : needAttention.length > 0 ? (
            <div>
              <h1 className="font-bold mb-2 text-xl border-b-2 border-slate-300">
                Needs Attention
              </h1>
              {needAttention.map((task) => (
                <NeedAttention key={task.id} task={task} days={3} />
              ))}
            </div>
          ) : (
            <div>
              <h1 className="font-bold mb-2 text-xl border-b-2 border-slate-300">
                Needs Attention
              </h1>
              <p className="py-10 text-center text-sm text-slate-400">
                No tasks need attention
              </p>
            </div>
          )}
        </div>
        <div className="rounded-2xl border bg-white p-6">
          {leaveThisWeekLoading ? (
            <div>
              <Skeleton className="h-4 w-60 mb-5" />
              <ul className="space-y-5">
                {Array.from({ length: 3 }).map((_, i) => (
                  <li key={i} className="flex items-center gap-4">
                    <Skeleton className="size-12 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : leaveThisWeek.length > 0 ? (
            <div>
              <h2 className="mb-4 font-semibold">Who is out this week</h2>
              <ul className="space-y-5">
                {leaveThisWeek.map((leave) => (
                  <LeaveRecordItem key={leave.id} record={leave} />
                ))}
              </ul>
            </div>
          ) : (
            <div className="">
              <h2 className="mb-4 font-semibold">Who is out this week</h2>
              <p className="flex items-center justify-center py-20 text-center text-sm text-slate-400">
                There's no employee on leave this week
              </p>
            </div>
          )}
        </div>
      </div>
      <div className="mb-2 w-full overflow-x-auto">
        <SummaryMetricsTable
          metrics={summaryMetrics}
          loading={summaryMetricsLoading}
          changeHeader={`vs previous ${days.replace("d", "")} days`}
        />
      </div>
    </div>
  );
}

export default Reports;

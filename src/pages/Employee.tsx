import { ConfirmRestoreDialog } from "@/components/ArchiveToggle";
import EmployeeFormDialog from "@/components/DialogForm/EmployeeFormDialog";
import AddEmployee from "@/components/DialogForm/EmployeeFormDialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { useDebounce } from "@/hooks/useDebounce";
import useDepartments from "@/hooks/useDepartments";
import useEmployeeList from "@/hooks/useEmployeeList";
import useRoles from "@/hooks/useRoles";
import api from "@/lib/api";
import type { Employee } from "@/types/employee";
import { Pencil, Plus, Search } from "lucide-react";
import { useEffect, useState } from "react";

interface DepartmentType {
  value: number;
  label: string;
}

interface EmployeeFilter {
  search?: string;
  department: string;
  status: string;
}
const statusItems = [
  { value: "all", label: "All Status" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

export default function Employee() {
  const { departments, loading, error } = useDepartments();

  const PER_PAGE = 10;
  const [page, setPage] = useState(1);

  const [filters, setFilters] = useState<EmployeeFilter>({
    department: "all-department",
    status: "all",
  });

  // order the value of the filters
  const setFilter = (key: keyof EmployeeFilter) => (value: string) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const debouncedSearch = useDebounce(filters.search, 400);
  const {
    employees,
    refetch,
    loading: employeesLoading,
    error: employeesError,
    meta,
  } = useEmployeeList({
    department: filters.department,
    search: debouncedSearch,
    status: filters.status,
    page,
    perPage: PER_PAGE,
  });

  // fetch the roles here and remove the other fetch in the form to lessen the time consumed which affect the speed of the app
  const { roles } = useRoles();

  const departmentItems: DepartmentType[] = departments.map((item) => ({
    value: item.id,
    label: item.name,
  }));

  const capitalize = (str: string) =>
    str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();

  const roleItems = roles.map((item) => ({
    value: String(item.id),
    label: capitalize(item.name),
  }));

  const [restoreTarget, setRestoreTarget] = useState<Employee | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  const openRestore = (employee: Employee) => {
    setRestoreError(null);
    setRestoreTarget(employee);
  };

  const handleRestore = async () => {
    if (!restoreTarget) return;

    setRestoring(true);
    setRestoreError(null);
    try {
      await api.patch(`/employees/${restoreTarget.id}/restore`);

      const fullName = [restoreTarget.first_name, restoreTarget.last_name]
        .filter(Boolean)
        .join(" ");

      toast.add({
        type: "success",
        description: `${fullName}  restored successfully`,
      });
      setRestoreTarget(null); // close the dialog
      refetch(); // the restored project leaves the Archived list
    } catch (err: any) {
      setRestoreError(
        err.response?.data?.message ?? "Unable to restore the employee.",
      );
    } finally {
      setRestoring(false);
    }
  };

  useEffect(() => {
    setPage(1);
  }, [filters.department, filters.status, debouncedSearch]);

  useEffect(() => {
    if (meta && meta.last_page > 0 && page > meta.last_page) {
      setPage(meta.last_page);
    }
  }, [meta, page]);

  return (
    <div className="employee-page p-4">
      <div className="mb-2 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Filters */}
        <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:w-auto lg:flex-1 lg:items-center">
          {/* Search */}
          <div className="search relative sm:col-span-2 lg:col-span-1 lg:w-72 xl:w-80">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              id="search-bar"
              value={filters.search}
              placeholder="Search by name or email.."
              onChange={(e) => setFilter("search")(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-orange-300 focus:outline-none focus:ring-2 focus:ring-orange-300"
            />
          </div>

          {/* Department */}
          <div className="departments-dropdown w-full lg:w-auto">
            <Select
              items={departmentItems}
              onValueChange={(val) => setFilter("department")(val)}
              value={filters["department"] ?? ""}
            >
              <SelectTrigger
                id="checkout-exp-month-ts6"
                className="w-full bg-white p-4.5 lg:min-w-44"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem key="all-department" value="All-Department">
                    All Department
                  </SelectItem>
                  {departmentItems.map((item) => (
                    <SelectItem
                      key={`${item.value}-department`}
                      value={item.value}
                    >
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          {/* Status */}
          <div className="status-dropdown w-full lg:w-auto">
            <Select
              items={statusItems}
              value={filters.status}
              onValueChange={(val) => val && setFilter("status")(val)}
            >
              <SelectTrigger
                aria-label="Status"
                className="w-full bg-white p-4.5 lg:min-w-36"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {statusItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Action */}
        <div className="right-side w-full lg:w-auto lg:shrink-0">
          <EmployeeFormDialog
            onSuccess={refetch}
            trigger={
              <Button className="w-full bg-linear-to-r from-orange-600 to-orange-400 hover:cursor-pointer lg:w-auto">
                <Plus />
                Add Employee
              </Button>
            }
            departmentItems={departmentItems}
            roleItems={roleItems}
          />
        </div>
      </div>
      {/* main content the employees table */}
      <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
        <table className="w-full border-collapse ">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="text-start text-xs font-medium text-slate-400 uppercase tracking-wide pl-6 py-3">
                Name
              </th>
              <th className="text-start text-xs font-medium text-slate-400 uppercase tracking-wide px-4 py-3">
                Email
              </th>
              <th className="text-start text-xs font-medium text-slate-400 uppercase tracking-wide px-4 py-3">
                Department
              </th>
              <th className="text-start text-xs font-medium text-slate-400 uppercase tracking-wide px-4 py-3">
                Position
              </th>
              <th className="text-start text-xs font-medium text-slate-400 uppercase tracking-wide px-4 py-3">
                Status
              </th>
              <th className="text-end text-xs font-medium text-slate-400 uppercase tracking-wide pr-6 py-3">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="overflow-auto">
            {/* add skeletong loading here */}
            {employeesLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="border-b border-slate-100 last:border-0">
                  <td className="pl-6 py-3">
                    <div className="flex items-center gap-2">
                      <Skeleton className="size-7 rounded-full" />
                      <Skeleton className="h-4 w-24" />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Skeleton className="h-4 w-40" />
                  </td>
                  <td className="px-4 py-3">
                    <Skeleton className="h-4 w-24" />
                  </td>
                  <td className="px-4 py-3">
                    <Skeleton className="h-4 w-20" />
                  </td>
                  <td className="px-4 py-3">
                    <Skeleton className="h-6 w-16 rounded-full" />
                  </td>
                  <td className="pr-6 py-3 text-end">
                    <Skeleton className="ml-auto size-4" />
                  </td>
                </tr>
              ))
            ) : employeesError ? (
              <tr>
                <td
                  colSpan={6}
                  className="py-10 text-center text-sm text-red-500"
                >
                  {employeesError}
                </td>
              </tr>
            ) : employees.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="py-10 text-center text-sm text-slate-400"
                >
                  No employees found.
                </td>
              </tr>
            ) : (
              employees.map((emp) => (
                <tr
                  className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                  key={`employee-${emp.id}`}
                >
                  <td className="pl-6 py-3">
                    <div className="flex gap-2 items-center">
                      <div
                        className={`w-7 h-7 flex items-center justify-center rounded-full text-white text-xs font-medium bg-red-400`}
                      >
                        {emp.first_name
                          ? `${emp.first_name.charAt(0)} ${emp.last_name ? emp.last_name.charAt(0) : ""}`
                          : "Guest"}
                      </div>
                      <span className="text-sm font-medium text-slate-700">
                        {emp.first_name
                          ? `${emp.first_name} ${emp.last_name?.charAt(0) ? `${emp.last_name?.charAt(0)}.` : ""}`
                          : "Guest"}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-500">
                    {emp.email}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-500 capitalize">
                    {emp.department?.name ?? "none"}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-500 capitalize">
                    {emp.position ?? "none"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block px-3 py-1 rounded-full text-xs font-medium  ${
                        emp.status === "active"
                          ? "bg-green-100 text-green-700"
                          : "bg-slate-100 text-slate-400"
                      }`}
                    >
                      {emp.status}
                    </span>
                  </td>
                  <td className="pr-6 py-3 text-end">
                    {filters.status === "inactive" ? (
                      <button
                        type="button"
                        className="text-xs font-medium text-orange-600 hover:underline"
                        onClick={() => openRestore(emp)}
                      >
                        Restore
                      </button>
                    ) : (
                      <EmployeeFormDialog
                        employee={emp}
                        onSuccess={refetch}
                        trigger={
                          <button className="text-slate-400  hover:text-slate-600">
                            <Pencil className="w-4 h-4 inline" />
                          </button>
                        }
                        departmentItems={departmentItems}
                        roleItems={roleItems}
                      />
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        {meta && meta.total > 0 && (
          <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span>
              Showing {(meta.current_page - 1) * meta.per_page + 1}–
              {Math.min(meta.current_page * meta.per_page, meta.total)} of{" "}
              {meta.total}
            </span>

            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <button
                type="button"
                disabled={page <= 1 || employeesLoading}
                onClick={() => setPage((p) => p - 1)}
                className="rounded border border-slate-200 px-3 py-1 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="whitespace-nowrap">
                Page {meta.current_page} of {meta.last_page}
              </span>

              <button
                type="button"
                disabled={page >= meta.last_page || employeesLoading}
                onClick={() => setPage((p) => p + 1)}
                className="rounded border border-slate-200 px-3 py-1 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      <ConfirmRestoreDialog
        open={!!restoreTarget}
        onOpenChange={(open) => !open && setRestoreTarget(null)}
        onConfirm={handleRestore}
        itemName={
          restoreTarget
            ? [restoreTarget.first_name, restoreTarget.last_name]
                .filter(Boolean)
                .join(" ")
            : undefined
        }
        itemType="employee"
        loading={restoring}
        error={restoreError}
      />
    </div>
  );
}

import api from "@/lib/api";
import type { Employee } from "@/types/employee";
import type { PaginationMeta } from "@/types/PaginationMeta";
import { useCallback, useEffect, useRef, useState } from "react";

export interface EmployeeFilter {
  department: string; // department id, or "all"
  search: string;
  status: string;
  page: number;
  perPage?: number;
}

const DEFAULT_FILTERS: EmployeeFilter = { department: "all", search: "", status : 'active' , page: 1,
  perPage: 10,};

export default function useEmployeeList(filters: EmployeeFilter = DEFAULT_FILTERS) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // "all" and empty search are omitted, so axios doesn't send them
  const department = filters.department === "all" ? undefined : filters.department;
  const search = filters.search?.trim() || undefined;
  const status = filters.status || undefined;
   const page = filters.page;          // NEW
  const perPage = filters.perPage;    // NEW

  // only the latest request may update state
  const requestId = useRef(0);

  const refetch = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);

    try {
      const res = await api.get("/employees", { params: { department, search,status , page, per_page: perPage } });
      if (id === requestId.current) {
        setEmployees(res.data.data ?? res.data);
         setMeta({                    // NEW
          current_page: res.data.current_page,
          last_page: res.data.last_page,
          per_page: res.data.per_page,
          total: res.data.total,
        });
      }
    } catch (e: any) {
      if (id === requestId.current) {
        setError(e.response?.data?.message ?? "Failed to load employees.");
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [department, search,status,page,perPage]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { employees,meta, loading, error, refetch };
}
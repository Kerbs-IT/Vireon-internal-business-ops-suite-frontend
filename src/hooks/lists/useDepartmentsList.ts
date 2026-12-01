// src/hooks/useDepartments.ts
import { useCallback, useEffect, useState } from "react";
import api from "@/lib/api";
import type { PaginationMeta } from "@/types/PaginationMeta";

interface Manager {
  id: number;
  first_name: string;
  last_name: string;
}

interface Department {
  id: number;
  name: string;
  manager_id: number;
  manager: Manager | null;
  employee_count?: number;
}
interface DepartmentFilter{
    archived: boolean;
    page: number;
    perPage?: number;
}

const DEFAULT_FILTERS: DepartmentFilter = {archived: false, page: 1, perPage:10 };

export default function useDepartmentsList(filters:DepartmentFilter = DEFAULT_FILTERS) {
    const [departments, setDepartments] = useState<Department[]>([]);
    const [meta, setMeta] = useState<PaginationMeta | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const archived = filters.archived ? 1 : undefined; 
    const page = filters.page;
    const perPage = filters.perPage;

  const fetchDepartments = useCallback(async () => {
    setLoading(true);
    return api
      .get("/departments",{params:{archived, page, per_page: perPage}})
        .then((res) => {
            setDepartments(res.data.data);
            setMeta({                    // NEW
                current_page: res.data.current_page,
                last_page: res.data.last_page,
                per_page: res.data.per_page,
                total: res.data.total,
            });
        })
      .catch((err) =>
        setError(err.response?.data?.message ?? "Failed to load departments")
      )
      .finally(() => setLoading(false));
  }, [archived,page,perPage]);

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  return { departments, loading,meta, error, refetch: fetchDepartments };
}
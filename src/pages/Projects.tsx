import ArchiveToggle, { ConfirmRestoreDialog } from "@/components/ArchiveToggle";
import ProjectFormDialog from "@/components/DialogForm/ProjectFormDialog";
import LoadMoreButton from "@/components/LoadMoreButton";
import { Button } from "@/components/ui/button";
import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@/components/ui/progress";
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
import { AuthContext } from "@/context/AuthContext";
import { formatDate } from "@/helper/formatDate";
import useLoadMore from "@/hooks/lists/useLoadMore";
import { useDebounce } from "@/hooks/useDebounce";
import api from "@/lib/api";
import type { Project } from "@/types/project";
import { format } from "date-fns";
import { Calendar, Pencil, Plus, Search } from "lucide-react";
import { useContext, useState } from "react";
import { Link } from "react-router-dom";

interface ProjectFilter {
  search?: string;
  status: string;
  archived: boolean;
}

const statusItems = {
  all: "All Status",
  active: "Active",
  on_hold: "On-hold",
  completed: "Completed",
};

const statusColorPlatte = {
  active: "bg-orange-100 text-orange-500",
  "on_hold": "bg-slate-100 text-slate-500",
  completed: "bg-green-100 text-green-500",
};

type Member = {
  id: number;
  first_name: string;
  last_name: string;
};

const members: Member[] = [
  { id: 1, first_name: "Ana", last_name: "Reyes" },
  { id: 2, first_name: "Mark", last_name: "Cruz" },
  { id: 3, first_name: "James", last_name: "Lee" },
  { id: 4, first_name: "Sofia", last_name: "Santos" },
  { id: 5, first_name: "Carlo", last_name: "Dizon" },
];

const AVATAR_COLORS = [
  "bg-orange-500",
  "bg-indigo-500",
  "bg-green-500",
  "bg-pink-500",
  "bg-sky-500",
];

function Projects() {
  const [filters, setFilters] = useState<ProjectFilter>({
    status: "all",
    archived: false,
  });
  // get the user for proper authorization
  const { user } = useContext(AuthContext);

  // order the value of the filters
  const setFilter = (key: keyof ProjectFilter) => (value: string) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const debouncedSearch = useDebounce(filters.search, 400);

  const MAX = 3;
  // get the projects
 const {
   items: projects,
   loading: projectLoading,
   loadingMore,
   hasMore,
   loadMore,
   refetch,
 } = useLoadMore<Project>(
   "/projects/lists",
   {
     status: filters.status === "all" ? undefined : filters.status,
     search: debouncedSearch?.trim() || undefined,
     archived: filters.archived ? 1 : undefined,
   },
   9,
 );


  const [restoreTarget, setRestoreTarget] = useState<Project | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);


  const openRestore = (project: Project) => {
    setRestoreError(null);
    setRestoreTarget(project);
  };

  const handleRestore = async () => {
    if (!restoreTarget) return;

    setRestoring(true);
    setRestoreError(null);
    try {
      await api.patch(`/projects/${restoreTarget.id}/restore`);

         toast.add({
              type: "success",
              description: `${restoreTarget.name} restored successfully`
                
            });
      setRestoreTarget(null); // close the dialog
      refetch(); // the restored project leaves the Archived list
    } catch (err: any) {
      setRestoreError(
        err.response?.data?.message ?? "Unable to restore the project.",
      );
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="page">
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Filters */}
        <div className="left grid w-full grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:w-auto lg:flex-1 lg:items-center">
          {/* Search */}
          <div className="search relative sm:col-span-2 lg:col-span-1 lg:w-72 xl:w-80">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              id="search-bar"
              placeholder="Search by name or email.."
              value={filters.search}
              onChange={(e) => setFilter("search")(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-orange-300 focus:outline-none focus:ring-2 focus:ring-orange-300"
            />
          </div>

          {/* Status */}
          <div className="status-dropdown w-full lg:w-auto">
            <Select
              value={filters["status"]}
              onValueChange={(val) => setFilter("status")(val)}
              items={statusItems}
            >
              <SelectTrigger
                id="checkout-exp-month-ts6"
                className="w-full bg-white p-4.5 lg:min-w-36"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {Object.entries(statusItems).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          {/* Archive toggle */}
          <ArchiveToggle
            value={filters.archived}
            onChange={(v) => setFilters((prev) => ({ ...prev, archived: v }))}
          />
        </div>

        {/* Action */}
        {user.role.id !== 3 && (
          <div className="right w-full lg:w-auto lg:shrink-0">
            <ProjectFormDialog
              triggerIsButton={false}
              onSuccess={refetch}
              trigger={
                <Button className="w-full bg-linear-to-r from-orange-600 to-orange-400 hover:cursor-pointer lg:w-auto">
                  <Plus />
                  New Project
                </Button>
              }
            />
          </div>
        )}
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3 lg:grid-cols-2 md:grid-cols-2">
        {projectLoading ? (
          Array.from({ length: 3 }).map((_, key) => (
            <div
              key={key}
              className="projet-con group hover:cursor-pointer hover:shadow-lg p-4  transition duration-300 ease-in-out bg-white  rounded-md"
            >
              <div className="mb-2 flex justify-between items-center">
                <Skeleton className="h-6 w-15" />

                <Skeleton className="h-5 w-5" />
              </div>
              <Skeleton className="h-4 w-60 mb-2" />

              <Skeleton className="h-4 w-70 mb-2" />
              <Skeleton className="h-4 w-60 mb-2" />

              {/* progres bar */}
              <div className="mb-2 flex justify-between">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-3 w-7" />
              </div>
              <Skeleton className="h-3 w-full mb-2" />
              <div className="bottom-part flex justify-between items-center">
                <div className="flex items-center ">
                  <Skeleton className="h-5 w-20" />
                </div>
                <div className="date flex gap-1 items-center justify-center">
                  <Skeleton className="h-5 w-20" />
                </div>
              </div>
            </div>
          ))
        ) : projects.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-16 text-center bg-white">
            <p className="text-sm font-medium text-slate-600">
              No projects found
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {filters.search || filters.status !== "all"
                ? "Try changing your search or filters."
                : "Projects you create will appear here."}
            </p>
          </div>
        ) : (
          projects.map((project) => {
            const visible = project.members.slice(0, MAX);
            const extra = project.members.length - MAX;

            return (
              <div
                key={project.id}
                className="projet-con group hover:cursor-pointer hover:shadow-lg p-4  transition duration-300 ease-in-out bg-white  rounded-md"
              >
                <div className="mb-2 flex justify-between items-center">
                  <span
                    className={`inline-block py-1.5 px-2 text-xs rounded-full  ${statusColorPlatte[project.status]} capitalize`}
                  >
                    {project.status}
                  </span>
                  {user.role.id !== 3 &&
                    (filters.archived ? (
                      <button
                        type="button"
                        className="text-xs font-medium text-orange-600 hover:underline"
                        onClick={() => openRestore(project)}
                      >
                        Restore
                      </button>
                    ) : (
                      <ProjectFormDialog
                        project={project}
                        onSuccess={refetch}
                        trigger={
                          <button
                            type="button"
                            aria-label="Edit project"
                            className="hover:cursor-pointer"
                          >
                            <Pencil className="h-4 w-4 text-slate-500 opacity-0 transition-opacity duration-300 ease-in-out group-hover:opacity-100" />
                          </button>
                        }
                      />
                    ))}
                </div>

                {filters.archived ? (
                  <h1 className="font-bold text-lg">{project.name}</h1>
                ) : (
                  <Link
                    to={`/projects/${project.id}`}
                    className=" hover:text-blue-500"
                  >
                    <h1 className="font-bold text-lg">{project.name}</h1>
                  </Link>
                )}

                <p className="capitalize mb-2 text-wrap w-full line-clamp-2">
                  {project.description ?? "none"}
                </p>
                {/* progres bar */}
                <Progress value={Math.round((project.completed_tasks / project.total_tasks)* 100)} className="mb-3 w-full max-w-sm ">
                  <ProgressLabel className={`text-slate-400 text-sm`}>
                    Progress
                  </ProgressLabel>
                  <ProgressValue />
                </Progress>
                <div className="bottom-part flex justify-between items-center">
                  <div className="flex items-center -space-x-1">
                    {visible.map((m, i) => (
                      <div
                        key={m.id}
                        title={`${m.first_name} ${m.last_name}`}
                        className={`flex size-6 items-center justify-center rounded-full text-xs font-medium text-white ring-2 ring-white ${AVATAR_COLORS[i % AVATAR_COLORS.length]}`}
                      >
                        {m.first_name.charAt(0)}
                        {m.last_name.charAt(0)}
                      </div>
                    ))}
                    {extra > 0 && (
                      <div className="flex size-6 items-center justify-center rounded-full bg-red-500 text-xs text-white font-bold ring-2 ring-white">
                        +{extra}
                      </div>
                    )}
                  </div>
                  <div className="date flex gap-1 items-center justify-center">
                    <Calendar className="text-slate-500 h-4 w-5" />
                    <p className="text-xs text-slate-500 pb-0 mb-0">
                      {formatDate(project.end_date) ?? "N/A"}
                    </p>
                  </div>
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

      <ConfirmRestoreDialog
        open={!!restoreTarget}
        onOpenChange={(open) => !open && setRestoreTarget(null)}
        onConfirm={handleRestore}
        itemName={restoreTarget?.name}
        itemType="project"
        loading={restoring}
        error={restoreError}
      />
    </div>
  );
}

export default Projects;

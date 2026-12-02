import { useContext, useEffect } from "react";
import { AuthContext } from "../context/AuthContext";
import { NavLink } from "react-router-dom";
import {
  Sparkles,
  Building2,
  CalendarDays,
  BarChart3,
  FolderKanban,
  LayoutDashboard,
  Users,
  Upload,
  X,
  type LucideIcon,
} from "lucide-react";

interface NavItem {
  label: string;
  path: string;
  roles?: string[];
  icon: LucideIcon; // we store the component itself, so we can size it when rendering
}

const navItems: NavItem[] = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  {
    label: "Employees",
    path: "/employees",
    roles: ["admin", "manager"],
    icon: Users,
  },
  {
    label: "Departments",
    path: "/departments",
    roles: ["admin"],
    icon: Building2,
  },
  { label: "Leave", path: "/leave-requests", icon: CalendarDays },
  { label: "Projects", path: "/projects", icon: FolderKanban },
  {
    label: "Reports",
    path: "/reports",
    roles: ["admin", "manager"],
    icon: BarChart3,
  },
  { label: "AI Assistant", path: "/ai-assistant", icon: Sparkles },
];

interface SidebarProps {
  isOpen: boolean; // only matters on mobile
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const auth = useContext(AuthContext);
  const roleName = auth?.user?.role?.name;

  // only show the items the logged-in user is allowed to see
  const visibleItems = navItems.filter(
    (item) => !item.roles || (roleName && item.roles.includes(roleName)),
  );

  // close the drawer when the Escape key is pressed
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  return (
    <>
      {/* Dark backdrop: mobile only. Click it to close the drawer. */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-slate-900/40 transition-opacity duration-300 lg:hidden  ${
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        className={`
          fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col bg-white p-4
           transition-transform duration-300 ease-in-out
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          lg:static  lg:translate-x-0 lg:border-r lg:border-slate-200
        `}
      >
        {/* Logo + close button */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-400 to-red-500 text-white ">
            <Upload size={20} />
          </div>
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto">
          {visibleItems.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              onClick={onClose} // after tapping a link on mobile, close the drawer
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? "bg-orange-50 font-medium text-orange-600"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={16}
                    className={isActive ? "text-orange-500" : "text-slate-400"}
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Quote card */}
        <div className="mt-4 rounded-xl border border-rose-100 bg-gradient-to-br from-orange-50 via-rose-50 to-indigo-50 p-4">
          <p className="font-serif text-xs italic leading-relaxed text-rose-800">
            “Success is the sum of small efforts, repeated day in and day out.”
          </p>
          <p className="mt-2 text-[10px] text-slate-400">— Robert Collier</p>
        </div>
      </aside>
    </>
  );
}

import { useContext, useEffect, useRef, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, ChevronRight, LogOut, Menu, UserPen } from "lucide-react";
import NotificationBell from "./NotificationBell";
import { BreadcrumbContext } from "@/context/BreadcrumbContext";

interface TopbarProps {
  onMenuClick: () => void;
}

// specify the page titles
const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/employees' : 'Employees',
  '/departments' : 'Departments',
  '/leave-requests': 'Leave Request',
  '/projects': 'Projects',
  '/reports': 'Reports',
  '/ai-assistant' : 'AI Assistant'
};

export default function Topbar({ onMenuClick }: TopbarProps) {
  const auth = useContext(AuthContext);
  const navigate = useNavigate();
  // get the path name
  const { pathname } = useLocation();
  const { detailName } = useContext(BreadcrumbContext);
 const [basePath, pageTitle] = Object.entries(PAGE_TITLES).find(
   ([path]) => pathname === path || pathname.startsWith(`${path}/`),
 ) ?? ["", ""];
  
const isDetailPage = basePath !== "" && pathname !== basePath;
  

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const firstName = auth?.user?.first_name ?? "";
  const lastName = auth?.user?.last_name ?? "";
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  // "Ana Reyes" -> "Ana R."
  const displayName = lastName
    ? `${firstName} ${lastName.charAt(0)}.`
    : firstName;

  // close the dropdown on outside click or Escape
  useEffect(() => {
    if (!menuOpen) return;

    const onMouseDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  async function handleLogout() {
    setMenuOpen(false);
    await auth?.logout();
    navigate("/login");
  }

  function handleEditProfile() {
    setMenuOpen(false);
    navigate('/profile');
    // TODO: navigate("/profile") once the edit profile page exists
  }

  return (
    <header className="flex items-center justify-between border-b bg-white px-3 py-3 sm:px-6">
      <div className="flex items-center gap-3">
        {/* Hamburger: visible below the lg breakpoint only */}
        <button
          onClick={onMenuClick}
          aria-label="Open menu"
          className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <Menu size={22} />
        </button>
        {isDetailPage ? (
          <>
            <Link
              to={basePath}
              className="text-slate-500 hover:text-slate-800 hover:underline"
            >
              {pageTitle}
            </Link>
            <ChevronRight size={14} className="shrink-0 text-slate-400" />
            <span className="truncate font-semibold text-slate-800">
              {detailName || "..."}
            </span>
          </>
        ) : (
          <span className="font-semibold text-slate-800">{pageTitle}</span>
        )}
      </div>

      <div className="flex items-center gap-4">
        <NotificationBell />
        {/* vertical divider */}
        <div className="hidden h-8 w-px bg-slate-200 sm:block" />

        <div ref={menuRef} className="relative">
          <button
            onClick={() => setMenuOpen((o) => !o)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className="flex items-center gap-3 rounded-xl p-1 pr-2 transition-colors hover:bg-slate-50"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-400 to-red-500 text-sm font-semibold text-white ring-2 ring-orange-100">
              {initials || "?"}
            </div>

            <div className="hidden flex-col items-start text-left leading-tight sm:flex">
              <span className="text-sm font-semibold text-slate-800">
                {displayName}
              </span>
              <span className="text-xs capitalize text-slate-400">
                {auth?.user?.role?.name}
              </span>
            </div>

            <ChevronDown
              size={16}
              className={`text-slate-400 transition-transform duration-200 ${
                menuOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 z-50 mt-2 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
            >
              <button
                role="menuitem"
                onClick={handleEditProfile}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                <UserPen size={16} className="text-slate-400" />
                Edit profile
              </button>
              <div className="my-1 h-px bg-slate-100" />
              <button
                role="menuitem"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"
              >
                <LogOut size={16} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

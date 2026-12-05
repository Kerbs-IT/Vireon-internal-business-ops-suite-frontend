import { useState, useCallback } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import { Toaster } from "./components/ui/toast";
import AiChatWidget from "./pages/AiChatWidget";
import { BreadcrumbProvider } from "./context/BreadcrumbContext";

export function Layout() {
  // The Layout owns this state because BOTH Topbar (opens) and Sidebar (closes) need it
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const openSidebar = useCallback(() => setSidebarOpen(true), []);
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-100">
      <BreadcrumbProvider>
        <Sidebar isOpen={sidebarOpen} onClose={closeSidebar} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onMenuClick={openSidebar} />
          <main className="flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-6">
            <Outlet />
            <AiChatWidget />
            <Toaster />
          </main>
        </div>
      </BreadcrumbProvider>
    </div>
  );
}

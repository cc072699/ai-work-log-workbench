import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  ListTodo,
  BarChart3,
  MessageSquare,
  Menu,
  X,
} from 'lucide-react';

interface NavItem {
  path: string;
  label: string;
  icon: React.ComponentType<{
    className?: string;
    strokeWidth?: number;
  }>;
}

const navItems: NavItem[] = [
  { path: '/dashboard', label: '今日工作台', icon: LayoutDashboard },
  { path: '/work-logs', label: '数据明细', icon: ListTodo },
  { path: '/reports', label: '分析报告', icon: BarChart3 },
  { path: '/ai-assistant', label: 'AI助手', icon: MessageSquare },
];

const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="flex h-screen w-full bg-background text-foreground">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-[var(--sidebar-border)] bg-[var(--sidebar)] text-[var(--sidebar-foreground)] transition-transform duration-200 md:static md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* App name */}
        <div className="flex h-16 items-center justify-between border-b border-[var(--sidebar-border)] px-5">
          <h1 className="font-display text-[18px] tracking-tight text-[var(--sidebar-foreground)]">
            汇黎智能工作台
          </h1>
          <button
            type="button"
            className="rounded-md p-1 text-[var(--sidebar-foreground)]/70 hover:bg-[var(--sidebar-accent)] hover:text-[var(--sidebar-foreground)] md:hidden"
            onClick={closeSidebar}
            aria-label="关闭侧栏"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item: NavItem) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={closeSidebar}
                className={({ isActive }) =>
                  `sidebar-nav-item flex items-center gap-3 rounded-md px-3 py-2.5 text-[14px] font-medium text-[var(--sidebar-foreground)]/80 hover:bg-[var(--sidebar-accent)] hover:text-[var(--sidebar-foreground)] ${
                    isActive ? 'active' : ''
                  }`
                }
              >
                <Icon className="h-5 w-5 flex-shrink-0" strokeWidth={1.75} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>

      {/* Main content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top bar - mobile only */}
        <header className="flex h-14 items-center border-b border-border bg-card px-4 md:hidden">
          <button
            type="button"
            className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
            onClick={() => setSidebarOpen(true)}
            aria-label="打开侧栏"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="ml-3 font-display text-[16px]">汇黎智能工作台</h1>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto p-6 rise">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;

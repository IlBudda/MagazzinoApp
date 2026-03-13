'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Package,
  Boxes,
  Truck,
  ShoppingCart,
  BarChart3,
  Users,
  LogOut,
} from 'lucide-react';
import { signOut, useSession } from 'next-auth/react';
import { useState, useEffect } from 'react';

const navItems = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { type: 'divider' },
  { name: 'Parti', href: '/parti', icon: Boxes },
  { name: 'Prodotti', href: '/prodotti', icon: Package },
  { name: 'Fornitori', href: '/fornitori', icon: Truck },
  { type: 'divider' },
  { name: 'Vendite', href: '/vendite', icon: ShoppingCart },
  { name: 'Report', href: '/report', icon: BarChart3 },
];

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const isAdmin = (session?.user as any)?.ruolo === 'ADMIN';

  const allNavItems = isAdmin
    ? [...navItems, { type: 'divider' }, { name: 'Utenti', href: '/utenti', icon: Users }]
    : navItems;

  const userName = session?.user?.name || '';
  const userRole = (session?.user as any)?.ruolo || 'VIEWER';

  // Initials from "Nome Cognome"
  const initials = userName
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'U';

  if (!isMounted) return null;

  return (
    /* Fixed left sidebar, exactly 256px (w-64) wide per design spec */
    <aside className="fixed inset-y-0 left-0 w-64 bg-white border-r border-gray-200 flex flex-col z-40">

      {/* Logo area */}
      <div className="h-16 flex items-center px-6 border-b border-gray-200 shrink-0">
        <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center mr-3">
          <Package className="w-5 h-5 text-white" />
        </div>
        <span className="text-lg font-bold text-gray-900">MagazzinoApp</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {allNavItems.map((item, index) => {
          if (item.type === 'divider') {
            return <div key={`div-${index}`} className="h-px bg-gray-200 my-2 mx-1" />;
          }

          const href = item.href as string;
          // Active if pathname starts with this route (exact match for dashboard)
          const isActive =
            href === '/dashboard'
              ? pathname === '/dashboard'
              : pathname.startsWith(href);

          return (
            <Link
              key={item.name}
              href={href}
              className={cn(
                'flex items-center px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-indigo-50 text-indigo-700 border-l-4 border-indigo-600 pl-2'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 border-l-4 border-transparent pl-2'
              )}
            >
              {item.icon && (
                <item.icon
                  className={cn(
                    'w-5 h-5 mr-3 shrink-0',
                    isActive ? 'text-indigo-600' : 'text-gray-400'
                  )}
                />
              )}
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* User footer */}
      <div className="p-4 border-t border-gray-200 shrink-0">
        <div className="flex items-center mb-3 px-1">
          {/* Avatar with initials */}
          <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-semibold text-sm mr-3 shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{userName}</p>
            <p className="text-xs text-gray-500">{userRole}</p>
          </div>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="w-full flex items-center px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4 mr-2 shrink-0" />
          Logout
        </button>
      </div>
    </aside>
  );
}

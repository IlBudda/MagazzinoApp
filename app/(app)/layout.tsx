import { Sidebar } from '@/components/Sidebar';
import { SessionProvider } from 'next-auth/react';

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SessionProvider>
      {/* Sidebar is fixed at left-0 w-64. Main must offset by ml-64. */}
      <Sidebar />
      <main className="ml-64 min-h-screen bg-gray-50 overflow-y-auto">
        <div className="p-8 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </SessionProvider>
  );
}

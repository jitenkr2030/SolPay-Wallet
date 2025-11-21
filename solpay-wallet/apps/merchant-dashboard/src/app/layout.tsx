'use client';

import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  FileText, 
  Activity, 
  Settings, 
  Key, 
  Webhook,
  LogOut
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../hooks';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Invoices', href: '/invoices', icon: FileText },
  { name: 'Transactions', href: '/transactions', icon: Activity },
  { name: 'API Keys', href: '/api-keys', icon: Key },
  { name: 'Webhooks', href: '/webhooks', icon: Webhook },
  { name: 'Settings', href: '/settings', icon: Settings },
];

function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { merchant, logout } = useAuth();

  // Don't show sidebar on login page
  if (pathname === '/login') {
    return children;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 w-64 h-full bg-white shadow-lg z-10">
        <div className="p-6 border-b">
          <h1 className="text-xl font-bold text-purple-600">SolPay</h1>
          <p className="text-sm text-gray-500">Merchant Portal</p>
        </div>

        <nav className="mt-6">
          {navigation.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 px-6 py-3 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-purple-50 text-purple-600 border-r-4 border-purple-600'
                    : 'text-gray-700 hover:bg-gray-50'
                )}
              >
                <Icon size={20} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {merchant && (
          <div className="absolute bottom-0 left-0 right-0 p-6 border-t">
            <div className="mb-3">
              <p className="text-sm font-medium text-gray-900 truncate">
                {merchant.businessName}
              </p>
              <p className="text-xs text-gray-500 truncate">{merchant.email}</p>
            </div>
            <button
              onClick={logout}
              className="flex items-center gap-2 text-sm text-red-600 hover:text-red-700 transition-colors"
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>
        )}
      </aside>

      {/* Main content */}
      <main className="ml-64 p-8">
        {children}
      </main>
    </div>
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <DashboardLayout>{children}</DashboardLayout>
        </Providers>
      </body>
    </html>
  );
}

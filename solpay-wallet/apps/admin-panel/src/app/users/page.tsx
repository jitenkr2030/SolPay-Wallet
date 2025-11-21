'use client';

import { useState } from 'react';
import { useUsers, useSuspendUser, useActivateUser, useVerifyKyc } from '@/hooks';
import { useFilterStore } from '@/lib/store';
import { Search, Filter, MoreVertical, CheckCircle, XCircle, Ban } from 'lucide-react';
import { Menu } from '@headlessui/react';
import { User } from '@/lib/types';

function UserStatusBadge({ status }: { status: string }) {
  const styles = {
    ACTIVE: 'badge-success',
    SUSPENDED: 'badge-danger',
    PENDING: 'badge-warning',
  };

  return (
    <span className={`badge ${styles[status as keyof typeof styles] || 'badge-gray'}`}>
      {status}
    </span>
  );
}

function KycStatusBadge({ status }: { status: string }) {
  const styles = {
    VERIFIED: 'badge-success',
    REJECTED: 'badge-danger',
    PENDING: 'badge-warning',
  };

  return (
    <span className={`badge ${styles[status as keyof typeof styles] || 'badge-gray'}`}>
      {status}
    </span>
  );
}

function UserActions({ user }: { user: User }) {
  const suspendUser = useSuspendUser();
  const activateUser = useActivateUser();
  const verifyKyc = useVerifyKyc();

  return (
    <Menu as="div" className="relative">
      <Menu.Button className="p-1 rounded hover:bg-gray-100">
        <MoreVertical className="h-5 w-5 text-gray-400" />
      </Menu.Button>
      <Menu.Items className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-100 py-1 z-10">
        {user.status === 'ACTIVE' && (
          <Menu.Item>
            {({ active }) => (
              <button
                onClick={() => suspendUser.mutate({ id: user.id, reason: 'Admin action' })}
                className={`${
                  active ? 'bg-gray-50' : ''
                } flex items-center gap-2 px-4 py-2 text-sm text-red-600 w-full`}
              >
                <Ban className="h-4 w-4" />
                Suspend User
              </button>
            )}
          </Menu.Item>
        )}
        {user.status === 'SUSPENDED' && (
          <Menu.Item>
            {({ active }) => (
              <button
                onClick={() => activateUser.mutate(user.id)}
                className={`${
                  active ? 'bg-gray-50' : ''
                } flex items-center gap-2 px-4 py-2 text-sm text-green-600 w-full`}
              >
                <CheckCircle className="h-4 w-4" />
                Activate User
              </button>
            )}
          </Menu.Item>
        )}
        {user.kycStatus === 'PENDING' && (
          <>
            <Menu.Item>
              {({ active }) => (
                <button
                  onClick={() => verifyKyc.mutate(user.id)}
                  className={`${
                    active ? 'bg-gray-50' : ''
                  } flex items-center gap-2 px-4 py-2 text-sm text-green-600 w-full`}
                >
                  <CheckCircle className="h-4 w-4" />
                  Verify KYC
                </button>
              )}
            </Menu.Item>
            <Menu.Item>
              {({ active }) => (
                <button
                  className={`${
                    active ? 'bg-gray-50' : ''
                  } flex items-center gap-2 px-4 py-2 text-sm text-red-600 w-full`}
                >
                  <XCircle className="h-4 w-4" />
                  Reject KYC
                </button>
              )}
            </Menu.Item>
          </>
        )}
      </Menu.Items>
    </Menu>
  );
}

export default function UsersPage() {
  const [page, setPage] = useState(1);
  const { users: filters, setUserFilters } = useFilterStore();
  
  const { data, isLoading } = useUsers({
    page,
    limit: 20,
    status: filters.status !== 'all' ? filters.status : undefined,
    role: filters.role !== 'all' ? filters.role : undefined,
  });

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Users</h1>
        <p className="text-gray-500">Manage platform users and KYC verification</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 mb-6">
        <div className="flex flex-wrap gap-4">
          {/* Search */}
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search users..."
                value={filters.search}
                onChange={(e) => setUserFilters({ search: e.target.value })}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          {/* Status Filter */}
          <select
            value={filters.status}
            onChange={(e) => setUserFilters({ status: e.target.value })}
            className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="all">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="PENDING">Pending</option>
          </select>

          {/* Role Filter */}
          <select
            value={filters.role}
            onChange={(e) => setUserFilters({ role: e.target.value })}
            className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="all">All Roles</option>
            <option value="USER">User</option>
            <option value="MERCHANT">Merchant</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead className="bg-gray-50">
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>KYC</th>
                  <th>Transactions</th>
                  <th>Volume (SOL)</th>
                  <th>Joined</th>
                  <th></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data?.data.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50">
                    <td>
                      <div>
                        <p className="font-medium text-gray-900">{user.name}</p>
                        <p className="text-gray-500 text-xs">{user.email}</p>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-info">{user.role}</span>
                    </td>
                    <td>
                      <UserStatusBadge status={user.status} />
                    </td>
                    <td>
                      <KycStatusBadge status={user.kycStatus} />
                    </td>
                    <td className="text-gray-900">{user.totalTransactions}</td>
                    <td className="text-gray-900">{user.totalVolume.toFixed(2)}</td>
                    <td className="text-gray-500">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      <UserActions user={user} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {data && data.pagination.totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Showing {(page - 1) * 20 + 1} to {Math.min(page * 20, data.pagination.total)} of{' '}
              {data.pagination.total} users
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                className="px-3 py-1 text-sm border border-gray-200 rounded disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page === data.pagination.totalPages}
                className="px-3 py-1 text-sm border border-gray-200 rounded disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

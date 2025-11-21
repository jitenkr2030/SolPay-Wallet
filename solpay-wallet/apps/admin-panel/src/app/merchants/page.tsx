'use client';

import { useState } from 'react';
import { useMerchants, useApproveMerchant, useRejectMerchant } from '@/hooks';
import { useFilterStore } from '@/lib/store';
import { Search, ExternalLink, CheckCircle, XCircle, MoreVertical } from 'lucide-react';
import { Menu } from '@headlessui/react';
import { Merchant } from '@/lib/types';

function MerchantStatusBadge({ status }: { status: string }) {
  const styles = {
    APPROVED: 'badge-success',
    REJECTED: 'badge-danger',
    PENDING: 'badge-warning',
    SUSPENDED: 'badge-gray',
  };

  return (
    <span className={`badge ${styles[status as keyof typeof styles] || 'badge-gray'}`}>
      {status}
    </span>
  );
}

function MerchantActions({ merchant }: { merchant: Merchant }) {
  const approveMerchant = useApproveMerchant();
  const rejectMerchant = useRejectMerchant();

  return (
    <Menu as="div" className="relative">
      <Menu.Button className="p-1 rounded hover:bg-gray-100">
        <MoreVertical className="h-5 w-5 text-gray-400" />
      </Menu.Button>
      <Menu.Items className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-100 py-1 z-10">
        {merchant.status === 'PENDING' && (
          <>
            <Menu.Item>
              {({ active }) => (
                <button
                  onClick={() => approveMerchant.mutate(merchant.id)}
                  className={`${
                    active ? 'bg-gray-50' : ''
                  } flex items-center gap-2 px-4 py-2 text-sm text-green-600 w-full`}
                >
                  <CheckCircle className="h-4 w-4" />
                  Approve
                </button>
              )}
            </Menu.Item>
            <Menu.Item>
              {({ active }) => (
                <button
                  onClick={() => rejectMerchant.mutate({ id: merchant.id, reason: 'Not approved' })}
                  className={`${
                    active ? 'bg-gray-50' : ''
                  } flex items-center gap-2 px-4 py-2 text-sm text-red-600 w-full`}
                >
                  <XCircle className="h-4 w-4" />
                  Reject
                </button>
              )}
            </Menu.Item>
          </>
        )}
        {merchant.website && (
          <Menu.Item>
            {({ active }) => (
              <a
                href={merchant.website}
                target="_blank"
                rel="noopener noreferrer"
                className={`${
                  active ? 'bg-gray-50' : ''
                } flex items-center gap-2 px-4 py-2 text-sm text-gray-600 w-full`}
              >
                <ExternalLink className="h-4 w-4" />
                Visit Website
              </a>
            )}
          </Menu.Item>
        )}
      </Menu.Items>
    </Menu>
  );
}

export default function MerchantsPage() {
  const [page, setPage] = useState(1);
  const { merchants: filters, setMerchantFilters } = useFilterStore();
  
  const { data, isLoading } = useMerchants({
    page,
    limit: 20,
    status: filters.status !== 'all' ? filters.status : undefined,
  });

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Merchants</h1>
        <p className="text-gray-500">Manage merchant applications and approvals</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 mb-6">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search merchants..."
                value={filters.search}
                onChange={(e) => setMerchantFilters({ search: e.target.value })}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          <select
            value={filters.status}
            onChange={(e) => setMerchantFilters({ status: e.target.value })}
            className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="all">All Status</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </div>
      </div>

      {/* Merchants Table */}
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
                  <th>Business</th>
                  <th>Contact</th>
                  <th>Status</th>
                  <th>Revenue (SOL)</th>
                  <th>Invoices</th>
                  <th>Applied</th>
                  <th></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data?.data.map((merchant) => (
                  <tr key={merchant.id} className="hover:bg-gray-50">
                    <td>
                      <div>
                        <p className="font-medium text-gray-900">{merchant.businessName}</p>
                        {merchant.website && (
                          <a
                            href={merchant.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary-600 text-xs hover:underline"
                          >
                            {merchant.website}
                          </a>
                        )}
                      </div>
                    </td>
                    <td>
                      <div>
                        <p className="text-gray-900">{merchant.user?.name}</p>
                        <p className="text-gray-500 text-xs">{merchant.businessEmail}</p>
                      </div>
                    </td>
                    <td>
                      <MerchantStatusBadge status={merchant.status} />
                    </td>
                    <td className="text-gray-900">{merchant.totalRevenue.toFixed(2)}</td>
                    <td className="text-gray-900">{merchant.totalInvoices}</td>
                    <td className="text-gray-500">
                      {new Date(merchant.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      <MerchantActions merchant={merchant} />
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
              {data.pagination.total} merchants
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

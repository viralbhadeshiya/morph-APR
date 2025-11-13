import { useState } from 'react';
import { useReimbursements, useReimbursementStats } from '../api/queries';
import { formatDistanceToNow } from 'date-fns';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#ef4444'];

export default function Reimbursements() {
  const [filter, setFilter] = useState<string>('all');
  
  // Build query params - don't include status if it's 'all'
  const queryParams = filter === 'all' 
    ? { limit: 100 } 
    : { status: filter, limit: 100 };
  
  const { data: reimbursementsData, isLoading } = useReimbursements(queryParams);
  const { data: statsData } = useReimbursementStats(30);

  if (isLoading) {
    return <div className="text-slate-400">Loading reimbursements...</div>;
  }

  const reimbursements = reimbursementsData?.data || [];
  const stats = statsData?.data;

  const chartData = stats?.byMarket.map((market: any, idx: number) => ({
    name: market.marketName,
    value: market.totalAmountUSD,
    color: COLORS[idx % COLORS.length],
  })) || [];

  const statusColors: { [key: string]: string } = {
    completed: 'bg-green-500/20 text-green-400',
    pending: 'bg-yellow-500/20 text-yellow-400',
    processing: 'bg-blue-500/20 text-blue-400',
    failed: 'bg-red-500/20 text-red-400',
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Reimbursements</h1>
        <p className="text-slate-400">Track all reimbursement transactions</p>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <h3 className="text-sm font-medium text-slate-400 mb-2">Total Reimbursements</h3>
            <p className="text-3xl font-bold text-white">{stats.totals.count}</p>
            <p className="text-sm text-slate-400 mt-1">Last 30 days</p>
          </div>
          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <h3 className="text-sm font-medium text-slate-400 mb-2">Total Amount</h3>
            <p className="text-3xl font-bold text-white">${(stats.totals.totalAmountUSD / 1000000).toFixed(2)}M</p>
            <p className="text-sm text-slate-400 mt-1">Last 30 days</p>
          </div>
          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <h3 className="text-sm font-medium text-slate-400 mb-2">Average per Day</h3>
            <p className="text-3xl font-bold text-white">
              ${(stats.totals.totalAmountUSD / 30 / 1000000).toFixed(2)}M
            </p>
            <p className="text-sm text-slate-400 mt-1">Based on 30 days</p>
          </div>
        </div>
      )}

      {/* Chart */}
      {chartData.length > 0 && (
        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <h2 className="text-lg font-semibold text-white mb-4">Reimbursements by Market</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {chartData.map((entry: any, index: number) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                formatter={(value: number) => `$${value.toFixed(2)}`}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Filter */}
      <div className="flex gap-2">
        {['all', 'completed', 'pending', 'processing', 'failed'].map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`
              px-4 py-2 rounded-lg text-sm font-medium transition-colors
              ${filter === status
                ? 'bg-primary-600 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }
            `}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>

      {/* Reimbursements Table */}
      <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-700/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">
                  Borrower
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">
                  Market
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">
                  Transaction
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">
                  Time
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700">
              {reimbursements.map((reimbursement: any) => (
                <tr key={reimbursement.id} className="hover:bg-slate-700/30 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-mono text-white">
                      {reimbursement.borrowerAddress.substring(0, 6)}...
                      {reimbursement.borrowerAddress.substring(38)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-white">{reimbursement.marketName}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-white">
                      {reimbursement.amountUSD 
                        ? `$${parseFloat(reimbursement.amountUSD).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : parseFloat(reimbursement.amount).toFixed(6)
                      }
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusColors[reimbursement.status]}`}>
                      {reimbursement.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {reimbursement.transactionHash ? (
                      <div className="text-sm font-mono text-blue-400">
                        {reimbursement.transactionHash.substring(0, 10)}...
                      </div>
                    ) : (
                      <div className="text-sm text-slate-500">-</div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-400">
                    {formatDistanceToNow(new Date(reimbursement.createdAt), { addSuffix: true })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}


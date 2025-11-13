import { Users, DollarSign, TrendingUp, AlertTriangle } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import StatCard from '../components/StatCard';
import AlertBanner from '../components/AlertBanner';
import { useOverviewMetrics, useMarketMetrics, useReimbursementHistory, useUnresolvedAlerts } from '../api/queries';

export default function Dashboard() {
  const { data: overview, isLoading: overviewLoading } = useOverviewMetrics();
  const { data: markets, isLoading: marketsLoading } = useMarketMetrics();
  const { data: reimbursementHistory } = useReimbursementHistory(30);
  const { data: alertsData } = useUnresolvedAlerts();

  if (overviewLoading || marketsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-400">Loading dashboard...</div>
      </div>
    );
  }

  const overviewData = overview?.data;
  const marketsData = markets?.data || [];
  const alerts = alertsData?.data || [];
  const historyData = reimbursementHistory?.data || [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Dashboard</h1>
        <p className="text-slate-400">Monitor APR caps and reimbursements across Morpho markets</p>
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold text-white mb-4">Active Alerts</h2>
          <AlertBanner alerts={alerts} />
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Active Borrowers"
          value={overviewData?.borrowers.total || 0}
          icon={Users}
          subtitle={`${overviewData?.borrowers.aboveCap || 0} above APR cap`}
          color="blue"
        />
        <StatCard
          title="Daily Reimbursement"
          value={`$${(overviewData?.reimbursements.dailyUSD || 0).toLocaleString()}`}
          icon={DollarSign}
          color="green"
        />
        <StatCard
          title="30-Day Reimbursement"
          value={`$${(overviewData?.reimbursements.last30DaysUSD || 0).toLocaleString()}`}
          icon={TrendingUp}
          color="green"
        />
        <StatCard
          title="Active Alerts"
          value={overviewData?.alerts.critical + overviewData?.alerts.warning || 0}
          icon={AlertTriangle}
          subtitle={`${overviewData?.alerts.critical || 0} critical`}
          color={overviewData?.alerts.critical > 0 ? 'red' : 'yellow'}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Reimbursement History */}
        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <h2 className="text-lg font-semibold text-white mb-4">Daily Reimbursements (30 Days)</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={historyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="date" stroke="#94a3b8" />
              <YAxis 
                stroke="#94a3b8" 
                tickFormatter={(value) => `$${(value / 1000000).toFixed(1)}M`}
              />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                labelStyle={{ color: '#e2e8f0' }}
                formatter={(value: number) => [`$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 'Amount (USD)']}
              />
              <Line type="monotone" dataKey="totalUSD" stroke="#0ea5e9" strokeWidth={2} name="Amount (USD)" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Market Breakdown */}
        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <h2 className="text-lg font-semibold text-white mb-4">Market Breakdown</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={marketsData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="name" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                labelStyle={{ color: '#e2e8f0' }}
              />
              <Legend />
              <Bar dataKey="activeBorrowers" fill="#0ea5e9" name="Active Borrowers" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Market Overview Table */}
      <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
        <div className="p-6 border-b border-slate-700">
          <h2 className="text-lg font-semibold text-white">Market Overview</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-700/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">
                  Market
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">
                  Borrow APR
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">
                  Utilization
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">
                  Total Borrow
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700">
              {marketsData.map((market: any) => (
                <tr key={market.id} className="hover:bg-slate-700/30 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-white">{market.name}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-white">{market.borrowAPR.toFixed(2)}%</div>
                    <div className="text-xs text-slate-400">Cap: {market.aprCap}%</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-white">{market.utilizationRate.toFixed(2)}%</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-white">{market.totalBorrow.toFixed(2)}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {market.isAboveDoubleCap ? (
                      <span className="px-2 py-1 text-xs font-medium rounded-full bg-red-500/20 text-red-400">
                        High APR
                      </span>
                    ) : market.borrowAPR > market.aprCap ? (
                      <span className="px-2 py-1 text-xs font-medium rounded-full bg-yellow-500/20 text-yellow-400">
                        Above Cap
                      </span>
                    ) : (
                      <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-500/20 text-green-400">
                        Normal
                      </span>
                    )}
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


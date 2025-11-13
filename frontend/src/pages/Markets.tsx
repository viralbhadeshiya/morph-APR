import { useMarketMetrics } from '../api/queries';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function Markets() {
  const { data: markets, isLoading } = useMarketMetrics();

  if (isLoading) {
    return <div className="text-slate-400">Loading markets...</div>;
  }

  const marketsData = markets?.data || [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Markets</h1>
        <p className="text-slate-400">Detailed view of all Morpho markets</p>
      </div>

      {/* Market Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {marketsData.map((market: any) => (
          <div key={market.id} className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-xl font-semibold text-white">{market.name}</h3>
                <p className="text-sm text-slate-400 mt-1">{market.id.substring(0, 10)}...</p>
              </div>
              {market.isAboveDoubleCap ? (
                <span className="px-3 py-1 text-sm font-medium rounded-full bg-red-500/20 text-red-400">
                  Critical
                </span>
              ) : market.borrowAPR > market.aprCap ? (
                <span className="px-3 py-1 text-sm font-medium rounded-full bg-yellow-500/20 text-yellow-400">
                  Above Cap
                </span>
              ) : (
                <span className="px-3 py-1 text-sm font-medium rounded-full bg-green-500/20 text-green-400">
                  Normal
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-sm text-slate-400">Borrow APR</p>
                <p className="text-2xl font-bold text-white">{market.borrowAPR.toFixed(2)}%</p>
                <p className="text-xs text-slate-500">Cap: {market.aprCap}%</p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Supply APR</p>
                <p className="text-2xl font-bold text-white">{market.supplyAPR.toFixed(2)}%</p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Utilization</p>
                <p className="text-2xl font-bold text-white">{market.utilizationRate.toFixed(2)}%</p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Active Borrowers</p>
                <p className="text-2xl font-bold text-white">{market.activeBorrowers}</p>
              </div>
            </div>

            <div className="border-t border-slate-700 pt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Total Supply</span>
                <span className="text-white">{(market.totalSupply / 1000000).toFixed(2)}M</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Total Borrow</span>
                <span className="text-white">{(market.totalBorrow / 1000000).toFixed(2)}M</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">7-Day Reimbursement</span>
                <span className="text-white">${market.last7DaysReimbursementUSD.toFixed(2)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Market Comparison Chart */}
      <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
        <h2 className="text-lg font-semibold text-white mb-4">APR Comparison</h2>
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={marketsData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="name" stroke="#94a3b8" />
            <YAxis stroke="#94a3b8" label={{ value: 'APR %', angle: -90, position: 'insideLeft' }} />
            <Tooltip
              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
              labelStyle={{ color: '#e2e8f0' }}
              formatter={(value: number) => `${value.toFixed(2)}%`}
            />
            <Bar dataKey="borrowAPR" fill="#0ea5e9" name="Borrow APR" />
            <Bar dataKey="supplyAPR" fill="#10b981" name="Supply APR" />
            <Bar dataKey="aprCap" fill="#f59e0b" name="APR Cap" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}


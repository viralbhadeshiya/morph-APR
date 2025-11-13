import { useState } from 'react';
import { useRecentAlerts } from '../api/queries';
import { formatDistanceToNow } from 'date-fns';
import { AlertTriangle, AlertCircle, Info, CheckCircle } from 'lucide-react';

export default function Alerts() {
  const [showResolved, setShowResolved] = useState(false);
  const { data, isLoading } = useRecentAlerts(100);

  if (isLoading) {
    return <div className="text-slate-400">Loading alerts...</div>;
  }

  const allAlerts = data?.data || [];
  const alerts = showResolved 
    ? allAlerts 
    : allAlerts.filter((alert: any) => !alert.isResolved);

  const severityIcons: { [key: string]: any } = {
    critical: AlertTriangle,
    warning: AlertCircle,
    info: Info,
  };

  const severityColors: { [key: string]: string } = {
    critical: 'bg-red-500/10 border-red-500/50 text-red-400',
    warning: 'bg-yellow-500/10 border-yellow-500/50 text-yellow-400',
    info: 'bg-blue-500/10 border-blue-500/50 text-blue-400',
  };

  const unresolvedCount = allAlerts.filter((a: any) => !a.isResolved).length;
  const criticalCount = allAlerts.filter((a: any) => !a.isResolved && a.severity === 'critical').length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Alerts</h1>
        <p className="text-slate-400">
          {unresolvedCount} unresolved alerts
          {criticalCount > 0 && ` (${criticalCount} critical)`}
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-red-500/10">
              <AlertTriangle className="w-6 h-6 text-red-400" />
            </div>
            <div>
              <p className="text-sm text-slate-400">Critical Alerts</p>
              <p className="text-2xl font-bold text-white">{criticalCount}</p>
            </div>
          </div>
        </div>
        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-yellow-500/10">
              <AlertCircle className="w-6 h-6 text-yellow-400" />
            </div>
            <div>
              <p className="text-sm text-slate-400">Warnings</p>
              <p className="text-2xl font-bold text-white">
                {allAlerts.filter((a: any) => !a.isResolved && a.severity === 'warning').length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-green-500/10">
              <CheckCircle className="w-6 h-6 text-green-400" />
            </div>
            <div>
              <p className="text-sm text-slate-400">Resolved (24h)</p>
              <p className="text-2xl font-bold text-white">
                {allAlerts.filter((a: any) => a.isResolved).length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Toggle */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => setShowResolved(!showResolved)}
          className={`
            px-4 py-2 rounded-lg text-sm font-medium transition-colors
            ${showResolved
              ? 'bg-primary-600 text-white'
              : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }
          `}
        >
          {showResolved ? 'Showing All' : 'Show Resolved'}
        </button>
      </div>

      {/* Alerts List */}
      <div className="space-y-4">
        {alerts.map((alert: any) => {
          const Icon = severityIcons[alert.severity];
          const colorClass = severityColors[alert.severity];

          return (
            <div
              key={alert.id}
              className={`
                rounded-lg p-6 border
                ${colorClass}
                ${alert.isResolved ? 'opacity-60' : ''}
              `}
            >
              <div className="flex items-start gap-4">
                <Icon className="w-6 h-6 flex-shrink-0 mt-1" />
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-xs font-bold uppercase">
                      {alert.severity}
                    </span>
                    {alert.marketName && (
                      <span className="text-sm opacity-75">• {alert.marketName}</span>
                    )}
                    {alert.isResolved && (
                      <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-500/20 text-green-400">
                        Resolved
                      </span>
                    )}
                  </div>
                  <p className="text-base mb-2">{alert.message}</p>
                  <div className="flex items-center gap-4 text-sm opacity-75">
                    <span>
                      {formatDistanceToNow(new Date(alert.createdAt), { addSuffix: true })}
                    </span>
                    {alert.isResolved && alert.resolvedAt && (
                      <span>
                        • Resolved {formatDistanceToNow(new Date(alert.resolvedAt), { addSuffix: true })}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {alerts.length === 0 && (
          <div className="bg-slate-800 rounded-lg p-12 text-center border border-slate-700">
            <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">All Clear!</h3>
            <p className="text-slate-400">
              {showResolved 
                ? 'No alerts found'
                : 'No unresolved alerts at the moment'
              }
            </p>
          </div>
        )}
      </div>
    </div>
  );
}


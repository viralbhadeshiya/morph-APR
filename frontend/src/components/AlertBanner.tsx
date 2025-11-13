import { AlertTriangle, AlertCircle, Info } from 'lucide-react';

interface Alert {
  id: number;
  severity: 'critical' | 'warning' | 'info';
  message: string;
  marketName?: string;
}

interface AlertBannerProps {
  alerts: Alert[];
}

const severityConfig = {
  critical: {
    icon: AlertTriangle,
    bgColor: 'bg-red-500/10',
    borderColor: 'border-red-500/50',
    textColor: 'text-red-400',
    iconColor: 'text-red-500',
  },
  warning: {
    icon: AlertCircle,
    bgColor: 'bg-yellow-500/10',
    borderColor: 'border-yellow-500/50',
    textColor: 'text-yellow-400',
    iconColor: 'text-yellow-500',
  },
  info: {
    icon: Info,
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/50',
    textColor: 'text-blue-400',
    iconColor: 'text-blue-500',
  },
};

export default function AlertBanner({ alerts }: AlertBannerProps) {
  if (alerts.length === 0) return null;

  return (
    <div className="space-y-3">
      {alerts.map((alert) => {
        const config = severityConfig[alert.severity];
        const Icon = config.icon;

        return (
          <div
            key={alert.id}
            className={`
              ${config.bgColor} ${config.borderColor}
              border rounded-lg p-4 flex items-start gap-3
            `}
          >
            <Icon className={`w-5 h-5 ${config.iconColor} flex-shrink-0 mt-0.5`} />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className={`font-semibold ${config.textColor} uppercase text-xs`}>
                  {alert.severity}
                </span>
                {alert.marketName && (
                  <span className="text-slate-400 text-sm">• {alert.marketName}</span>
                )}
              </div>
              <p className={`${config.textColor} mt-1`}>{alert.message}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}


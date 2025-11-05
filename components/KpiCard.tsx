import type { FC } from 'react';
import React from 'react';
import type { KPI, SettingsConfig } from '../types';

interface KpiCardProps {
    kpi: KPI;
    settings: SettingsConfig;
}

const KpiCard: FC<KpiCardProps> = ({ kpi, settings }) => {
    const indicatorColor = {
        success: 'bg-success',
        warning: 'bg-warning',
        danger: 'bg-danger',
    };

    const formatValue = (value: string | number) => {
        if (typeof value === 'number') {
            return new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: settings.currency,
            }).format(value);
        }
        return value;
    };
    
    return (
        <div className="bg-card p-5 rounded-xl shadow-sm border border-border relative overflow-hidden">
            {kpi.indicator && (
                <div className={`absolute top-0 left-0 h-full w-1.5 ${indicatorColor[kpi.indicator]}`}></div>
            )}
            <div className="pl-4">
                <div className="flex justify-between items-center">
                    <p className="text-sm font-medium text-muted-foreground">{kpi.title}</p>
                    {kpi.change && (
                        <span className={`text-xs font-bold ${kpi.changeType === 'increase' ? 'text-success' : 'text-danger'}`}>
                            {kpi.change}
                        </span>
                    )}
                </div>
                <p className="text-2xl font-bold mt-1 text-foreground">{formatValue(kpi.value)}</p>
                {kpi.description && (
                    <p className="text-xs text-muted-foreground mt-2">{kpi.description}</p>
                )}
            </div>
        </div>
    );
};

export default KpiCard;
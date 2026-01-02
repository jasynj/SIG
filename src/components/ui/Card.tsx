import clsx from 'clsx';
import type { ReactNode } from 'react';

interface CardProps {
    children: ReactNode;
    className?: string;
    padding?: 'none' | 'sm' | 'md' | 'lg';
}

export function Card({ children, className, padding = 'md' }: CardProps) {
    return (
        <div
            className={clsx(
                'bg-white rounded-xl border border-slate-200 shadow-sm',
                {
                    'p-0': padding === 'none',
                    'p-4': padding === 'sm',
                    'p-6': padding === 'md',
                    'p-8': padding === 'lg',
                },
                className
            )}
        >
            {children}
        </div>
    );
}

interface MetricCardProps {
    title: string;
    value: string | number;
    subtitle?: string;
    trend?: 'up' | 'down' | 'neutral';
    trendValue?: string;
    icon?: ReactNode;
    className?: string;
}

export function MetricCard({ title, value, subtitle, trend, trendValue, icon, className }: MetricCardProps) {
    return (
        <Card className={clsx('relative overflow-hidden', className)}>
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-sm font-medium text-slate-500">{title}</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
                    {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
                    {trend && trendValue && (
                        <div className="mt-2 flex items-center gap-1">
                            <span
                                className={clsx('text-sm font-medium', {
                                    'text-green-600': trend === 'up',
                                    'text-red-600': trend === 'down',
                                    'text-slate-500': trend === 'neutral',
                                })}
                            >
                                {trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→'} {trendValue}
                            </span>
                        </div>
                    )}
                </div>
                {icon && (
                    <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                        {icon}
                    </div>
                )}
            </div>
        </Card>
    );
}

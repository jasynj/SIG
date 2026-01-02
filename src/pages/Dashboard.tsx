import React from 'react';
import { MetricCard, Card } from '../components/ui';
import { EquityCurve } from '../components/charts/EquityCurve';
import { useQuantSimStore, selectAggregateMetrics, selectLatestRun } from '../store/quantsim';
import { Link } from 'react-router-dom';
import { TrendingUp, BarChart3, Activity, Target, AlertTriangle, ArrowRight } from 'lucide-react';

export function DashboardPage() {
    const runs = useQuantSimStore(state => state.runs);
    const metrics = useQuantSimStore(selectAggregateMetrics);
    const latestRun = useQuantSimStore(selectLatestRun);

    const completedRuns = runs.filter(r => r.status === 'completed');
    const failedRuns = runs.filter(r => r.status === 'failed');

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
                    <p className="text-slate-500">Overview of your trading strategies and performance</p>
                </div>
                <Link
                    to="/backtest"
                    className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                >
                    New Backtest
                    <ArrowRight className="ml-2 w-4 h-4" />
                </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <MetricCard
                    title="Total Runs"
                    value={runs.length}
                    subtitle={`${completedRuns.length} completed`}
                    icon={<BarChart3 className="w-5 h-5" />}
                />
                <MetricCard
                    title="Latest Return"
                    value={metrics ? `${(metrics.totalReturn * 100).toFixed(2)}%` : '-'}
                    trend={metrics && metrics.totalReturn >= 0 ? 'up' : metrics ? 'down' : undefined}
                    icon={<TrendingUp className="w-5 h-5" />}
                />
                <MetricCard
                    title="Best Sharpe"
                    value={completedRuns.length > 0
                        ? Math.max(...completedRuns.map(r => r.results?.metrics.sharpeRatio ?? 0)).toFixed(2)
                        : '-'
                    }
                    icon={<Activity className="w-5 h-5" />}
                />
                <MetricCard
                    title="Win Rate (Avg)"
                    value={completedRuns.length > 0
                        ? `${(completedRuns.reduce((sum, r) => sum + (r.results?.metrics.winRate ?? 0), 0) / completedRuns.length * 100).toFixed(1)}%`
                        : '-'
                    }
                    icon={<Target className="w-5 h-5" />}
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-semibold text-slate-900">Latest Equity Curve</h2>
                        {latestRun && (
                            <Link
                                to={`/runs?id=${latestRun.id}`}
                                className="text-sm text-indigo-600 hover:text-indigo-700"
                            >
                                View Details →
                            </Link>
                        )}
                    </div>
                    {latestRun?.results?.equityCurve ? (
                        <>
                            <EquityCurve data={latestRun.results.equityCurve} height={280} />
                            <div className="mt-4 flex justify-between text-sm text-slate-500">
                                <span>{latestRun.config.strategy.name}</span>
                                <span>{latestRun.config.universe.join(', ')}</span>
                            </div>
                        </>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-64 text-slate-400">
                            <BarChart3 className="w-12 h-12 mb-3" />
                            <p>No backtest results yet</p>
                            <Link
                                to="/backtest"
                                className="mt-2 text-indigo-600 hover:text-indigo-700"
                            >
                                Run your first backtest
                            </Link>
                        </div>
                    )}
                </Card>

                <Card>
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-semibold text-slate-900">Recent Runs</h2>
                        <Link
                            to="/runs"
                            className="text-sm text-indigo-600 hover:text-indigo-700"
                        >
                            View All →
                        </Link>
                    </div>
                    {runs.length === 0 ? (
                        <div className="text-center py-8 text-slate-400">
                            <p>No runs yet</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {runs.slice(0, 5).map(run => (
                                <Link
                                    key={run.id}
                                    to={`/runs?id=${run.id}`}
                                    className="block p-3 rounded-lg border border-slate-100 hover:border-slate-200 hover:bg-slate-50 transition-all"
                                >
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-medium text-slate-900 text-sm">{run.config.strategy.name}</p>
                                            <p className="text-xs text-slate-500">{run.config.strategy.type}</p>
                                        </div>
                                        {run.results?.metrics && (
                                            <span className={`text-sm font-medium ${run.results.metrics.totalReturn >= 0 ? 'text-green-600' : 'text-red-600'
                                                }`}>
                                                {run.results.metrics.totalReturn >= 0 ? '+' : ''}
                                                {(run.results.metrics.totalReturn * 100).toFixed(2)}%
                                            </span>
                                        )}
                                        {run.status === 'failed' && (
                                            <span className="text-red-600 text-sm">Failed</span>
                                        )}
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </Card>
            </div>

            {failedRuns.length > 0 && (
                <Card className="bg-amber-50 border-amber-200">
                    <div className="flex items-start gap-3">
                        <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />
                        <div>
                            <h3 className="font-medium text-amber-900">
                                {failedRuns.length} failed run{failedRuns.length > 1 ? 's' : ''}
                            </h3>
                            <p className="text-sm text-amber-700 mt-1">
                                Check your strategy parameters or contact support if issues persist.
                            </p>
                        </div>
                    </div>
                </Card>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Link
                    to="/backtest"
                    className="p-4 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 transition-all group"
                >
                    <h3 className="font-medium text-slate-900 group-hover:text-indigo-600">
                        Create Strategy
                    </h3>
                    <p className="text-sm text-slate-500 mt-1">
                        Build and backtest a new trading strategy
                    </p>
                </Link>
                <Link
                    to="/runs"
                    className="p-4 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 transition-all group"
                >
                    <h3 className="font-medium text-slate-900 group-hover:text-indigo-600">
                        View All Runs
                    </h3>
                    <p className="text-sm text-slate-500 mt-1">
                        Browse and compare backtest results
                    </p>
                </Link>
                <Link
                    to="/strategies"
                    className="p-4 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 transition-all group"
                >
                    <h3 className="font-medium text-slate-900 group-hover:text-indigo-600">
                        Manage Strategies
                    </h3>
                    <p className="text-sm text-slate-500 mt-1">
                        Edit and organize your strategy library
                    </p>
                </Link>
            </div>
        </div>
    );
}

import React from 'react';
import { Card, Button } from '../components/ui';
import { useQuantSimStore } from '../store/quantsim';
import { Link } from 'react-router-dom';
import clsx from 'clsx';

export function StrategiesPage() {
    const strategies = useQuantSimStore(state => state.strategies);
    const runs = useQuantSimStore(state => state.runs);
    const deleteStrategy = useQuantSimStore(state => state.deleteStrategy);

    const getStrategyStats = (strategyId: string) => {
        const strategyRuns = runs.filter(r => r.config.strategyId === strategyId);
        const completedRuns = strategyRuns.filter(r => r.status === 'completed');

        if (completedRuns.length === 0) return null;

        const avgReturn = completedRuns.reduce((sum, r) => sum + (r.results?.metrics.totalReturn ?? 0), 0) / completedRuns.length;
        const bestReturn = Math.max(...completedRuns.map(r => r.results?.metrics.totalReturn ?? -Infinity));

        return {
            totalRuns: strategyRuns.length,
            completedRuns: completedRuns.length,
            avgReturn,
            bestReturn,
        };
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Strategies</h1>
                    <p className="text-slate-500">Manage and track your trading strategies</p>
                </div>
                <Link to="/backtest">
                    <Button>Create Strategy</Button>
                </Link>
            </div>

            {strategies.length === 0 ? (
                <Card className="text-center py-12">
                    <div className="text-slate-400 mb-4">
                        <svg className="w-12 h-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-medium text-slate-900">No strategies yet</h3>
                    <p className="text-slate-500 mt-1">Create your first strategy to start backtesting</p>
                    <Link to="/backtest" className="inline-block mt-4">
                        <Button>Create Strategy</Button>
                    </Link>
                </Card>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {strategies.map(strategy => {
                        const stats = getStrategyStats(strategy.id);

                        return (
                            <Card key={strategy.id} className="hover:shadow-md transition-shadow">
                                <div className="flex justify-between items-start mb-3">
                                    <div>
                                        <h3 className="font-semibold text-slate-900">{strategy.name}</h3>
                                        <span className={clsx(
                                            'inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium',
                                            {
                                                'bg-blue-100 text-blue-700': strategy.type === 'momentum',
                                                'bg-purple-100 text-purple-700': strategy.type === 'mean_reversion',
                                                'bg-green-100 text-green-700': strategy.type === 'pairs_trading',
                                            }
                                        )}>
                                            {strategy.type.replace('_', ' ')}
                                        </span>
                                    </div>
                                    <button
                                        onClick={() => deleteStrategy(strategy.id)}
                                        className="text-slate-400 hover:text-red-600 transition-colors"
                                    >
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                    </button>
                                </div>

                                {strategy.description && (
                                    <p className="text-sm text-slate-500 mb-3">{strategy.description}</p>
                                )}

                                {stats ? (
                                    <div className="border-t border-slate-100 pt-3 mt-3">
                                        <div className="grid grid-cols-2 gap-2 text-sm">
                                            <div>
                                                <p className="text-slate-500">Runs</p>
                                                <p className="font-medium">{stats.totalRuns}</p>
                                            </div>
                                            <div>
                                                <p className="text-slate-500">Avg Return</p>
                                                <p className={clsx('font-medium', stats.avgReturn >= 0 ? 'text-green-600' : 'text-red-600')}>
                                                    {(stats.avgReturn * 100).toFixed(2)}%
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-slate-500">Best Return</p>
                                                <p className={clsx('font-medium', stats.bestReturn >= 0 ? 'text-green-600' : 'text-red-600')}>
                                                    {(stats.bestReturn * 100).toFixed(2)}%
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="border-t border-slate-100 pt-3 mt-3 text-sm text-slate-500">
                                        No runs yet
                                    </div>
                                )}

                                <div className="mt-4 text-xs text-slate-400">
                                    Created {new Date(strategy.createdAt).toLocaleDateString()}
                                </div>
                            </Card>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

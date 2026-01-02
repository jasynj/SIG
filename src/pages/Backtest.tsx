import React from 'react';
import { StrategyForm } from '../components/backtest';
import { Card } from '../components/ui';

export function BacktestPage() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">Create Backtest</h1>
                <p className="text-slate-500">Configure and run a new backtest with your strategy</p>
            </div>

            <Card className="bg-indigo-50 border-indigo-200">
                <div className="flex gap-3">
                    <div className="text-indigo-600">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    </div>
                    <div className="text-sm">
                        <p className="font-medium text-indigo-900">Using Mock Data</p>
                        <p className="text-indigo-700 mt-1">
                            This backtest uses simulated OHLCV data for demonstration.
                        </p>
                    </div>
                </div>
            </Card>

            <StrategyForm />
        </div>
    );
}

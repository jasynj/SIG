import React from 'react';
import { Card } from '../ui';
import { EquityCurve } from '../charts/EquityCurve';
import type { BacktestRun, PerformanceMetrics } from '../../types';
import clsx from 'clsx';

interface RunCardProps {
  run: BacktestRun;
  isSelected?: boolean;
  onClick?: () => void;
}

function formatPercent(value: number, decimals = 2): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

function formatNumber(value: number, decimals = 2): string {
  return value.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

function MetricRow({ label, value, highlight, positive }: {
  label: string;
  value: string;
  highlight?: boolean;
  positive?: boolean;
}) {
  return (
    <div className="flex justify-between items-center py-2 border-b border-slate-100 last:border-0">
      <span className="text-sm text-slate-600">{label}</span>
      <span className={clsx(
        'font-medium',
        highlight && positive !== undefined && (positive ? 'text-green-600' : 'text-red-600'),
        !highlight && 'text-slate-900'
      )}>
        {value}
      </span>
    </div>
  );
}

export function RunCard({ run, isSelected, onClick }: RunCardProps) {
  const { results, config } = run;

  if (run.status === 'failed') {
    return (
      <Card className="bg-red-50 border-red-200">
        <h3 className="text-lg font-semibold text-red-900">Backtest Failed</h3>
        <p className="text-red-700 mt-2">{run.error}</p>
      </Card>
    );
  }

  if (run.status === 'running') {
    return (
      <Card>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
          <span className="ml-3 text-slate-600">Running backtest...</span>
        </div>
      </Card>
    );
  }

  if (!results) {
    return (
      <Card>
        <p className="text-slate-500 text-center py-8">No results available</p>
      </Card>
    );
  }

  const metrics = results.metrics;
  const pnL = results.equityCurve.length > 0
    ? results.equityCurve[results.equityCurve.length - 1].totalValue - config.initialCapital
    : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className={clsx('text-center', pnL >= 0 ? 'border-green-200' : 'border-red-200')}>
          <p className="text-sm text-slate-500">Total P&L</p>
          <p className={clsx('text-2xl font-bold', pnL >= 0 ? 'text-green-600' : 'text-red-600')}>
            {formatCurrency(pnL)}
          </p>
          <p className={clsx('text-sm', pnL >= 0 ? 'text-green-600' : 'text-red-600')}>
            {formatPercent(metrics.totalReturn)}
          </p>
        </Card>

        <Card className="text-center">
          <p className="text-sm text-slate-500">Sharpe Ratio</p>
          <p className={clsx('text-2xl font-bold',
            metrics.sharpeRatio >= 1 ? 'text-green-600' :
              metrics.sharpeRatio >= 0 ? 'text-slate-900' : 'text-red-600'
          )}>
            {formatNumber(metrics.sharpeRatio)}
          </p>
          <p className="text-sm text-slate-500">Risk-adjusted</p>
        </Card>

        <Card className="text-center">
          <p className="text-sm text-slate-500">Max Drawdown</p>
          <p className="text-2xl font-bold text-red-600">
            {formatPercent(metrics.maxDrawdown)}
          </p>
          <p className="text-sm text-slate-500">Peak to trough</p>
        </Card>

        <Card className="text-center">
          <p className="text-sm text-slate-500">Win Rate</p>
          <p className={clsx('text-2xl font-bold',
            metrics.winRate >= 0.5 ? 'text-green-600' : 'text-amber-600'
          )}>
            {formatPercent(metrics.winRate)}
          </p>
          <p className="text-sm text-slate-500">{metrics.totalTrades} trades</p>
        </Card>
      </div>

      <Card>
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Equity Curve</h3>
        <EquityCurve data={results.equityCurve} height={250} />
        <div className="flex justify-between mt-4 text-sm text-slate-500">
          <span>{config.startDate}</span>
          <span>Initial: {formatCurrency(config.initialCapital)}</span>
          <span>{config.endDate}</span>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Performance Metrics</h3>
          <MetricRow label="Total Return" value={formatPercent(metrics.totalReturn)} highlight positive={metrics.totalReturn >= 0} />
          <MetricRow label="Annualized Return" value={formatPercent(metrics.annualizedReturn)} highlight positive={metrics.annualizedReturn >= 0} />
          <MetricRow label="Volatility (Ann.)" value={formatPercent(metrics.volatility)} />
          <MetricRow label="Sharpe Ratio" value={formatNumber(metrics.sharpeRatio)} highlight positive={metrics.sharpeRatio >= 0} />
          <MetricRow label="Sortino Ratio" value={formatNumber(metrics.sortinoRatio)} highlight positive={metrics.sortinoRatio >= 0} />
          <MetricRow label="Calmar Ratio" value={formatNumber(metrics.calmarRatio)} />
        </Card>

        <Card>
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Risk Metrics</h3>
          <MetricRow label="Max Drawdown" value={formatPercent(metrics.maxDrawdown)} />
          <MetricRow label="Drawdown Duration" value={`${metrics.maxDrawdownDuration} days`} />
          <MetricRow label="Current Drawdown" value={formatPercent(metrics.currentDrawdown)} />
          <MetricRow label="Average Exposure" value={formatPercent(metrics.avgExposure)} />
          <MetricRow label="Skewness" value={formatNumber(metrics.skewness, 3)} />
          <MetricRow label="Kurtosis" value={formatNumber(metrics.kurtosis, 3)} />
        </Card>

        <Card>
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Trade Statistics</h3>
          <MetricRow label="Total Trades" value={metrics.totalTrades.toString()} />
          <MetricRow label="Win Rate" value={formatPercent(metrics.winRate)} highlight positive={metrics.winRate >= 0.5} />
          <MetricRow label="Profit Factor" value={formatNumber(metrics.profitFactor)} highlight positive={metrics.profitFactor >= 1} />
          <MetricRow label="Avg Win" value={formatCurrency(metrics.avgWin)} />
          <MetricRow label="Avg Loss" value={formatCurrency(metrics.avgLoss)} />
          <MetricRow label="Avg Holding Period" value={`${formatNumber(metrics.avgHoldingPeriod, 0)} bars`} />
        </Card>

        <Card>
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Performance by Ticker</h3>
          {results.byTicker.length === 0 ? (
            <p className="text-slate-500 text-center py-4">No trades executed</p>
          ) : (
            <div className="space-y-2">
              {results.byTicker.map(ticker => (
                <div key={ticker.ticker} className="flex justify-between items-center py-2 border-b border-slate-100 last:border-0">
                  <div>
                    <span className="font-medium text-slate-900">{ticker.ticker}</span>
                    <span className="text-sm text-slate-500 ml-2">{ticker.trades} trades</span>
                  </div>
                  <div className="text-right">
                    <span className={clsx('font-medium', ticker.totalPnL >= 0 ? 'text-green-600' : 'text-red-600')}>
                      {formatCurrency(ticker.totalPnL)}
                    </span>
                    <span className="text-sm text-slate-500 ml-2">
                      {formatPercent(ticker.winRate)} win
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card>
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Recent Trades</h3>
        {results.trades.length === 0 ? (
          <p className="text-slate-500 text-center py-8">No trades executed</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-2 px-3 font-medium text-slate-600">Ticker</th>
                  <th className="text-left py-2 px-3 font-medium text-slate-600">Side</th>
                  <th className="text-right py-2 px-3 font-medium text-slate-600">Entry</th>
                  <th className="text-right py-2 px-3 font-medium text-slate-600">Exit</th>
                  <th className="text-right py-2 px-3 font-medium text-slate-600">Qty</th>
                  <th className="text-right py-2 px-3 font-medium text-slate-600">P&L</th>
                  <th className="text-right py-2 px-3 font-medium text-slate-600">Return</th>
                </tr>
              </thead>
              <tbody>
                {results.trades.slice(0, 20).map(trade => (
                  <tr key={trade.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-2 px-3 font-medium">{trade.ticker}</td>
                    <td className="py-2 px-3">
                      <span className={clsx(
                        'px-2 py-0.5 rounded text-xs font-medium',
                        trade.side === 'buy' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                      )}>
                        {trade.side.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right">${formatNumber(trade.entryPrice)}</td>
                    <td className="py-2 px-3 text-right">
                      {trade.exitPrice ? `$${formatNumber(trade.exitPrice)}` : '-'}
                    </td>
                    <td className="py-2 px-3 text-right">{trade.quantity}</td>
                    <td className={clsx('py-2 px-3 text-right font-medium',
                      trade.pnL >= 0 ? 'text-green-600' : 'text-red-600'
                    )}>
                      {formatCurrency(trade.pnL)}
                    </td>
                    <td className={clsx('py-2 px-3 text-right',
                      trade.pnLPercent >= 0 ? 'text-green-600' : 'text-red-600'
                    )}>
                      {trade.pnLPercent.toFixed(2)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {results.trades.length > 20 && (
              <p className="text-center text-sm text-slate-500 py-2">
                Showing 20 of {results.trades.length} trades
              </p>
            )}
          </div>
        )}
      </Card>

      <Card className="bg-slate-50">
        <h3 className="text-sm font-semibold text-slate-700 mb-2">Run Metadata</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-slate-500">Run ID:</span>
            <span className="ml-2 font-mono text-slate-700">{run.id.slice(0, 12)}</span>
          </div>
          <div>
            <span className="text-slate-500">Strategy:</span>
            <span className="ml-2 text-slate-700">{config.strategy.name}</span>
          </div>
          <div>
            <span className="text-slate-500">Engine:</span>
            <span className="ml-2 text-slate-700">v{run.metadata.engineVersion}</span>
          </div>
          <div>
            <span className="text-slate-500">Data:</span>
            <span className="ml-2 text-slate-700">{run.metadata.datasetVersion}</span>
          </div>
        </div>
      </Card>
    </div>
  );
}

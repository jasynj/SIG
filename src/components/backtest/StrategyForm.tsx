import React from 'react';
import { useState } from 'react';
import { Button, Input, Select, Card } from '../ui';
import { 
  useQuantSimStore, 
  getDefaultParams, 
  getDefaultCostModel, 
  getDefaultRiskConstraints,
  getDefaultPositionSizing 
} from '../../store/quantsim';
import { MOCK_TICKERS } from '../../lib/data/mockData';
import type { StrategyType, Timeframe, MomentumParams, MeanReversionParams, PairsTradingParams } from '../../types';
import clsx from 'clsx';

const STRATEGY_TYPES: { value: StrategyType; label: string; description: string }[] = [
  { value: 'momentum', label: 'Momentum (MA Crossover)', description: 'Buy when fast MA crosses above slow MA' },
  { value: 'mean_reversion', label: 'Mean Reversion (Z-Score)', description: 'Trade reversals when price deviates from mean' },
  { value: 'pairs_trading', label: 'Pairs Trading', description: 'Trade spread between correlated assets' },
];

const TIMEFRAMES: { value: Timeframe; label: string }[] = [
  { value: '1d', label: 'Daily' },
  { value: '1h', label: 'Hourly' },
  { value: '15m', label: '15 Minutes' },
  { value: '5m', label: '5 Minutes' },
];

export function StrategyForm() {
  const { startBacktest, isRunning, createStrategy } = useQuantSimStore();
  
  const [strategyType, setStrategyType] = useState<StrategyType>('momentum');
  const [strategyName, setStrategyName] = useState('My Strategy');
  const [selectedTickers, setSelectedTickers] = useState<string[]>(['AAPL', 'GOOGL', 'MSFT']);
  const [timeframe, setTimeframe] = useState<Timeframe>('1d');
  const [startDate, setStartDate] = useState('2023-01-01');
  const [endDate, setEndDate] = useState('2024-12-01');
  const [initialCapital, setInitialCapital] = useState(100000);
  const [params, setParams] = useState(getDefaultParams('momentum'));
  
  const [costModel, setCostModel] = useState(getDefaultCostModel());
  const [riskConstraints] = useState(getDefaultRiskConstraints());
  const [positionSizing] = useState(getDefaultPositionSizing());

  const handleStrategyTypeChange = (type: StrategyType) => {
    setStrategyType(type);
    setParams(getDefaultParams(type));
  };

  const toggleTicker = (ticker: string) => {
    setSelectedTickers(prev => 
      prev.includes(ticker) 
        ? prev.filter(t => t !== ticker)
        : [...prev, ticker]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const strategy = createStrategy({
      name: strategyName,
      type: strategyType,
      params,
      description: STRATEGY_TYPES.find(s => s.value === strategyType)?.description,
    });

    await startBacktest({
      strategyId: strategy.id,
      strategy,
      universe: selectedTickers,
      startDate,
      endDate,
      timeframe,
      initialCapital,
      costModel,
      riskConstraints,
      positionSizing,
    });
  };

  const renderParams = () => {
    switch (strategyType) {
      case 'momentum': {
        const p = params as MomentumParams;
        return (
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Fast MA Period"
              type="number"
              value={p.fastPeriod}
              onChange={(e) => setParams({ ...p, fastPeriod: parseInt(e.target.value) || 10 })}
              min={2}
              max={100}
            />
            <Input
              label="Slow MA Period"
              type="number"
              value={p.slowPeriod}
              onChange={(e) => setParams({ ...p, slowPeriod: parseInt(e.target.value) || 30 })}
              min={5}
              max={200}
            />
          </div>
        );
      }
      case 'mean_reversion': {
        const p = params as MeanReversionParams;
        return (
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Lookback Period"
              type="number"
              value={p.lookbackPeriod}
              onChange={(e) => setParams({ ...p, lookbackPeriod: parseInt(e.target.value) || 20 })}
              min={5}
              max={100}
            />
            <Input
              label="Entry Z-Score"
              type="number"
              step="0.1"
              value={p.zScoreEntry}
              onChange={(e) => setParams({ ...p, zScoreEntry: parseFloat(e.target.value) || 2 })}
              min={0.5}
              max={4}
            />
            <Input
              label="Exit Z-Score"
              type="number"
              step="0.1"
              value={p.zScoreExit}
              onChange={(e) => setParams({ ...p, zScoreExit: parseFloat(e.target.value) || 0.5 })}
              min={0}
              max={2}
            />
          </div>
        );
      }
      case 'pairs_trading': {
        const p = params as PairsTradingParams;
        return (
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Asset 1"
              options={MOCK_TICKERS.map(t => ({ value: t.symbol, label: t.symbol }))}
              value={p.pair[0]}
              onChange={(e) => setParams({ ...p, pair: [e.target.value, p.pair[1]] })}
            />
            <Select
              label="Asset 2"
              options={MOCK_TICKERS.map(t => ({ value: t.symbol, label: t.symbol }))}
              value={p.pair[1]}
              onChange={(e) => setParams({ ...p, pair: [p.pair[0], e.target.value] })}
            />
            <Input
              label="Lookback Period"
              type="number"
              value={p.lookbackPeriod}
              onChange={(e) => setParams({ ...p, lookbackPeriod: parseInt(e.target.value) || 60 })}
            />
            <Input
              label="Entry Z-Score"
              type="number"
              step="0.1"
              value={p.zScoreEntry}
              onChange={(e) => setParams({ ...p, zScoreEntry: parseFloat(e.target.value) || 2 })}
            />
            <Input
              label="Correlation Threshold"
              type="number"
              step="0.1"
              value={p.correlationThreshold}
              onChange={(e) => setParams({ ...p, correlationThreshold: parseFloat(e.target.value) || 0.7 })}
              min={0}
              max={1}
            />
          </div>
        );
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Strategy Type</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {STRATEGY_TYPES.map((type) => (
            <button
              key={type.value}
              type="button"
              onClick={() => handleStrategyTypeChange(type.value)}
              className={clsx(
                'p-4 rounded-lg border-2 text-left transition-all',
                strategyType === type.value
                  ? 'border-indigo-600 bg-indigo-50'
                  : 'border-slate-200 hover:border-slate-300'
              )}
            >
              <p className="font-medium text-slate-900">{type.label}</p>
              <p className="text-sm text-slate-500 mt-1">{type.description}</p>
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Strategy Parameters</h3>
        <div className="space-y-4">
          <Input
            label="Strategy Name"
            value={strategyName}
            onChange={(e) => setStrategyName(e.target.value)}
            placeholder="My Momentum Strategy"
          />
          {renderParams()}
        </div>
      </Card>

      <Card>
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Universe (Tickers)</h3>
        <div className="flex flex-wrap gap-2">
          {MOCK_TICKERS.map((ticker) => (
            <button
              key={ticker.symbol}
              type="button"
              onClick={() => toggleTicker(ticker.symbol)}
              className={clsx(
                'px-3 py-1.5 rounded-full text-sm font-medium transition-all',
                selectedTickers.includes(ticker.symbol)
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              )}
            >
              {ticker.symbol}
            </button>
          ))}
        </div>
        <p className="text-sm text-slate-500 mt-2">
          Selected: {selectedTickers.join(', ') || 'None'}
        </p>
      </Card>

      <Card>
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Backtest Period</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="Start Date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <Input
            label="End Date"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
          <Select
            label="Timeframe"
            options={TIMEFRAMES}
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value as Timeframe)}
          />
        </div>
      </Card>

      <Card>
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Capital & Transaction Costs</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="Initial Capital ($)"
            type="number"
            value={initialCapital}
            onChange={(e) => setInitialCapital(parseInt(e.target.value) || 100000)}
            min={1000}
            step={1000}
          />
          <Input
            label="Commission (bps)"
            type="number"
            value={costModel.commissionValue}
            onChange={(e) => setCostModel({ ...costModel, commissionValue: parseInt(e.target.value) || 5 })}
            hint="Basis points per trade"
          />
          <Input
            label="Slippage (bps)"
            type="number"
            value={costModel.slippageBps}
            onChange={(e) => setCostModel({ ...costModel, slippageBps: parseInt(e.target.value) || 5 })}
            hint="Expected slippage"
          />
        </div>
      </Card>

      <div className="flex justify-end">
        <Button
          type="submit"
          size="lg"
          loading={isRunning}
          disabled={isRunning || selectedTickers.length === 0}
        >
          {isRunning ? 'Running Backtest...' : 'Run Backtest'}
        </Button>
      </div>
    </form>
  );
}

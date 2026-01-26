# QuantSim - Algorithmic Trading Platform

A full-stack algorithmic trading platform for strategy research, backtesting, and simulation built with React, TypeScript, and Vite.

## Project Overview

QuantSim is designed for quantitative researchers and SWE candidates to demonstrate market-style system building capabilities. The platform supports strategy research, backtesting with realistic assumptions, and reproducible runs.

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS
- **State Management**: Zustand with persistence
- **Routing**: React Router DOM
- **Icons**: Lucide React

## Architecture

```
src/
├── components/
│   ├── backtest/          # Strategy form, results panel, run cards
│   ├── charts/            # Equity curve visualization
│   └── ui/                # Reusable UI components (Button, Card, Input, Select)
├── layouts/
│   └── MainLayout.tsx     # App shell with navigation
├── lib/
│   ├── backtest/
│   │   └── engine.ts      # Event-driven backtesting engine
│   ├── data/
│   │   └── mockData.ts    # OHLCV data generator
│   └── strategies/
│       └── index.ts       # Strategy implementations (Momentum, Mean Reversion, Pairs)
├── pages/
│   ├── Dashboard.tsx      # Overview with metrics tiles
│   ├── Backtest.tsx       # Strategy configuration form
│   ├── Runs.tsx           # Backtest history and results
│   └── Strategies.tsx     # Strategy library management
├── store/
│   └── quantsim.ts        # Zustand store for app state
└── types/
    └── index.ts           # TypeScript type definitions
```

## Key Features

### Strategy Types
1. **Momentum (MA Crossover)**: Fast/slow moving average crossover signals
2. **Mean Reversion (Z-Score)**: Trade reversals when price deviates from mean
3. **Pairs Trading**: Trade spread between correlated assets

### Backtesting Engine
- Event-driven architecture simulating realistic trading flow
- Transaction costs: Commission (bps or per-share)
- Slippage modeling: Basis points on fills
- Latency simulation: Delayed fills by configurable bars
- Risk constraints: Position limits, exposure caps, drawdown cutoffs

### Performance Metrics
- Returns: Total, annualized
- Risk-adjusted: Sharpe, Sortino, Calmar ratios
- Drawdown: Max drawdown, duration, current
- Trade stats: Win rate, profit factor, avg win/loss
- Distribution: Volatility, skewness, kurtosis

### Data
Currently uses mock OHLCV data with configurable volatility and trend parameters. Supports 10 pre-configured tickers (AAPL, GOOGL, MSFT, AMZN, NVDA, TSLA, META, JPM, SPY, QQQ).

## Development Commands

```bash
# Install dependencies
npm install

# Build for production
npm run build
```

## State Persistence

The app uses Zustand with localStorage persistence for:
- Saved strategies
- Backtest run history (with limited equity curve data)

## Next Steps (Future Enhancements)

1. **Data Ingestion**: Connect to real APIs (yfinance, Polygon) or CSV upload
2. **Backend Integration**: Enable PostgreSQL persistence and user auth
3. **Paper Trading**: Replay mode and live market simulation
4. **Enhanced Analytics**: PDF/HTML report export, trades on price charts
5. **Additional Order Types**: Limit orders, stop-loss, take-profit

## Important Notes

- Currently runs entirely client-side with mock data
- Build output goes to `dist/` directory

## Current Updates
We are currently working on replacing mock OHLCV data with live and historical market data from real databases and APIs to enable more realistic backtesting and strategy evaluation. Deployment is ongoing.

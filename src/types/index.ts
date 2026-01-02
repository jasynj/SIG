export interface OHLCVBar {
    timestamp: number; // Unix timestamp in ms
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    adjustedClose?: number;
}

export interface MarketData {
    ticker: string;
    timeframe: Timeframe;
    bars: OHLCVBar[];
    metadata: {
        startDate: string;
        endDate: string;
        source: 'mock' | 'csv' | 'api';
        adjustedForSplits: boolean;
    };
}

export type Timeframe = '1m' | '5m' | '15m' | '1h' | '4h' | '1d' | '1w';

export type StrategyType = 'momentum' | 'mean_reversion' | 'pairs_trading';

export interface MomentumParams {
    fastPeriod: number;
    slowPeriod: number;
    signalThreshold?: number;
}

export interface MeanReversionParams {
    lookbackPeriod: number;
    zScoreEntry: number;
    zScoreExit: number;
    useBollingerBands?: boolean;
    bbStdDev?: number;
}

export interface PairsTradingParams {
    lookbackPeriod: number;
    zScoreEntry: number;
    zScoreExit: number;
    correlationThreshold: number;
    pair: [string, string];
}

export type StrategyParams = MomentumParams | MeanReversionParams | PairsTradingParams;

export interface Strategy {
    id: string;
    name: string;
    type: StrategyType;
    params: StrategyParams;
    description?: string;
    createdAt: string;
    updatedAt: string;
}

export type OrderSide = 'buy' | 'sell';
export type OrderType = 'market' | 'limit' | 'stop' | 'stop_limit';
export type OrderStatus = 'pending' | 'filled' | 'partially_filled' | 'cancelled' | 'rejected';

export interface Order {
    id: string;
    runId: string;
    ticker: string;
    side: OrderSide;
    type: OrderType;
    quantity: number;
    price?: number; // For limit orders
    stopPrice?: number; // For stop orders
    status: OrderStatus;
    filledQuantity: number;
    avgFillPrice?: number;
    createdAt: number;
    filledAt?: number;
    fees: number;
    slippage: number;
}

export interface Fill {
    id: string;
    orderId: string;
    ticker: string;
    side: OrderSide;
    quantity: number;
    price: number;
    fees: number;
    slippage: number;
    timestamp: number;
}

export interface Signal {
    ticker: string;
    side: OrderSide;
    strength: number; // -1 to 1
    timestamp: number;
    reason?: string;
}

export interface Position {
    ticker: string;
    quantity: number;
    avgEntryPrice: number;
    currentPrice: number;
    unrealizedPnL: number;
    realizedPnL: number;
    openedAt: number;
    lastUpdated: number;
}

export interface Portfolio {
    cash: number;
    initialCapital: number;
    positions: Map<string, Position>;
    totalValue: number;
    grossExposure: number;
    netExposure: number;
}

export interface PortfolioSnapshot {
    timestamp: number;
    cash: number;
    positionsValue: number;
    totalValue: number;
    grossExposure: number;
    dailyPnL: number;
    cumulativePnL: number;
}

export interface CostModel {
    commissionType: 'per_share' | 'bps' | 'fixed';
    commissionValue: number;
    slippageBps: number;
    latencyBars: number;
}

export interface RiskConstraints {
    maxPositionSize: number; // Percentage of portfolio
    maxGrossExposure: number; // Percentage
    maxDailyLoss: number; // Percentage
    maxDrawdown: number; // Percentage - stop trading if breached
}

export type PositionSizingMethod = 'fixed_dollar' | 'volatility_target' | 'kelly';

export interface PositionSizing {
    method: PositionSizingMethod;
    fixedDollarAmount?: number;
    targetVolatility?: number;
    kellyFraction?: number;
}

export interface BacktestConfig {
    id: string;
    strategyId: string;
    strategy: Strategy;
    universe: string[];
    startDate: string;
    endDate: string;
    timeframe: Timeframe;
    initialCapital: number;
    costModel: CostModel;
    riskConstraints: RiskConstraints;
    positionSizing: PositionSizing;
    benchmark?: string;
}

export type RunStatus = 'pending' | 'running' | 'completed' | 'failed' | 'stopped';

export interface BacktestRun {
    id: string;
    config: BacktestConfig;
    status: RunStatus;
    startedAt: string;
    completedAt?: string;
    error?: string;
    results?: BacktestResults;
    metadata: {
        commitHash?: string;
        datasetVersion: string;
        engineVersion: string;
    };
}

export interface BacktestResults {
    runId: string;
    metrics: PerformanceMetrics;
    equityCurve: PortfolioSnapshot[];
    trades: Trade[];
    orders: Order[];
    dailyReturns: DailyReturn[];
    byTicker: TickerPerformance[];
}

export interface Trade {
    id: string;
    runId: string;
    ticker: string;
    entryOrderId: string;
    exitOrderId?: string;
    side: OrderSide;
    entryPrice: number;
    exitPrice?: number;
    quantity: number;
    entryTime: number;
    exitTime?: number;
    pnL: number;
    pnLPercent: number;
    holdingPeriodBars: number;
    fees: number;
    status: 'open' | 'closed';
}

export interface DailyReturn {
    date: string;
    return: number;
    cumulativeReturn: number;
    portfolioValue: number;
    benchmark?: number;
    benchmarkCumulative?: number;
}

export interface TickerPerformance {
    ticker: string;
    trades: number;
    winRate: number;
    totalPnL: number;
    avgPnL: number;
    maxWin: number;
    maxLoss: number;
}

export interface PerformanceMetrics {
    totalReturn: number;
    annualizedReturn: number;

    sharpeRatio: number;
    sortinoRatio: number;
    calmarRatio: number;

    maxDrawdown: number;
    maxDrawdownDuration: number; // in days
    currentDrawdown: number;

    totalTrades: number;
    winRate: number;
    profitFactor: number;
    avgWin: number;
    avgLoss: number;
    avgHoldingPeriod: number;

    avgExposure: number;
    turnover: number;

    volatility: number;
    skewness: number;
    kurtosis: number;

    alpha?: number;
    beta?: number;
    informationRatio?: number;
}

export type PaperTradingMode = 'replay' | 'live';

export interface PaperTradingSession {
    id: string;
    strategyId: string;
    mode: PaperTradingMode;
    status: 'active' | 'paused' | 'stopped';
    startedAt: string;
    pausedAt?: string;
    portfolio: Portfolio;
    currentBar: number;
    totalBars?: number;
    recentOrders: Order[];
    recentFills: Fill[];
}

export interface RunFilter {
    status?: RunStatus;
    strategyType?: StrategyType;
    dateRange?: [string, string];
    searchQuery?: string;
}

export interface AppNotification {
    id: string;
    type: 'success' | 'error' | 'warning' | 'info';
    message: string;
    timestamp: number;
}

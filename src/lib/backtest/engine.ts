import type {
    BacktestConfig,
    BacktestRun,
    BacktestResults,
    OHLCVBar,
    MarketData,
    Order,
    OrderSide,
    Fill,
    Trade,
    Position,
    PortfolioSnapshot,
    DailyReturn,
    TickerPerformance,
    PerformanceMetrics,
    Signal,
} from '../../types';
import { generateSignal, StrategyContext } from '../strategies';
import { generateMultiTickerData } from '../data/mockData';

class PortfolioManager {
    cash: number;
    initialCapital: number;
    positions: Map<string, Position> = new Map();
    fills: Fill[] = [];
    trades: Trade[] = [];
    private tradeCounter = 0;
    private runId: string;

    constructor(initialCapital: number, runId: string) {
        this.cash = initialCapital;
        this.initialCapital = initialCapital;
        this.runId = runId;
    }

    getTotalValue(currentPrices: Map<string, number>): number {
        let positionsValue = 0;
        for (const [ticker, pos] of this.positions) {
            const price = currentPrices.get(ticker) ?? pos.currentPrice;
            positionsValue += pos.quantity * price;
        }
        return this.cash + positionsValue;
    }

    getGrossExposure(currentPrices: Map<string, number>): number {
        let exposure = 0;
        for (const [ticker, pos] of this.positions) {
            const price = currentPrices.get(ticker) ?? pos.currentPrice;
            exposure += Math.abs(pos.quantity * price);
        }
        return exposure / this.getTotalValue(currentPrices);
    }

    processFill(fill: Fill, timestamp: number): void {
        this.fills.push(fill);

        const existing = this.positions.get(fill.ticker);

        if (fill.side === 'buy') {
            this.cash -= fill.quantity * fill.price + fill.fees;

            if (existing && existing.quantity > 0) {
                const totalQty = existing.quantity + fill.quantity;
                const totalCost = existing.avgEntryPrice * existing.quantity + fill.price * fill.quantity;
                existing.avgEntryPrice = totalCost / totalQty;
                existing.quantity = totalQty;
                existing.lastUpdated = timestamp;
            } else if (existing && existing.quantity < 0) {
                const pnL = (existing.avgEntryPrice - fill.price) * Math.min(Math.abs(existing.quantity), fill.quantity) - fill.fees;
                existing.realizedPnL += pnL;
                existing.quantity += fill.quantity;
                existing.lastUpdated = timestamp;

                if (existing.quantity === 0) {
                    this.closeTrade(fill.ticker, fill.price, timestamp, fill.fees);
                    this.positions.delete(fill.ticker);
                }
            } else {
                const newPosition: Position = {
                    ticker: fill.ticker,
                    quantity: fill.quantity,
                    avgEntryPrice: fill.price,
                    currentPrice: fill.price,
                    unrealizedPnL: 0,
                    realizedPnL: -fill.fees,
                    openedAt: timestamp,
                    lastUpdated: timestamp,
                };
                this.positions.set(fill.ticker, newPosition);
                this.openTrade(fill.ticker, 'buy', fill.price, fill.quantity, timestamp, fill.orderId);
            }
        } else {
            this.cash += fill.quantity * fill.price - fill.fees;

            if (existing && existing.quantity > 0) {
                const pnL = (fill.price - existing.avgEntryPrice) * Math.min(existing.quantity, fill.quantity) - fill.fees;
                existing.realizedPnL += pnL;
                existing.quantity -= fill.quantity;
                existing.lastUpdated = timestamp;

                if (existing.quantity === 0) {
                    this.closeTrade(fill.ticker, fill.price, timestamp, fill.fees);
                    this.positions.delete(fill.ticker);
                }
            } else if (existing && existing.quantity < 0) {
                const totalQty = Math.abs(existing.quantity) + fill.quantity;
                const totalCost = existing.avgEntryPrice * Math.abs(existing.quantity) + fill.price * fill.quantity;
                existing.avgEntryPrice = totalCost / totalQty;
                existing.quantity = -totalQty;
                existing.lastUpdated = timestamp;
            } else {
                const newPosition: Position = {
                    ticker: fill.ticker,
                    quantity: -fill.quantity,
                    avgEntryPrice: fill.price,
                    currentPrice: fill.price,
                    unrealizedPnL: 0,
                    realizedPnL: -fill.fees,
                    openedAt: timestamp,
                    lastUpdated: timestamp,
                };
                this.positions.set(fill.ticker, newPosition);
                this.openTrade(fill.ticker, 'sell', fill.price, fill.quantity, timestamp, fill.orderId);
            }
        }
    }

    private openTrade(ticker: string, side: OrderSide, price: number, quantity: number, timestamp: number, orderId: string): void {
        this.trades.push({
            id: `trade-${++this.tradeCounter}`,
            runId: this.runId,
            ticker,
            entryOrderId: orderId,
            side,
            entryPrice: price,
            quantity,
            entryTime: timestamp,
            pnL: 0,
            pnLPercent: 0,
            holdingPeriodBars: 0,
            fees: 0,
            status: 'open',
        });
    }

    private closeTrade(ticker: string, exitPrice: number, timestamp: number, fees: number): void {
        const openTrade = this.trades.find(t => t.ticker === ticker && t.status === 'open');
        if (openTrade) {
            openTrade.exitPrice = exitPrice;
            openTrade.exitTime = timestamp;
            openTrade.pnL = openTrade.side === 'buy'
                ? (exitPrice - openTrade.entryPrice) * openTrade.quantity - fees
                : (openTrade.entryPrice - exitPrice) * openTrade.quantity - fees;
            openTrade.pnLPercent = openTrade.pnL / (openTrade.entryPrice * openTrade.quantity) * 100;
            openTrade.fees += fees;
            openTrade.status = 'closed';
        }
    }

    updatePrices(currentPrices: Map<string, number>, timestamp: number): void {
        for (const [ticker, pos] of this.positions) {
            const price = currentPrices.get(ticker);
            if (price) {
                pos.currentPrice = price;
                pos.unrealizedPnL = pos.quantity > 0
                    ? (price - pos.avgEntryPrice) * pos.quantity
                    : (pos.avgEntryPrice - price) * Math.abs(pos.quantity);
                pos.lastUpdated = timestamp;
            }
        }
    }

    getSnapshot(currentPrices: Map<string, number>, timestamp: number, prevValue: number): PortfolioSnapshot {
        const totalValue = this.getTotalValue(currentPrices);
        return {
            timestamp,
            cash: this.cash,
            positionsValue: totalValue - this.cash,
            totalValue,
            grossExposure: this.getGrossExposure(currentPrices),
            dailyPnL: totalValue - prevValue,
            cumulativePnL: totalValue - this.initialCapital,
        };
    }
}

interface ExecutionParams {
    commissionBps: number;
    slippageBps: number;
    latencyBars: number;
}

class ExecutionEngine {
    private params: ExecutionParams;
    private pendingOrders: Order[] = [];
    private filledOrders: Order[] = [];
    private orderCounter = 0;
    private fillCounter = 0;

    constructor(params: ExecutionParams) {
        this.params = params;
    }

    submitOrder(
        runId: string,
        ticker: string,
        side: OrderSide,
        quantity: number,
        timestamp: number
    ): Order {
        const order: Order = {
            id: `order-${++this.orderCounter}`,
            runId,
            ticker,
            side,
            type: 'market',
            quantity,
            status: 'pending',
            filledQuantity: 0,
            createdAt: timestamp,
            fees: 0,
            slippage: 0,
        };
        this.pendingOrders.push(order);
        return order;
    }

    processPendingOrders(
        currentBar: number,
        marketData: Map<string, OHLCVBar>,
        portfolio: PortfolioManager
    ): Fill[] {
        const fills: Fill[] = [];

        const ordersToProcess = this.pendingOrders.filter(o => {
            const barsElapsed = currentBar - (o.createdAt as number);
            return barsElapsed >= this.params.latencyBars;
        });

        for (const order of ordersToProcess) {
            const bar = marketData.get(order.ticker);
            if (!bar) continue;

            const slippageMultiplier = order.side === 'buy'
                ? 1 + this.params.slippageBps / 10000
                : 1 - this.params.slippageBps / 10000;
            const fillPrice = bar.open * slippageMultiplier;

            const notional = order.quantity * fillPrice;
            const fees = notional * (this.params.commissionBps / 10000);

            const fill: Fill = {
                id: `fill-${++this.fillCounter}`,
                orderId: order.id,
                ticker: order.ticker,
                side: order.side,
                quantity: order.quantity,
                price: Number(fillPrice.toFixed(2)),
                fees: Number(fees.toFixed(2)),
                slippage: Math.abs(fillPrice - bar.open),
                timestamp: bar.timestamp,
            };

            order.status = 'filled';
            order.filledQuantity = order.quantity;
            order.avgFillPrice = fill.price;
            order.filledAt = bar.timestamp;
            order.fees = fill.fees;
            order.slippage = fill.slippage;

            portfolio.processFill(fill, bar.timestamp);
            fills.push(fill);
            this.filledOrders.push(order);
        }

        this.pendingOrders = this.pendingOrders.filter(o => o.status === 'pending');
        return fills;
    }

    getAllOrders(): Order[] {
        return [...this.filledOrders, ...this.pendingOrders];
    }
}

class RiskManager {
    private maxPositionSize: number;
    private maxGrossExposure: number;
    private maxDailyLoss: number;
    private maxDrawdown: number;
    private dailyPnL = 0;
    private peakValue: number;
    private initialCapital: number;
    private tradingHalted = false;

    constructor(config: BacktestConfig) {
        this.maxPositionSize = config.riskConstraints.maxPositionSize;
        this.maxGrossExposure = config.riskConstraints.maxGrossExposure;
        this.maxDailyLoss = config.riskConstraints.maxDailyLoss;
        this.maxDrawdown = config.riskConstraints.maxDrawdown;
        this.initialCapital = config.initialCapital;
        this.peakValue = config.initialCapital;
    }

    checkConstraints(
        portfolioValue: number,
        grossExposure: number,
        proposedPosition: number,
        currentPosition: number
    ): { allowed: boolean; reason?: string } {
        if (this.tradingHalted) {
            return { allowed: false, reason: 'Trading halted due to risk limits' };
        }

        this.peakValue = Math.max(this.peakValue, portfolioValue);
        const currentDrawdown = (this.peakValue - portfolioValue) / this.peakValue;
        if (currentDrawdown >= this.maxDrawdown) {
            this.tradingHalted = true;
            return { allowed: false, reason: `Max drawdown breached: ${(currentDrawdown * 100).toFixed(2)}%` };
        }

        if (this.dailyPnL <= -this.maxDailyLoss * this.initialCapital) {
            return { allowed: false, reason: 'Max daily loss reached' };
        }

        if (grossExposure >= this.maxGrossExposure) {
            return { allowed: false, reason: 'Max gross exposure reached' };
        }

        const positionValue = Math.abs(proposedPosition) / portfolioValue;
        if (positionValue > this.maxPositionSize) {
            return { allowed: false, reason: 'Max position size exceeded' };
        }

        return { allowed: true };
    }

    updateDailyPnL(pnl: number): void {
        this.dailyPnL = pnl;
    }

    resetDailyPnL(): void {
        this.dailyPnL = 0;
    }

    isTradingHalted(): boolean {
        return this.tradingHalted;
    }
}

function calculatePositionSize(
    config: BacktestConfig,
    portfolioValue: number,
    price: number,
    volatility?: number
): number {
    const sizing = config.positionSizing;

    switch (sizing.method) {
        case 'fixed_dollar': {
            const amount = sizing.fixedDollarAmount ?? 10000;
            return Math.floor(amount / price);
        }
        case 'volatility_target': {
            const targetVol = sizing.targetVolatility ?? 0.02;
            const currentVol = volatility ?? 0.02;
            const dollarVol = portfolioValue * targetVol;
            const shares = dollarVol / (price * currentVol);
            return Math.floor(shares);
        }
        case 'kelly': {
            const winRate = 0.55;
            const payoffRatio = 1;
            const kellyFraction = (winRate * payoffRatio - (1 - winRate)) / payoffRatio;
            const adjustedKelly = kellyFraction * (sizing.kellyFraction ?? 0.25);
            const dollarAmount = portfolioValue * adjustedKelly;
            return Math.floor(dollarAmount / price);
        }
    }
}

function calculateMetrics(
    equityCurve: PortfolioSnapshot[],
    trades: Trade[],
    initialCapital: number
): PerformanceMetrics {
    if (equityCurve.length === 0) {
        return getEmptyMetrics();
    }

    const finalValue = equityCurve[equityCurve.length - 1].totalValue;
    const totalReturn = (finalValue - initialCapital) / initialCapital;

    const dailyReturns: number[] = [];
    for (let i = 1; i < equityCurve.length; i++) {
        const ret = (equityCurve[i].totalValue - equityCurve[i - 1].totalValue) / equityCurve[i - 1].totalValue;
        dailyReturns.push(ret);
    }

    const avgReturn = dailyReturns.reduce((a, b) => a + b, 0) / dailyReturns.length;
    const variance = dailyReturns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / dailyReturns.length;
    const volatility = Math.sqrt(variance) * Math.sqrt(252);

    const annualizedReturn = avgReturn * 252;
    const sharpeRatio = volatility > 0 ? annualizedReturn / volatility : 0;

    const downsideReturns = dailyReturns.filter(r => r < 0);
    const downsideVariance = downsideReturns.length > 0
        ? downsideReturns.reduce((sum, r) => sum + r * r, 0) / downsideReturns.length
        : 0;
    const downsideDeviation = Math.sqrt(downsideVariance) * Math.sqrt(252);
    const sortinoRatio = downsideDeviation > 0 ? annualizedReturn / downsideDeviation : 0;

    let peak = initialCapital;
    let maxDrawdown = 0;
    let drawdownStart = 0;
    let maxDrawdownDuration = 0;
    let currentDrawdownDuration = 0;

    for (const snapshot of equityCurve) {
        if (snapshot.totalValue > peak) {
            peak = snapshot.totalValue;
            currentDrawdownDuration = 0;
        } else {
            currentDrawdownDuration++;
            const dd = (peak - snapshot.totalValue) / peak;
            if (dd > maxDrawdown) {
                maxDrawdown = dd;
                drawdownStart = currentDrawdownDuration;
            }
            maxDrawdownDuration = Math.max(maxDrawdownDuration, currentDrawdownDuration);
        }
    }

    const calmarRatio = maxDrawdown > 0 ? annualizedReturn / maxDrawdown : 0;

    const closedTrades = trades.filter(t => t.status === 'closed');
    const winningTrades = closedTrades.filter(t => t.pnL > 0);
    const losingTrades = closedTrades.filter(t => t.pnL <= 0);

    const winRate = closedTrades.length > 0 ? winningTrades.length / closedTrades.length : 0;
    const avgWin = winningTrades.length > 0
        ? winningTrades.reduce((sum, t) => sum + t.pnL, 0) / winningTrades.length
        : 0;
    const avgLoss = losingTrades.length > 0
        ? Math.abs(losingTrades.reduce((sum, t) => sum + t.pnL, 0)) / losingTrades.length
        : 0;
    const profitFactor = avgLoss > 0 ? (avgWin * winningTrades.length) / (avgLoss * losingTrades.length) : 0;

    const avgHoldingPeriod = closedTrades.length > 0
        ? closedTrades.reduce((sum, t) => sum + t.holdingPeriodBars, 0) / closedTrades.length
        : 0;

    const avgExposure = equityCurve.reduce((sum, s) => sum + s.grossExposure, 0) / equityCurve.length;

    const skewness = calculateSkewness(dailyReturns);
    const kurtosis = calculateKurtosis(dailyReturns);

    return {
        totalReturn,
        annualizedReturn,
        sharpeRatio,
        sortinoRatio,
        calmarRatio,
        maxDrawdown,
        maxDrawdownDuration,
        currentDrawdown: (peak - finalValue) / peak,
        totalTrades: closedTrades.length,
        winRate,
        profitFactor,
        avgWin,
        avgLoss,
        avgHoldingPeriod,
        avgExposure,
        turnover: 0,
        volatility,
        skewness,
        kurtosis,
    };
}

function calculateSkewness(returns: number[]): number {
    if (returns.length < 3) return 0;
    const n = returns.length;
    const mean = returns.reduce((a, b) => a + b, 0) / n;
    const std = Math.sqrt(returns.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / n);
    if (std === 0) return 0;
    const skew = returns.reduce((sum, r) => sum + Math.pow((r - mean) / std, 3), 0) / n;
    return skew;
}

function calculateKurtosis(returns: number[]): number {
    if (returns.length < 4) return 0;
    const n = returns.length;
    const mean = returns.reduce((a, b) => a + b, 0) / n;
    const std = Math.sqrt(returns.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / n);
    if (std === 0) return 0;
    const kurt = returns.reduce((sum, r) => sum + Math.pow((r - mean) / std, 4), 0) / n - 3;
    return kurt;
}

function getEmptyMetrics(): PerformanceMetrics {
    return {
        totalReturn: 0,
        annualizedReturn: 0,
        sharpeRatio: 0,
        sortinoRatio: 0,
        calmarRatio: 0,
        maxDrawdown: 0,
        maxDrawdownDuration: 0,
        currentDrawdown: 0,
        totalTrades: 0,
        winRate: 0,
        profitFactor: 0,
        avgWin: 0,
        avgLoss: 0,
        avgHoldingPeriod: 0,
        avgExposure: 0,
        turnover: 0,
        volatility: 0,
        skewness: 0,
        kurtosis: 0,
    };
}

export async function runBacktest(config: BacktestConfig): Promise<BacktestRun> {
    const runId = config.id;
    const run: BacktestRun = {
        id: runId,
        config,
        status: 'running',
        startedAt: new Date().toISOString(),
        metadata: {
            datasetVersion: '1.0.0-mock',
            engineVersion: '1.0.0',
        },
    };

    try {
        const marketDataMap = generateMultiTickerData(
            config.universe,
            config.startDate,
            config.endDate,
            config.timeframe
        );

        const portfolio = new PortfolioManager(config.initialCapital, runId);
        const execution = new ExecutionEngine({
            commissionBps: config.costModel.commissionType === 'bps' ? config.costModel.commissionValue : 5,
            slippageBps: config.costModel.slippageBps,
            latencyBars: config.costModel.latencyBars,
        });
        const riskManager = new RiskManager(config);

        const firstTicker = config.universe[0];
        const bars = marketDataMap.get(firstTicker)?.bars ?? [];
        const numBars = bars.length;

        const equityCurve: PortfolioSnapshot[] = [];
        const dailyReturns: DailyReturn[] = [];
        let prevDayValue = config.initialCapital;
        let prevDay = '';

        for (let i = 0; i < numBars; i++) {
            if (riskManager.isTradingHalted()) break;

            const currentPrices = new Map<string, number>();
            const currentBars = new Map<string, OHLCVBar>();

            for (const ticker of config.universe) {
                const tickerData = marketDataMap.get(ticker);
                if (tickerData && tickerData.bars[i]) {
                    currentPrices.set(ticker, tickerData.bars[i].close);
                    currentBars.set(ticker, tickerData.bars[i]);
                }
            }

            execution.processPendingOrders(i, currentBars, portfolio);

            portfolio.updatePrices(currentPrices, bars[i].timestamp);

            const currentDay = new Date(bars[i].timestamp).toISOString().split('T')[0];
            if (currentDay !== prevDay && prevDay !== '') {
                const dayReturn = (portfolio.getTotalValue(currentPrices) - prevDayValue) / prevDayValue;
                dailyReturns.push({
                    date: prevDay,
                    return: dayReturn,
                    cumulativeReturn: (portfolio.getTotalValue(currentPrices) - config.initialCapital) / config.initialCapital,
                    portfolioValue: portfolio.getTotalValue(currentPrices),
                });
                riskManager.resetDailyPnL();
                prevDayValue = portfolio.getTotalValue(currentPrices);
            }
            prevDay = currentDay;

            for (const ticker of config.universe) {
                const tickerData = marketDataMap.get(ticker);
                if (!tickerData) continue;

                const ctx: StrategyContext = {
                    ticker,
                    bars: tickerData.bars,
                    currentIndex: i,
                    params: config.strategy.params,
                };

                const pairDataMap = new Map<string, OHLCVBar[]>();
                for (const [t, d] of marketDataMap) {
                    pairDataMap.set(t, d.bars);
                }

                const signal = generateSignal(config.strategy.type, ctx, pairDataMap);

                if (signal) {
                    const currentPrice = currentPrices.get(ticker) ?? 0;
                    const portfolioValue = portfolio.getTotalValue(currentPrices);
                    const grossExposure = portfolio.getGrossExposure(currentPrices);

                    const quantity = calculatePositionSize(config, portfolioValue, currentPrice);

                    const existingPos = portfolio.positions.get(ticker);
                    const currentQty = existingPos?.quantity ?? 0;
                    const proposedValue = (currentQty + (signal.side === 'buy' ? quantity : -quantity)) * currentPrice;

                    const riskCheck = riskManager.checkConstraints(
                        portfolioValue,
                        grossExposure,
                        proposedValue,
                        currentQty * currentPrice
                    );

                    if (riskCheck.allowed && quantity > 0) {
                        execution.submitOrder(runId, ticker, signal.side, quantity, i);
                    }
                }
            }

            const snapshot = portfolio.getSnapshot(
                currentPrices,
                bars[i].timestamp,
                i > 0 ? equityCurve[i - 1]?.totalValue ?? config.initialCapital : config.initialCapital
            );
            equityCurve.push(snapshot);

            riskManager.updateDailyPnL(snapshot.dailyPnL);
        }

        const byTicker: TickerPerformance[] = config.universe.map(ticker => {
            const tickerTrades = portfolio.trades.filter(t => t.ticker === ticker && t.status === 'closed');
            const wins = tickerTrades.filter(t => t.pnL > 0);
            return {
                ticker,
                trades: tickerTrades.length,
                winRate: tickerTrades.length > 0 ? wins.length / tickerTrades.length : 0,
                totalPnL: tickerTrades.reduce((sum, t) => sum + t.pnL, 0),
                avgPnL: tickerTrades.length > 0 ? tickerTrades.reduce((sum, t) => sum + t.pnL, 0) / tickerTrades.length : 0,
                maxWin: Math.max(0, ...tickerTrades.map(t => t.pnL)),
                maxLoss: Math.min(0, ...tickerTrades.map(t => t.pnL)),
            };
        });

        const metrics = calculateMetrics(equityCurve, portfolio.trades, config.initialCapital);

        const results: BacktestResults = {
            runId,
            metrics,
            equityCurve,
            trades: portfolio.trades,
            orders: execution.getAllOrders(),
            dailyReturns,
            byTicker,
        };

        run.status = 'completed';
        run.completedAt = new Date().toISOString();
        run.results = results;

    } catch (error) {
        run.status = 'failed';
        run.error = error instanceof Error ? error.message : 'Unknown error';
        run.completedAt = new Date().toISOString();
    }

    return run;
}

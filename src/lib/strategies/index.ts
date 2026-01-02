import type {
    OHLCVBar,
    Signal,
    StrategyType,
    StrategyParams,
    MomentumParams,
    MeanReversionParams,
    PairsTradingParams
} from '../../types';

export function sma(prices: number[], period: number): number[] {
    const result: number[] = [];
    for (let i = 0; i < prices.length; i++) {
        if (i < period - 1) {
            result.push(NaN);
        } else {
            const slice = prices.slice(i - period + 1, i + 1);
            result.push(slice.reduce((a, b) => a + b, 0) / period);
        }
    }
    return result;
}

export function ema(prices: number[], period: number): number[] {
    const result: number[] = [];
    const multiplier = 2 / (period + 1);

    for (let i = 0; i < prices.length; i++) {
        if (i === 0) {
            result.push(prices[0]);
        } else {
            result.push((prices[i] - result[i - 1]) * multiplier + result[i - 1]);
        }
    }

    for (let i = 0; i < period - 1; i++) {
        result[i] = NaN;
    }

    return result;
}

export function stdDev(prices: number[], period: number): number[] {
    const result: number[] = [];
    for (let i = 0; i < prices.length; i++) {
        if (i < period - 1) {
            result.push(NaN);
        } else {
            const slice = prices.slice(i - period + 1, i + 1);
            const mean = slice.reduce((a, b) => a + b, 0) / period;
            const variance = slice.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / period;
            result.push(Math.sqrt(variance));
        }
    }
    return result;
}

export function zScore(prices: number[], period: number): number[] {
    const means = sma(prices, period);
    const stds = stdDev(prices, period);
    return prices.map((p, i) => {
        if (isNaN(means[i]) || isNaN(stds[i]) || stds[i] === 0) return NaN;
        return (p - means[i]) / stds[i];
    });
}

export function correlation(series1: number[], series2: number[], period: number): number[] {
    const result: number[] = [];

    for (let i = 0; i < series1.length; i++) {
        if (i < period - 1) {
            result.push(NaN);
            continue;
        }

        const slice1 = series1.slice(i - period + 1, i + 1);
        const slice2 = series2.slice(i - period + 1, i + 1);

        const mean1 = slice1.reduce((a, b) => a + b, 0) / period;
        const mean2 = slice2.reduce((a, b) => a + b, 0) / period;

        let cov = 0, std1 = 0, std2 = 0;
        for (let j = 0; j < period; j++) {
            const d1 = slice1[j] - mean1;
            const d2 = slice2[j] - mean2;
            cov += d1 * d2;
            std1 += d1 * d1;
            std2 += d2 * d2;
        }

        const corr = cov / (Math.sqrt(std1) * Math.sqrt(std2));
        result.push(isNaN(corr) ? 0 : corr);
    }

    return result;
}

export interface StrategyContext {
    ticker: string;
    bars: OHLCVBar[];
    currentIndex: number;
    params: StrategyParams;
    pairData?: OHLCVBar[];
}

export function generateMomentumSignal(ctx: StrategyContext): Signal | null {
    const params = ctx.params as MomentumParams;
    const { bars, currentIndex, ticker } = ctx;

    if (currentIndex < params.slowPeriod) return null;

    const closes = bars.slice(0, currentIndex + 1).map(b => b.close);
    const fastMA = sma(closes, params.fastPeriod);
    const slowMA = sma(closes, params.slowPeriod);

    const currentFast = fastMA[currentIndex];
    const currentSlow = slowMA[currentIndex];
    const prevFast = fastMA[currentIndex - 1];
    const prevSlow = slowMA[currentIndex - 1];

    if (isNaN(currentFast) || isNaN(currentSlow) || isNaN(prevFast) || isNaN(prevSlow)) {
        return null;
    }

    const crossUp = prevFast <= prevSlow && currentFast > currentSlow;
    const crossDown = prevFast >= prevSlow && currentFast < currentSlow;

    if (crossUp) {
        return {
            ticker,
            side: 'buy',
            strength: (currentFast - currentSlow) / currentSlow,
            timestamp: bars[currentIndex].timestamp,
            reason: `MA crossover: Fast(${params.fastPeriod})=${currentFast.toFixed(2)} > Slow(${params.slowPeriod})=${currentSlow.toFixed(2)}`,
        };
    }

    if (crossDown) {
        return {
            ticker,
            side: 'sell',
            strength: (currentSlow - currentFast) / currentFast,
            timestamp: bars[currentIndex].timestamp,
            reason: `MA crossover: Fast(${params.fastPeriod})=${currentFast.toFixed(2)} < Slow(${params.slowPeriod})=${currentSlow.toFixed(2)}`,
        };
    }

    return null;
}

export function generateMeanReversionSignal(ctx: StrategyContext): Signal | null {
    const params = ctx.params as MeanReversionParams;
    const { bars, currentIndex, ticker } = ctx;

    if (currentIndex < params.lookbackPeriod) return null;

    const closes = bars.slice(0, currentIndex + 1).map(b => b.close);
    const zScores = zScore(closes, params.lookbackPeriod);

    const currentZ = zScores[currentIndex];
    const prevZ = zScores[currentIndex - 1];

    if (isNaN(currentZ) || isNaN(prevZ)) return null;

    if (currentZ <= -params.zScoreEntry && prevZ > -params.zScoreEntry) {
        return {
            ticker,
            side: 'buy',
            strength: Math.abs(currentZ) / params.zScoreEntry,
            timestamp: bars[currentIndex].timestamp,
            reason: `Z-score entry: ${currentZ.toFixed(2)} <= -${params.zScoreEntry}`,
        };
    }

    if (currentZ >= params.zScoreEntry && prevZ < params.zScoreEntry) {
        return {
            ticker,
            side: 'sell',
            strength: Math.abs(currentZ) / params.zScoreEntry,
            timestamp: bars[currentIndex].timestamp,
            reason: `Z-score entry: ${currentZ.toFixed(2)} >= ${params.zScoreEntry}`,
        };
    }

    if (Math.abs(currentZ) <= params.zScoreExit && Math.abs(prevZ) > params.zScoreExit) {
        return {
            ticker,
            side: prevZ > 0 ? 'buy' : 'sell',
            strength: 0.5,
            timestamp: bars[currentIndex].timestamp,
            reason: `Z-score exit: ${currentZ.toFixed(2)} reverted to mean`,
        };
    }

    return null;
}

export function generatePairsTradingSignal(
    ctx: StrategyContext,
    pairBars: OHLCVBar[]
): Signal | null {
    const params = ctx.params as PairsTradingParams;
    const { bars, currentIndex, ticker } = ctx;

    if (currentIndex < params.lookbackPeriod || !pairBars || pairBars.length <= currentIndex) {
        return null;
    }

    const closes1 = bars.slice(0, currentIndex + 1).map(b => b.close);
    const closes2 = pairBars.slice(0, currentIndex + 1).map(b => b.close);

    const logPrices1 = closes1.map(Math.log);
    const logPrices2 = closes2.map(Math.log);
    const spread = logPrices1.map((p, i) => p - logPrices2[i]);

    const spreadZ = zScore(spread, params.lookbackPeriod);
    const corr = correlation(closes1, closes2, params.lookbackPeriod);

    const currentZ = spreadZ[currentIndex];
    const currentCorr = corr[currentIndex];

    if (isNaN(currentZ) || currentCorr < params.correlationThreshold) {
        return null;
    }

    if (currentZ <= -params.zScoreEntry) {
        return {
            ticker,
            side: 'buy',
            strength: Math.abs(currentZ) / params.zScoreEntry,
            timestamp: bars[currentIndex].timestamp,
            reason: `Pairs spread oversold: Z=${currentZ.toFixed(2)}, Corr=${currentCorr.toFixed(2)}`,
        };
    }

    if (currentZ >= params.zScoreEntry) {
        return {
            ticker,
            side: 'sell',
            strength: Math.abs(currentZ) / params.zScoreEntry,
            timestamp: bars[currentIndex].timestamp,
            reason: `Pairs spread overbought: Z=${currentZ.toFixed(2)}, Corr=${currentCorr.toFixed(2)}`,
        };
    }

    return null;
}

export function generateSignal(
    type: StrategyType,
    ctx: StrategyContext,
    pairData?: Map<string, OHLCVBar[]>
): Signal | null {
    switch (type) {
        case 'momentum':
            return generateMomentumSignal(ctx);
        case 'mean_reversion':
            return generateMeanReversionSignal(ctx);
        case 'pairs_trading': {
            const params = ctx.params as PairsTradingParams;
            const pairTicker = params.pair.find(t => t !== ctx.ticker);
            const pairBars = pairTicker ? pairData?.get(pairTicker) : undefined;
            return pairBars ? generatePairsTradingSignal(ctx, pairBars) : null;
        }
    }
}

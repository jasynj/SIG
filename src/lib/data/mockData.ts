import type { OHLCVBar, MarketData, Timeframe } from '../../types';

function seededRandom(seed: number): () => number {
    return () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    };
}

interface GenerateOptions {
    ticker: string;
    startDate: string;
    endDate: string;
    timeframe: Timeframe;
    basePrice?: number;
    volatility?: number;
    trend?: number;
    seed?: number;
}

export function generateMockOHLCV(options: GenerateOptions): MarketData {
    const {
        ticker,
        startDate,
        endDate,
        timeframe,
        basePrice = 100,
        volatility = 0.02,
        trend = 0.0001,
        seed = ticker.split('').reduce((a, c) => a + c.charCodeAt(0), 0),
    } = options;

    const random = seededRandom(seed);
    const bars: OHLCVBar[] = [];

    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();

    const intervalMs = getIntervalMs(timeframe);
    let currentPrice = basePrice;
    let timestamp = start;

    while (timestamp <= end) {
        if (timeframe === '1d' || timeframe === '1w') {
            const day = new Date(timestamp).getDay();
            if (day === 0 || day === 6) {
                timestamp += intervalMs;
                continue;
            }
        }

        const change = (random() - 0.5) * 2 * volatility + trend;
        const open = currentPrice;
        const close = open * (1 + change);

        const intrabarVol = volatility * 0.5;
        const high = Math.max(open, close) * (1 + random() * intrabarVol);
        const low = Math.min(open, close) * (1 - random() * intrabarVol);

        const avgVolume = 1000000;
        const volume = Math.floor(avgVolume * (0.5 + random()));

        bars.push({
            timestamp,
            open: Number(open.toFixed(2)),
            high: Number(high.toFixed(2)),
            low: Number(low.toFixed(2)),
            close: Number(close.toFixed(2)),
            volume,
            adjustedClose: Number(close.toFixed(2)),
        });

        currentPrice = close;
        timestamp += intervalMs;
    }

    return {
        ticker,
        timeframe,
        bars,
        metadata: {
            startDate,
            endDate,
            source: 'mock',
            adjustedForSplits: true,
        },
    };
}

function getIntervalMs(timeframe: Timeframe): number {
    switch (timeframe) {
        case '1m': return 60 * 1000;
        case '5m': return 5 * 60 * 1000;
        case '15m': return 15 * 60 * 1000;
        case '1h': return 60 * 60 * 1000;
        case '4h': return 4 * 60 * 60 * 1000;
        case '1d': return 24 * 60 * 60 * 1000;
        case '1w': return 7 * 24 * 60 * 60 * 1000;
    }
}

export const MOCK_TICKERS = [
    { symbol: 'AAPL', name: 'Apple Inc.', basePrice: 175, volatility: 0.018, trend: 0.0002 },
    { symbol: 'GOOGL', name: 'Alphabet Inc.', basePrice: 140, volatility: 0.02, trend: 0.00015 },
    { symbol: 'MSFT', name: 'Microsoft Corp.', basePrice: 380, volatility: 0.016, trend: 0.00025 },
    { symbol: 'AMZN', name: 'Amazon.com Inc.', basePrice: 180, volatility: 0.022, trend: 0.0001 },
    { symbol: 'NVDA', name: 'NVIDIA Corp.', basePrice: 480, volatility: 0.035, trend: 0.0005 },
    { symbol: 'TSLA', name: 'Tesla Inc.', basePrice: 250, volatility: 0.04, trend: 0.0 },
    { symbol: 'META', name: 'Meta Platforms', basePrice: 350, volatility: 0.025, trend: 0.0003 },
    { symbol: 'JPM', name: 'JPMorgan Chase', basePrice: 170, volatility: 0.015, trend: 0.0001 },
    { symbol: 'SPY', name: 'S&P 500 ETF', basePrice: 475, volatility: 0.012, trend: 0.0002 },
    { symbol: 'QQQ', name: 'Nasdaq 100 ETF', basePrice: 400, volatility: 0.015, trend: 0.00025 },
];

export function generateMultiTickerData(
    tickers: string[],
    startDate: string,
    endDate: string,
    timeframe: Timeframe
): Map<string, MarketData> {
    const dataMap = new Map<string, MarketData>();

    for (const ticker of tickers) {
        const tickerInfo = MOCK_TICKERS.find(t => t.symbol === ticker);
        const data = generateMockOHLCV({
            ticker,
            startDate,
            endDate,
            timeframe,
            basePrice: tickerInfo?.basePrice ?? 100,
            volatility: tickerInfo?.volatility ?? 0.02,
            trend: tickerInfo?.trend ?? 0.0001,
        });
        dataMap.set(ticker, data);
    }

    return dataMap;
}

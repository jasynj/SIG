import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
    Strategy,
    BacktestRun,
    BacktestConfig,
    StrategyType,
    StrategyParams,
    MomentumParams,
    MeanReversionParams,
    PairsTradingParams,
    Timeframe,
    CostModel,
    RiskConstraints,
    PositionSizing,
    AppNotification,
} from '../types';
import { runBacktest } from '../lib/backtest/engine';

interface QuantSimState {
    strategies: Strategy[];
    selectedStrategyId: string | null;

    runs: BacktestRun[];
    selectedRunId: string | null;
    isRunning: boolean;

    notifications: AppNotification[];

    createStrategy: (strategy: Omit<Strategy, 'id' | 'createdAt' | 'updatedAt'>) => Strategy;
    updateStrategy: (id: string, updates: Partial<Strategy>) => void;
    deleteStrategy: (id: string) => void;
    selectStrategy: (id: string | null) => void;

    startBacktest: (config: Omit<BacktestConfig, 'id'>) => Promise<BacktestRun>;
    selectRun: (id: string | null) => void;
    deleteRun: (id: string) => void;
    clearRuns: () => void;

    addNotification: (notification: Omit<AppNotification, 'id' | 'timestamp'>) => void;
    removeNotification: (id: string) => void;
}

export function getDefaultMomentumParams(): MomentumParams {
    return {
        fastPeriod: 10,
        slowPeriod: 30,
        signalThreshold: 0,
    };
}

export function getDefaultMeanReversionParams(): MeanReversionParams {
    return {
        lookbackPeriod: 20,
        zScoreEntry: 2,
        zScoreExit: 0.5,
        useBollingerBands: false,
        bbStdDev: 2,
    };
}

export function getDefaultPairsTradingParams(): PairsTradingParams {
    return {
        lookbackPeriod: 60,
        zScoreEntry: 2,
        zScoreExit: 0.5,
        correlationThreshold: 0.7,
        pair: ['AAPL', 'MSFT'],
    };
}

export function getDefaultParams(type: StrategyType): StrategyParams {
    switch (type) {
        case 'momentum':
            return getDefaultMomentumParams();
        case 'mean_reversion':
            return getDefaultMeanReversionParams();
        case 'pairs_trading':
            return getDefaultPairsTradingParams();
    }
}

export function getDefaultCostModel(): CostModel {
    return {
        commissionType: 'bps',
        commissionValue: 5,
        slippageBps: 5,
        latencyBars: 1,
    };
}

export function getDefaultRiskConstraints(): RiskConstraints {
    return {
        maxPositionSize: 0.1,
        maxGrossExposure: 1.0,
        maxDailyLoss: 0.02,
        maxDrawdown: 0.1,
    };
}

export function getDefaultPositionSizing(): PositionSizing {
    return {
        method: 'fixed_dollar',
        fixedDollarAmount: 10000,
        targetVolatility: 0.02,
        kellyFraction: 0.25,
    };
}

export const useQuantSimStore = create<QuantSimState>()(
    persist(
        (set, get) => ({
            strategies: [],
            selectedStrategyId: null,
            runs: [],
            selectedRunId: null,
            isRunning: false,
            notifications: [],

            createStrategy: (strategyData) => {
                const strategy: Strategy = {
                    ...strategyData,
                    id: `strategy-${Date.now()}`,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                };
                set((state) => ({
                    strategies: [...state.strategies, strategy],
                }));
                return strategy;
            },

            updateStrategy: (id, updates) => {
                set((state) => ({
                    strategies: state.strategies.map((s) =>
                        s.id === id ? { ...s, ...updates, updatedAt: new Date().toISOString() } : s
                    ),
                }));
            },

            deleteStrategy: (id) => {
                set((state) => ({
                    strategies: state.strategies.filter((s) => s.id !== id),
                    selectedStrategyId: state.selectedStrategyId === id ? null : state.selectedStrategyId,
                }));
            },

            selectStrategy: (id) => {
                set({ selectedStrategyId: id });
            },

            startBacktest: async (configData) => {
                const config: BacktestConfig = {
                    ...configData,
                    id: `run-${Date.now()}`,
                };

                set({ isRunning: true });

                try {
                    const run = await runBacktest(config);

                    set((state) => ({
                        runs: [run, ...state.runs],
                        selectedRunId: run.id,
                        isRunning: false,
                    }));

                    get().addNotification({
                        type: run.status === 'completed' ? 'success' : 'error',
                        message: run.status === 'completed'
                            ? `Backtest completed: ${run.results?.metrics.totalReturn
                                ? (run.results.metrics.totalReturn * 100).toFixed(2) + '% return'
                                : 'No trades executed'}`
                            : `Backtest failed: ${run.error}`,
                    });

                    return run;
                } catch (error) {
                    set({ isRunning: false });
                    get().addNotification({
                        type: 'error',
                        message: `Backtest error: ${error instanceof Error ? error.message : 'Unknown error'}`,
                    });
                    throw error;
                }
            },

            selectRun: (id) => {
                set({ selectedRunId: id });
            },

            deleteRun: (id) => {
                set((state) => ({
                    runs: state.runs.filter((r) => r.id !== id),
                    selectedRunId: state.selectedRunId === id ? null : state.selectedRunId,
                }));
            },

            clearRuns: () => {
                set({ runs: [], selectedRunId: null });
            },

            addNotification: (notification) => {
                const newNotification: AppNotification = {
                    ...notification,
                    id: `notif-${Date.now()}`,
                    timestamp: Date.now(),
                };
                set((state) => ({
                    notifications: [newNotification, ...state.notifications].slice(0, 10),
                }));

                setTimeout(() => {
                    get().removeNotification(newNotification.id);
                }, 5000);
            },

            removeNotification: (id) => {
                set((state) => ({
                    notifications: state.notifications.filter((n) => n.id !== id),
                }));
            },
                }),
                {
                    name: 'quantsim-storage',
                    partialize: (state) => ({
                        strategies: state.strategies,
                        runs: state.runs.map(r => ({
                            ...r,
                            results: r.results ? {
                        ...r.results,
                        equityCurve: r.results.equityCurve.slice(-100),
                    } : undefined,
                })),
            }),
        }
    )
);

export const selectSelectedStrategy = (state: QuantSimState) =>
    state.strategies.find((s) => s.id === state.selectedStrategyId);

export const selectSelectedRun = (state: QuantSimState) =>
    state.runs.find((r) => r.id === state.selectedRunId);

export const selectRunsByStrategy = (strategyId: string) => (state: QuantSimState) =>
    state.runs.filter((r) => r.config.strategyId === strategyId);

export const selectLatestRun = (state: QuantSimState) =>
    state.runs.length > 0 ? state.runs[0] : null;

export const selectAggregateMetrics = (state: QuantSimState) => {
    const completedRuns = state.runs.filter(r => r.status === 'completed' && r.results);
    if (completedRuns.length === 0) return null;

    const latestRun = completedRuns[0];
    return latestRun.results?.metrics ?? null;
};

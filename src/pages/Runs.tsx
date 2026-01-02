import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useEffect } from 'react';
import { RunCard, ResultsPanel } from '../components/backtest';
import { Card, Button } from '../components/ui';
import { useQuantSimStore, selectSelectedRun } from '../store/quantsim';
import { Link } from 'react-router-dom';

export function RunsPage() {
    const [searchParams] = useSearchParams();
    const runs = useQuantSimStore(state => state.runs);
    const selectedRunId = useQuantSimStore(state => state.selectedRunId);
    const selectRun = useQuantSimStore(state => state.selectRun);
    const clearRuns = useQuantSimStore(state => state.clearRuns);
    const selectedRun = useQuantSimStore(selectSelectedRun);

    useEffect(() => {
        const runId = searchParams.get('id');
        if (runId && runs.some(r => r.id === runId)) {
            selectRun(runId);
        }
    }, [searchParams, runs, selectRun]);

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Backtest Runs</h1>
                    <p className="text-slate-500">View and compare your backtest results</p>
                </div>
                <div className="flex gap-2">
                    {runs.length > 0 && (
                        <Button variant="ghost" onClick={clearRuns}>
                            Clear All
                        </Button>
                    )}
                    <Link to="/backtest">
                        <Button>New Backtest</Button>
                    </Link>
                </div>
            </div>

            {runs.length === 0 ? (
                <Card className="text-center py-12">
                    <div className="text-slate-400 mb-4">
                        <svg className="w-12 h-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-medium text-slate-900">No backtests yet</h3>
                    <p className="text-slate-500 mt-1">Run your first backtest to see results here</p>
                    <Link to="/backtest" className="inline-block mt-4">
                        <Button>Create Backtest</Button>
                    </Link>
                </Card>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-1 space-y-4">
                        <h2 className="font-semibold text-slate-700">
                            All Runs ({runs.length})
                        </h2>
                        <div className="space-y-3 max-h-[calc(100vh-280px)] overflow-y-auto pr-2">
                            {runs.map(run => (
                                <RunCard
                                    key={run.id}
                                    run={run}
                                    isSelected={run.id === selectedRunId}
                                    onClick={() => selectRun(run.id)}
                                />
                            ))}
                        </div>
                    </div>

                    <div className="lg:col-span-2">
                        {selectedRun ? (
                            <ResultsPanel run={selectedRun} />
                        ) : (
                            <Card className="text-center py-12">
                                <p className="text-slate-500">Select a run to view details</p>
                            </Card>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

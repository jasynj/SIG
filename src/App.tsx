import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { MainLayout } from './layouts/MainLayout';
import { DashboardPage, BacktestPage, RunsPage, StrategiesPage } from './pages';

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<MainLayout />}>
                    <Route index element={<DashboardPage />} />
                    <Route path="backtest" element={<BacktestPage />} />
                    <Route path="runs" element={<RunsPage />} />
                    <Route path="strategies" element={<StrategiesPage />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;

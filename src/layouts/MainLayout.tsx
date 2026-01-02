import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useQuantSimStore } from '../store/quantsim';
import clsx from 'clsx';
import { LayoutDashboard, FlaskConical, LineChart, Briefcase, X } from 'lucide-react';

const NAV_ITEMS = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/backtest', label: 'Backtest', icon: FlaskConical },
    { to: '/runs', label: 'Runs', icon: LineChart },
    { to: '/strategies', label: 'Strategies', icon: Briefcase },
];

export function MainLayout() {
    const notifications = useQuantSimStore(state => state.notifications);
    const removeNotification = useQuantSimStore(state => state.removeNotification);
    const isRunning = useQuantSimStore(state => state.isRunning);

    return (
        <div className="min-h-screen bg-slate-50">
            <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
                                <LineChart className="w-5 h-5 text-white" />
                            </div>
                            <span className="text-xl font-bold text-slate-900">QuantSim</span>
                            <span className="hidden sm:inline-block px-2 py-0.5 bg-indigo-100 text-indigo-700 text-xs font-medium rounded-full">
                                MVP
                            </span>
                        </div>

                        <nav className="flex items-center gap-1">
                            {NAV_ITEMS.map(item => (
                                <NavLink
                                    key={item.to}
                                    to={item.to}
                                    end={item.to === '/'}
                                    className={({ isActive }) => clsx(
                                        'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                                        isActive
                                            ? 'bg-indigo-50 text-indigo-700'
                                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                    )}
                                >
                                    <item.icon className="w-4 h-4" />
                                    <span className="hidden sm:inline">{item.label}</span>
                                </NavLink>
                            ))}
                        </nav>

                        {isRunning && (
                            <div className="flex items-center gap-2 text-sm text-indigo-600">
                                <div className="w-2 h-2 bg-indigo-600 rounded-full animate-pulse" />
                                <span className="hidden sm:inline">Running...</span>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <Outlet />
            </main>

            <div className="fixed bottom-4 right-4 space-y-2 z-50">
                {notifications.map(notification => (
                    <div
                        key={notification.id}
                        className={clsx(
                            'flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg max-w-sm animate-slide-up',
                            {
                                'bg-green-600 text-white': notification.type === 'success',
                                'bg-red-600 text-white': notification.type === 'error',
                                'bg-amber-500 text-white': notification.type === 'warning',
                                'bg-slate-800 text-white': notification.type === 'info',
                            }
                        )}
                    >
                        <p className="text-sm flex-1">{notification.message}</p>
                        <button
                            onClick={() => removeNotification(notification.id)}
                            className="opacity-70 hover:opacity-100"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}

import clsx from 'clsx';
import { forwardRef, type InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    hint?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
    ({ className, label, error, hint, id, ...props }, ref) => {
        const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');

        return (
            <div className="w-full">
                {label && (
                    <label htmlFor={inputId} className="block text-sm font-medium text-slate-700 mb-1">
                        {label}
                    </label>
                )}
                <input
                    ref={ref}
                    id={inputId}
                    className={clsx(
                        'w-full px-3 py-2 text-sm border rounded-lg transition-colors',
                        'focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500',
                        'disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed',
                        error ? 'border-red-300 focus:ring-red-500 focus:border-red-500' : 'border-slate-300',
                        className
                    )}
                    {...props}
                />
                {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
                {hint && !error && <p className="mt-1 text-sm text-slate-500">{hint}</p>}
            </div>
        );
    }
);

Input.displayName = 'Input';

import React from 'react';
import { useMemo } from 'react';
import type { PortfolioSnapshot } from '../../types';
import clsx from 'clsx';

interface EquityCurveProps {
  data: PortfolioSnapshot[];
  height?: number;
  showGrid?: boolean;
  className?: string;
}

export function EquityCurve({ data, height = 200, showGrid = true, className }: EquityCurveProps) {
  const chartData = useMemo(() => {
    if (data.length < 2) return null;

    const values = data.map(d => d.totalValue);
    const minValue = Math.min(...values);
    const maxValue = Math.max(...values);
    const range = maxValue - minValue || 1;
    const initialValue = data[0].totalValue;

    const points = data.map((d, i) => ({
      x: (i / (data.length - 1)) * 100,
      y: 100 - ((d.totalValue - minValue) / range) * 100,
      value: d.totalValue,
      timestamp: d.timestamp,
      isPositive: d.totalValue >= initialValue,
    }));

    const pathD = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
      .join(' ');

    const areaD = `${pathD} L 100 100 L 0 100 Z`;

    return {
      points,
      pathD,
      areaD,
      minValue,
      maxValue,
      initialValue,
      isPositive: values[values.length - 1] >= initialValue,
    };
  }, [data]);

  if (!chartData) {
    return (
      <div className={clsx('flex items-center justify-center text-slate-400', className)} style={{ height }}>
        No data to display
      </div>
    );
  }

  const color = chartData.isPositive ? '#10b981' : '#ef4444';
  const colorLight = chartData.isPositive ? '#10b98120' : '#ef444420';

  return (
    <div className={clsx('relative', className)}>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="w-full"
        style={{ height }}
      >
        {showGrid && (
          <g className="text-slate-200">
            {[0, 25, 50, 75, 100].map(y => (
              <line key={y} x1="0" y1={y} x2="100" y2={y} stroke="currentColor" strokeWidth="0.2" />
            ))}
          </g>
        )}

        <path d={chartData.areaD} fill={colorLight} />

        <path
          d={chartData.pathD}
          fill="none"
          stroke={color}
          strokeWidth="0.5"
          vectorEffect="non-scaling-stroke"
        />

        <line
          x1="0"
          y1={100 - ((chartData.initialValue - chartData.minValue) / (chartData.maxValue - chartData.minValue || 1)) * 100}
          x2="100"
          y2={100 - ((chartData.initialValue - chartData.minValue) / (chartData.maxValue - chartData.minValue || 1)) * 100}
          stroke="#94a3b8"
          strokeWidth="0.2"
          strokeDasharray="1,1"
        />
      </svg>

      <div className="absolute right-0 top-0 text-xs text-slate-500">
        ${chartData.maxValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
      </div>
      <div className="absolute right-0 bottom-0 text-xs text-slate-500">
        ${chartData.minValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
      </div>
    </div>
  );
}

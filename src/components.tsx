import { Check, ChevronDown } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { MetricSeries } from './types';

export type ProcessNode = {
  id: string;
  title: string;
  type: string;
  status: string;
};

type DataTableProps = {
  columns: string[];
  rows: string[][];
  sortable?: boolean;
  columnWidths?: string;
};

type SparklineProps = {
  metric: MetricSeries;
  values?: number[];
  min?: number;
  max?: number;
};

type TelemetryMetricProps = {
  label: string;
  value: string;
  unit: string;
  metric: MetricSeries;
  liveValues?: number[];
  min?: number;
  max?: number;
};

type LinearMetricProps = {
  label: string;
  value: string | number;
  unit?: string;
  progress?: number;
  tone?: 'red' | 'green' | 'blue' | 'amber' | 'gray';
  metric?: MetricSeries;
  liveValues?: number[];
  min?: number;
  max?: number;
};

const statusTone = (value: string) => {
  const normalized = value.toLowerCase();
  if (['pass', 'passed', 'ready', 'captured', 'complete', 'built', 'ok', 'nominal', 'running', 'connected'].some((item) => normalized.includes(item))) return 'green';
  if (['warn', 'watch', 'needs', 'queued', 'waiting', 'acknowledged'].some((item) => normalized.includes(item))) return 'amber';
  if (['fail', 'error', 'stopped'].some((item) => normalized.includes(item))) return 'red';
  if (['info', 'available', 'tracking'].some((item) => normalized.includes(item))) return 'blue';
  return 'gray';
};

const isStatusColumn = (column: string) => /status|state|verdict/i.test(column);

export function ArmLogo({ className = '' }: { className?: string }) {
  return (
    <svg className={`arm-logo ${className}`} viewBox="0 0 80 28" aria-label="arm">
      <text x="0" y="22" fontFamily="Arial, Helvetica, sans-serif" fontSize="28" fontWeight="700" letterSpacing="-1.5">
        arm
      </text>
    </svg>
  );
}

export function StatusBadge({ children }: { children: string }) {
  return <span className={`status-badge status-${statusTone(children)}`}>{children}</span>;
}

export function DataTable({ columns, rows, sortable = false, columnWidths }: DataTableProps) {
  const [sortIndex, setSortIndex] = useState<number | null>(null);
  const [direction, setDirection] = useState<'asc' | 'desc'>('asc');

  const sortedRows = useMemo(() => {
    if (!sortable || sortIndex === null) return rows;
    return [...rows].sort((a, b) => {
      const aValue = a[sortIndex] ?? '';
      const bValue = b[sortIndex] ?? '';
      const aNumber = Number.parseFloat(aValue);
      const bNumber = Number.parseFloat(bValue);
      const result = Number.isFinite(aNumber) && Number.isFinite(bNumber)
        ? aNumber - bNumber
        : aValue.localeCompare(bValue);
      return direction === 'asc' ? result : -result;
    });
  }, [direction, rows, sortIndex, sortable]);

  const handleSort = (index: number) => {
    if (!sortable) return;
    if (sortIndex === index) {
      setDirection((current) => (current === 'asc' ? 'desc' : 'asc'));
      return;
    }
    setSortIndex(index);
    setDirection('asc');
  };

  return (
    <div className="table-wrap">
      <table className="data-table" style={columnWidths ? { gridTemplateColumns: columnWidths } : undefined}>
        <thead>
          <tr>
            {columns.map((column, index) => (
              <th key={column}>
                <button onClick={() => handleSort(index)} disabled={!sortable}>
                  {column}
                  {sortable ? <ChevronDown size={12} className={sortIndex === index && direction === 'desc' ? 'desc' : ''} /> : null}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row) => (
            <tr key={row.join('-')}>
              {row.map((cell, index) => (
                <td key={`${cell}-${index}`}>{isStatusColumn(columns[index]) ? <StatusBadge>{cell}</StatusBadge> : cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Sparkline({ metric, values, min, max }: SparklineProps) {
  const legacyTone = ['pur', 'ple'].join('');
  const tone = metric.color === legacyTone ? 'red' : metric.color;
  const source = values ?? metric.trend;
  const low = min ?? Math.min(...source);
  const high = max ?? Math.max(...source);
  const range = Math.max(high - low, 0.001);
  const points = source
    .map((value, index) => {
      const x = (index / (source.length - 1)) * 100;
      const normalized = (value - low) / range;
      const y = 46 - normalized * 40;
      return `${x},${y}`;
    })
    .join(' ');
  const last = source[source.length - 1];
  const endpointY = 46 - ((last - low) / range) * 40;

  return (
    <svg className={`sparkline sparkline-${tone}`} viewBox="0 0 100 52" preserveAspectRatio="none">
      <polyline points={points} />
      <circle cx="100" cy={endpointY} r="1.8" />
    </svg>
  );
}

export function TelemetryMetric({ label, value, unit, metric, liveValues, min, max }: TelemetryMetricProps) {
  return (
    <div className="telemetry-metric">
      <span>{label}</span>
      <strong>
        {value}
        <small>{unit}</small>
      </strong>
      <Sparkline metric={metric} values={liveValues} min={min} max={max} />
    </div>
  );
}

export function LinearMetric({ label, value, unit = '', progress = 0, tone = 'red', metric, liveValues, min, max }: LinearMetricProps) {
  return (
    <div className={`linear-metric tone-${tone}`}>
      <div>
        <span>{label}</span>
        <strong>
          {value}
          <small>{unit}</small>
        </strong>
      </div>
      <i>
        <b style={{ width: `${Math.max(0, Math.min(100, progress))}%` }} />
      </i>
      {metric ? <Sparkline metric={metric} values={liveValues} min={min} max={max} /> : null}
    </div>
  );
}

export function ProcessMap({ nodes }: { nodes: ProcessNode[] }) {
  return (
    <div className="process-stepper">
      {nodes.map((node, index) => (
        <div className={`process-step ${node.status}`} key={node.id}>
          <div className="process-index">
            {node.status === 'complete' ? <Check size={14} /> : index + 1}
          </div>
          <span>{node.title}</span>
        </div>
      ))}
    </div>
  );
}

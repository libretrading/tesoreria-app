"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardTitle } from "@/components/ui/Card";
import { formatCurrency } from "@/lib/format";

export type ForecastChartPoint = {
  label: string;
  cumulative: number;
  isNegative: boolean;
  isBelowThreshold: boolean;
};

function ForecastDot(props: {
  cx?: number;
  cy?: number;
  payload?: ForecastChartPoint;
  index?: number;
}) {
  const { cx, cy, payload, index } = props;
  if (cx === undefined || cy === undefined || !payload) return null;
  const color = payload.isNegative ? "#ef4444" : payload.isBelowThreshold ? "#f59e0b" : "#0ea5e9";
  return <circle key={index} cx={cx} cy={cy} r={4} fill={color} stroke={color} />;
}

export function ForecastChart({
  points,
  minThreshold,
}: {
  points: ForecastChartPoint[];
  minThreshold: number;
}) {
  return (
    <Card>
      <CardTitle>Saldo progressivo · prossime 13 settimane</CardTitle>
      <div className="mt-4 h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" opacity={0.1} />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="currentColor" opacity={0.5} />
            <YAxis
              tickFormatter={(v: number) => formatCurrency(v)}
              tick={{ fontSize: 11 }}
              width={90}
              stroke="currentColor"
              opacity={0.5}
            />
            <Tooltip
              formatter={(value) => formatCurrency(Number(value))}
              labelFormatter={(label) => String(label)}
              contentStyle={{ fontSize: 12, borderRadius: 8 }}
            />
            <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="4 4" />
            <ReferenceLine y={minThreshold} stroke="#f59e0b" strokeDasharray="4 4" />
            <Line
              type="monotone"
              dataKey="cumulative"
              stroke="#0ea5e9"
              strokeWidth={2}
              dot={<ForecastDot />}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-xs text-neutral-500">
        Linea rossa: saldo zero. Linea gialla: soglia minima configurata (
        {formatCurrency(minThreshold)}).
      </p>
    </Card>
  );
}

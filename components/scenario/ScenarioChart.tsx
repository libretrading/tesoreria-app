"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency } from "@/lib/format";

export type ScenarioChartPoint = {
  label: string;
  baseline: number;
  stressed: number;
  stressedIsNegative: boolean;
  stressedIsBelowThreshold: boolean;
};

function StressedDot(props: { cx?: number; cy?: number; payload?: ScenarioChartPoint; index?: number }) {
  const { cx, cy, payload, index } = props;
  if (cx === undefined || cy === undefined || !payload) return null;
  const color = payload.stressedIsNegative ? "#ef4444" : payload.stressedIsBelowThreshold ? "#f59e0b" : "#f97316";
  return <circle key={index} cx={cx} cy={cy} r={4} fill={color} stroke={color} />;
}

export function ScenarioChart({ points, minThreshold }: { points: ScenarioChartPoint[]; minThreshold: number }) {
  return (
    <div className="h-80 w-full">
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
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="4 4" />
          <ReferenceLine y={minThreshold} stroke="#f59e0b" strokeDasharray="4 4" />
          <Line
            type="monotone"
            dataKey="baseline"
            name="Scenario base"
            stroke="#0ea5e9"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="stressed"
            name="Scenario stressato"
            stroke="#f97316"
            strokeWidth={2}
            strokeDasharray="5 3"
            dot={<StressedDot />}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

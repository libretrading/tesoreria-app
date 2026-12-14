"use client";

import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCurrency } from "@/lib/format";
import type { AmortizationPoint } from "@/lib/facilities-data";

export function AmortizationChart({ points }: { points: AmortizationPoint[] }) {
  if (points.length < 2) {
    return (
      <p className="py-6 text-center text-xs text-neutral-500">
        Dati insufficienti per il grafico del capitale residuo.
      </p>
    );
  }

  return (
    <div className="h-32 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={`amortFill-${points[0].date}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="currentColor" opacity={0.4} />
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Tooltip
            formatter={(value) => formatCurrency(Number(value))}
            labelFormatter={(label) => String(label)}
            contentStyle={{ fontSize: 12, borderRadius: 8 }}
          />
          <Area
            type="monotone"
            dataKey="outstandingPrincipal"
            stroke="#6366f1"
            strokeWidth={2}
            fill={`url(#amortFill-${points[0].date})`}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

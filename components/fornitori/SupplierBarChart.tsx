"use client";

import { Bar, BarChart, CartesianGrid, Rectangle, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCurrency } from "@/lib/format";

export type SupplierBarPoint = {
  name: string;
  openTotal: number;
  overThreshold: boolean;
};

function SupplierBar(props: unknown) {
  const { payload, ...rest } = props as { payload?: SupplierBarPoint } & Record<string, unknown>;
  const fill = payload?.overThreshold ? "#ef4444" : "#0ea5e9";
  return <Rectangle {...rest} fill={fill} />;
}

export function SupplierBarChart({ data }: { data: SupplierBarPoint[] }) {
  if (data.length === 0) {
    return <p className="py-8 text-center text-sm text-neutral-500">Nessun debito aperto verso fornitori.</p>;
  }

  const height = Math.max(220, data.length * 42);

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 8, right: 24, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="currentColor" opacity={0.1} />
          <XAxis
            type="number"
            tickFormatter={(v: number) => formatCurrency(v)}
            tick={{ fontSize: 11 }}
            stroke="currentColor"
            opacity={0.5}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={160}
            tick={{ fontSize: 12 }}
            stroke="currentColor"
            opacity={0.5}
          />
          <Tooltip
            formatter={(value) => formatCurrency(Number(value))}
            contentStyle={{ fontSize: 12, borderRadius: 8 }}
          />
          <Bar dataKey="openTotal" radius={[0, 4, 4, 0]} shape={SupplierBar} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

"use client";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  type PieLabelRenderProps,
} from 'recharts';

interface Slice {
  name: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  data: Slice[];
  total: number;
}

const RADIAN = Math.PI / 180;

function CustomLabel(props: PieLabelRenderProps) {
  const { cx, cy, midAngle, innerRadius, outerRadius, percent } = props;
  if (!percent || percent < 0.05) return null;
  const cxN = Number(cx ?? 0);
  const cyN = Number(cy ?? 0);
  const ma = Number(midAngle ?? 0);
  const ir = Number(innerRadius ?? 0);
  const or = Number(outerRadius ?? 0);
  const radius = ir + (or - ir) * 0.5;
  const x = cxN + radius * Math.cos(-ma * RADIAN);
  const y = cyN + radius * Math.sin(-ma * RADIAN);
  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central"
      fontSize={11} fontWeight="600">
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
}

export default function DonutChart({ data, total }: DonutChartProps) {
  const nonZero = data.filter(d => d.value > 0);

  if (nonZero.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-zinc-500 text-sm">
        Sem dados para exibir
      </div>
    );
  }

  return (
    <div className="w-full">
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={nonZero}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={90}
            paddingAngle={3}
            dataKey="value"
            labelLine={false}
            label={CustomLabel}
          >
            {nonZero.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: 12 }}
            labelStyle={{ color: '#a1a1aa' }}
            formatter={(value) => [`R$ ${Number(value).toFixed(2)}`, '']}
          />
        </PieChart>
      </ResponsiveContainer>

      {/* Legenda manual com valores em R$ */}
      <div className="flex flex-col gap-2 mt-2">
        {nonZero.map((item) => (
          <div key={item.name} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
              <span className="text-sm text-zinc-300">{item.name}</span>
            </div>
            <div className="text-right">
              <span className="text-sm font-semibold text-zinc-100">R$ {item.value.toFixed(2)}</span>
              {total > 0 && (
                <span className="text-xs text-zinc-500 ml-1.5">
                  ({((item.value / total) * 100).toFixed(1)}%)
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

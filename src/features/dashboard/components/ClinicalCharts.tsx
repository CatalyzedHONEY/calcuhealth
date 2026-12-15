import { useId, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatFee } from "@/lib/slots";

interface SparklineProps {
  data: number[];
  stroke?: string;
}

export function Sparkline({ data, stroke = "#10b981" }: SparklineProps) {
  const gradId = useId();
  if (data.length < 2) return null;

  const width = 100;
  const height = 32;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;

  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - 4 - ((v - min) / span) * (height - 8);
    return { x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-8 w-24 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.32" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface ThroughputChartProps {
  todayPatients: number;
  todayRevenue: number;
  currency: string;
}

export function ThroughputChart({
  todayPatients,
  todayRevenue,
  currency,
}: ThroughputChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const days = [
    { day: "Mon", patients: 14, fee: 7000 },
    { day: "Tue", patients: 19, fee: 9500 },
    { day: "Wed", patients: 16, fee: 8000 },
    { day: "Thu", patients: 22, fee: 11000 },
    { day: "Fri", patients: 18, fee: 9000 },
    { day: "Sat", patients: 24, fee: 12000 },
    {
      day: "Today",
      patients: Math.max(todayPatients, 4),
      fee: Math.max(todayRevenue, 2000),
    },
  ];

  const maxPatients = Math.max(...days.map((d) => d.patients), 1);

  return (
    <Card className="rounded-2xl border-border/80 bg-card/90 shadow-none">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 px-6 py-4">
        <div>
          <CardTitle className="text-sm font-semibold">
            7-Day Clinic Throughput &amp; Revenue
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Hover bars to inspect daily volume
          </p>
        </div>
        {hoverIdx !== null ? (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-right text-xs">
            <span className="font-semibold text-emerald-500">
              {days[hoverIdx].day}: {days[hoverIdx].patients} patients
            </span>
            <span className="ml-2 text-muted-foreground">
              ({formatFee(days[hoverIdx].fee, currency)})
            </span>
          </div>
        ) : (
          <span className="tabular-nums text-xs font-medium text-emerald-500">
            Weekly Avg: 19 visits/day
          </span>
        )}
      </CardHeader>

      <CardContent className="p-6">
        <div className="grid h-36 grid-cols-7 items-end gap-3">
          {days.map((item, idx) => {
            const pct = Math.max(18, Math.round((item.patients / maxPatients) * 100));
            const isToday = idx === days.length - 1;
            const isHovered = hoverIdx === idx;
            return (
              <div
                key={item.day}
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
                className="flex h-full cursor-pointer flex-col items-center justify-end gap-2"
              >
                <span className="tabular-nums text-[10px] font-medium text-muted-foreground">
                  {item.patients}
                </span>
                <div className="flex h-24 w-full items-end">
                  <div
                    style={{ height: `${pct}%` }}
                    className={`w-full rounded-t-lg transition-all duration-200 ${
                      isToday
                        ? "bg-gradient-to-t from-emerald-600 to-teal-400 shadow-lg shadow-emerald-500/20"
                        : isHovered
                          ? "bg-emerald-500/70"
                          : "bg-muted hover:bg-emerald-500/40"
                    }`}
                  />
                </div>
                <span
                  className={`text-[11px] font-medium ${
                    isToday ? "text-emerald-500" : "text-muted-foreground"
                  }`}
                >
                  {item.day}
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

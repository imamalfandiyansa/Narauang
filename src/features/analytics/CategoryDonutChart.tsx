import { PieChart as PieChartIcon } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { formatCurrency } from '../../lib/currency';
import type { CategoryBreakdownItem, CurrencyCode } from '../../types';

export interface CategoryDonutChartProps {
  items: CategoryBreakdownItem[];
  totalAmount: number;
  currencyDisplay: CurrencyCode;
  compact?: boolean;
}

interface DonutTooltipPayloadItem {
  payload?: CategoryBreakdownItem;
}

function DonutTooltip({
  active,
  payload,
  currencyDisplay,
}: {
  active?: boolean;
  payload?: DonutTooltipPayloadItem[];
  currencyDisplay: CurrencyCode;
}) {
  const item = payload?.[0]?.payload;
  if (!active || !item) return null;

  return (
    <div className="bg-surface text-primary border-[1.5px] border-border-strong shadow-[var(--shadow-neo)] rounded-xl px-3 py-2 text-xs space-y-0.5">
      <div className="flex items-center gap-1.5">
        <span
          className="w-2.5 h-2.5 rounded-full shrink-0"
          style={{ backgroundColor: item.color }}
        />
        <span className="font-bold text-primary">{item.name}</span>
      </div>
      <p className="font-bold font-numeric text-primary">
        {formatCurrency(item.totalAmount, currencyDisplay)}
      </p>
      <p className="text-muted font-numeric">
        {item.percentage}% · {item.transactionCount} transaksi
      </p>
    </div>
  );
}

export function CategoryDonutChart({
  items,
  totalAmount,
  currencyDisplay,
  compact = false,
}: CategoryDonutChartProps) {
  if (items.length === 0 || totalAmount <= 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-8 px-4 rounded-xl bg-surface-elevated/60 border border-border-subtle min-h-[210px]">
        <div className="w-11 h-11 rounded-2xl bg-surface border border-border-subtle flex items-center justify-center text-muted mb-2.5">
          <PieChartIcon className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="text-sm font-bold text-primary">
          Belum ada pengeluaran
        </p>
        <p className="text-xs text-muted mt-1 max-w-xs">
          Distribusi kategori induk akan muncul otomatis setelah ada pengeluaran
          pada periode ini.
        </p>
      </div>
    );
  }

  const visibleLegend = compact ? items.slice(0, 5) : items;
  const remainingCount = compact ? Math.max(0, items.length - 5) : 0;

  return (
    <div
      className={
        compact
          ? 'flex flex-col sm:flex-row items-center gap-4'
          : 'grid grid-cols-1 md:grid-cols-12 items-center gap-5'
      }
    >
      {/* Donut Chart dengan total di tengah */}
      <div
        className={
          compact
            ? 'relative w-44 h-44 shrink-0'
            : 'relative w-52 h-52 mx-auto md:col-span-5'
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={items}
              dataKey="totalAmount"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="62%"
              outerRadius="86%"
              paddingAngle={3}
              stroke="var(--bg-surface)"
              strokeWidth={2}
            >
              {items.map((entry) => (
                <Cell key={entry.categoryId} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              content={<DonutTooltip currencyDisplay={currencyDisplay} />}
            />
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
            Total Keluar
          </span>
          <span className="text-sm sm:text-base font-bold font-numeric text-primary leading-tight mt-0.5 truncate max-w-full">
            {formatCurrency(totalAmount, currencyDisplay, { compact: true })}
          </span>
        </div>
      </div>

      {/* Legenda Kategori Induk */}
      <div
        className={
          compact
            ? 'w-full flex-1 space-y-2 min-w-0'
            : 'w-full md:col-span-7 space-y-2 min-w-0'
        }
      >
        {visibleLegend.map((item) => (
          <div
            key={item.categoryId}
            className="flex items-center justify-between gap-3 text-xs sm:text-sm"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              <span className="font-medium text-primary truncate">
                {item.name}
              </span>
            </div>

            <div className="flex items-center gap-2.5 shrink-0 font-numeric">
              {!compact && (
                <span className="text-xs text-muted">
                  {formatCurrency(item.totalAmount, currencyDisplay)}
                </span>
              )}
              <span className="text-xs font-bold text-primary w-11 text-right">
                {item.percentage.toFixed(1)}%
              </span>
            </div>
          </div>
        ))}

        {remainingCount > 0 && (
          <p className="text-[11px] font-medium text-muted pt-1">
            +{remainingCount} kategori lainnya
          </p>
        )}
      </div>
    </div>
  );
}

'use client';

type Mark = { day: string; titles: string[] };

function monthGrid(
  anchor: Date,
  marks: Map<string, string[]>,
): { label: string; cells: { key: string; day: number | null; titles: string[] }[] } {
  const year = anchor.getFullYear();
  const month = anchor.getMonth();
  const first = new Date(year, month, 1);
  const start = (first.getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  const cells: { key: string; day: number | null; titles: string[] }[] = [];
  for (let i = 0; i < start; i += 1) cells.push({ key: `e-${month}-${i}`, day: null, titles: [] });
  for (let day = 1; day <= count; day += 1) {
    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    cells.push({ key, day, titles: marks.get(key) ?? [] });
  }
  const label = anchor.toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' });
  return { label, cells };
}

export function VisitDayCalendar({ marks }: { marks: Mark[] }) {
  const byDay = new Map<string, string[]>();
  for (const mark of marks) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(mark.day)) continue;
    byDay.set(mark.day, mark.titles);
  }
  if (byDay.size === 0) return null;
  const now = new Date();
  const months = [
    monthGrid(new Date(now.getFullYear(), now.getMonth(), 1), byDay),
    monthGrid(new Date(now.getFullYear(), now.getMonth() + 1, 1), byDay),
  ];
  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      {months.map((month) => (
        <section key={month.label} className="rounded-kuteka border border-slate-200 bg-white p-3">
          <p className="text-sm font-semibold capitalize text-slate-900">{month.label}</p>
          <p className="mt-1 text-xs text-slate-500">Só os dias pedidos. Sem hora.</p>
          <div className="mt-2 grid grid-cols-7 gap-1 text-center text-xs">
            {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((label, index) => (
              <span key={`${label}-${index}`} className="text-slate-400">
                {label}
              </span>
            ))}
            {month.cells.map((cell) => (
              <span
                key={cell.key}
                title={cell.titles.join(' · ')}
                className={
                  cell.day == null
                    ? 'h-8'
                    : cell.titles.length > 0
                      ? 'flex h-8 items-center justify-center rounded-md bg-amber-500 font-semibold text-slate-950'
                      : 'flex h-8 items-center justify-center text-slate-400'
                }
              >
                {cell.day ?? ''}
              </span>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

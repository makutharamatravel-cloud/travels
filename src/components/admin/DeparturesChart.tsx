type Point = { date: string; guests: number; tours: number };

export function DeparturesChart({ points }: { points: Point[] }) {
  const maxGuests = Math.max(1, ...points.map((p) => p.guests));
  const hasAny = points.some((p) => p.guests > 0);

  return (
    <div className="rounded-lg border border-stone-200/90 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium text-charcoal/70">Guests · next 7 days</p>
      {!hasAny ? (
        <p className="mt-3 text-xs text-charcoal/45">No departures scheduled.</p>
      ) : (
        <div className="mt-3 flex items-end gap-1.5" style={{ height: "4.5rem" }}>
          {points.map((p) => {
            const heightPct = (p.guests / maxGuests) * 100;
            const label = p.date.slice(8);
            return (
              <div key={p.date} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                <div className="flex w-full flex-1 items-end justify-center">
                  <div
                    className="w-[70%] max-w-6 rounded-sm bg-stone-300"
                    style={{ height: `${p.guests > 0 ? Math.max(heightPct, 12) : 4}%` }}
                    title={`${p.guests} guests · ${p.tours} line(s)`}
                  />
                </div>
                <span className="text-[10px] tabular-nums text-charcoal/45">{label}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
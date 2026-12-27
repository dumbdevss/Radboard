export function ScoreRing({ percent, size = 168, target }: { percent: number; size?: number; target?: number }) {
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const color = percent >= 70 ? "var(--ok)" : target !== undefined && percent < target ? "var(--bad)" : "var(--flag)";
  const targetAngle = target !== undefined ? (target / 100) * 360 - 90 : null;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${(c * Math.max(0, Math.min(100, percent))) / 100} ${c}`}
          className="transition-[stroke-dasharray] duration-700"
        />
      </svg>
      {targetAngle !== null && (
        <span
          className="absolute top-1/2 left-1/2 h-[16px] w-[3px] rounded-full bg-ink/70"
          style={{
            transform: `translate(-50%, -50%) rotate(${targetAngle + 90}deg) translateY(${-r}px)`,
          }}
          title={`Target ${target}%`}
        />
      )}
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="text-5xl font-medium tracking-[-0.04em] tabular-nums">
            {percent}
            <span className="text-xl text-muted">%</span>
          </p>
        </div>
      </div>
    </div>
  );
}

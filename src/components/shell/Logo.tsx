export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        aria-hidden="true"
        className="inline-flex items-center justify-center rounded-full"
        style={{ width: 34, height: 34, background: "var(--accent-weak)", fontSize: 20 }}
      >
        🦪
      </span>
      {!compact && (
        <span className="text-[21px] font-extrabold tracking-tight" style={{ color: "var(--text)" }}>
          Sikotter
        </span>
      )}
    </span>
  );
}

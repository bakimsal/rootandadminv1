export type LogoProps = {
  bicim?: "yatay" | "simge";
  /** px; oranlar korunur. Figma: yatay 48 (üst bilgide 36), simge 64. */
  yukseklik?: number;
};

export function Logo({
  bicim = "yatay",
  yukseklik = bicim === "yatay" ? 48 : 64,
}: LogoProps) {
  if (bicim === "simge") {
    return (
      <span
        role="img"
        aria-label="rootandadmin"
        className="inline-flex items-center justify-center rounded-control border border-border-strong bg-bg-elevated font-mono leading-none text-accent-primary"
        style={{
          width: yukseklik,
          height: yukseklik,
          fontSize: (yukseklik * 28) / 64,
        }}
      >
        {">_"}
      </span>
    );
  }
  return (
    <span
      role="img"
      aria-label="rootandadmin"
      className="inline-flex items-center gap-[0.5em] font-mono leading-[1.5] whitespace-nowrap text-text-primary"
      style={{ fontSize: (yukseklik * 2) / 3 }}
    >
      <span className="text-accent-primary">{">_"}</span>
      <span>
        root<span className="text-text-muted">and</span>
        <span className="text-accent-primary">admin</span>
      </span>
    </span>
  );
}

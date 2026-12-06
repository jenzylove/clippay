interface Props {
  size?: number;
  tone?: "light" | "dark";
}

/** ClipPay mark: a clip of view dots with one coin dropping out of it. */
export function LogoMark({ size = 28, tone = "dark" }: Props) {
  const dot = tone === "light" ? "#FFFFFF" : "#1C34FF";
  const h = (size * 36) / 26;
  return (
    <svg width={size * 0.72} height={h * 0.72} viewBox="0 0 26 36" aria-hidden="true">
      <g fill={dot}>
        <circle cx="4" cy="4" r="3" />
        <circle cx="13" cy="4" r="3" />
        <circle cx="22" cy="4" r="3" opacity=".35" />
        <circle cx="4" cy="13" r="3" />
        <circle cx="13" cy="13" r="3" />
        <circle cx="22" cy="13" r="3" opacity=".35" />
        <circle cx="4" cy="22" r="3" />
        <circle cx="13" cy="22" r="3" />
        <circle cx="22" cy="22" r="3" />
      </g>
      <circle cx="16.5" cy="30.5" r="5.5" fill="#FF6FB5" />
    </svg>
  );
}

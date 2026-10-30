import { avatarColor, initialOf } from "@/lib/utils";

export function Avatar({
  name,
  src,
  size = 40,
  className = "",
}: {
  name: string;
  src?: string | null;
  size?: number;
  className?: string;
}) {
  const style = { width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.4)) };
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={name} style={style} className={`avatar ${className}`} />
    );
  }
  return (
    <span style={{ ...style, background: avatarColor(name) }} className={`avatar ${className}`} aria-hidden="true">
      {initialOf(name)}
    </span>
  );
}

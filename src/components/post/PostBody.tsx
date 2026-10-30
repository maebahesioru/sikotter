import Link from "next/link";

const TOKEN = /(https?:\/\/[^\s]+|#[^\s#]{1,30}|@[a-zA-Z0-9_]{3,15})/g;

/** Renders post text with links for URLs, hashtags and mentions. */
export function PostBody({ body, className = "" }: { body: string; className?: string }) {
  const parts = body.split(TOKEN);
  return (
    <p className={`whitespace-pre-wrap break-words text-[15px] leading-relaxed ${className}`}>
      {parts.map((part, i) => {
        if (!part) return null;
        if (/^https?:\/\//.test(part)) {
          return (
            <a key={i} href={part} target="_blank" rel="nofollow noopener noreferrer" className="link">
              {part.length > 48 ? part.slice(0, 48) + "…" : part}
            </a>
          );
        }
        if (part.startsWith("#")) {
          return (
            <Link key={i} href={`/search?q=${encodeURIComponent(part)}`} className="link">
              {part}
            </Link>
          );
        }
        if (part.startsWith("@")) {
          return (
            <Link key={i} href={`/u/${part.slice(1).toLowerCase()}`} className="link">
              {part}
            </Link>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </p>
  );
}

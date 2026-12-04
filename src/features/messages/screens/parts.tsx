import type { ReactNode } from "react";
import { PersonIcon } from "@/features/phone";

/* Small shared pieces of the Messages replica (prototype avatar, linkify). */

const AVATAR_COLOURS: Record<string, string> = {
  nutirobo: "#5984E7",
  mari: "#E86A43",
  jaan: "#1E8E4E",
  kood: "#7A6FF0",
  spam: "#9AA3B5",
  tiina: "#C2185B",
  peeter: "#00897B",
};

const RobotFace = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="5" y="8" width="14" height="11" rx="3" fill="#fff" />
    <circle cx="9.5" cy="13" r="1.6" fill="#5984E7" />
    <circle cx="14.5" cy="13" r="1.6" fill="#5984E7" />
    <path d="M12 8V5M10 17h4" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="12" cy="4.5" r="1.3" fill="#fff" />
  </svg>
);

/** Round picture: Nutirobo's face, a person for unknown numbers, otherwise the first letter. */
export function Avatar({ id, name }: { id: string; name: string }) {
  const content = id === "nutirobo" ? <RobotFace /> : id === "spam" ? <PersonIcon /> : (name[0] ?? "?");
  return (
    <div className="av" style={{ background: AVATAR_COLOURS[id] ?? "#888" }}>
      {content}
    </div>
  );
}

/** Web addresses in a message are shown blue, like on a real phone. */
const LINK_RE = /((?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:ee|cc|com|info|top|xyz|id)(?:\/[^\s]*)?)/gi;

export function Linkified({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK_RE)) {
    if (m.index! > last) parts.push(text.slice(last, m.index));
    parts.push(
      <span className="link" key={m.index}>
        {m[0]}
      </span>,
    );
    last = m.index! + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

/** Sound wave bars of a voice message. */
export function Wave({ bars }: { bars: number[] }) {
  return (
    <div className="wave">
      {bars.map((h, i) => (
        <i key={i} style={{ height: h }} />
      ))}
    </div>
  );
}

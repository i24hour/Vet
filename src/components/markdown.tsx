import { Fragment, type ReactNode } from "react";

// Renders a safe subset of Markdown as React elements. Raw HTML is never interpreted.
function inline(s: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\(((?:https:\/\/|\/(?!\/))[^\s)]+)\)/g;
  let last = 0, m: RegExpExecArray | null, k = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    if (m[1]) out.push(<strong key={k++}>{m[1]}</strong>);
    else if (m[2]) out.push(<em key={k++}>{m[2]}</em>);
    else out.push(<a key={k++} href={m[4]} {...(m[4].startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{m[3]}</a>);
    last = re.lastIndex;
  }
  out.push(s.slice(last));
  return out;
}

export function Markdown({ text, className = "" }: { text: string; className?: string }) {
  const blocks: ReactNode[] = [];
  const src = text.replace(/\r/g, "").split("\n");
  let i = 0;
  const take = (re: RegExp) => { const items: string[] = []; while (i < src.length && re.test(src[i])) items.push(src[i++].replace(re, "")); return items; };
  while (i < src.length) {
    const line = src[i].trim();
    const key = i;
    if (!line) { i++; continue; }
    if (/^#{1,2}\s/.test(line)) { blocks.push(<h2 key={key}>{inline(line.replace(/^#+\s/, ""))}</h2>); i++; }
    else if (/^#{3,}\s/.test(line)) { blocks.push(<h3 key={key}>{inline(line.replace(/^#+\s/, ""))}</h3>); i++; }
    else if (/^[-*•]\s/.test(line)) blocks.push(<ul key={key}>{take(/^\s*[-*•]\s+/).map((t, j) => <li key={j}>{inline(t)}</li>)}</ul>);
    else if (/^\d+[.)]\s/.test(line)) blocks.push(<ol key={key}>{take(/^\s*\d+[.)]\s+/).map((t, j) => <li key={j}>{inline(t)}</li>)}</ol>);
    else if (/^>\s?/.test(line)) blocks.push(<blockquote key={key}>{inline(take(/^\s*>\s?/).join(" "))}</blockquote>);
    else {
      const para: string[] = [src[i++]];
      while (i < src.length && src[i].trim() && !/^\s*(#|[-*•]\s|\d+[.)]\s|>)/.test(src[i])) para.push(src[i++]);
      blocks.push(<p key={key}>{para.map((p, j) => <Fragment key={j}>{j > 0 && <br />}{inline(p)}</Fragment>)}</p>);
    }
  }
  return <div className={`prose-x ${className}`}>{blocks}</div>;
}

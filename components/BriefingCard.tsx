"use client";

import { useMemo, useState, useEffect } from "react";
import { LOADING_MESSAGES } from "@/lib/loading-messages";

interface BriefingCardProps {
  content: string;
  isStreaming: boolean;
}

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** The briefing is model output that may echo web-search content, so no raw HTML may pass. */
function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch]);
}

const SAFE_HREF = /^(https?:\/\/|mailto:)/i;

function parseMarkdown(text: string): string {
  const lines = text.split("\n");
  const result: string[] = [];
  let inList = false;

  for (let i = 0; i < lines.length; i++) {
    let line = escapeHtml(lines[i]);

    line = line
      .replace(/\*\*(.+?)\*\*/g, "<strong class='text-zinc-200 font-medium'>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, label: string, href: string) => {
        const url = href.trim();
        if (!SAFE_HREF.test(url)) return label;
        return `<a href="${url}" target="_blank" rel="noopener noreferrer" class="text-[var(--accent)] hover:underline">${label}</a>`;
      });

    if (line.match(/^### /)) {
      if (inList) { result.push("</ul>"); inList = false; }
      result.push(`<h4 class="text-sm font-semibold text-zinc-200 mt-5 mb-2">${line.replace(/^### /, "")}</h4>`);
      continue;
    }

    const numberedMatch = line.match(/^(\d+)\.\s+(.+)/);
    if (numberedMatch) {
      if (!inList) { result.push('<ol class="list-decimal pl-5 space-y-2 my-3">'); inList = true; }
      result.push(`<li class="text-zinc-400 leading-relaxed pl-1">${numberedMatch[2]}</li>`);
      continue;
    }

    if (line.match(/^[-*]\s+/)) {
      if (!inList) { result.push('<ul class="list-disc pl-5 space-y-2 my-3">'); inList = true; }
      const content = line.replace(/^[-*]\s+/, "");
      result.push(`<li class="text-zinc-400 leading-relaxed pl-1">${content}</li>`);
      continue;
    }

    if (inList) {
      result.push("</ul>");
      inList = false;
    }

    if (line.trim() === "") {
      result.push('<div class="h-3"></div>');
      continue;
    }

    if (line.match(/^---+$/)) {
      result.push('<hr class="border-white/[0.06] my-4" />');
      continue;
    }

    result.push(`<p class="text-zinc-400 leading-relaxed mb-2">${line}</p>`);
  }

  if (inList) result.push("</ul>");
  return result.join("\n");
}

export default function BriefingCard({ content, isStreaming }: BriefingCardProps) {
  const [msgIndex, setMsgIndex] = useState(() =>
    Math.floor(Math.random() * LOADING_MESSAGES.length)
  );

  useEffect(() => {
    if (!isStreaming) return;
    const interval = setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 3500);
    return () => clearInterval(interval);
  }, [isStreaming]);

  const sections = useMemo(() => {
    const parts = content.split(/^## /gm).filter(Boolean);
    return parts.map((part) => {
      const firstNewline = part.indexOf("\n");
      const title = firstNewline > -1 ? part.slice(0, firstNewline).trim() : part.trim();
      const body = firstNewline > -1 ? part.slice(firstNewline + 1).trim() : "";
      return { title, body };
    });
  }, [content]);

  if (!content) return null;

  return (
    <div className="w-full space-y-4">
      {sections.map((section, i) => (
        <div key={i} className="glass-card rounded-xl p-6 sm:p-8">
          <h3 className="flex items-center gap-3 text-base font-semibold text-white/90 mb-4 pb-3 border-b border-white/[0.06]">
            <span className="accent-line h-4 flex-shrink-0 rounded-full" />
            {section.title}
          </h3>
          <div
            className="text-sm max-w-none"
            dangerouslySetInnerHTML={{ __html: parseMarkdown(section.body) }}
          />
        </div>
      ))}
      {isStreaming && (
        <div className="flex items-center gap-2.5 text-sm text-zinc-500 pl-1">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--accent)] animate-pulse" />
          {LOADING_MESSAGES[msgIndex]}
        </div>
      )}
    </div>
  );
}

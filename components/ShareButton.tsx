"use client";

import { useState } from "react";

export function ShareButton({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        if (navigator.share) {
          try {
            await navigator.share({ url, title });
            return;
          } catch {
            /* user cancelled → fall through to copy */
          }
        }
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="inline-flex items-center gap-2 rounded-xl bg-spark px-4 py-2.5 text-sm font-semibold text-white hover:bg-deep"
    >
      <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden>
        <path d="M13 4.5a2.5 2.5 0 11.7 1.74L7.9 9.15a2.5 2.5 0 010 1.7l5.8 2.91a2.5 2.5 0 11-.67 1.34L7.2 12.2a2.5 2.5 0 110-4.4l5.83-2.9A2.5 2.5 0 0113 4.5z" />
      </svg>
      {copied ? "Link copied!" : "Share profile"}
    </button>
  );
}

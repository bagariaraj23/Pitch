"use client";

import { useState } from "react";

export function Portrait({ name, src, small = false }: { name: string; src: string; small?: boolean }) {
  const [failed, setFailed] = useState(false);
  const letter = (name.trim().slice(0, 1) || "?").toUpperCase();
  if (small) {
    if (!src || failed) {
      return <span className="avatar-sm grid place-items-center bg-muted text-[10px]">{letter}</span>;
    }
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" className="avatar-sm" onError={() => setFailed(true)} />
    );
  }
  return (
    <div className="portrait">
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" onError={() => setFailed(true)} />
      ) : (
        <span className="display">{letter}</span>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";

export function WishThumb({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <span className="gift-thumb" />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className="gift-thumb" onError={() => setFailed(true)} />
  );
}

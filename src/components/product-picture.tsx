"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";

export function ProductPicture({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <span className="gift-thumb" aria-hidden />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className="gift-thumb" onError={() => setFailed(true)} />
  );
}

export function useLocalPhoto() {
  const [file, setFile] = useState<File | null>(null);
  const [localUrl, setLocalUrl] = useState("");
  const [generation, setGeneration] = useState(0);
  const urlRef = useRef("");

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  function choose(next: File | null) {
    setFile(next);
    setLocalUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      const created = next ? URL.createObjectURL(next) : "";
      urlRef.current = created;
      return created;
    });
  }

  function reset() {
    choose(null);
    setGeneration((value) => value + 1);
  }

  return { file, localUrl, generation, choose, reset };
}

export async function uploadItemPhoto(id: string, file: File) {
  const body = new FormData();
  body.set("photo", file);
  await api(`/api/items/${id}/image`, { method: "POST", body });
}

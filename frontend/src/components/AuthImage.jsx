import React, { useEffect, useState } from "react";
import { fileUrl } from "@/lib/api";

/**
 * AuthImage - fetches a protected image via axios (with cookie) and shows it as blob URL.
 * Falls back to `fallback` prop if path is empty or load fails.
 */
export default function AuthImage({ path, fallback, alt = "", className = "", ...rest }) {
  const [src, setSrc] = useState(null);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setErrored(false);
    if (!path) {
      setSrc(null);
      return;
    }
    let revoked = null;
    fetch(fileUrl(path), { credentials: "include" })
      .then((r) => {
        if (!r.ok) throw new Error("not ok");
        return r.blob();
      })
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        revoked = url;
        setSrc(url);
      })
      .catch(() => setErrored(true));
    return () => {
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [path]);

  if (!path || errored) {
    if (fallback) return <img src={fallback} alt={alt} className={className} {...rest} />;
    return <div className={className} {...rest} />;
  }
  if (!src) return <div className={className + " bg-[#1A1A1E] animate-pulse"} {...rest} />;
  return <img src={src} alt={alt} className={className} {...rest} />;
}

import { useState } from "react";
import { LinkIcon } from "./Icons";

export default function WebsiteLogo({ url, logoUrl, className = "w-8 h-8" }) {
  const [hasError, setHasError] = useState(false);

  let domain = "";
  try {
    domain = new URL(url).hostname;
  } catch {
    // ignore
  }

  const src = !hasError
    ? logoUrl ||
      (domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=64` : null)
    : null;

  if (!src) {
    return (
      <div
        className={`${className} rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-neutral-400 shrink-0`}
      >
        <LinkIcon className="w-3.5 h-3.5" />
      </div>
    );
  }

  return (
    <div
      className={`${className} rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-center p-1.5 overflow-hidden shrink-0`}
    >
      <img
        src={src}
        alt=""
        onError={() => setHasError(true)}
        className="w-full h-full object-contain rounded-md"
        loading="lazy"
      />
    </div>
  );
}

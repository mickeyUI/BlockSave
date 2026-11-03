import WebsiteLogo from "./WebsiteLogo";
import { CopyIcon, CheckIcon, ExternalIcon, TrashIcon } from "./Icons";

export default function LinkCard({
  link,
  isCopied,
  onCopy,
  onDelete,
}) {
  return (
    <div className="p-3.5 rounded-2xl border border-neutral-800/90 bg-[#111113] hover:border-neutral-700 transition-all group">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          {/* Website Logo Spot with rounded-xl */}
          <WebsiteLogo
            url={link.url}
            logoUrl={link.logoUrl}
            className="w-8 h-8"
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-semibold text-neutral-100 truncate">
                {link.title}
              </h4>
              {link.isFetchingTitle && (
                <span className="text-[10px] text-neutral-500 font-mono animate-pulse shrink-0">
                  (finding title...)
                </span>
              )}
            </div>

            {/* Display link url */}
            <div className="mt-1">
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-mono text-neutral-400 hover:text-white transition-colors truncate block hover:underline"
              >
                {link.url}
              </a>
            </div>
          </div>
        </div>

        {/* Quick action buttons with rounded corners */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={(e) => onCopy(link.url, link.id, e)}
            className="p-2 rounded-xl hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors cursor-pointer"
            title="Copy URL"
          >
            {isCopied ? (
              <CheckIcon className="w-3.5 h-3.5 text-white" />
            ) : (
              <CopyIcon className="w-3.5 h-3.5" />
            )}
          </button>

          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-xl hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors"
            title="Open in new tab"
          >
            <ExternalIcon className="w-3.5 h-3.5" />
          </a>

          <button
            type="button"
            onClick={(e) => onDelete(link.id, e)}
            className="p-2 rounded-xl hover:bg-neutral-800 text-neutral-400 hover:text-red-400 transition-colors cursor-pointer"
            title="Delete link"
          >
            <TrashIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

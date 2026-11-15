import { LinkIcon } from "./Icons";

export default function AddLinkForm({
  folderName,
  urlInput,
  onChangeUrl,
  titleInput,
  onChangeTitle,
  onFillCurrentTab,
  onSubmit,
  onClose,
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="p-4 rounded-2xl border border-neutral-700 bg-neutral-900/90 shadow-xl space-y-3.5"
    >
      <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
        <span className="text-xs font-semibold text-neutral-200 uppercase tracking-wider flex items-center gap-1.5">
          <LinkIcon className="w-3.5 h-3.5 text-neutral-400" />
          Add New Link
        </span>
        <button
          type="button"
          onClick={onClose}
          className="text-neutral-500 hover:text-white text-xs cursor-pointer p-1 rounded-lg hover:bg-neutral-800"
        >
          ✕
        </button>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="block text-[11px] text-neutral-400 uppercase font-mono">
            URL <span className="text-neutral-500">*</span>
          </label>
          {onFillCurrentTab && (
            <button
              type="button"
              onClick={onFillCurrentTab}
              className="text-[10px] text-neutral-400 hover:text-white cursor-pointer transition-colors"
              title="Auto-fill with current tab URL and title"
            >
              Use current tab
            </button>
          )}
        </div>
        <input
          type="text"
          autoFocus
          required
          placeholder="https://example.com/article"
          value={urlInput}
          onChange={(e) => onChangeUrl(e.target.value)}
          className="w-full bg-black border border-neutral-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-white transition-colors font-mono"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="block text-[11px] text-neutral-400 uppercase font-mono">
            Title / Name
          </label>
          <span className="text-[10px] text-neutral-500 font-mono">
            (leave blank to auto-fetch title on save)
          </span>
        </div>
        <input
          type="text"
          placeholder="Leave blank to auto-find title from website metadata..."
          value={titleInput}
          onChange={(e) => onChangeTitle(e.target.value)}
          className="w-full bg-black border border-neutral-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-white transition-colors"
        />
      </div>

      <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-800">
        <button
          type="button"
          onClick={onClose}
          className="px-3.5 py-1.5 text-xs text-neutral-400 hover:text-white rounded-xl transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!urlInput.trim()}
          className="px-4 py-1.5 text-xs bg-white text-black font-medium rounded-xl hover:bg-neutral-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          Save to {folderName}
        </button>
      </div>
    </form>
  );
}

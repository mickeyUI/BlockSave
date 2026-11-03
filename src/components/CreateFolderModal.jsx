import ColorPicker from "./ColorPicker";

export default function CreateFolderModal({
  folderName,
  onChangeFolderName,
  colors,
  selectedColor,
  onSelectColor,
  onSubmit,
  onClose,
}) {
  return (
    <div className="p-4 rounded-2xl border border-neutral-700 bg-neutral-900/90 shadow-xl mb-4 space-y-4 animate-in fade-in duration-200">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-neutral-200 uppercase tracking-wider">
          Create New Folder
        </span>
        <button
          onClick={onClose}
          className="text-neutral-500 hover:text-white text-xs cursor-pointer p-1 rounded-lg hover:bg-neutral-800"
        >
          ✕
        </button>
      </div>

      <div>
        <label className="block text-[11px] text-neutral-400 uppercase font-mono mb-1.5">
          Folder Name
        </label>
        <input
          type="text"
          autoFocus
          placeholder="e.g. Design, Reading, Research..."
          value={folderName}
          onChange={(e) => onChangeFolderName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") onSubmit(e);
            if (e.key === "Escape") onClose();
          }}
          className="w-full bg-black border border-neutral-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-white transition-colors"
        />
      </div>

      <ColorPicker
        colors={colors}
        selectedColor={selectedColor}
        onSelectColor={onSelectColor}
      />

      <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-800">
        <button
          type="button"
          onClick={onClose}
          className="px-3.5 py-1.5 text-xs text-neutral-400 hover:text-white rounded-xl transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={!folderName.trim()}
          className="px-4 py-1.5 text-xs bg-white text-black font-medium rounded-xl hover:bg-neutral-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          Create Folder
        </button>
      </div>
    </div>
  );
}

import ColorPicker from "./ColorPicker";

export default function NoteModal({
  isEditing = false,
  title,
  onChangeTitle,
  content,
  onChangeContent,
  colors,
  selectedColor,
  onSelectColor,
  onSubmit,
  onClose,
}) {
  return (
    <div className="p-4 rounded-2xl border border-neutral-700 bg-neutral-900/95 shadow-xl mb-4 space-y-4 animate-in fade-in duration-200">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-full inline-block"
            style={{ backgroundColor: selectedColor }}
          />
          <span className="text-xs font-semibold text-neutral-200 uppercase tracking-wider">
            {isEditing ? "Edit Note" : "Create New Note"}
          </span>
        </div>
        <button
          onClick={onClose}
          className="text-neutral-500 hover:text-white text-xs cursor-pointer p-1 rounded-lg hover:bg-neutral-800 transition-colors"
          title="Close"
        >
          ✕
        </button>
      </div>

      <div>
        <label className="block text-[11px] text-neutral-400 uppercase font-mono mb-1.5">
          Note Title
        </label>
        <input
          type="text"
          autoFocus
          placeholder="e.g. Ideas, Quick Reminder, Meeting Notes..."
          value={title}
          onChange={(e) => onChangeTitle(e.target.value)}
          className="w-full bg-black border border-neutral-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-white transition-colors"
        />
      </div>

      <div>
        <label className="block text-[11px] text-neutral-400 uppercase font-mono mb-1.5">
          Note Content
        </label>
        <textarea
          rows={4}
          placeholder="Type your note content here..."
          value={content}
          onChange={(e) => onChangeContent(e.target.value)}
          className="w-full bg-black border border-neutral-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-white transition-colors resize-y font-sans leading-relaxed"
        />
      </div>

      <div>
        <label className="block text-[11px] text-neutral-400 uppercase font-mono mb-1.5">
          Header Accent Color
        </label>
        <ColorPicker
          colors={colors}
          selectedColor={selectedColor}
          onSelectColor={onSelectColor}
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
          type="button"
          onClick={onSubmit}
          disabled={!title.trim() && !content.trim()}
          className="px-4 py-1.5 text-xs bg-white text-black font-medium rounded-xl hover:bg-neutral-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          {isEditing ? "Save Changes" : "Create Note"}
        </button>
      </div>
    </div>
  );
}

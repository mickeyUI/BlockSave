import { TrashIcon, CopyIcon, CheckIcon, EditIcon } from "./Icons";

export default function NoteCard({
  note,
  isCopied,
  onCopy,
  onEdit,
  onDelete,
}) {
  const formattedDate = note.createdAt
    ? new Date(note.createdAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      })
    : "";

  return (
    <div
      onClick={() => onEdit(note)}
      className="group relative rounded-2xl border border-neutral-800 bg-[#111113] hover:border-neutral-700 hover:bg-[#141417] transition-all cursor-pointer overflow-hidden shadow-sm flex flex-col"
    >
      {/* Top Header Colored Accent Strip */}
      <div
        className="h-1.5 w-full transition-all group-hover:h-2"
        style={{ backgroundColor: note.color }}
      />

      {/* Note Header Bar */}
      <div
        className="px-4 py-2.5 flex items-center justify-between border-b transition-colors"
        style={{
          backgroundColor: `${note.color}12`,
          borderColor: `${note.color}25`,
        }}
      >
        <div className="flex items-center gap-2 min-w-0 pr-2">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: note.color }}
          />
          <h3 className="text-xs font-semibold text-neutral-100 group-hover:text-white truncate">
            {note.title || "Untitled Note"}
          </h3>
        </div>

        {/* Quick Actions */}
        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          {formattedDate && (
            <span className="text-[10px] font-mono text-neutral-500 mr-1.5 hidden sm:inline-block">
              {formattedDate}
            </span>
          )}

          {/* Copy Note Content */}
          <button
            type="button"
            onClick={(e) => onCopy(note.content || note.title, note.id, e)}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800/80 transition-colors cursor-pointer"
            title="Copy note content"
          >
            {isCopied ? (
              <CheckIcon className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <CopyIcon className="w-3.5 h-3.5" />
            )}
          </button>

          {/* Edit Note */}
          <button
            type="button"
            onClick={() => onEdit(note)}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800/80 transition-colors cursor-pointer"
            title="Edit note"
          >
            <EditIcon className="w-3.5 h-3.5" />
          </button>

          {/* Delete Note */}
          <button
            type="button"
            onClick={(e) => onDelete(note.id, e)}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-neutral-800/80 transition-colors cursor-pointer"
            title="Delete note"
          >
            <TrashIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Note Body Content */}
      <div className="p-4 text-xs text-neutral-300 leading-relaxed font-sans whitespace-pre-wrap break-words selection:bg-neutral-700">
        {note.content ? (
          note.content
        ) : (
          <span className="italic text-neutral-600">No content</span>
        )}
      </div>
    </div>
  );
}

import { FolderIcon, TrashIcon } from "./Icons";

export default function FolderCard({ folder, linkCount, onSelect, onDelete }) {
  return (
    <div
      onClick={onSelect}
      className="group relative flex items-center justify-between p-4 rounded-2xl border border-neutral-800 bg-[#111113] hover:border-neutral-600 hover:bg-[#161619] transition-all cursor-pointer overflow-hidden"
    >
      {/* Left Color Accent Bar with subtle curve */}
      <div
        className="absolute left-0 top-0 bottom-0 w-2 transition-all group-hover:w-2.5"
        style={{ backgroundColor: folder.color }}
      />

      <div className="flex items-center gap-3 pl-2.5">
        {/* Color Dot & Folder Icon */}
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors"
          style={{
            backgroundColor: `${folder.color}18`,
            border: `1px solid ${folder.color}35`,
          }}
        >
          <FolderIcon className="w-4 h-4" color={folder.color} />
        </div>

        <div>
          <h3 className="text-xs font-semibold text-neutral-100 group-hover:text-white transition-colors">
            {folder.name}
          </h3>
          <p className="text-[11px] font-mono text-neutral-500">
            {linkCount} {linkCount === 1 ? "link" : "links"} stored
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        {/* Color pill indicator */}
        <span
          className="w-3 h-3 rounded-full"
          style={{ backgroundColor: folder.color }}
          title="Folder Color"
        />

        {/* Delete Folder button */}
        <button
          type="button"
          onClick={(e) => onDelete(folder.id, e)}
          className="p-2 rounded-xl text-neutral-400 hover:text-red-400 hover:bg-neutral-800 transition-colors cursor-pointer"
          title="Delete folder"
        >
          <TrashIcon className="w-4 h-4" />
        </button>
        <span className="text-xs text-neutral-600 group-hover:text-neutral-300 transition-colors">
          →
        </span>
      </div>
    </div>
  );
}

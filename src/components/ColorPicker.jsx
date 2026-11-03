import { CheckIcon } from "./Icons";

export default function ColorPicker({ colors, selectedColor, onSelectColor }) {
  const activeColorObj = colors.find((c) => c.hex === selectedColor);

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label className="block text-[11px] text-neutral-400 uppercase font-mono">
          Select Color ({colors.length} colors)
        </label>
        <span className="text-[11px] font-mono text-neutral-400">
          {activeColorObj?.name}
        </span>
      </div>

      <div className="grid grid-cols-8 gap-2">
        {colors.map((col) => {
          const isSelected = selectedColor === col.hex;
          return (
            <button
              key={col.id}
              type="button"
              onClick={() => onSelectColor(col.hex)}
              title={col.name}
              className={`h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer relative ${
                isSelected
                  ? "ring-2 ring-white ring-offset-2 ring-offset-neutral-900 scale-105"
                  : "opacity-80 hover:opacity-100 hover:scale-105"
              }`}
              style={{ backgroundColor: col.hex }}
            >
              {isSelected && (
                <CheckIcon className="w-3.5 h-3.5 text-black drop-shadow" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

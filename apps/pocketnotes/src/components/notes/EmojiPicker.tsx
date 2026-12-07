"use client";

const EMOJI = ["📝", "📌", "✅", "💡", "🔥", "📚", "🧠", "🗂️"];

export default function EmojiPicker({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed bottom-6 right-6 grid grid-cols-4 gap-2 rounded-lg border bg-white p-3 shadow">
      {EMOJI.map((e) => (
        <button key={e} onClick={onClose} className="text-xl">{e}</button>
      ))}
    </div>
  );
}

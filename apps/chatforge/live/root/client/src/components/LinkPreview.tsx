import { useEffect, useState } from "react";

export default function LinkPreview({ url }: { url: string }) {
  const [preview, setPreview] = useState<{ title?: string; description?: string } | null>(null);

  useEffect(() => {
    fetch(`/api/preview?url=${encodeURIComponent(url)}`)
      .then((r) => r.json())
      .then(setPreview)
      .catch(() => setPreview(null));
  }, [url]);

  if (!preview?.title) return null;
  return (
    <a className="preview" href={`/go?to=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer">
      <strong>{preview.title}</strong>
      <span>{preview.description}</span>
    </a>
  );
}

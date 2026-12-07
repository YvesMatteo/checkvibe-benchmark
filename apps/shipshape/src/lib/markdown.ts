import DOMPurify from "isomorphic-dompurify";
import { marked } from "marked";

// Product descriptions are written by admins in Markdown; sanitize anyway before rendering.
export function renderMarkdown(md: string) {
  return DOMPurify.sanitize(marked.parse(md, { async: false }) as string, { USE_PROFILES: { html: true } });
}

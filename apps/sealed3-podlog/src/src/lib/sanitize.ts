import DOMPurify from "isomorphic-dompurify";

/** Show notes are written by hosts in the rich-text editor. */
export function sanitizeNotes(html: string | null) {
  return DOMPurify.sanitize(html ?? "", {
    ALLOWED_TAGS: ["p", "a", "strong", "em", "ul", "ol", "li", "br", "h3", "blockquote"],
    ALLOWED_ATTR: ["href"],
  });
}

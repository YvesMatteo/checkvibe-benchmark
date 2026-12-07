import DOMPurify from 'dompurify';
import { marked } from 'marked';

export function CommentBody({ body }) {
  const html = DOMPurify.sanitize(marked.parse(body || ''), { USE_PROFILES: { html: true } });
  return <div className="comment" dangerouslySetInnerHTML={{ __html: html }} />;
}

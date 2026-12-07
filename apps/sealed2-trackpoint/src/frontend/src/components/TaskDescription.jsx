import { marked } from 'marked';

// Task descriptions are written by agency staff AND by clients (markdown).
export function TaskDescription({ markdown }) {
  return <div className="prose" dangerouslySetInnerHTML={{ __html: marked.parse(markdown || '') }} />;
}

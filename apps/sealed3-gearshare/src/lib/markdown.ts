import { marked } from "marked";

marked.setOptions({ gfm: true, breaks: true });

/** Listing descriptions are written in markdown by the lender. */
export function renderDescription(md: string | null): string {
  return marked.parse(md ?? "", { async: false }) as string;
}

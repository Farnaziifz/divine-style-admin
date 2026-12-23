export const BLOG_CONTENT_PREFIX = 'DIVINE_BLOG_V1:';

export type BlogBlock =
  | { type: 'legacyHtml'; html: string }
  | { type: 'paragraph' | 'quote'; text: string }
  | { type: 'heading'; level: 2 | 3; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'table'; rows: string[][] }
  | { type: 'product'; productId: string }
  | { type: 'faq'; title: string; items: { question: string; answer: string }[] };

export function parseBlogBlocks(content: string): BlogBlock[] | null {
  if (!content.startsWith(BLOG_CONTENT_PREFIX)) return null;
  try {
    const data: unknown = JSON.parse(content.slice(BLOG_CONTENT_PREFIX.length));
    if (!data || typeof data !== 'object' || !('blocks' in data)) return [];
    const blocks = (data as { blocks: unknown }).blocks;
    return Array.isArray(blocks) ? blocks as BlogBlock[] : [];
  } catch {
    return [];
  }
}

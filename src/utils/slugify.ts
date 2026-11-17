export function generateSlug(text: string): string {
  if (!text) return 'item';
  const slug = text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/&/g, ' ')
    .replace(/[\s_]+/g, '-')
    .replace(/[^\p{L}\p{N}\-]/gu, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
  return slug || 'item';
}

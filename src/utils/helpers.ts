export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function moveItem<T>(list: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  const [removed] = next.splice(index, 1);
  next.splice(target, 0, removed);
  return next;
}

export function getInitials(name: string, englishName?: string): string {
  const trimmed = name.trim();
  if (trimmed) {
    if (/[\u4e00-\u9fa5]/.test(trimmed)) {
      return trimmed.slice(-2);
    }
    const parts = trimmed.split(/\s+/);
    return parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('');
  }
  if (englishName?.trim()) {
    return englishName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('');
  }
  return 'ME';
}

export interface AuthorSegment {
  text: string;
  highlighted: boolean;
}

export function splitAuthorsForHighlight(
  authors: string,
  highlightNames: string[]
): AuthorSegment[] {
  const cleaned = highlightNames.map((n) => n.trim()).filter(Boolean);
  if (!cleaned.length || !authors) {
    return [{ text: authors, highlighted: false }];
  }
  const escaped = cleaned
    .sort((a, b) => b.length - a.length)
    .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = authors.split(regex).filter((p) => p.length > 0);
  return parts.map((part) => ({
    text: part,
    highlighted: cleaned.some((n) => n.toLowerCase() === part.toLowerCase()),
  }));
}

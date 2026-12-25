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

export function compressImageFile(file: File, maxWidth = 840): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('读取图片失败'));
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/webp', 0.86));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

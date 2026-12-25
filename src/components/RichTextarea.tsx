import React, { useRef } from 'react';
import { Bold, Italic, Link2 } from 'lucide-react';

interface RichTextareaProps {
  value: string;
  onChange: (next: string) => void;
  rows?: number;
  placeholder?: string;
}

export const RichTextarea: React.FC<RichTextareaProps> = ({
  value,
  onChange,
  rows = 3,
  placeholder,
}) => {
  const ref = useRef<HTMLTextAreaElement>(null);

  const applyWrap = (prefix: string, suffix: string, defaultText: string) => {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || defaultText;
    const next = value.slice(0, start) + prefix + selected + suffix + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + prefix.length;
      el.setSelectionRange(cursorStart, cursorStart + selected.length);
    });
  };

  const insertLink = () => {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || '链接文字';
    const url = window.prompt('请输入链接地址 (https://... 或 mailto:...)', 'https://');
    if (!url || !url.trim()) return;
    const snippet = `[${selected}](${url.trim()})`;
    const next = value.slice(0, start) + snippet + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + snippet.length, start + snippet.length);
    });
  };

  return (
    <div className="rich-textarea-wrap">
      <div className="rich-toolbar">
        <button
          type="button"
          className="rich-tool-btn"
          title="加粗 (**文字**)"
          onClick={() => applyWrap('**', '**', '加粗内容')}
        >
          <Bold size={12} /> 加粗
        </button>
        <button
          type="button"
          className="rich-tool-btn"
          title="斜体 (*文字*)"
          onClick={() => applyWrap('*', '*', '斜体内容')}
        >
          <Italic size={12} /> 斜体
        </button>
        <button
          type="button"
          className="rich-tool-btn"
          title="插入超链接 ([文字](url))"
          onClick={insertLink}
        >
          <Link2 size={12} /> 插入链接
        </button>
      </div>
      <textarea
        ref={ref}
        className="form-textarea rich-textarea-input"
        rows={rows}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
};

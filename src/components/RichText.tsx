import React from 'react';

interface RichTextProps {
  text?: string;
}

const TOKEN_PATTERN =
  '\\[([^\\]]+)\\]\\((https?:\\/\\/[^\\s)]+|mailto:[^\\s)]+)\\)|\\*\\*([^*]+)\\*\\*|\\*([^*]+)\\*';

function renderInline(line: string, depth = 0): React.ReactNode[] {
  if (depth > 4) return [line];

  const regex = new RegExp(TOKEN_PATTERN, 'g');
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(line.slice(lastIndex, match.index));
    }
    if (match[1] && match[2]) {
      const href = match[2];
      const isMail = href.startsWith('mailto:');
      nodes.push(
        <a
          key={`${depth}-${match.index}-a`}
          href={href}
          className="rt-link"
          target={isMail ? undefined : '_blank'}
          rel={isMail ? undefined : 'noreferrer'}
        >
          {renderInline(match[1], depth + 1)}
        </a>
      );
    } else if (match[3]) {
      nodes.push(
        <strong key={`${depth}-${match.index}-b`} className="rt-bold">
          {renderInline(match[3], depth + 1)}
        </strong>
      );
    } else if (match[4]) {
      nodes.push(
        <em key={`${depth}-${match.index}-i`} className="rt-italic">
          {renderInline(match[4], depth + 1)}
        </em>
      );
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < line.length) {
    nodes.push(line.slice(lastIndex));
  }
  return nodes;
}

export const RichText: React.FC<RichTextProps> = ({ text }) => {
  if (!text) return null;

  const paragraphs = text.split(/\n\n+/);

  if (paragraphs.length === 1) {
    const lines = paragraphs[0].split('\n');
    return (
      <>
        {lines.map((line, idx) => (
          <React.Fragment key={idx}>
            {idx > 0 && <br />}
            {renderInline(line)}
          </React.Fragment>
        ))}
      </>
    );
  }

  return (
    <>
      {paragraphs.map((para, pIdx) => (
        <p key={pIdx} className="rt-paragraph">
          {para.split('\n').map((line, lIdx) => (
            <React.Fragment key={lIdx}>
              {lIdx > 0 && <br />}
              {renderInline(line)}
            </React.Fragment>
          ))}
        </p>
      ))}
    </>
  );
};

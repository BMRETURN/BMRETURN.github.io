import React from 'react';

interface RichTextProps {
  text?: string;
}

const TOKEN_REGEX =
  /(\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*)/g;

export const RichText: React.FC<RichTextProps> = ({ text }) => {
  if (!text) return null;

  const paragraphs = text.split(/\n\n+/);

  const renderInline = (line: string): React.ReactNode[] => {
    const nodes: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    TOKEN_REGEX.lastIndex = 0;

    while ((match = TOKEN_REGEX.exec(line)) !== null) {
      if (match.index > lastIndex) {
        nodes.push(line.slice(lastIndex, match.index));
      }
      if (match[2] && match[3]) {
        const href = match[3];
        const isMail = href.startsWith('mailto:');
        nodes.push(
          <a
            key={`${match.index}-a`}
            href={href}
            className="rt-link"
            target={isMail ? undefined : '_blank'}
            rel={isMail ? undefined : 'noreferrer'}
          >
            {renderInline(match[2])}
          </a>
        );
      } else if (match[4]) {
        nodes.push(
          <strong key={`${match.index}-b`} className="rt-bold">
            {renderInline(match[4])}
          </strong>
        );
      } else if (match[5]) {
        nodes.push(
          <em key={`${match.index}-i`} className="rt-italic">
            {match[5]}
          </em>
        );
      }
      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < line.length) {
      nodes.push(line.slice(lastIndex));
    }
    return nodes;
  };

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

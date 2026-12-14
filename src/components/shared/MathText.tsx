import { useMemo } from 'react';
import katex from 'katex';

interface RenderOptions {
  display?: boolean;
}

export function renderMath(latex: string, options: RenderOptions = {}): string {
  try {
    return katex.renderToString(latex, {
      throwOnError: false,
      displayMode: options.display ?? false,
      strict: false,
      trust: false,
      output: 'html',
    });
  } catch {
    return `<code>${escapeHtml(latex)}</code>`;
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Render a block of LaTeX. */
export function Math({ latex, display = false, className = '' }: { latex: string; display?: boolean; className?: string }) {
  const html = useMemo(() => renderMath(latex, { display }), [latex, display]);
  return (
    <span
      className={`${display ? 'math-display' : 'math-inline'} ${className}`.trim()}
      // KaTeX output is generated locally from trusted content with trust:false.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/**
 * Render prose that may contain inline mathematics delimited by $...$.
 * Text outside the delimiters is rendered as plain (escaped) text.
 */
export function MathText({ text, className = '' }: { text: string; className?: string }) {
  const parts = useMemo(() => splitMath(text), [text]);
  return (
    <span className={className}>
      {parts.map((part, index) =>
        part.math ? (
          <Math key={index} latex={part.value} />
        ) : (
          <span key={index}>{part.value}</span>
        ),
      )}
    </span>
  );
}

export function splitMath(text: string): { value: string; math: boolean }[] {
  const out: { value: string; math: boolean }[] = [];
  let buffer = '';
  let inMath = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '$' && text[i - 1] !== '\\') {
      if (inMath) {
        out.push({ value: buffer, math: true });
        buffer = '';
        inMath = false;
      } else {
        if (buffer) out.push({ value: buffer, math: false });
        buffer = '';
        inMath = true;
      }
      continue;
    }
    buffer += ch;
  }
  if (buffer) out.push({ value: buffer, math: inMath });
  return out;
}

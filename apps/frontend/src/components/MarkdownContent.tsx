'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface Props {
  content: string;
}

export default function MarkdownContent({ content }: Props) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        h1: ({ children }) => (
          <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--text)', lineHeight: 1.25, marginTop: 40, marginBottom: 16, borderBottom: '1px solid var(--border)', paddingBottom: 10 }}>{children}</h1>
        ),
        h2: ({ children }) => (
          <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)', lineHeight: 1.3, marginTop: 36, marginBottom: 12, borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>{children}</h2>
        ),
        h3: ({ children }) => (
          <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text)', lineHeight: 1.4, marginTop: 28, marginBottom: 10 }}>{children}</h3>
        ),
        h4: ({ children }) => (
          <h4 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-dim)', lineHeight: 1.4, marginTop: 20, marginBottom: 8 }}>{children}</h4>
        ),
        p: ({ children }) => (
          <p style={{ fontSize: 16, color: 'var(--text-dim)', lineHeight: 1.8, marginBottom: 20 }}>{children}</p>
        ),
        ul: ({ children }) => (
          <ul style={{ paddingLeft: 24, marginBottom: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>{children}</ul>
        ),
        ol: ({ children }) => (
          <ol style={{ paddingLeft: 24, marginBottom: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>{children}</ol>
        ),
        li: ({ children }) => (
          <li style={{ fontSize: 15, color: 'var(--text-dim)', lineHeight: 1.7, position: 'relative' }}>{children}</li>
        ),
        blockquote: ({ children }) => (
          <blockquote style={{ borderLeft: '4px solid var(--accent-solid)', paddingLeft: 20, marginLeft: 0, marginBottom: 20, color: 'var(--text-muted)', fontStyle: 'italic', background: 'var(--bg-raised)', borderRadius: '0 8px 8px 0', padding: '12px 20px', marginRight: 0 }}>
            {children}
          </blockquote>
        ),
        code: ({ inline, children, ...props }: { inline?: boolean; children?: React.ReactNode }) => {
          if (inline) {
            return (
              <code style={{ background: 'var(--bg-raised)', border: '1px solid var(--border)', color: 'var(--text)', padding: '2px 6px', borderRadius: 4, fontSize: '0.9em', fontFamily: 'monospace' }} {...props}>
                {children}
              </code>
            );
          }
          return (
            <code style={{ display: 'block', background: 'var(--bg-raised)', border: '1px solid var(--border)', color: 'var(--text)', padding: '16px 20px', borderRadius: 8, fontSize: 14, fontFamily: 'monospace', overflowX: 'auto', lineHeight: 1.6, marginBottom: 20 }} {...props}>
              {children}
            </code>
          );
        },
        pre: ({ children }) => (
          <pre style={{ background: 'var(--bg-raised)', border: '1px solid var(--border)', borderRadius: 8, overflowX: 'auto', marginBottom: 20 }}>
            {children}
          </pre>
        ),
        a: ({ href, children }) => (
          <a href={href} target={href?.startsWith('http') ? '_blank' : undefined} rel={href?.startsWith('http') ? 'noopener noreferrer' : undefined}
            style={{ color: 'var(--accent-text)', textDecoration: 'underline', textUnderlineOffset: 3 }}>
            {children}
          </a>
        ),
        hr: () => (
          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '32px 0' }} />
        ),
        strong: ({ children }) => (
          <strong style={{ color: 'var(--text)', fontWeight: 700 }}>{children}</strong>
        ),
        em: ({ children }) => (
          <em style={{ color: 'var(--accent-text)', fontStyle: 'italic' }}>{children}</em>
        ),
        table: ({ children }) => (
          <div style={{ overflowX: 'auto', marginBottom: 20 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>{children}</table>
          </div>
        ),
        thead: ({ children }) => (
          <thead style={{ background: 'var(--bg-raised)' }}>{children}</thead>
        ),
        th: ({ children }) => (
          <th style={{ padding: '10px 14px', textAlign: 'left', color: 'var(--text)', fontWeight: 600, border: '1px solid var(--border)', fontSize: 13 }}>{children}</th>
        ),
        td: ({ children }) => (
          <td style={{ padding: '8px 14px', color: 'var(--text-dim)', border: '1px solid var(--border)', lineHeight: 1.5 }}>{children}</td>
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

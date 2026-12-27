import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

function CodeBlock({ lang, code }) {
  const [copied, setCopied] = useState(false);
  const copyCode = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <div className="code-block">
      <div className="code-block-header">
        <span>{lang || 'code'}</span>
        <button type="button" className="d7ar-btn d7ar-btn-ghost" style={{ padding: '4px 10px', fontSize: '0.78rem' }} onClick={copyCode}>
          {copied ? <Check size={14} /> : <Copy size={14} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre><code>{code}</code></pre>
    </div>
  );
}

export default function MessageContent({ content = '' }) {
  const parts = String(content).split(/(```[\s\S]*?```)/g);
  return (
    <div>
      {parts.map((part, idx) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          const inner = part.slice(3, -3);
          const firstNewline = inner.indexOf('\n');
          const lang = firstNewline >= 0 ? inner.slice(0, firstNewline).trim() : '';
          const code = firstNewline >= 0 ? inner.slice(firstNewline + 1) : inner;
          return <CodeBlock key={idx} lang={lang} code={code} />;
        }
        return (
          <div key={idx} style={{ whiteSpace: 'pre-wrap', lineHeight: 1.75 }}>
            {part}
          </div>
        );
      })}
    </div>
  );
}

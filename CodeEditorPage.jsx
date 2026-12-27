import React, { useState } from 'react';
import { Copy, Trash2, Download, Play, Sparkles } from 'lucide-react';
import { streamChat } from '../utils/api';

const STARTERS = {
  html: '<!doctype html>\n<html>\n  <body style="background:#050505;color:#fff;font-family:sans-serif;padding:24px;">\n    <h1>D7AR AI Preview</h1>\n  </body>\n</html>',
  css: '.hero { display: grid; place-items: center; min-height: 100vh; color: #fff; }',
  javascript: 'console.log("D7AR AI Ready");',
  python: 'def greet(name: str) -> str:\n    return f"Hello, {name}"\n\nprint(greet("D7AR AI"))',
  luau: '-- Luau Script\nlocal Players = game:GetService("Players")\nprint("D7AR AI Luau Loaded:", Players.LocalPlayer and Players.LocalPlayer.Name or "Server")',
  json: '{\n  "platform": "D7AR AI",\n  "version": "1.0.0"\n}'
};

const EXT = { html: 'html', css: 'css', javascript: 'js', python: 'py', luau: 'luau', json: 'json' };

export default function CodeEditorPage() {
  const [lang, setLang] = useState('html');
  const [codes, setCodes] = useState(STARTERS);
  const [prompt, setPrompt] = useState('');
  const [status, setStatus] = useState('');
  const [showPreview, setShowPreview] = useState(true);

  const currentCode = codes[lang] || '';
  const lines = currentCode.split('\n');

  const updateCode = (val) => setCodes(prev => ({ ...prev, [lang]: val }));

  const downloadFile = () => {
    const blob = new Blob([currentCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `d7ar-code.${EXT[lang] || 'txt'}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const askAiToEdit = async () => {
    if (!prompt.trim()) return;
    setStatus('جارٍ التواصل مع الذكاء الاصطناعي...');
    let generated = '';
    try {
      await streamChat({
        toolId: 'code-assistant',
        messages: [
          {
            role: 'user',
            content: `Language: ${lang}\nExisting code:\n${currentCode}\nRequest: ${prompt}\nReturn updated code only.`
          }
        ],
        onDelta: (d) => {
          generated += d;
        }
      });
      const cleaned = generated.replace(/^```[a-zA-Z]*\n?/, '').replace(/```$/, '').trim();
      if (cleaned) updateCode(cleaned);
      setStatus('تم التحديث.');
    } catch (err) {
      setStatus(err.message);
    }
  };

  const previewDoc = `<!doctype html><html><head><style>${codes.css}</style></head><body>${codes.html}<script>${lang === 'javascript' ? codes.javascript : ''}</script></body></html>`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="d7ar-card" style={{ padding: 14, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {Object.keys(STARTERS).map(k => (
            <button key={k} type="button" className={`d7ar-btn ${lang === k ? 'd7ar-btn-primary' : 'd7ar-btn-ghost'}`} onClick={() => setLang(k)}>
              {k.toUpperCase()}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="d7ar-btn d7ar-btn-ghost" onClick={() => navigator.clipboard.writeText(currentCode)}>
            <Copy size={15} /><span>نسخ</span>
          </button>
          <button type="button" className="d7ar-btn d7ar-btn-ghost" onClick={() => updateCode('')}>
            <Trash2 size={15} /><span>مسح</span>
          </button>
          <button type="button" className="d7ar-btn d7ar-btn-ghost" onClick={downloadFile}>
            <Download size={15} /><span>تنزيل</span>
          </button>
          {(lang === 'html' || lang === 'css' || lang === 'javascript') && (
            <button type="button" className="d7ar-btn d7ar-btn-primary" onClick={() => setShowPreview(p => !p)}>
              <Play size={15} /><span>Preview</span>
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: showPreview && (lang === 'html' || lang === 'css' || lang === 'javascript') ? '1.2fr 0.8fr' : '1fr', gap: 16 }}>
        <div className="d7ar-card" style={{ display: 'flex', minHeight: 420, direction: 'ltr' }}>
          <div style={{ padding: '14px 10px', background: '#070707', color: 'var(--text-subtle)', fontFamily: 'JetBrains Mono, monospace', fontSize: '0.84rem', userSelect: 'none', textAlign: 'right', borderRight: '1px solid var(--border-subtle)' }}>
            {lines.map((_, i) => <div key={i}>{i + 1}</div>)}
          </div>
          <textarea
            value={currentCode}
            onChange={e => updateCode(e.target.value)}
            spellCheck={false}
            style={{ flex: 1, background: '#090909', color: '#F5F5F5', border: 'none', padding: 14, fontFamily: 'JetBrains Mono, monospace', fontSize: '0.9rem', lineHeight: 1.55, resize: 'none', outline: 'none' }}
          />
        </div>

        {showPreview && (lang === 'html' || lang === 'css' || lang === 'javascript') && (
          <div className="d7ar-card" style={{ minHeight: 420, padding: 8 }}>
            <iframe title="D7AR Preview" srcDoc={previewDoc} sandbox="allow-scripts" style={{ width: '100%', height: '100%', minHeight: 400, border: 0, borderRadius: 12, background: '#050505' }} />
          </div>
        )}
      </div>

      <div className="d7ar-card" style={{ padding: 14, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <input className="d7ar-input" style={{ flex: 1, minWidth: 240 }} placeholder="اطلب من D7AR AI إنشاء الكود أو تعديله..." value={prompt} onChange={e => setPrompt(e.target.value)} />
        <button type="button" className="d7ar-btn d7ar-btn-primary" onClick={askAiToEdit}>
          <Sparkles size={16} /><span>توليد / تعديل</span>
        </button>
        {status && <span style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>{status}</span>}
      </div>
    </div>
  );
}

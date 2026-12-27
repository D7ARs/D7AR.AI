import React, { useEffect, useRef, useState } from 'react';
import {
  MessageSquare, Wrench, Compass, Settings, User, Menu, PanelLeftClose,
  Plus, Send, Paperclip, Image as ImageIcon, Mic, Globe, Square, RotateCcw,
  Copy, Trash2, Edit3, Search, Code2, Film, Info, Wifi, WifiOff
} from 'lucide-react';
import './styles/theme.css';
import { apiFetch, setToken, streamChat } from './utils/api';
import { AI_TOOLS, SUGGESTION_CARDS } from './utils/toolsCatalog';
import MessageContent from './components/MessageContent';
import AuthPage from './pages/AuthPage';
import CodeEditorPage from './pages/CodeEditorPage';
import VideoStudioPage from './pages/VideoStudioPage';
import SettingsPage from './pages/SettingsPage';
import AboutPage from './pages/AboutPage';

export default function App() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState(null);
  const [page, setPage] = useState('dashboard');
  const [activeToolId, setActiveToolId] = useState('chat');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [aiStatus, setAiStatus] = useState({ chatConnected: false, videoConnected: false, model: 'gpt-4o-mini' });
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [input, setInput] = useState('');
  const [model, setModel] = useState('gpt-4o-mini');
  const [webSearch, setWebSearch] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const [streaming, setStreaming] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');
  const abortRef = useRef(null);

  const prefs = user?.preferences || { language: 'ar', fontSize: 'md', animations: true, effects: true };

  useEffect(() => {
    document.documentElement.lang = prefs.language === 'en' ? 'en' : 'ar';
    document.documentElement.dir = prefs.language === 'en' ? 'ltr' : 'rtl';
    document.documentElement.dataset.fontSize = prefs.fontSize || 'md';
    document.documentElement.dataset.animations = prefs.animations === false ? 'off' : 'on';
    document.documentElement.dataset.effects = prefs.effects === false ? 'off' : 'on';
  }, [prefs]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const me = await apiFetch('/api/auth/me');
        if (!mounted) return;
        setUser(me.user);
        const [convs, status] = await Promise.all([
          apiFetch('/api/conversations'),
          apiFetch('/api/ai/status')
        ]);
        if (!mounted) return;
        setConversations(convs.conversations || []);
        if (convs.conversations?.[0]) setActiveConvId(convs.conversations[0].id);
        setAiStatus(status);
      } catch {
        setToken('');
      } finally {
        if (mounted) setBooting(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const activeConv = conversations.find(c => c.id === activeConvId) || null;
  const filteredConvs = conversations.filter(c =>
    c.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  const createNewConversation = async (toolId = activeToolId) => {
    const data = await apiFetch('/api/conversations', {
      method: 'POST',
      body: JSON.stringify({ title: 'محادثة جديدة', toolId })
    });
    setConversations(prev => [data.conversation, ...prev]);
    setActiveConvId(data.conversation.id);
    setPage('chat');
  };

  const renameConversation = async (conv) => {
    const nextTitle = window.prompt('إعادة تسمية المحادثة:', conv.title);
    if (!nextTitle || !nextTitle.trim()) return;
    const data = await apiFetch(`/api/conversations/${conv.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ title: nextTitle.trim() })
    });
    setConversations(prev => prev.map(c => (c.id === conv.id ? data.conversation : c)));
  };

  const deleteConversation = async (convId) => {
    await apiFetch(`/api/conversations/${convId}`, { method: 'DELETE' });
    const next = conversations.filter(c => c.id !== convId);
    setConversations(next);
    if (activeConvId === convId) setActiveConvId(next[0]?.id || null);
  };

  const handleFiles = (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        setAttachments(prev => [...prev, { name: file.name, type: file.type, dataUrl: String(reader.result || '') }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const startVoiceInput = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setErrorBanner('الإدخال الصوتي غير مدعوم في هذا المتصفح.');
      return;
    }
    const rec = new SR();
    rec.lang = prefs.language === 'en' ? 'en-US' : 'ar-SA';
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) setInput(prev => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.start();
  };

  const sendMessage = async (overrideText) => {
    const text = (overrideText ?? input).trim();
    if (!text && attachments.length === 0) return;
    setErrorBanner('');

    let conv = activeConv;
    if (!conv) {
      const created = await apiFetch('/api/conversations', {
        method: 'POST',
        body: JSON.stringify({ title: text.slice(0, 36) || 'محادثة جديدة', toolId: activeToolId })
      });
      conv = created.conversation;
      setConversations(prev => [conv, ...prev]);
      setActiveConvId(conv.id);
    }

    const userMsg = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text + (attachments.length ? `\n[Attachments: ${attachments.map(a => a.name).join(', ')}]` : ''),
      timestamp: new Date().toISOString()
    };
    const assistantMsg = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString()
    };

    const nextMessages = [...(conv.messages || []), userMsg, assistantMsg];
    setConversations(prev => prev.map(c => (c.id === conv.id ? { ...c, messages: nextMessages } : c)));
    setInput('');
    setAttachments([]);
    setPage('chat');
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    let acc = '';
    try {
      await streamChat({
        messages: nextMessages.slice(0, -1).map(m => ({ role: m.role, content: m.content })),
        model,
        toolId: activeToolId,
        webSearch,
        signal: controller.signal,
        onDelta: (delta) => {
          acc += delta;
          setConversations(prev =>
            prev.map(c => {
              if (c.id !== conv.id) return c;
              const updated = c.messages.map(m => (m.id === assistantMsg.id ? { ...m, content: acc } : m));
              return { ...c, messages: updated };
            })
          );
        }
      });

      const finalMessages = [...(conv.messages || []), userMsg, { ...assistantMsg, content: acc }];
      const title = conv.title === 'محادثة جديدة' ? text.slice(0, 36) : conv.title;
      const saved = await apiFetch(`/api/conversations/${conv.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ title, messages: finalMessages })
      });
      setConversations(prev => prev.map(c => (c.id === conv.id ? saved.conversation : c)));
    } catch (err) {
      if (err.name !== 'AbortError') {
        setErrorBanner(err.message || 'تعذر إكمال الطلب.');
        const withoutEmpty = [...(conv.messages || []), userMsg];
        setConversations(prev => prev.map(c => (c.id === conv.id ? { ...c, messages: withoutEmpty } : c)));
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const stopGeneration = () => {
    abortRef.current?.abort();
    setStreaming(false);
  };

  if (booting) {
    return (
      <div className="d7ar-loader">
        <div className="d7ar-loader-ring" />
        <div style={{ fontWeight: 800, letterSpacing: 2 }}>D7AR AI</div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <div className="d7ar-bg-layer" />
        <div className="d7ar-particles" />
        <AuthPage
          onAuthSuccess={async (u) => {
            setUser(u);
            const [convs, status] = await Promise.all([apiFetch('/api/conversations'), apiFetch('/api/ai/status')]);
            setConversations(convs.conversations || []);
            if (convs.conversations?.[0]) setActiveConvId(convs.conversations[0].id);
            setAiStatus(status);
          }}
        />
      </>
    );
  }

  return (
    <>
      <div className="d7ar-bg-layer" />
      <div className="d7ar-particles" />
      <div className={`d7ar-drawer-backdrop ${mobileOpen ? 'open' : ''}`} onClick={() => setMobileOpen(false)} />

      <div className="d7ar-shell">
        <aside className={`d7ar-sidebar ${sidebarCollapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <img src="https://files.catbox.moe/uehlc8.png" alt="D7AR AI" style={{ width: 34, height: 34, borderRadius: 10, objectFit: 'cover', border: '1px solid rgba(229,9,20,0.6)' }} />
              {!sidebarCollapsed && <strong style={{ letterSpacing: 1 }}>D7AR AI</strong>}
            </div>
            <button type="button" className="d7ar-btn d7ar-btn-ghost" style={{ padding: 7 }} onClick={() => setSidebarCollapsed(s => !s)}>
              <PanelLeftClose size={16} />
            </button>
          </div>

          <button type="button" className="d7ar-btn d7ar-btn-primary" onClick={() => createNewConversation('chat')}>
            <Plus size={16} />
            {!sidebarCollapsed && <span>محادثة جديدة</span>}
          </button>

          <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {[
              { id: 'dashboard', label: 'Dashboard', icon: Compass },
              { id: 'chat', label: 'AI Chat', icon: MessageSquare },
              { id: 'tools', label: 'AI Tools', icon: Wrench },
              { id: 'code', label: 'AI Code', icon: Code2 },
              { id: 'video', label: 'Video Studio', icon: Film },
              { id: 'settings', label: 'Settings', icon: Settings },
              { id: 'about', label: 'About', icon: Info }
            ].map(item => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`d7ar-btn ${page === item.id ? 'd7ar-btn-primary' : 'd7ar-btn-ghost'}`}
                  style={{ justifyContent: sidebarCollapsed ? 'center' : 'flex-start' }}
                  onClick={() => { setPage(item.id); setMobileOpen(false); }}
                >
                  <Icon size={16} />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </button>
              );
            })}
          </nav>

          {!sidebarCollapsed && (
            <>
              <div style={{ position: 'relative', marginTop: 4 }}>
                <input className="d7ar-input" placeholder="بحث في المحادثات..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
              </div>
              <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
                {filteredConvs.map(conv => (
                  <div
                    key={conv.id}
                    className="d7ar-card"
                    style={{
                      padding: '8px 10px',
                      borderRadius: 10,
                      borderColor: conv.id === activeConvId ? 'rgba(229,9,20,0.75)' : undefined,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 6,
                      cursor: 'pointer'
                    }}
                    onClick={() => { setActiveConvId(conv.id); setPage('chat'); setMobileOpen(false); }}
                  >
                    <span style={{ fontSize: '0.86rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{conv.title}</span>
                    <div style={{ display: 'flex', gap: 4 }} onClick={e => e.stopPropagation()}>
                      <button type="button" className="d7ar-btn d7ar-btn-ghost" style={{ padding: 4 }} onClick={() => renameConversation(conv)}><Edit3 size={13} /></button>
                      <button type="button" className="d7ar-btn d7ar-btn-ghost" style={{ padding: 4 }} onClick={() => deleteConversation(conv.id)}><Trash2 size={13} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          <button type="button" className="d7ar-btn d7ar-btn-ghost" style={{ justifyContent: sidebarCollapsed ? 'center' : 'flex-start' }} onClick={() => setPage('settings')}>
            <User size={16} />
            {!sidebarCollapsed && <span>{user.username}</span>}
          </button>
        </aside>

        <div className="d7ar-main">
          <header className="d7ar-topbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button type="button" className="d7ar-btn d7ar-btn-ghost" style={{ padding: 8 }} onClick={() => setMobileOpen(true)}>
                <Menu size={18} />
              </button>
              <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>D7AR AI</span>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                {aiStatus.chatConnected ? <Wifi size={14} color="#4ADE80" /> : <WifiOff size={14} color="#E50914" />}
                {aiStatus.chatConnected ? 'API Connected' : 'API Not Connected'}
              </span>
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              THE NEXT GENERATION OF ARTIFICIAL INTELLIGENCE
            </div>
          </header>

          <main className="d7ar-content">
            {errorBanner && (
              <div className="d7ar-card" style={{ padding: 12, marginBottom: 16, borderColor: 'rgba(229,9,20,0.75)', color: '#FF8A8A' }}>
                {errorBanner}
              </div>
            )}

            {page === 'dashboard' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24, alignItems: 'center', paddingTop: 18 }}>
                <div style={{ textAlign: 'center' }}>
                  <h1 style={{ margin: 0, fontSize: 'clamp(1.7rem, 3.6vw, 2.8rem)', letterSpacing: 1 }}>WHAT CAN I HELP YOU WITH?</h1>
                  <p style={{ margin: '8px 0 0', color: 'var(--text-muted)' }}>Your intelligent workspace starts here.</p>
                </div>

                <div className="d7ar-card" style={{ width: '100%', maxWidth: 820, padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <textarea
                    className="d7ar-input"
                    rows={3}
                    placeholder="اكتب رسالتك إلى D7AR AI..."
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage();
                      }
                    }}
                  />
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      <label className="d7ar-btn d7ar-btn-ghost" style={{ cursor: 'pointer' }}>
                        <Paperclip size={15} /><span>ملف</span>
                        <input type="file" multiple onChange={handleFiles} hidden />
                      </label>
                      <label className="d7ar-btn d7ar-btn-ghost" style={{ cursor: 'pointer' }}>
                        <ImageIcon size={15} /><span>صورة</span>
                        <input type="file" accept="image/*" onChange={handleFiles} hidden />
                      </label>
                      <button type="button" className="d7ar-btn d7ar-btn-ghost" onClick={startVoiceInput}><Mic size={15} /><span>صوت</span></button>
                      <select className="d7ar-input" style={{ width: 'auto', padding: '8px 12px' }} value={model} onChange={e => setModel(e.target.value)}>
                        <option value="gpt-4o-mini">gpt-4o-mini</option>
                        <option value="gpt-4o">gpt-4o</option>
                      </select>
                      <button type="button" className={`d7ar-btn ${webSearch ? 'd7ar-btn-primary' : 'd7ar-btn-ghost'}`} onClick={() => setWebSearch(w => !w)}>
                        <Globe size={15} /><span>Search</span>
                      </button>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{input.length} chars</span>
                      <button type="button" className="d7ar-btn d7ar-btn-primary" onClick={() => sendMessage()}>
                        <Send size={15} /><span>إرسال</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="d7ar-grid" style={{ width: '100%', maxWidth: 960 }}>
                  {SUGGESTION_CARDS.map(card => (
                    <button
                      key={card.id}
                      type="button"
                      className="d7ar-card"
                      style={{ padding: 18, textAlign: 'start', color: '#fff', cursor: 'pointer' }}
                      onClick={() => sendMessage(card.prompt)}
                    >
                      <div style={{ fontWeight: 700, fontSize: '1rem' }}>{card.title}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem', marginTop: 6 }}>{card.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {page === 'chat' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minHeight: '68vh' }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {(activeConv?.messages || []).map(msg => (
                    <div
                      key={msg.id}
                      className="d7ar-card"
                      style={{
                        padding: 16,
                        alignSelf: msg.role === 'user' ? 'flex-start' : 'stretch',
                        maxWidth: msg.role === 'user' ? '82%' : '100%',
                        borderColor: msg.role === 'user' ? 'rgba(229,9,20,0.45)' : 'rgba(255,255,255,0.12)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        <strong>{msg.role === 'user' ? user.username : 'D7AR AI'}</strong>
                        <span>{new Date(msg.timestamp || Date.now()).toLocaleTimeString()}</span>
                      </div>
                      <MessageContent content={msg.content} />
                      {msg.role === 'assistant' && msg.content && (
                        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                          <button type="button" className="d7ar-btn d7ar-btn-ghost" style={{ padding: '5px 10px', fontSize: '0.8rem' }} onClick={() => navigator.clipboard.writeText(msg.content)}>
                            <Copy size={13} /><span>نسخ الرد</span>
                          </button>
                          <button type="button" className="d7ar-btn d7ar-btn-ghost" style={{ padding: '5px 10px', fontSize: '0.8rem' }} onClick={() => sendMessage(activeConv.messages[activeConv.messages.length - 2]?.content || '')}>
                            <RotateCcw size={13} /><span>إعادة إنشاء</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="d7ar-card" style={{ padding: 12, position: 'sticky', bottom: 10, display: 'flex', gap: 10, alignItems: 'center' }}>
                  <input
                    className="d7ar-input"
                    placeholder="اكتب رسالتك..."
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && !streaming && sendMessage()}
                  />
                  {streaming ? (
                    <button type="button" className="d7ar-btn d7ar-btn-primary" onClick={stopGeneration}><Square size={15} /><span>إيقاف</span></button>
                  ) : (
                    <button type="button" className="d7ar-btn d7ar-btn-primary" onClick={() => sendMessage()}><Send size={15} /><span>إرسال</span></button>
                  )}
                </div>
              </div>
            )}

            {page === 'tools' && (
              <div className="d7ar-grid">
                {AI_TOOLS.map(tool => (
                  <div key={tool.id} className="d7ar-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <strong style={{ fontSize: '1.05rem' }}>{tool.name}</strong>
                      <Wrench size={18} color="#E50914" />
                    </div>
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem', flex: 1 }}>
                      {prefs.language === 'en' ? tool.descEn : tool.descAr}
                    </p>
                    <button
                      type="button"
                      className="d7ar-btn d7ar-btn-primary"
                      onClick={() => {
                        setActiveToolId(tool.id);
                        createNewConversation(tool.id);
                      }}
                    >
                      Open Tool
                    </button>
                  </div>
                ))}
              </div>
            )}

            {page === 'code' && <CodeEditorPage />}
            {page === 'video' && <VideoStudioPage />}
            {page === 'settings' && <SettingsPage user={user} onUserUpdate={setUser} onLogout={() => { setToken(''); setUser(null); }} />}
            {page === 'about' && <AboutPage />}
          </main>

          <footer className="d7ar-footer">
            <strong>D7AR AI</strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
              <button type="button" className="d7ar-btn d7ar-btn-ghost" style={{ padding: '6px 12px' }} onClick={() => setPage('about')}>About</button>
              <button type="button" className="d7ar-btn d7ar-btn-ghost" style={{ padding: '6px 12px' }} onClick={() => setPage('settings')}>Privacy Policy</button>
              <button type="button" className="d7ar-btn d7ar-btn-ghost" style={{ padding: '6px 12px' }} onClick={() => setPage('settings')}>Terms of Service</button>
              <button type="button" className="d7ar-btn d7ar-btn-ghost" style={{ padding: '6px 12px' }} onClick={() => setPage('about')}>Contact</button>
            </div>
            <span>v1.0.0 — © D7AR AI</span>
          </footer>
        </div>
      </div>
    </>
  );
}

import React, { useState } from 'react';
import { Shield, Lock, Mail, User } from 'lucide-react';
import { apiFetch, setToken } from '../utils/api';

export default function AuthPage({ onAuthSuccess }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body = mode === 'login' ? { email, password } : { username, email, password };
      const data = await apiFetch(endpoint, { method: 'POST', body: JSON.stringify(body) });
      setToken(data.token);
      onAuthSuccess(data.user);
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20, position: 'relative', zIndex: 2 }}>
      <div className="d7ar-card" style={{ width: '100%', maxWidth: 440, padding: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <Shield size={24} color="#E50914" />
          <h1 style={{ margin: 0, fontSize: '1.45rem', letterSpacing: 1 }}>D7AR AI</h1>
        </div>
        <p style={{ margin: '0 0 20px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
          THE NEXT GENERATION OF ARTIFICIAL INTELLIGENCE
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 18 }}>
          <button type="button" className={`d7ar-btn ${mode === 'login' ? 'd7ar-btn-primary' : 'd7ar-btn-ghost'}`} onClick={() => setMode('login')}>
            تسجيل الدخول
          </button>
          <button type="button" className={`d7ar-btn ${mode === 'register' ? 'd7ar-btn-primary' : 'd7ar-btn-ghost'}`} onClick={() => setMode('register')}>
            إنشاء حساب
          </button>
        </div>

        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {mode === 'register' && (
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.88rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><User size={15} /> اسم المستخدم</span>
              <input className="d7ar-input" value={username} onChange={e => setUsername(e.target.value)} required />
            </label>
          )}
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.88rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Mail size={15} /> البريد الإلكتروني</span>
            <input type="email" className="d7ar-input" value={email} onChange={e => setEmail(e.target.value)} required />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.88rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Lock size={15} /> كلمة المرور</span>
            <input type="password" className="d7ar-input" value={password} onChange={e => setPassword(e.target.value)} minLength={6} required />
          </label>

          {error && (
            <div style={{ padding: 10, borderRadius: 10, background: 'rgba(229,9,20,0.16)', border: '1px solid rgba(229,9,20,0.5)', fontSize: '0.88rem' }}>
              {error}
            </div>
          )}

          <button type="submit" className="d7ar-btn d7ar-btn-primary" disabled={loading} style={{ marginTop: 6 }}>
            {loading ? 'جارٍ التحقق...' : mode === 'login' ? 'دخول آمن' : 'إنشاء الحساب'}
          </button>
        </form>
      </div>
    </div>
  );
}

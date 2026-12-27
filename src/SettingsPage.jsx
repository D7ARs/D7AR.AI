import React, { useState } from 'react';
import { Save, Trash2, LogOut } from 'lucide-react';
import { apiFetch } from '../utils/api';

export default function SettingsPage({ user, onUserUpdate, onLogout }) {
  const [username, setUsername] = useState(user?.username || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [prefs, setPrefs] = useState(user?.preferences || {
    language: 'ar',
    fontSize: 'md',
    animations: true,
    effects: true,
    sounds: false
  });
  const [message, setMessage] = useState('');

  const save = async (e) => {
    e.preventDefault();
    setMessage('');
    const data = await apiFetch('/api/auth/me', {
      method: 'PATCH',
      body: JSON.stringify({ username, avatarUrl, preferences: prefs })
    });
    onUserUpdate(data.user);
    setMessage('تم حفظ الإعدادات.');
  };

  const clearData = async () => {
    await apiFetch('/api/auth/data', { method: 'DELETE' });
    setMessage('تم حذف سجل المحادثات والبيانات.');
  };

  return (
    <form onSubmit={save} className="d7ar-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 760 }}>
      <h2 style={{ margin: 0 }}>الإعدادات والحساب الشخصي</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span>اسم المستخدم</span>
          <input className="d7ar-input" value={username} onChange={e => setUsername(e.target.value)} />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span>رابط صورة الملف الشخصي</span>
          <input className="d7ar-input" value={avatarUrl} onChange={e => setAvatarUrl(e.target.value)} />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span>اللغة / الاتجاه</span>
          <select className="d7ar-input" value={prefs.language} onChange={e => setPrefs({ ...prefs, language: e.target.value })}>
            <option value="ar">العربية (RTL)</option>
            <option value="en">English (LTR)</option>
          </select>
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span>حجم الخط</span>
          <select className="d7ar-input" value={prefs.fontSize} onChange={e => setPrefs({ ...prefs, fontSize: e.target.value })}>
            <option value="sm">صغير</option>
            <option value="md">متوسط</option>
            <option value="lg">كبير</option>
          </select>
        </label>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input type="checkbox" checked={Boolean(prefs.animations)} onChange={e => setPrefs({ ...prefs, animations: e.target.checked })} />
          <span>الأنيميشن</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input type="checkbox" checked={Boolean(prefs.effects)} onChange={e => setPrefs({ ...prefs, effects: e.target.checked })} />
          <span>المؤثرات البصرية والشفافية</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input type="checkbox" checked={Boolean(prefs.sounds)} onChange={e => setPrefs({ ...prefs, sounds: e.target.checked })} />
          <span>الأصوات</span>
        </label>
      </div>

      {message && <div style={{ color: '#4ADE80', fontSize: '0.9rem' }}>{message}</div>}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <button type="submit" className="d7ar-btn d7ar-btn-primary"><Save size={16} /><span>حفظ التغييرات</span></button>
        <button type="button" className="d7ar-btn d7ar-btn-ghost" onClick={clearData}><Trash2 size={16} /><span>مسح بياناتي</span></button>
        <button type="button" className="d7ar-btn d7ar-btn-ghost" onClick={onLogout}><LogOut size={16} /><span>تسجيل الخروج</span></button>
      </div>
    </form>
  );
}

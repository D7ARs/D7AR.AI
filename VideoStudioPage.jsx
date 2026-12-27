import React, { useState } from 'react';
import { Film, Download, RefreshCw, AlertTriangle } from 'lucide-react';
import { apiFetch } from '../utils/api';

export default function VideoStudioPage() {
  const [mode, setMode] = useState('text-to-video');
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState('cinematic');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [duration, setDuration] = useState(5);
  const [quality, setQuality] = useState('1080p');
  const [referenceImage, setReferenceImage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [videoUrl, setVideoUrl] = useState('');

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setReferenceImage(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const generateVideo = async (e) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setLoading(true);
    setError('');
    setVideoUrl('');
    try {
      const data = await apiFetch('/api/ai/video/generate', {
        method: 'POST',
        body: JSON.stringify({ mode, prompt, style, aspectRatio, duration, quality, referenceImage })
      });
      if (!data.videoUrl) {
        setError('لم يتم إرجاع رابط فيديو صالح من المزود.');
      } else {
        setVideoUrl(data.videoUrl);
      }
    } catch (err) {
      setError(err.message || 'تعذر توليد الفيديو.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
      <form onSubmit={generateVideo} className="d7ar-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Film size={22} color="#E50914" />
          <h2 style={{ margin: 0 }}>D7AR AI VIDEO STUDIO</h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button type="button" className={`d7ar-btn ${mode === 'text-to-video' ? 'd7ar-btn-primary' : 'd7ar-btn-ghost'}`} onClick={() => setMode('text-to-video')}>
            Text To Video
          </button>
          <button type="button" className={`d7ar-btn ${mode === 'image-to-video' ? 'd7ar-btn-primary' : 'd7ar-btn-ghost'}`} onClick={() => setMode('image-to-video')}>
            Image To Video
          </button>
        </div>

        <textarea className="d7ar-input" rows={4} placeholder="اكتب وصف المشهد أو اكتب: سوي لي فيديو..." value={prompt} onChange={e => setPrompt(e.target.value)} required />

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
          <select className="d7ar-input" value={style} onChange={e => setStyle(e.target.value)}>
            <option value="cinematic">سينمائي (Cinematic)</option>
            <option value="anime">أنمي (Anime)</option>
            <option value="realistic">واقعي (Realistic)</option>
            <option value="commercial">إعلاني (Commercial)</option>
          </select>
          <select className="d7ar-input" value={aspectRatio} onChange={e => setAspectRatio(e.target.value)}>
            <option value="16:9">16:9</option>
            <option value="9:16">9:16</option>
            <option value="1:1">1:1</option>
          </select>
          <select className="d7ar-input" value={quality} onChange={e => setQuality(e.target.value)}>
            <option value="720p">720p</option>
            <option value="1080p">1080p</option>
            <option value="4K">4K</option>
          </select>
          <input type="number" min={2} max={30} className="d7ar-input" value={duration} onChange={e => setDuration(Number(e.target.value))} />
        </div>

        <label className="d7ar-btn d7ar-btn-ghost" style={{ cursor: 'pointer' }}>
          <span>رفع صورة مرجعية</span>
          <input type="file" accept="image/*" onChange={handleImageUpload} hidden />
        </label>

        <button type="submit" className="d7ar-btn d7ar-btn-primary" disabled={loading}>
          <RefreshCw size={16} />
          <span>{loading ? 'جارٍ التوليد عبر المزود...' : 'توليد الفيديو'}</span>
        </button>
      </form>

      <div className="d7ar-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', minHeight: 340, gap: 14 }}>
        {loading && <div className="d7ar-loader-ring" />}
        {error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#FF6B6B', textAlign: 'center' }}>
            <AlertTriangle size={20} />
            <span>{error}</span>
          </div>
        )}
        {videoUrl && (
          <>
            <video src={videoUrl} controls style={{ width: '100%', borderRadius: 12, maxHeight: 420 }} />
            <a href={videoUrl} download className="d7ar-btn d7ar-btn-primary">
              <Download size={16} /><span>تحميل الفيديو</span>
            </a>
          </>
        )}
        {!loading && !error && !videoUrl && (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>
            سيظهر الفيديو الحقيقي هنا بعد إتمام الطلب عبر Video Generation API على الخادم.
          </p>
        )}
      </div>
    </div>
  );
}

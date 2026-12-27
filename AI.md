# D7AR AI — THE NEXT GENERATION OF ARTIFICIAL INTELLIGENCE

منصة ذكاء اصطناعي متكاملة (Full-Stack AI Platform) بهوية Dark Premium UI، ونظام حسابات حقيقي، ومحرر أكواد متعدد اللغات (يشمل Luau)، و12 أداة ذكية، واستوديو توليد الفيديو D7AR AI VIDEO STUDIO، وربط آمن عبر Backend بواجهات الذكاء الاصطناعي الحقيقية.

## البنية التقنية
- **Frontend:** React 18 + Vite + CSS3 (Glassmorphism, Animated Borders, Premium Shine, RTL/LTR, Zero Emojis, SVG/Lucide Icons).
- **Backend:** Node.js + Express + SQLite (better-sqlite3 / sqlite3 via file DB) + JWT Auth + Helmet + Rate Limiting + SSE Streaming.
- **Image Asset:** `https://files.catbox.moe/uehlc8.png` مدمجة كخلفية شفافة للمنصة والأزرار الرئيسية.

## طريقة التشغيل المحلي
### 1. تشغيل Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

### 2. تشغيل Frontend
```bash
cd frontend
npm install
npm run dev
```

## ربط مفاتيح API
ضع مفاتيحك داخل `backend/.env` فقط (ولا تضعها في الواجهة الأمامية):
- `OPENAI_API_KEY` (أو مزود متوافق مع Chat Completions / Streaming)
- `VIDEO_API_URL` و `VIDEO_API_KEY` لخدمة توليد الفيديو الحقيقية
- `JWT_SECRET` لتوقيع جلسات المستخدمين

## النشر على الإنترنت
- **Backend:** Render / Railway / VPS (مع إعداد متغيرات البيئة وتخزين قاعدة البيانات الدائمة).
- **Frontend:** Vercel / Netlify / Cloudflare Pages (مع ضبط `VITE_API_BASE_URL` إلى رابط الـ Backend).

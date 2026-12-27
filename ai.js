import express from 'express';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

const TOOL_SYSTEM_PROMPTS = {
  'chat': 'You are D7AR AI, a precise, helpful AI assistant. Respond in the user language.',
  'code-assistant': 'You are D7AR AI Code Assistant. Write clean, production-ready code, explain bugs concisely, and support Luau, Python, JS, HTML, CSS, and JSON.',
  'website-builder': 'You are D7AR AI Website Builder. Generate structured, modern web architectures and complete code.',
  'image-analyzer': 'You are D7AR AI Image Analyzer. Analyze visual details accurately without guessing unseen facts.',
  'text-writer': 'You are D7AR AI Text Writer. Craft polished articles, copy, and structured prose.',
  'translator': 'You are D7AR AI Translator. Provide accurate, natural translations preserving tone and nuance.',
  'summarizer': 'You are D7AR AI Summarizer. Extract concise key points, action items, and structured summaries.',
  'math-assistant': 'You are D7AR AI Math Assistant. Show clear step-by-step derivations and verify final results.',
  'developer': 'You are D7AR AI Developer. Advise on system design, APIs, security, performance, and deployment.',
  'idea-generator': 'You are D7AR AI Idea Generator. Produce actionable, original concepts with clear execution steps.',
  'file-analyzer': 'You are D7AR AI File Analyzer. Inspect document contents carefully and highlight risks or findings.',
  'prompt-generator': 'You are D7AR AI Prompt Generator. Engineer high-precision system and user prompts.'
};

router.get('/status', (req, res) => {
  const chatConfigured = Boolean(process.env.OPENAI_API_KEY);
  const videoConfigured = Boolean(process.env.VIDEO_API_URL && process.env.VIDEO_API_KEY);
  res.json({
    chatConnected: chatConfigured,
    videoConnected: videoConfigured,
    model: process.env.DEFAULT_CHAT_MODEL || 'gpt-4o-mini'
  });
});

router.post('/chat/stream', async (req, res) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'AI_NOT_CONFIGURED',
      message: 'الذكاء الاصطناعي غير متصل بعد. أضف OPENAI_API_KEY في متغيرات البيئة على الخادم لتفعيل الردود الحقيقية.'
    });
  }

  const { messages = [], model, toolId = 'chat', webSearch = false } = req.body || {};
  const baseUrl = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const systemPrompt = TOOL_SYSTEM_PROMPTS[toolId] || TOOL_SYSTEM_PROMPTS.chat;

  const payloadMessages = [
    {
      role: 'system',
      content: webSearch
        ? `${systemPrompt} Note: Real-time web search tool is not attached in this server route; state clearly if live verification is needed.`
        : systemPrompt
    },
    ...messages.map(m => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: String(m.content || '')
    }))
  ];

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');

  const controller = new AbortController();
  req.on('close', () => controller.abort());

  try {
    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model || process.env.DEFAULT_CHAT_MODEL || 'gpt-4o-mini',
        messages: payloadMessages,
        stream: true
      }),
      signal: controller.signal
    });

    if (!upstream.ok || !upstream.body) {
      const errText = await upstream.text().catch(() => 'Upstream error');
      res.write(`data: ${JSON.stringify({ error: errText, status: upstream.status })}\n\n`);
      return res.end();
    }

    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const data = trimmed.slice(5).trim();
        if (data === '[DONE]') {
          res.write('data: [DONE]\n\n');
          return res.end();
        }
        try {
          const json = JSON.parse(data);
          const delta = json.choices?.[0]?.delta?.content || '';
          if (delta) {
            res.write(`data: ${JSON.stringify({ delta })}\n\n`);
          }
        } catch {
          // ignore partial JSON chunk
        }
      }
    }
    res.write('data: [DONE]\n\n');
    return res.end();
  } catch (err) {
    if (err.name === 'AbortError') return res.end();
    res.write(`data: ${JSON.stringify({ error: err.message || 'Stream failed' })}\n\n`);
    return res.end();
  }
});

router.post('/video/generate', async (req, res) => {
  const videoUrl = process.env.VIDEO_API_URL;
  const videoKey = process.env.VIDEO_API_KEY;

  if (!videoUrl || !videoKey) {
    return res.status(503).json({
      error: 'VIDEO_API_NOT_CONFIGURED',
      message: 'خدمة توليد الفيديو D7AR AI VIDEO STUDIO غير متصلة بعد. أضف VIDEO_API_URL و VIDEO_API_KEY في متغيرات البيئة على الخادم.'
    });
  }

  const {
    mode = 'text-to-video',
    prompt = '',
    style = 'cinematic',
    aspectRatio = '16:9',
    duration = 5,
    quality = '1080p',
    referenceImage = ''
  } = req.body || {};

  if (!String(prompt).trim()) {
    return res.status(400).json({ error: 'Prompt is required.' });
  }

  try {
    const response = await fetch(videoUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${videoKey}`
      },
      body: JSON.stringify({
        mode,
        prompt: `${prompt} [style: ${style}]`,
        aspect_ratio: aspectRatio,
        duration,
        quality,
        reference_image: referenceImage || undefined
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return res.status(response.status).json({
        error: 'VIDEO_PROVIDER_ERROR',
        message: data.error || data.message || 'فشل إنشاء الفيديو من المزود الخارجي.'
      });
    }

    return res.status(200).json({
      status: data.status || 'completed',
      videoUrl: data.video_url || data.output_url || data.url || null,
      jobId: data.id || data.job_id || null,
      raw: data
    });
  } catch (err) {
    return res.status(502).json({
      error: 'VIDEO_NETWORK_ERROR',
      message: err.message || 'تعذر الاتصال بخدمة توليد الفيديو.'
    });
  }
});

export default router;

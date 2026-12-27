import React from 'react';

export default function AboutPage() {
  return (
    <div className="d7ar-card" style={{ padding: 30, display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 860 }}>
      <h1 style={{ margin: 0, fontSize: '2rem' }}>D7AR AI</h1>
      <p style={{ margin: 0, fontSize: '1.1rem', color: '#E50914', fontWeight: 700 }}>
        A SMARTER WAY TO THINK, CREATE AND BUILD.
      </p>
      <p style={{ color: 'var(--text-muted)', lineHeight: 1.8 }}>
        منصة D7AR AI تجمع المحادثة الفورية، وهندسة الأكواد (بما في ذلك Luau و Python و Web)، و12 أداة ذكية، واستوديو توليد الفيديو D7AR AI VIDEO STUDIO ضمن واجهة Dark Premium UI متكاملة.
      </p>
      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 14, fontWeight: 700, letterSpacing: 1 }}>
        DEVELOPED BY D7AR
      </div>
    </div>
  );
}

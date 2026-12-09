/* أيقونات الألعاب — رسوم SVG مسطحة، كل أيقونة تصوّر فكرة لعبتها */
'use strict';
(() => {
  const N = '#15233d', Y = '#ffc24d', O = '#f5a623', R = '#ef5a6f', B = '#3b82f0', G = '#22b07d', P = '#9b6bff', W = '#ffffff', S = '#e3eaf6';
  const sv = (body, bg) => `<svg class="gi" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="2" y="2" width="60" height="60" rx="18" fill="${bg}"/>${body}</svg>`;
  const hex = (cx, cy, r, f) => `<polygon points="${[0, 1, 2, 3, 4, 5].map(k => { const a = Math.PI / 3 * k - Math.PI / 6; return (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1); }).join(' ')}" fill="${f}" stroke="#9fb4d8" stroke-width="1.5"/>`;
  window.ICONS = {
    // ساعة إيقاف بعقرب وجزء مقاس
    time: sv(`<rect x="28" y="8" width="8" height="6" rx="2" fill="${N}"/><rect x="44" y="14" width="6" height="5" rx="2" fill="${N}" transform="rotate(40 47 16)"/>
      <circle cx="32" cy="36" r="19" fill="${W}" stroke="${N}" stroke-width="4"/><path d="M32 36 L32 20 A16 16 0 0 1 46 30 Z" fill="${Y}"/>
      <line x1="32" y1="36" x2="42" y2="26" stroke="${R}" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="36" r="3" fill="${N}"/>`, '#fff3d6'),
    // خلايا سداسية ملونة وحرف
    letters: sv(`${hex(22, 22, 11, B)}${hex(41, 22, 11, W)}${hex(31.5, 39, 11, R)}${hex(50.5, 39, 11, B)}${hex(12.5, 39, 11, W)}
      <text x="41" y="27" text-anchor="middle" font-size="14" font-weight="800" fill="${N}" font-family="Tahoma,sans-serif">ح</text>
      <text x="12.5" y="44" text-anchor="middle" font-size="14" font-weight="800" fill="${N}" font-family="Tahoma,sans-serif">ع</text>`, '#e4eeff'),
    // فرقعة احتفال وقصاصات
    party: sv(`<path d="M12 54 L24 22 L44 42 Z" fill="${O}"/><path d="M16 44 L20 33 L33 46 L22 50Z" fill="${Y}"/>
      <circle cx="40" cy="14" r="3" fill="${R}"/><circle cx="52" cy="26" r="3" fill="${B}"/><rect x="46" y="10" width="5" height="5" rx="1" fill="${G}" transform="rotate(20 48 12)"/>
      <rect x="50" y="38" width="5" height="5" rx="1" fill="${P}" transform="rotate(-20 52 40)"/><path d="M30 16 q4 -6 8 0" stroke="${P}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M44 30 q6 -2 6 4" stroke="${R}" stroke-width="3" fill="none" stroke-linecap="round"/>`, '#ffeef0'),
    // زر ضغط أحمر على قاعدة
    buzzers: sv(`<rect x="10" y="40" width="44" height="12" rx="4" fill="${N}"/><path d="M14 40 h36 l-3 -5 h-30z" fill="#2b3e63"/>
      <path d="M18 36 a14 14 0 0 1 28 0 z" fill="${R}"/><path d="M22 30 a10 8 0 0 1 9 -6" stroke="#ffb3bd" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M14 44 l6 6 M24 44 l6 6 M34 44 l6 6 M44 44 l6 6" stroke="${Y}" stroke-width="3"/><path d="M8 18 l6 4 M56 18 l-6 4 M32 6 v6" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`, '#ffeef0'),
    // بطاقة سؤال بأربعة خيارات
    quiz: sv(`<rect x="10" y="10" width="44" height="18" rx="6" fill="${B}"/><text x="32" y="25" text-anchor="middle" font-size="16" font-weight="800" fill="${W}" font-family="Tahoma,sans-serif">؟</text>
      <rect x="10" y="32" width="20" height="9" rx="3" fill="${W}" stroke="${S}"/><rect x="34" y="32" width="20" height="9" rx="3" fill="${G}"/>
      <rect x="10" y="45" width="20" height="9" rx="3" fill="${W}" stroke="${S}"/><rect x="34" y="45" width="20" height="9" rx="3" fill="${W}" stroke="${S}"/>`, '#e4eeff'),
    // صح وخطأ
    truefalse: sv(`<circle cx="22" cy="32" r="14" fill="${G}"/><path d="M15 32 l5 5 l9 -10" stroke="${W}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="44" cy="32" r="14" fill="${R}"/><path d="M38 26 l12 12 M50 26 l-12 12" stroke="${W}" stroke-width="4" stroke-linecap="round"/>`, '#eafaf3'),
    // أربع نقاط تجمعها سلسلة نحو مركز
    link: sv(`<path d="M14 14 L32 32 M50 14 L32 32 M14 50 L32 32 M50 50 L32 32" stroke="${N}" stroke-width="2.5" stroke-dasharray="4 3"/>
      <circle cx="32" cy="32" r="8" fill="${Y}" stroke="${O}" stroke-width="2"/>
      <circle cx="14" cy="14" r="6" fill="${B}"/><circle cx="50" cy="14" r="6" fill="${R}"/><circle cx="14" cy="50" r="6" fill="${G}"/><circle cx="50" cy="50" r="6" fill="${P}"/>`, '#fff3d6'),
    // لفافة مثل بسطور
    proverb: sv(`<rect x="14" y="12" width="36" height="40" rx="4" fill="#fbe7c2"/><rect x="10" y="8" width="44" height="8" rx="4" fill="#d9a055"/><rect x="10" y="48" width="44" height="8" rx="4" fill="#d9a055"/>
      <path d="M20 24 h24 M20 31 h24 M20 38 h14" stroke="#9b6a2b" stroke-width="3" stroke-linecap="round"/><path d="M38 38 h2 m4 0 h2" stroke="${R}" stroke-width="3" stroke-linecap="round"/>`, '#fff3d6'),
    // قبة ومئذنة وهلال
    islamic: sv(`<path d="M18 50 v-12 a14 14 0 0 1 28 0 v12z" fill="${G}"/><rect x="14" y="48" width="36" height="6" rx="2" fill="#178a61"/>
      <rect x="47" y="22" width="6" height="32" rx="2" fill="${G}"/><path d="M47 22 l3 -6 l3 6z" fill="${Y}"/><path d="M27 50 v-8 a5 5 0 0 1 10 0 v8z" fill="${W}"/>
      <path d="M34 14 a6 6 0 1 0 4 10 a5 5 0 1 1 -4 -10z" fill="${Y}"/>`, '#eafaf3'),
    // ظل شخص وعلامة استفهام
    who: sv(`<circle cx="30" cy="24" r="10" fill="${N}"/><path d="M12 54 a18 16 0 0 1 36 0z" fill="${N}"/>
      <circle cx="48" cy="18" r="10" fill="${Y}"/><text x="48" y="23" text-anchor="middle" font-size="14" font-weight="800" fill="${N}" font-family="Tahoma,sans-serif">؟</text>`, '#efe8ff'),
    // كرة قدم وقميص
    career: sv(`<path d="M12 22 l9 -8 h6 a5 4 0 0 0 10 0 h6 l9 8 l-5 6 l-4 -2 v24 h-26 v-24 l-4 2z" fill="${B}"/>
      <path d="M27 14 a5 4 0 0 0 10 0" fill="${W}"/><text x="32" y="40" text-anchor="middle" font-size="12" font-weight="800" fill="${W}" font-family="Tahoma,sans-serif">10</text>
      <circle cx="48" cy="48" r="10" fill="${W}" stroke="${N}" stroke-width="2"/><path d="M48 43 l4 3 l-1.5 5 h-5 l-1.5 -5z" fill="${N}"/>`, '#e4eeff'),
    // مقياس بعقرب
    estimate: sv(`<path d="M10 44 a22 22 0 0 1 44 0z" fill="${W}" stroke="${N}" stroke-width="3"/><path d="M14 44 a18 18 0 0 1 9 -15.5 L32 44z" fill="${G}"/>
      <path d="M23 28.5 a18 18 0 0 1 18 0 L32 44z" fill="${Y}"/><path d="M41 28.5 a18 18 0 0 1 9 15.5 L32 44z" fill="${R}"/>
      <line x1="32" y1="44" x2="40" y2="24" stroke="${N}" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="44" r="4" fill="${N}"/>
      <text x="32" y="58" text-anchor="middle" font-size="10" font-weight="800" fill="${N}" font-family="Tahoma,sans-serif">≈</text>`, '#fff3d6'),
    // سهم أعلى وسهم أسفل
    hilo: sv(`<path d="M20 30 l-10 0 l12 -18 l12 18 l-10 0 v20 h-4z" fill="${G}"/><path d="M44 34 l10 0 l-12 18 l-12 -18 l10 0 v-20 h4z" fill="${R}"/>`, '#eafaf3'),
    // لوحة إجابات مرقمة
    family: sv(`<rect x="8" y="10" width="48" height="44" rx="6" fill="${N}"/>
      ${[0, 1, 2].map(r => `<rect x="12" y="${15 + r * 13}" width="19" height="10" rx="2" fill="${r === 0 ? Y : B}"/><rect x="33" y="${15 + r * 13}" width="19" height="10" rx="2" fill="${r === 1 ? Y : B}"/>`).join('')}
      <text x="21.5" y="23.5" text-anchor="middle" font-size="8" font-weight="800" fill="${N}" font-family="Tahoma,sans-serif">1</text>`, '#e4eeff'),
    // قبعة ونظارة جاسوس
    spy: sv(`<ellipse cx="32" cy="28" rx="24" ry="5" fill="${N}"/><path d="M18 27 q2 -16 14 -16 q12 0 14 16z" fill="${N}"/><rect x="18" y="22" width="28" height="4" fill="${R}"/>
      <circle cx="23" cy="42" r="7" fill="${W}" stroke="${N}" stroke-width="3"/><circle cx="41" cy="42" r="7" fill="${W}" stroke="${N}" stroke-width="3"/><path d="M30 42 h4" stroke="${N}" stroke-width="3"/>
      <circle cx="24" cy="42" r="2.5" fill="${N}"/><circle cx="42" cy="42" r="2.5" fill="${N}"/>`, '#efe8ff'),
    // وجه يضع إصبعه على فمه
    charades: sv(`<circle cx="30" cy="32" r="20" fill="${Y}"/><circle cx="23" cy="27" r="2.5" fill="${N}"/><circle cx="37" cy="27" r="2.5" fill="${N}"/>
      <path d="M22 41 h16" stroke="${N}" stroke-width="3" stroke-linecap="round"/><rect x="28" y="30" width="6" height="22" rx="3" fill="${O}"/>
      <path d="M48 14 l6 -4 M50 22 h7 M48 30 l6 4" stroke="${B}" stroke-width="3" stroke-linecap="round"/>`, '#fff3d6'),
    // قنبلة بفتيل مشتعل
    bomb: sv(`<circle cx="28" cy="38" r="17" fill="${N}"/><rect x="33" y="18" width="10" height="8" rx="2" fill="#2b3e63" transform="rotate(35 38 22)"/>
      <path d="M41 17 q6 -8 12 -4" stroke="#9b6a2b" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="54" cy="12" r="5" fill="${Y}"/><circle cx="54" cy="12" r="2.5" fill="${R}"/>
      <path d="M20 30 a10 10 0 0 1 8 -5" stroke="#5b6f96" stroke-width="3" fill="none" stroke-linecap="round"/>`, '#ffeef0'),
    // خارج السرب: نقاط متشابهة وواحدة مختلفة
    unique: sv(`${[[16, 18], [30, 18], [16, 32], [30, 32], [16, 46], [30, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="${B}"/>`).join('')}
      <circle cx="47" cy="32" r="10" fill="${Y}" stroke="${N}" stroke-width="3"/><path d="M43 32 l3 3 l6 -6" stroke="${N}" stroke-width="3" fill="none" stroke-linecap="round"/>`, '#eef4ff'),
  };
  window.ICON_BOOM = `<svg class="gi" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M32 4 l6 14 l14 -8 l-4 15 l14 4 l-13 8 l9 12 l-15 -2 l-2 15 l-9 -12 l-9 12 l-2 -15 l-15 2 l9 -12 l-13 -8 l14 -4 l-4 -15 l14 8z" fill="#f5a623"/><circle cx="32" cy="33" r="11" fill="#ffc24d"/><circle cx="32" cy="33" r="5" fill="#fff4cc"/></svg>`;
})();

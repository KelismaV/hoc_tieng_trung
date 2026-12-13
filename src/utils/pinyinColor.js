// Tone-colored Pinyin utilities

const TONE_MAP = {
  ā: 1, ē: 1, ī: 1, ō: 1, ū: 1, ǖ: 1,
  á: 2, é: 2, í: 2, ó: 2, ú: 2, ǘ: 2,
  ǎ: 3, ě: 3, ǐ: 3, ǒ: 3, ǔ: 3, ǚ: 3,
  à: 4, è: 4, ì: 4, ò: 4, ù: 4, ǜ: 4,
};

export function detectSyllableTone(syllable) {
  for (const ch of syllable) {
    if (TONE_MAP[ch]) return TONE_MAP[ch];
  }
  return 5; // Neutral tone
}

export function getToneClass(tone) {
  switch (tone) {
    case 1: return 'tone-1';
    case 2: return 'tone-2';
    case 3: return 'tone-3';
    case 4: return 'tone-4';
    default: return 'tone-5';
  }
}

export function getToneBadgeInfo(tone) {
  switch (tone) {
    case 1: return { label: 'Thanh 1', bg: 'bg-rose-50 text-rose-700 border-rose-200' };
    case 2: return { label: 'Thanh 2', bg: 'bg-amber-50 text-amber-700 border-amber-200' };
    case 3: return { label: 'Thanh 3', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 4: return { label: 'Thanh 4', bg: 'bg-blue-50 text-blue-700 border-blue-200' };
    default: return { label: 'Thanh nhẹ', bg: 'bg-slate-100 text-slate-600 border-slate-200' };
  }
}

/**
 * Splits a pinyin string by spaces and returns [{ text, tone, className }]
 */
export function parsePinyinTokens(pinyinStr) {
  if (!pinyinStr) return [];
  return pinyinStr.split(/\s+/).map((token) => {
    const tone = detectSyllableTone(token);
    return {
      text: token,
      tone,
      className: getToneClass(tone),
    };
  });
}

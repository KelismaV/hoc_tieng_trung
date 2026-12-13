import { parsePinyinTokens } from '../utils/pinyinColor';

export default function ColoredPinyin({ pinyin, className = 'text-lg font-medium' }) {
  const tokens = parsePinyinTokens(pinyin);
  return (
    <span className={`inline-flex flex-wrap gap-1.5 ${className}`}>
      {tokens.map((t, idx) => (
        <span key={idx} className={t.className}>
          {t.text}
        </span>
      ))}
    </span>
  );
}

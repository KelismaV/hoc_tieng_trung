import { useState } from 'react';
import { BookOpenCheck, Eye, EyeOff, BookmarkPlus, Check, X, Languages } from 'lucide-react';
import SpeakButton from './SpeakButton';
import ColoredPinyin from './ColoredPinyin';

const LEVEL_BADGE = {
  hsk1: 'bg-emerald-100 text-emerald-800',
  hsk2: 'bg-sky-100 text-sky-800',
  hsk3: 'bg-violet-100 text-violet-800',
  hsk4: 'bg-rose-100 text-rose-800',
};

export default function GradedReading({ data, speechRate, srsItems, onSaveToSrs }) {
  const [levelFilter, setLevelFilter] = useState('all');
  const [selectedPassageId, setSelectedPassageId] = useState(
    data.passages.find((p) => p.level === 'hsk3')?.id || data.passages[0]?.id
  );
  const [showPinyin, setShowPinyin] = useState(true);
  const [showTranslation, setShowTranslation] = useState(false);
  const [activeToken, setActiveToken] = useState(null); // { hanzi, pinyin, meaning, index }
  const [justSavedKey, setJustSavedKey] = useState(null);

  const filteredPassages =
    levelFilter === 'all'
      ? data.passages
      : data.passages.filter((p) => p.level === levelFilter);

  const passage =
    filteredPassages.find((p) => p.id === selectedPassageId) || filteredPassages[0];

  if (!passage) return null;

  const fullChineseText = passage.tokens.map((t) => t.hanzi).join('');

  const handleTokenClick = (token, idx) => {
    if (token.isPunctuation) return;
    setActiveToken({ ...token, index: idx });
    setJustSavedKey(null);
  };

  const handleSaveWord = () => {
    if (!activeToken) return;
    const wordId = `read-${activeToken.hanzi}`;
    const wordObj = {
      id: wordId,
      hanzi: activeToken.hanzi,
      pinyin: activeToken.pinyin,
      meaning: activeToken.meaning,
      radicals: activeToken.hanzi,
      etymology: `Từ vựng trích từ bài đọc "${passage.title}" (${passage.level.toUpperCase()}).`,
      example: {
        zh: fullChineseText.split('。')[0] + '。',
        py: '',
        vi: passage.translation,
      },
    };
    onSaveToSrs(wordObj, passage.level, passage.id, 0);
    setJustSavedKey(activeToken.hanzi);
  };

  const isAlreadyInSrs =
    activeToken &&
    Object.values(srsItems).some((item) => item.word?.hanzi === activeToken.hanzi);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-violet-600 bg-violet-50 px-2.5 py-1 rounded-full mb-2">
            <BookOpenCheck className="w-3.5 h-3.5" />
            Đọc hiểu song ngữ (HSK 1 → HSK 4)
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Luyện đọc hiểu phân cấp
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Chạm vào bất kỳ từ chữ Hán nào trong đoạn văn để tra nhanh Pinyin, nghĩa Việt và lưu vào Sổ tay SRS.
          </p>
        </div>

        {/* Level Filter */}
        <div className="flex flex-wrap gap-1.5 shrink-0">
          {[
            { id: 'all', label: 'Tất cả' },
            { id: 'hsk1', label: 'HSK 1' },
            { id: 'hsk2', label: 'HSK 2' },
            { id: 'hsk3', label: 'HSK 3' },
            { id: 'hsk4', label: 'HSK 4' },
          ].map((lv) => (
            <button
              key={lv.id}
              type="button"
              onClick={() => {
                setLevelFilter(lv.id);
                setActiveToken(null);
                const firstMatch =
                  lv.id === 'all'
                    ? data.passages[0]
                    : data.passages.find((p) => p.level === lv.id);
                if (firstMatch) setSelectedPassageId(firstMatch.id);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                levelFilter === lv.id
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {lv.label}
            </button>
          ))}
        </div>
      </div>

      {/* Passage Selector Pills */}
      <div className="flex flex-wrap gap-2">
        {filteredPassages.map((p) => {
          const active = p.id === passage.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSelectedPassageId(p.id);
                setActiveToken(null);
              }}
              className={`px-3.5 py-2 rounded-xl border text-left transition cursor-pointer flex items-center gap-2 ${
                active
                  ? 'bg-white border-violet-500 ring-2 ring-violet-500/20 shadow-sm'
                  : 'bg-white/70 border-slate-200 hover:bg-white'
              }`}
            >
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase ${LEVEL_BADGE[p.level]}`}>
                {p.level}
              </span>
              <span className="text-xs sm:text-sm font-bold text-slate-800">{p.title}</span>
            </button>
          );
        })}
      </div>

      {/* Main Reading Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm relative">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase ${LEVEL_BADGE[passage.level]}`}>
              {passage.level}
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 mt-1">{passage.title}</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPinyin((v) => !v)}
              className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition cursor-pointer ${
                showPinyin
                  ? 'bg-violet-50 border-violet-200 text-violet-700'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              {showPinyin ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              <span>{showPinyin ? 'Ẩn Pinyin' : 'Hiện Pinyin'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowTranslation((v) => !v)}
              className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition cursor-pointer ${
                showTranslation
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              <Languages className="w-4 h-4" />
              <span>{showTranslation ? 'Ẩn bản dịch' : 'Xem bản dịch'}</span>
            </button>

            <SpeakButton text={fullChineseText} rate={speechRate} label="Nghe cả đoạn" size="md" />
          </div>
        </div>

        {/* Interactive Passage Tokens */}
        <div className="flex flex-wrap items-end gap-x-2 gap-y-4 leading-relaxed py-2">
          {passage.tokens.map((tok, idx) => {
            if (tok.isPunctuation) {
              return (
                <span key={idx} className="font-hanzi text-2xl text-slate-500 -ml-1 select-none">
                  {tok.hanzi}
                </span>
              );
            }
            const isSelected = activeToken?.index === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleTokenClick(tok, idx)}
                className={`group flex flex-col items-center px-1.5 py-1 rounded-xl transition cursor-pointer ${
                  isSelected
                    ? 'bg-violet-100 ring-2 ring-violet-500'
                    : 'hover:bg-indigo-50'
                }`}
              >
                {showPinyin && (
                  <span className="text-[11px] font-semibold text-slate-500 group-hover:text-indigo-600 leading-none mb-1">
                    {tok.pinyin}
                  </span>
                )}
                <span className="font-hanzi text-2xl sm:text-[26px] font-semibold text-slate-900 leading-tight">
                  {tok.hanzi}
                </span>
              </button>
            );
          })}
        </div>

        {/* Quick Lookup Popup Panel */}
        {activeToken && (
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
            <div className="space-y-1">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="font-hanzi text-3xl font-bold">{activeToken.hanzi}</span>
                <ColoredPinyin pinyin={activeToken.pinyin} className="text-lg font-bold bg-white/10 px-2.5 py-0.5 rounded-lg" />
              </div>
              <div className="text-sm text-amber-300 font-semibold">
                Nghĩa: {activeToken.meaning}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <SpeakButton text={activeToken.hanzi} rate={speechRate} label="Nghe từ" size="sm" />
              <button
                type="button"
                onClick={handleSaveWord}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  justSavedKey === activeToken.hanzi || isAlreadyInSrs
                    ? 'bg-emerald-500 text-white'
                    : 'bg-violet-500 hover:bg-violet-600 text-white'
                }`}
              >
                {justSavedKey === activeToken.hanzi || isAlreadyInSrs ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{justSavedKey === activeToken.hanzi ? 'Đã lưu SRS!' : 'Đã có trong SRS'}</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="w-4 h-4" />
                    <span>Lưu vào SRS</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveToken(null)}
                aria-label="Đóng tra nhanh"
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Vietnamese Translation */}
        {showTranslation && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-950 leading-relaxed">
            <div className="font-bold text-xs uppercase tracking-wider text-emerald-700 mb-1">
              Bản dịch tham khảo
            </div>
            {passage.translation}
          </div>
        )}
      </div>
    </div>
  );
}

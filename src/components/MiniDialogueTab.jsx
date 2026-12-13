import { useMemo, useState } from 'react';
import { MessageSquare, Volume2, BookMarked } from 'lucide-react';
import SpeakButton from './SpeakButton';
import ColoredPinyin from './ColoredPinyin';
import GrammarTab from './GrammarTab';
import { speakChinese } from '../utils/speech';

function buildUnitDialogue(unit, grammarPoints) {
  const words = unit.words || [];
  const w0 = words[0];
  const w1 = words[1] || words[0];
  const w2 = words[2] || words[0];
  const w3 = words[3] || words[0];
  const gEx = grammarPoints?.[0]?.examples?.[0];
  const gEx2 = grammarPoints?.[1]?.examples?.[0];

  const lines = [
    {
      speaker: 'A',
      zh: `你好！今天我们一起学习“${w0?.hanzi || '汉语'}”吧。`,
      py: `Nǐ hǎo! Jīntiān wǒmen yìqǐ xuéxí "${w0?.pinyin || 'Hànyǔ'}" ba.`,
      vi: `Chào bạn! Hôm nay chúng ta cùng học từ "${w0?.hanzi || ''}" (${w0?.meaning || ''}) nhé.`,
    },
    {
      speaker: 'B',
      zh: gEx ? gEx.zh : w1?.example?.zh || `好的，我也想学“${w1?.hanzi}”。`,
      py: gEx ? gEx.py : w1?.example?.py || `Hǎo de, wǒ yě xiǎng xué "${w1?.pinyin}".`,
      vi: gEx ? gEx.vi : w1?.example?.vi || `Được thôi, tôi cũng muốn học "${w1?.hanzi}".`,
    },
    {
      speaker: 'A',
      zh: w2?.example?.zh || `这个词是“${w2?.hanzi}”，你明白吗？`,
      py: w2?.example?.py || `Zhège cí shì "${w2?.pinyin}", nǐ míngbai ma?`,
      vi: w2?.example?.vi || `Từ này là "${w2?.hanzi}" (${w2?.meaning}), bạn hiểu không?`,
    },
    {
      speaker: 'B',
      zh: gEx2 ? gEx2.zh : `明白了！“${w3?.hanzi}”的意思我也很清楚。`,
      py: gEx2 ? gEx2.py : `Míngbai le! "${w3?.pinyin}" de yìsi wǒ yě hěn qīngchu.`,
      vi: gEx2 ? gEx2.vi : `Hiểu rồi! Nghĩa của "${w3?.hanzi}" (${w3?.meaning}) tôi cũng nắm rất rõ.`,
    },
    {
      speaker: 'A',
      zh: `太棒了！我们每天都要练习“${unit.title}”。`,
      py: `Tài bàng le! Wǒmen měitiān dōu yào liànxí.`,
      vi: `Tuyệt vời! Mỗi ngày chúng ta đều phải luyện tập chủ đề "${unit.title}".`,
    },
  ];

  return lines;
}

export default function MiniDialogueTab({ unit, grammarPoints, speechRate }) {
  const dialogue = useMemo(() => buildUnitDialogue(unit, grammarPoints), [unit, grammarPoints]);
  const [showGrammar, setShowGrammar] = useState(true);

  const handlePlayAll = () => {
    const fullText = dialogue.map((d) => d.zh).join(' ');
    speakChinese(fullText, speechRate);
  };

  return (
    <div className="space-y-6">
      {/* Mini Dialogue Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full mb-1.5">
              <MessageSquare className="w-3.5 h-3.5" />
              Hội thoại mẫu theo Unit
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Ứng dụng từ vựng & ngữ pháp vào giao tiếp
            </h2>
          </div>

          <button
            type="button"
            onClick={handlePlayAll}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer shrink-0"
          >
            <Volume2 className="w-4 h-4" />
            <span>Nghe cả hội thoại</span>
          </button>
        </div>

        <div className="space-y-3.5">
          {dialogue.map((line, idx) => {
            const isA = line.speaker === 'A';
            return (
              <div
                key={idx}
                className={`flex items-start gap-3 ${isA ? '' : 'flex-row-reverse'}`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-xs shrink-0 ${
                    isA ? 'bg-indigo-600 text-white' : 'bg-emerald-600 text-white'
                  }`}
                >
                  {line.speaker}
                </div>

                <div
                  className={`flex-1 max-w-[85%] p-3.5 rounded-2xl border space-y-1.5 ${
                    isA
                      ? 'bg-slate-50 border-slate-200 rounded-tl-sm'
                      : 'bg-emerald-50/60 border-emerald-200 rounded-tr-sm'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-hanzi text-lg font-bold text-slate-900">{line.zh}</div>
                    <SpeakButton text={line.zh} rate={speechRate} size="sm" className="shrink-0" />
                  </div>
                  <ColoredPinyin pinyin={line.py} className="text-xs font-semibold" />
                  <div className="text-xs text-slate-600">{line.vi}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Connected Grammar Points */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setShowGrammar((v) => !v)}
          className="flex items-center gap-2 text-sm font-extrabold text-slate-800 hover:text-indigo-600 cursor-pointer"
        >
          <BookMarked className="w-4 h-4 text-indigo-600" />
          <span>{showGrammar ? 'Ẩn Ngữ pháp trọng tâm của Unit' : 'Xem Ngữ pháp trọng tâm của Unit'}</span>
        </button>

        {showGrammar && <GrammarTab grammarPoints={grammarPoints} speechRate={speechRate} />}
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import { PenTool, RotateCcw, Eye, CheckCircle2 } from 'lucide-react';
import SpeakButton from './SpeakButton';
import ColoredPinyin from './ColoredPinyin';

export default function WritingPracticeTab({ words, speechRate }) {
  const [selectedWordIdx, setSelectedWordIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [mode, setMode] = useState('animate'); // animate | quiz
  const [statusMsg, setStatusMsg] = useState('Nhấn "Xem nét mẫu" hoặc "Tập tô nét" để bắt đầu.');
  const [completedChars, setCompletedChars] = useState({});

  const containerRef = useRef(null);
  const writerRef = useRef(null);

  const word = words[selectedWordIdx];
  // Extract only Chinese characters
  const chars = Array.from(word.hanzi).filter((c) => /[\u4e00-\u9fff]/.test(c));
  const activeChar = chars[charIdx] || chars[0] || '你';

  useEffect(() => {
    setCharIdx(0);
  }, [selectedWordIdx]);

  useEffect(() => {
    if (!containerRef.current || !activeChar) return;
    containerRef.current.innerHTML = '';

    let cancelled = false;
    try {
      const writer = HanziWriter.create(containerRef.current, activeChar, {
        width: 240,
        height: 240,
        padding: 16,
        showOutline: true,
        strokeAnimationSpeed: 1,
        delayBetweenStrokes: 200,
        strokeColor: '#0f172a',
        radicalColor: '#e11d48',
        outlineColor: '#cbd5e1',
        drawingColor: '#4f46e5',
        drawingWidth: 16,
        showHintAfterMisses: 2,
        highlightOnComplete: true,
        charDataLoader: (char, onLoad, onError) => {
          fetch(`/hanzi-data/${encodeURIComponent(char)}.json`)
            .then((res) => {
              if (!res.ok) throw new Error(`Missing stroke data for ${char}`);
              return res.json();
            })
            .then(onLoad)
            .catch(onError);
        },
        onLoadCharDataError: () => {
          if (!cancelled) {
            setStatusMsg(`Chưa có dữ liệu nét chữ cục bộ cho "${activeChar}".`);
          }
        },
      });
      writerRef.current = writer;

      if (mode === 'quiz') {
        setStatusMsg(`Hãy tô theo các nét của chữ "${activeChar}" theo đúng thứ tự!`);
        writer.quiz({
          onMistake: (strokeData) => {
            setStatusMsg(
              `Nét số ${strokeData.strokeNum + 1} chưa đúng hướng. Thử lại nhé!`
            );
          },
          onCorrectStroke: (strokeData) => {
            setStatusMsg(
              `Tuyệt! Còn ${strokeData.strokesRemaining} nét nữa.`
            );
          },
          onComplete: (summaryData) => {
            setStatusMsg(
              `Hoàn thành chữ "${activeChar}"! (Sai ${summaryData.totalMistakes} nét)`
            );
            setCompletedChars((prev) => ({ ...prev, [activeChar]: true }));
          },
        });
      } else {
        setStatusMsg(`Chữ "${activeChar}" — Nhấn "Xem nét mẫu" để xem thứ tự viết.`);
        writer.animateCharacter();
      }
    } catch {
      setStatusMsg('Lỗi khởi tạo bảng viết nét.');
    }

    return () => {
      cancelled = true;
      writerRef.current = null;
    };
  }, [activeChar, mode]);

  const handleAnimate = () => {
    setMode('animate');
    if (writerRef.current) {
      writerRef.current.cancelQuiz();
      writerRef.current.animateCharacter();
      setStatusMsg(`Đang minh họa thứ tự nét chữ "${activeChar}"...`);
    }
  };

  const handleStartQuiz = () => {
    setMode('quiz');
  };

  const handleReset = () => {
    if (mode === 'quiz') {
      setMode('animate');
      setTimeout(() => setMode('quiz'), 20);
    } else {
      handleAnimate();
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Word & Character Selector */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="text-sm font-bold text-slate-900">Chọn từ để luyện viết nét</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2 max-h-[380px] overflow-y-auto pr-1">
          {words.map((w, idx) => {
            const active = idx === selectedWordIdx;
            const allDone = Array.from(w.hanzi).every((c) => completedChars[c]);
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => setSelectedWordIdx(idx)}
                className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-indigo-50 border-indigo-500 text-indigo-900'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
                }`}
              >
                <div>
                  <div className="font-hanzi text-lg font-bold leading-tight">{w.hanzi}</div>
                  <div className="text-[11px] text-slate-500 truncate max-w-[100px]">{w.meaning}</div>
                </div>
                {allDone && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Hanzi Writer Canvas */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col items-center space-y-5">
        {/* Word Header */}
        <div className="w-full flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-hanzi text-2xl font-bold text-slate-900">{word.hanzi}</span>
              <ColoredPinyin pinyin={word.pinyin} className="text-base font-bold" />
            </div>
            <div className="text-sm text-slate-600">{word.meaning}</div>
          </div>
          <SpeakButton text={word.hanzi} rate={speechRate} label="Nghe" size="sm" />
        </div>

        {/* Multi-character selector */}
        {chars.length > 1 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">Chọn chữ:</span>
            {chars.map((c, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCharIdx(idx)}
                className={`w-10 h-10 rounded-xl font-hanzi text-xl font-bold border transition cursor-pointer ${
                  idx === charIdx
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        {/* Tianzige Grid + HanziWriter Target */}
        <div className="relative w-[240px] h-[240px] rounded-2xl border-2 border-slate-300 bg-slate-50 overflow-hidden shadow-inner">
          {/* 田字格 dashed guide lines */}
          <svg
            viewBox="0 0 240 240"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            <line x1="120" y1="0" x2="120" y2="240" stroke="#cbd5e1" strokeDasharray="4 4" />
            <line x1="0" y1="120" x2="240" y2="120" stroke="#cbd5e1" strokeDasharray="4 4" />
            <line x1="0" y1="0" x2="240" y2="240" stroke="#e2e8f0" strokeDasharray="4 4" />
            <line x1="240" y1="0" x2="0" y2="240" stroke="#e2e8f0" strokeDasharray="4 4" />
          </svg>
          <div ref={containerRef} className="relative z-10 w-full h-full touch-none" />
        </div>

        {/* Status Message */}
        <div className="text-xs sm:text-sm font-medium text-center text-slate-700 bg-slate-100 px-4 py-2 rounded-xl w-full">
          {statusMsg}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 w-full">
          <button
            type="button"
            onClick={handleAnimate}
            className={`px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-1.5 transition cursor-pointer ${
              mode === 'animate'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Eye className="w-4 h-4" />
            Xem nét mẫu
          </button>
          <button
            type="button"
            onClick={handleStartQuiz}
            className={`px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-1.5 transition cursor-pointer ${
              mode === 'quiz'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200'
            }`}
          >
            <PenTool className="w-4 h-4" />
            Tập tô nét
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Làm lại
          </button>
        </div>
      </div>
    </div>
  );
}

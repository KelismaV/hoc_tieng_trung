import { useState } from 'react';
import { BrainCircuit, CheckCircle2, AlertTriangle, RotateCw, Sparkles } from 'lucide-react';
import SpeakButton from './SpeakButton';
import ColoredPinyin from './ColoredPinyin';
import { getDueSrsItems } from '../utils/storage';

export default function SrsReviewCenter({ srsItems, speechRate, onRateItem, onGoToPath }) {
  const dueItems = getDueSrsItems(srsItems);
  const allItems = Object.values(srsItems);
  const mistakeItems = allItems.filter((item) => item.mistakes > 0);

  const [reviewing, setReviewing] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [sessionDone, setSessionDone] = useState(0);

  const currentItem = dueItems[0];

  const handleRate = (quality) => {
    if (!currentItem) return;
    onRateItem(currentItem.word, currentItem.level, currentItem.unitId, quality);
    setRevealed(false);
    setSessionDone((c) => c + 1);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      {/* Header Stats */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full mb-2">
            <BrainCircuit className="w-3.5 h-3.5" />
            Spaced Repetition (SM-2)
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Sổ tay ôn tập thông minh
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tự động gom các từ đến hạn ôn tập và các từ hay làm sai để ghi nhớ dài hạn.
          </p>
        </div>

        <div className="flex gap-3 shrink-0">
          <div className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-100 text-center">
            <div className="text-xl font-extrabold text-rose-600">{dueItems.length}</div>
            <div className="text-[11px] font-semibold text-rose-700">Cần ôn ngay</div>
          </div>
          <div className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
            <div className="text-xl font-extrabold text-slate-900">{allItems.length}</div>
            <div className="text-[11px] font-semibold text-slate-500">Tổng từ đã lưu</div>
          </div>
        </div>
      </div>

      {/* Review Session */}
      {dueItems.length > 0 ? (
        !reviewing ? (
          <div className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
            <div>
              <h2 className="text-lg font-bold">
                Bạn có {dueItems.length} từ cần ôn tập hôm nay
              </h2>
              <p className="text-sm text-indigo-100 mt-1">
                {mistakeItems.length > 0
                  ? `Trong đó có ${mistakeItems.length} từ bạn từng làm sai trong bài kiểm tra.`
                  : 'Ôn tập đều đặn mỗi ngày giúp giữ chuỗi Streak và tăng trí nhớ dài hạn.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setReviewing(true);
                setRevealed(false);
              }}
              className="px-5 py-3 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 font-extrabold text-sm shadow-sm shrink-0 cursor-pointer"
            >
              Bắt đầu ôn tập ngay
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border-2 border-indigo-200 p-6 sm:p-8 space-y-6 shadow-sm">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Còn lại: {dueItems.length} từ • Đã ôn phiên này: {sessionDone}</span>
              {currentItem.mistakes > 0 && (
                <span className="inline-flex items-center gap-1 text-rose-600 font-bold bg-rose-50 px-2 py-0.5 rounded-full">
                  <AlertTriangle className="w-3.5 h-3.5" /> Hay sai ({currentItem.mistakes} lần)
                </span>
              )}
            </div>

            <div className="text-center py-4 space-y-3">
              <div className="font-hanzi text-6xl font-bold text-slate-900">
                {currentItem.word.hanzi}
              </div>
              <div className="flex justify-center">
                <SpeakButton text={currentItem.word.hanzi} rate={speechRate} label="Nghe phát âm" />
              </div>
            </div>

            {!revealed ? (
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCw className="w-4 h-4" />
                Hiện đáp án & nghĩa tiếng Việt
              </button>
            ) : (
              <div className="space-y-5 pt-4 border-t border-slate-100">
                <div className="text-center space-y-1.5">
                  <ColoredPinyin pinyin={currentItem.word.pinyin} className="text-xl font-bold justify-center" />
                  <div className="text-xl font-extrabold text-indigo-700">{currentItem.word.meaning}</div>
                  <div className="text-xs text-slate-500">
                    Bộ thủ: {currentItem.word.radicals} • {currentItem.word.etymology}
                  </div>
                  {currentItem.word.example && (
                    <div className="mt-2 inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                      <span className="font-hanzi font-semibold">{currentItem.word.example.zh}</span>
                      <span>— {currentItem.word.example.vi}</span>
                    </div>
                  )}
                </div>

                {/* SM-2 Rating Buttons */}
                <div className="grid grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => handleRate(0)}
                    className="py-2.5 px-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
                  >
                    Quên
                    <div className="text-[10px] font-normal opacity-75">10 phút</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRate(1)}
                    className="py-2.5 px-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold cursor-pointer"
                  >
                    Khó
                    <div className="text-[10px] font-normal opacity-75">~1-2 ngày</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRate(2)}
                    className="py-2.5 px-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold cursor-pointer"
                  >
                    Tốt
                    <div className="text-[10px] font-normal opacity-75">Định kỳ</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRate(3)}
                    className="py-2.5 px-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-bold cursor-pointer"
                  >
                    Dễ
                    <div className="text-[10px] font-normal opacity-75">Giãn dài</div>
                  </button>
                </div>
              </div>
            )}
          </div>
        )
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            {allItems.length > 0 ? <CheckCircle2 className="w-6 h-6" /> : <Sparkles className="w-6 h-6" />}
          </div>
          <h2 className="font-bold text-slate-900 text-lg">
            {allItems.length > 0
              ? 'Bạn đã hoàn thành hết từ cần ôn hôm nay!'
              : 'Sổ tay SRS đang trống'}
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {allItems.length > 0
              ? 'Hệ thống sẽ tự động nhắc lại các từ này khi đến hạn ôn tập tiếp theo.'
              : 'Hãy học một Unit trong lộ trình và đánh dấu từ vựng hoặc làm bài kiểm tra để thêm từ vào Sổ tay SRS.'}
          </p>
          <button
            type="button"
            onClick={onGoToPath}
            className="mt-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold cursor-pointer"
          >
            Quay lại Lộ trình học
          </button>
        </div>
      )}

      {/* Bank of Saved Words */}
      {allItems.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h3 className="font-bold text-slate-900 text-sm">
            Kho từ vựng trong Sổ tay ({allItems.length} từ)
          </h3>
          <div className="divide-y divide-slate-100 max-h-[320px] overflow-y-auto">
            {allItems.map((item) => (
              <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="font-hanzi text-lg font-bold text-slate-900">{item.word.hanzi}</span>
                  <ColoredPinyin pinyin={item.word.pinyin} className="text-xs font-semibold" />
                  <span className="text-xs text-slate-600">— {item.word.meaning}</span>
                  {item.mistakes > 0 && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-600">
                      Sai {item.mistakes}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] text-slate-400">
                    Chu kỳ: {item.interval} ngày
                  </span>
                  <SpeakButton text={item.word.hanzi} rate={speechRate} size="sm" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

import { useRef, useState } from 'react';
import { X, Download, Upload, CheckCircle2, AlertCircle, Trash2, Unlock, Lock } from 'lucide-react';

export default function SettingsModal({
  isOpen,
  onClose,
  appState,
  onImportState,
  onResetState,
  onToggleSpeechRate,
  onToggleTestUnlock,
}) {
  const fileInputRef = useRef(null);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text }
  const [confirmReset, setConfirmReset] = useState(false);

  if (!isOpen) return null;

  const handleExport = () => {
    try {
      const payload = {
        app: 'han-ngu-lo-trinh',
        version: 1,
        exportedAt: new Date().toISOString(),
        data: appState,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `han-ngu-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setFeedback({ type: 'success', text: 'Đã xuất file sao lưu JSON thành công!' });
    } catch {
      setFeedback({ type: 'error', text: 'Không thể xuất file sao lưu.' });
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const imported = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;

      if (
        typeof imported.xp !== 'number' ||
        !Array.isArray(imported.unlockedUnits) ||
        typeof imported.srsItems !== 'object'
      ) {
        throw new Error('Invalid backup format');
      }

      onImportState({
        xp: imported.xp ?? 0,
        streak: imported.streak ?? 1,
        lastStudyDate: imported.lastStudyDate ?? new Date().toISOString().slice(0, 10),
        unlockedUnits: imported.unlockedUnits ?? ['pinyin-u1', 'hsk1-u1'],
        completedUnits: Array.isArray(imported.completedUnits) ? imported.completedUnits : [],
        unitScores: imported.unitScores ?? {},
        srsItems: imported.srsItems ?? {},
        speechRate: imported.speechRate === 0.7 ? 0.7 : 1.0,
        testUnlockAll: Boolean(imported.testUnlockAll),
      });
      setFeedback({
        type: 'success',
        text: `Đã khôi phục dữ liệu thành công (${imported.xp} XP, ${Object.keys(imported.srsItems).length} từ SRS)!`,
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'File JSON không hợp lệ hoặc không đúng định dạng sao lưu.',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const srsCount = Object.keys(appState.srsItems || {}).length;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl border border-slate-200 w-full max-w-md p-5 sm:p-6 space-y-5 shadow-xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Cài đặt & Sao lưu</h2>
            <p className="text-xs text-slate-500">Quản lý tiến độ học, âm thanh và dữ liệu SRS</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cài đặt"
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Preferences */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Tùy chọn học tập</div>
          <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200">
            <div>
              <div className="text-sm font-bold text-slate-800">Tốc độ đọc tiếng Trung</div>
              <div className="text-xs text-slate-500">Áp dụng cho từ vựng, ví dụ & bài đọc</div>
            </div>
            <button
              type="button"
              onClick={onToggleSpeechRate}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
            >
              {appState.speechRate === 0.7 ? '0.7x (Chậm)' : '1.0x (Chuẩn)'}
            </button>
          </div>

          <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200">
            <div>
              <div className="text-sm font-bold text-slate-800">Chế độ mở khóa Test</div>
              <div className="text-xs text-slate-500">Mở nhanh tất cả 66 Units HSK 1–4</div>
            </div>
            <button
              type="button"
              onClick={onToggleTestUnlock}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer border ${
                appState.testUnlockAll
                  ? 'bg-amber-100 border-amber-300 text-amber-800'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              {appState.testUnlockAll ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              <span>{appState.testUnlockAll ? 'Đang bật' : 'Đang tắt'}</span>
            </button>
          </div>
        </div>

        {/* Backup Export / Import */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Sao lưu & Khôi phục (JSON)
            </div>
            <span className="text-[11px] text-slate-500 font-medium">
              {appState.xp} XP • {srsCount} từ SRS
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="py-3 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export JSON</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="py-3 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Import JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold flex items-start gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}
        </div>

        {/* Reset Progress */}
        <div className="pt-2 border-t border-slate-100">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full py-2.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Xóa toàn bộ tiến độ học</span>
            </button>
          ) : (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-rose-800">Chắc chắn xóa hết?</span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1 rounded-lg bg-white text-slate-600 text-xs font-semibold border border-slate-200 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetState();
                    setConfirmReset(false);
                    setFeedback({ type: 'success', text: 'Đã đặt lại tiến độ học về ban đầu.' });
                  }}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                >
                  Xóa ngay
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

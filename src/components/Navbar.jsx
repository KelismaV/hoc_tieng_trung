import {
  Flame,
  Sparkles,
  BrainCircuit,
  Map,
  Unlock,
  Lock,
  BookOpenCheck,
  ClipboardCheck,
  Settings,
} from 'lucide-react';

export default function Navbar({
  activeTab,
  onSelectTab,
  xp,
  streak,
  dueCount,
  speechRate,
  onToggleSpeechRate,
  testUnlockAll,
  onToggleTestUnlock,
  onOpenSettings,
}) {
  const navItems = [
    { id: 'path', label: 'Lộ trình', mobileLabel: 'Lộ trình', icon: Map },
    { id: 'reading', label: 'Đọc hiểu', mobileLabel: 'Đọc hiểu', icon: BookOpenCheck },
    { id: 'mock', label: 'Thi thử HSK', mobileLabel: 'Thi thử', icon: ClipboardCheck },
    { id: 'srs', label: 'Ôn tập SRS', mobileLabel: 'Ôn tập', icon: BrainCircuit, badge: dueCount },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 h-14 sm:h-16 flex items-center justify-between gap-2">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onSelectTab('path')}
            className="flex items-center gap-2 text-left cursor-pointer shrink-0"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 text-white flex items-center justify-center font-hanzi font-bold text-base sm:text-lg shadow-sm">
              汉
            </div>
            <div className="hidden sm:block">
              <div className="font-bold text-slate-900 leading-tight text-sm">Hán Ngữ Lộ Trình</div>
              <div className="text-[11px] text-slate-500">Pinyin → HSK 4</div>
            </div>
          </button>

          {/* Desktop Navigation (md+) */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-100 p-1 rounded-xl shrink-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap transition cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.5 text-[11px] rounded-full bg-rose-500 text-white font-bold leading-none">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Stats & Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Speed toggle */}
            <button
              type="button"
              onClick={onToggleSpeechRate}
              title="Chuyển tốc độ đọc tiếng Trung"
              className="px-2 sm:px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 whitespace-nowrap transition cursor-pointer"
            >
              🔊 {speechRate === 0.7 ? '0.7x' : '1.0x'}
            </button>

            {/* Test Unlock Toggle (lg+) */}
            <button
              type="button"
              onClick={onToggleTestUnlock}
              title={
                testUnlockAll
                  ? 'Đang bật chế độ Test (Mở khóa mọi Unit)'
                  : 'Bật chế độ Test để mở khóa nhanh mọi Unit HSK 1-4'
              }
              className={`hidden lg:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition cursor-pointer ${
                testUnlockAll
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-white border-slate-200 text-slate-500 hover:text-slate-700'
              }`}
            >
              {testUnlockAll ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              <span>{testUnlockAll ? 'Mở khóa Test' : 'Theo lộ trình'}</span>
            </button>

            {/* Streak */}
            <div className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl bg-orange-50 text-orange-600 font-bold text-xs whitespace-nowrap border border-orange-100">
              <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-orange-500 text-orange-500" />
              <span>{streak}</span>
            </div>

            {/* XP */}
            <div className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl bg-amber-50 text-amber-700 font-bold text-xs whitespace-nowrap border border-amber-100">
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500" />
              <span>{xp}</span>
            </div>

            {/* Settings / Backup */}
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Cài đặt & Sao lưu"
              title="Cài đặt & Sao lưu JSON"
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation (< md) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200 px-2 py-1.5 flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1 px-2.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                active ? 'text-indigo-600 bg-indigo-50/70' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.mobileLabel}</span>
              {item.badge > 0 && (
                <span className="absolute -top-0.5 right-0.5 px-1.5 py-0.2 text-[10px] rounded-full bg-rose-500 text-white font-bold leading-tight">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </>
  );
}

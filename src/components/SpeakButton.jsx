import { Volume2 } from 'lucide-react';
import { speakChinese } from '../utils/speech';

export default function SpeakButton({ text, rate = 1.0, label, size = 'md', className = '' }) {
  const handleSpeak = (e) => {
    e.stopPropagation();
    speakChinese(text, rate);
  };

  const sizeClasses =
    size === 'sm'
      ? 'px-2.5 py-1.5 text-xs gap-1.5'
      : size === 'lg'
        ? 'px-4 py-2.5 text-sm gap-2'
        : 'px-3 py-2 text-sm gap-1.5';

  return (
    <button
      type="button"
      onClick={handleSpeak}
      title={`Nghe phát âm (${rate}x)`}
      className={`inline-flex items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 active:scale-95 transition font-medium border border-indigo-100 cursor-pointer ${sizeClasses} ${className}`}
    >
      <Volume2 className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
      {label && <span>{label}</span>}
    </button>
  );
}

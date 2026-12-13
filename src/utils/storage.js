const STORAGE_KEY = 'mandarin_path_progress_v1';

const DAY_MS = 24 * 60 * 60 * 1000;

function getTodayStr() {
  return new Date().toISOString().slice(0, 10);
}

export function getInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        xp: parsed.xp ?? 0,
        streak: parsed.streak ?? 1,
        lastStudyDate: parsed.lastStudyDate ?? getTodayStr(),
        unlockedUnits: parsed.unlockedUnits ?? ['pinyin-u1', 'hsk1-u1'],
        completedUnits: parsed.completedUnits ?? [],
        completedCheckpoints: parsed.completedCheckpoints ?? [],
        unitScores: parsed.unitScores ?? {},
        srsItems: parsed.srsItems ?? {},
        speechRate: parsed.speechRate ?? 1.0,
        testUnlockAll: parsed.testUnlockAll ?? false,
      };
    }
  } catch {
    // ignore corrupted storage
  }
  return {
    xp: 0,
    streak: 1,
    lastStudyDate: getTodayStr(),
    unlockedUnits: ['pinyin-u1', 'hsk1-u1'],
    completedUnits: [],
    completedCheckpoints: [],
    unitScores: {},
    srsItems: {},
    speechRate: 1.0,
    testUnlockAll: false,
  };
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function awardXpAndStreak(state, xpGain) {
  const today = getTodayStr();
  let nextStreak = state.streak;

  if (state.lastStudyDate !== today) {
    const prevDate = new Date(state.lastStudyDate);
    const currDate = new Date(today);
    const diffDays = Math.round((currDate - prevDate) / DAY_MS);
    if (diffDays === 1) {
      nextStreak = state.streak + 1;
    } else if (diffDays > 1) {
      nextStreak = 1;
    }
  }

  return {
    ...state,
    xp: state.xp + xpGain,
    streak: nextStreak,
    lastStudyDate: today,
  };
}

/**
 * SM-2 inspired Spaced Repetition update
 * quality: 0 (Quên), 1 (Khó), 2 (Tốt), 3 (Dễ)
 */
export function updateSrsItem(state, word, level, unitId, quality) {
  const existing = state.srsItems[word.id] || {
    id: word.id,
    word,
    level,
    unitId,
    interval: 0,
    repetitions: 0,
    easeFactor: 2.5,
    mistakes: 0,
    nextReview: Date.now(),
    lastReviewed: null,
  };

  let { interval, repetitions, easeFactor, mistakes } = existing;

  if (quality === 0) {
    // Forgot -> reset repetitions, record mistake, review again in 10 minutes
    repetitions = 0;
    interval = 0;
    mistakes += 1;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
  } else {
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = quality === 1 ? 2 : 4;
    } else {
      const mult = quality === 1 ? 0.8 : quality === 3 ? 1.3 : 1.0;
      interval = Math.max(1, Math.round(interval * easeFactor * mult));
    }
    repetitions += 1;

    if (quality === 1) {
      easeFactor = Math.max(1.3, easeFactor - 0.1);
    } else if (quality === 3) {
      easeFactor = Math.min(3.0, easeFactor + 0.15);
    }
  }

  const nextReview =
    quality === 0
      ? Date.now() + 10 * 60 * 1000
      : Date.now() + interval * DAY_MS;

  return {
    ...state,
    srsItems: {
      ...state.srsItems,
      [word.id]: {
        ...existing,
        word,
        level,
        unitId,
        interval,
        repetitions,
        easeFactor,
        mistakes,
        nextReview,
        lastReviewed: Date.now(),
      },
    },
  };
}

/**
 * Record a quiz mistake so the word surfaces in SRS Review Center
 */
export function recordWordMistake(state, word, level, unitId) {
  if (!word || !word.id) return state;
  const existing = state.srsItems[word.id] || {
    id: word.id,
    word,
    level,
    unitId,
    interval: 0,
    repetitions: 0,
    easeFactor: 2.5,
    mistakes: 0,
    nextReview: Date.now(),
    lastReviewed: null,
  };

  return {
    ...state,
    srsItems: {
      ...state.srsItems,
      [word.id]: {
        ...existing,
        word,
        level,
        unitId,
        repetitions: 0,
        interval: 0,
        mistakes: existing.mistakes + 1,
        nextReview: Date.now(), // due immediately
      },
    },
  };
}

/**
 * Enroll all words of a completed unit into SRS if not yet tracked
 */
export function enrollUnitWordsInSrs(state, words, level, unitId) {
  const nextSrs = { ...state.srsItems };
  const now = Date.now();
  for (const w of words) {
    if (!nextSrs[w.id]) {
      nextSrs[w.id] = {
        id: w.id,
        word: w,
        level,
        unitId,
        interval: 1,
        repetitions: 1,
        easeFactor: 2.5,
        mistakes: 0,
        nextReview: now + DAY_MS,
        lastReviewed: now,
      };
    }
  }
  return { ...state, srsItems: nextSrs };
}

export function getDueSrsItems(srsItems) {
  const now = Date.now();
  return Object.values(srsItems)
    .filter((item) => item.nextReview <= now || item.mistakes > 0)
    .sort((a, b) => {
      // Prioritize items with mistakes and overdue items
      if (b.mistakes !== a.mistakes) return b.mistakes - a.mistakes;
      return a.nextReview - b.nextReview;
    });
}

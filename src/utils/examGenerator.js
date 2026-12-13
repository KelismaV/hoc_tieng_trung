import { loadLevelData, loadGrammarData, loadReadingData } from './dataLoader';

const EXAM_HISTORY_KEY = 'mandarin_exam_history_v1';

export function getExamHistory() {
  try {
    const raw = localStorage.getItem(EXAM_HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        seenWordIds: Array.isArray(parsed.seenWordIds) ? parsed.seenWordIds : [],
        wrongWordIds: Array.isArray(parsed.wrongWordIds) ? parsed.wrongWordIds : [],
      };
    }
  } catch {
    // ignore
  }
  return { seenWordIds: [], wrongWordIds: [] };
}

export function updateExamHistory(correctWordIds, wrongWordIds) {
  const prev = getExamHistory();
  const seenSet = new Set([...prev.seenWordIds, ...correctWordIds, ...wrongWordIds]);
  // Remove newly mastered words from wrongWordIds, add newly missed ones
  const wrongSet = new Set(prev.wrongWordIds.filter((id) => !correctWordIds.includes(id)));
  wrongWordIds.forEach((id) => wrongSet.add(id));

  const next = {
    seenWordIds: Array.from(seenSet).slice(-1500),
    wrongWordIds: Array.from(wrongSet),
  };
  try {
    localStorage.setItem(EXAM_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const STANDARD_CONFIG = {
  hsk1: { durationMinutes: 40, totalQuestions: 50, hasWriting: false },
  hsk2: { durationMinutes: 45, totalQuestions: 60, hasWriting: false },
  hsk3: { durationMinutes: 55, totalQuestions: 70, hasWriting: true },
  hsk4: { durationMinutes: 60, totalQuestions: 80, hasWriting: true },
};

export const EXAM_MODES = {
  quick: { id: 'quick', label: 'Thi nhanh', durationMinutes: 15, totalQuestions: 25 },
  standard: { id: 'standard', label: 'Thi chuẩn như đề thật' },
};

function prioritizeWords(words, history) {
  const wrongSet = new Set(history.wrongWordIds);
  const seenSet = new Set(history.seenWordIds);

  const wrong = shuffle(words.filter((w) => wrongSet.has(w.id)));
  const unseen = shuffle(words.filter((w) => !wrongSet.has(w.id) && !seenSet.has(w.id)));
  const seen = shuffle(words.filter((w) => !wrongSet.has(w.id) && seenSet.has(w.id)));

  return [...wrong, ...unseen, ...seen];
}

function segmentSentenceForOrdering(sentence) {
  // Clean punctuation at end, keep characters/chunks of 1-2 chars
  const clean = sentence.replace(/[“”"']/g, '').trim();
  const punct = /[。！？]$/.test(clean) ? clean.slice(-1) : '。';
  const body = clean.replace(/[。！？]$/, '');
  const chars = Array.from(body);
  const chunks = [];
  for (let i = 0; i < chars.length; ) {
    const step = i + 2 <= chars.length && Math.random() > 0.45 ? 2 : 1;
    chunks.push(chars.slice(i, i + step).join(''));
    i += step;
  }
  if (chunks.length < 3) {
    return [...chars, punct];
  }
  return [...chunks, punct];
}

/**
 * Generates a fresh randomized HSK exam pulling from hsk1..hsk4, grammar.json, and reading.json
 */
export async function generateDynamicExam(level, mode = 'quick') {
  const levelNum = Number(level.replace('hsk', '')) || 1;
  const levelsToLoad = ['hsk1', 'hsk2', 'hsk3', 'hsk4'].slice(0, levelNum);

  const [loadedLevels, grammarMap, readingData] = await Promise.all([
    Promise.all(levelsToLoad.map((lv) => loadLevelData(lv))),
    loadGrammarData(),
    loadReadingData(),
  ]);

  const targetLevelData = loadedLevels[loadedLevels.length - 1];
  const targetWords = targetLevelData.units.flatMap((u) =>
    u.words.map((w) => ({ ...w, _level: targetLevelData.level, _unitId: u.id }))
  );
  const lowerWords = loadedLevels.slice(0, -1).flatMap((ld) =>
    ld.units.flatMap((u) => u.words.map((w) => ({ ...w, _level: ld.level, _unitId: u.id })))
  );
  const allWords = [...targetWords, ...lowerWords];

  const allSentenceExercises = loadedLevels.flatMap((ld) =>
    ld.units.flatMap((u) => u.sentenceExercises || [])
  );
  const levelGrammar = Object.values(grammarMap).filter((g) => levelsToLoad.includes(g.level));
  const levelPassages = (readingData.passages || []).filter((p) =>
    levelsToLoad.includes(p.level)
  );

  const history = getExamHistory();
  const prioritizedTarget = prioritizeWords(targetWords, history);
  const prioritizedLower = prioritizeWords(lowerWords, history);

  // Mix ~75% target level + ~25% lower levels (if level > 1)
  const mixedPool = [];
  let ti = 0;
  let li = 0;
  while (ti < prioritizedTarget.length || li < prioritizedLower.length) {
    for (let k = 0; k < 3 && ti < prioritizedTarget.length; k++) {
      mixedPool.push(prioritizedTarget[ti++]);
    }
    if (li < prioritizedLower.length) {
      mixedPool.push(prioritizedLower[li++]);
    }
  }

  const stdCfg = STANDARD_CONFIG[level] || STANDARD_CONFIG.hsk1;
  const totalQ = mode === 'quick' ? 25 : stdCfg.totalQuestions;
  const durationMinutes = mode === 'quick' ? 15 : stdCfg.durationMinutes;
  const hasWriting = stdCfg.hasWriting;

  // Section distribution
  const listeningCount = hasWriting ? Math.round(totalQ * 0.36) : Math.round(totalQ * 0.48);
  const writingCount = hasWriting ? Math.round(totalQ * 0.24) : 0;
  const readingCount = totalQ - listeningCount - writingCount;

  const questions = [];
  let wordCursor = 0;
  const pickWord = () => {
    const w = mixedPool[wordCursor % mixedPool.length];
    wordCursor++;
    return w;
  };
  const pickDistractors = (target, count = 3) =>
    shuffle(allWords.filter((w) => w.id !== target.id && w.meaning !== target.meaning)).slice(
      0,
      count
    );

  // --- PHẦN 1: NGHE HIỂU (Listening, max 2 plays) ---
  for (let i = 0; i < listeningCount; i++) {
    const target = pickWord();
    const distractors = pickDistractors(target, 3);
    const subType = i % 2; // 0: listen sentence/word -> pick meaning; 1: listen -> pick Hanzi
    const speechText =
      subType === 0 && target.example?.zh ? target.example.zh : target.hanzi;

    questions.push({
      id: `q-listen-${i}-${target.id}`,
      section: 'Phần 1: Nghe hiểu',
      type: 'mcq',
      maxPlays: 2,
      speechText,
      wordRef: target,
      prompt:
        subType === 0 && target.example?.zh
          ? 'Nghe câu và chọn nghĩa tiếng Việt đúng nhất:'
          : 'Nghe phát âm và chọn chữ Hán tương ứng:',
      options: shuffle([target, ...distractors]).map((w) => ({
        value: w.id,
        label:
          subType === 0 && target.example?.zh
            ? w.id === target.id
              ? target.example.vi
              : w.example?.vi || w.meaning
            : `${w.hanzi} (${w.pinyin})`,
      })),
      answer: target.id,
      explanation: `Âm đọc: "${speechText}" — ${target.hanzi} (${target.pinyin}): ${target.meaning}.`,
    });
  }

  // --- PHẦN 2: ĐỌC HIỂU (Reading: Fill blank, Passage comprehension, Grammar/Synonym) ---
  for (let i = 0; i < readingCount; i++) {
    if (i % 4 === 1 && levelPassages.length > 0) {
      // Short passage reading comprehension
      const passage = levelPassages[i % levelPassages.length];
      const fullZh = passage.tokens.map((t) => t.hanzi).join('');
      const otherPassages = levelPassages.filter((p) => p.id !== passage.id);
      const fakeTranslations = shuffle([
        ...otherPassages.map((p) => p.translation),
        'Bài đọc nói về cách nấu món ăn truyền thống Trung Hoa vào dịp Tết.',
        'Tác giả khuyên mọi người không nên đi du lịch bằng tàu điện ngầm.',
      ]).slice(0, 3);

      questions.push({
        id: `q-read-pass-${i}`,
        section: 'Phần 2: Đọc hiểu',
        type: 'mcq',
        passageText: fullZh,
        prompt: `Đọc đoạn văn sau và chọn nội dung tóm tắt ĐÚNG nhất:`,
        options: shuffle([
          { value: 'correct', label: passage.translation },
          ...fakeTranslations.map((t, idx) => ({ value: `fake-${idx}`, label: t })),
        ]),
        answer: 'correct',
        explanation: `Nội dung đoạn "${passage.title}": ${passage.translation}`,
      });
    } else if (i % 4 === 2 && levelGrammar.length > 0) {
      // Grammar structure / synonym question
      const gp = levelGrammar[i % levelGrammar.length];
      const ex = gp.examples?.[0];
      const target = pickWord();
      const distractors = pickDistractors(target, 3);
      if (ex && ex.parts && ex.parts.length >= 2) {
        questions.push({
          id: `q-read-gram-${i}-${gp.id}`,
          section: 'Phần 2: Đọc hiểu',
          type: 'mcq',
          wordRef: target,
          prompt: `Theo cấu trúc ngữ pháp "${gp.title}" (${gp.formula}), câu nào sau đây diễn đạt đúng "${ex.vi}"?`,
          options: shuffle([
            { value: 'ok', label: ex.zh },
            ...distractors.map((d, dIdx) => ({
              value: `d-${dIdx}`,
              label: d.example?.zh || `我学习${d.hanzi}。`,
            })),
          ]),
          answer: 'ok',
          explanation: `Cấu trúc: ${gp.formula}. Câu đúng: ${ex.zh} (${ex.py}) — ${ex.vi}.`,
        });
      } else {
        questions.push({
          id: `q-read-syn-${i}-${target.id}`,
          section: 'Phần 2: Đọc hiểu',
          type: 'mcq',
          wordRef: target,
          prompt: `Từ "${target.hanzi}" (${target.pinyin}) có nghĩa nào sau đây?`,
          options: shuffle([target, ...distractors]).map((w) => ({
            value: w.id,
            label: w.meaning,
          })),
          answer: target.id,
          explanation: `${target.hanzi} (${target.pinyin}) nghĩa là: ${target.meaning}.`,
        });
      }
    } else {
      // Fill in the blank in context
      const target = pickWord();
      const distractors = pickDistractors(target, 3);
      const hasBlank = target.example?.zh?.includes(target.hanzi);
      const sentence = hasBlank
        ? target.example.zh.replace(target.hanzi, '（ ____ ）')
        : `在汉语中，“（ ____ ）”的意思是“${target.meaning}”。`;

      questions.push({
        id: `q-read-fill-${i}-${target.id}`,
        section: 'Phần 2: Đọc hiểu',
        type: 'mcq',
        wordRef: target,
        prompt: `Chọn từ thích hợp điền vào chỗ trống:\n${sentence}${
          hasBlank && target.example?.vi ? `\n(Gợi ý: ${target.example.vi})` : ''
        }`,
        options: shuffle([target, ...distractors]).map((w) => ({
          value: w.id,
          label: `${w.hanzi} (${w.pinyin})`,
        })),
        answer: target.id,
        explanation: `Đáp án đúng là "${target.hanzi}" (${target.pinyin}): ${target.meaning}.`,
      });
    }
  }

  // --- PHẦN 3: VIẾT & SẮP XẾP CÂU (Writing - HSK 3 & HSK 4) ---
  for (let i = 0; i < writingCount; i++) {
    if (i % 2 === 0) {
      // Sentence ordering
      const ex =
        allSentenceExercises.length > 0 && i < allSentenceExercises.length * 2
          ? allSentenceExercises[i % allSentenceExercises.length]
          : null;
      const target = pickWord();
      const tokens = ex
        ? ex.tokens
        : segmentSentenceForOrdering(target.example?.zh || `我们学习${target.hanzi}。`);
      const meaning = ex ? ex.meaning : target.example?.vi || target.meaning;

      let shuffledTokens = shuffle(tokens);
      if (tokens.length > 1 && shuffledTokens.join('') === tokens.join('')) {
        shuffledTokens = [...shuffledTokens.slice(1), shuffledTokens[0]];
      }

      questions.push({
        id: `q-write-ord-${i}-${target.id}`,
        section: 'Phần 3: Viết & Sắp xếp câu',
        type: 'order',
        wordRef: target,
        prompt: `Sắp xếp các từ sau thành câu hoàn chỉnh (${meaning}):`,
        tokens,
        shuffledTokens,
        explanation: `Trật tự đúng: ${tokens.join('')} — "${meaning}".`,
      });
    } else {
      // Type Hanzi from Pinyin + context
      const target = pickWord();
      questions.push({
        id: `q-write-type-${i}-${target.id}`,
        section: 'Phần 3: Viết & Sắp xếp câu',
        type: 'type_hanzi',
        wordRef: target,
        prompt: `Nhìn Pinyin và nghĩa tiếng Việt, gõ lại chữ Hán tương ứng:`,
        pinyinHint: target.pinyin,
        meaningHint: target.meaning,
        contextHint: target.example?.vi || '',
        answer: target.hanzi,
        explanation: `Chữ Hán đúng cho "${target.pinyin}" (${target.meaning}) là: ${target.hanzi}.`,
      });
    }
  }

  return {
    id: `dynamic-${level}-${mode}-${Date.now()}`,
    level,
    mode,
    title: `Đề thi ${level.toUpperCase()} — ${mode === 'quick' ? 'Thi nhanh' : 'Chuẩn đề thật'}`,
    durationMinutes,
    totalQuestions: questions.length,
    questions,
  };
}

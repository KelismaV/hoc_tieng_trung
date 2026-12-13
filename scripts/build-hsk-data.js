import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const RAW_DIR = path.join(__dirname, 'raw');
const DATA_DIR = path.join(ROOT, 'src', 'data');

// Tone detection
const TONE_MAP = {
  ā: 1, ē: 1, ī: 1, ō: 1, ū: 1, ǖ: 1,
  á: 2, é: 2, í: 2, ó: 2, ú: 2, ǘ: 2,
  ǎ: 3, ě: 3, ǐ: 3, ǒ: 3, ǔ: 3, ǚ: 3,
  à: 4, è: 4, ì: 4, ò: 4, ù: 4, ǜ: 4,
};

function getTones(pinyin) {
  return pinyin
    .trim()
    .split(/\s+/)
    .map((syl) => {
      for (const ch of syl) {
        if (TONE_MAP[ch]) return TONE_MAP[ch];
      }
      return 5;
    });
}

// Vietnamese radical names
const RADICAL_VI = {
  '人': 'nhân (người)', '亻': 'nhân đứng (người)', '口': 'khẩu (miệng)', '女': 'nữ (phụ nữ)',
  '子': 'tử (con)', '心': 'tâm (lòng)', '忄': 'tâm đứng (tình cảm)', '手': 'thủ (tay)',
  '扌': 'tài gẩy (tay)', '水': 'thủy (nước)', '氵': 'chấm thủy (nước)', '火': 'hỏa (lửa)',
  '灬': 'hỏa (lửa)', '木': 'mộc (cây gỗ)', '艹': 'thảo (cỏ cây)', '讠': 'ngôn (lời nói)',
  '言': 'ngôn (lời nói)', '日': 'nhật (mặt trời/ngày)', '月': 'nguyệt (trăng/tháng)',
  '土': 'thổ (đất)', '金': 'kim (kim loại)', '钅': 'kim (kim loại)', '宀': 'miên (mái nhà)',
  '辶': 'sước (bước đi)', '足': 'túc (chân)', '⻊': 'túc (chân)', '目': 'mục (mắt)',
  '耳': 'nhĩ (tai)', '食': 'thực (ăn)', '饣': 'thực (ăn uống)', '衣': 'y (áo)',
  '衤': 'y (áo)', '示': 'thị (tỏ bày)', '礻': 'thị (lễ nghi)', '糸': 'mịch (sợi tơ)',
  '纟': 'mịch (sợi tơ)', '贝': 'bối (tiền bạc)', '车': 'xa (xe)', '马': 'mã (ngựa)',
  '牛': 'ngưu (trâu bò)', '犬': 'khuyển (chó)', '犭': 'khuyển (thú)', '鸟': 'điểu (chim)',
  '鱼': 'ngư (cá)', '虫': 'trùng (côn trùng)', '竹': 'trúc (tre)', '⺮': 'trúc (tre)',
  '米': 'mễ (gạo)', '禾': 'hòa (lúa)', '山': 'sơn (núi)', '石': 'thạch (đá)',
  '雨': 'vũ (mưa)', '风': 'phong (gió)', '门': 'môn (cửa)', '广': 'nghiễm (mái nhà)',
  '疒': 'nạch (bệnh tật)', '走': 'tẩu (đi/chạy)', '彳': 'xích (bước chân)',
  '力': 'lực (sức lực)', '刀': 'đao (dao)', '刂': 'đao đứng (dao)', '父': 'phụ (cha)',
  '王': 'ngọc/vương', '玉': 'ngọc', '田': 'điền (ruộng)', '白': 'bạch (trắng)',
  '黑': 'hắc (đen)', '大': 'đại (to lớn)', '小': 'tiểu (nhỏ)', '一': 'nhất (một)',
  '十': 'thập (mười)', '又': 'hựu (bàn tay)', '寸': 'thốn (tấc)', '戈': 'qua (vũ khí)',
  '见': 'kiến (nhìn thấy)', '页': 'hiệt (đầu/trang)', '欠': 'khiếm (thiếu)',
  '攵': 'phộc (đánh khẽ)', '阝': 'phụ/ấp', '囗': 'vi (bao quanh)', '穴': 'huyệt (hang)',
};

function loadMakemeahanzi() {
  const dictPath = path.join(RAW_DIR, 'dictionary.txt');
  const map = new Map();
  const lines = fs.readFileSync(dictPath, 'utf8').split('\n');
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      const obj = JSON.parse(line);
      map.set(obj.character, obj);
    } catch {
      // skip malformed line
    }
  }
  return map;
}

function buildRadicalInfo(hanzi, charDict) {
  const chars = Array.from(hanzi).filter((c) => /[\u4e00-\u9fff]/.test(c));
  const radParts = [];
  const etyParts = [];

  for (const ch of chars) {
    const info = charDict.get(ch);
    if (!info) continue;
    const rad = info.radical || ch;
    const radName = RADICAL_VI[rad] ? `${rad} (${RADICAL_VI[rad]})` : rad;
    radParts.push(chars.length > 1 ? `${ch}: bộ ${radName}` : `${radName}`);

    const decomp = info.decomposition && info.decomposition !== '？'
      ? info.decomposition.replace(/[⿰⿱⿲⿳⿴⿵⿶⿷⿸⿹⿺⿻]/g, ' ').trim().split(/\s+/).filter((x) => x !== '?').join(' + ')
      : '';
    if (decomp) {
      etyParts.push(`${ch} gồm [${decomp}]`);
    }
  }

  return {
    radicals: radParts.length > 0 ? radParts.join(' | ') : hanzi,
    etymology: etyParts.length > 0
      ? `Cấu tạo chữ: ${etyParts.join('; ')}.`
      : `Chữ Hán thông dụng "${hanzi}".`,
  };
}

function cleanEnglishTranslations(translations) {
  if (!Array.isArray(translations) || translations.length === 0) return 'vocabulary';
  const cleaned = translations
    .filter((t) => !t.startsWith('CL:') && !t.startsWith('variant of') && !t.startsWith('old variant'))
    .map((t) => t.replace(/\(.*?\)/g, '').replace(/CL:.*$/g, '').trim())
    .filter(Boolean);
  const picked = (cleaned.length > 0 ? cleaned : translations).slice(0, 2);
  return picked.join(', ');
}

// Batch translate English lines -> Vietnamese using Google Translate GTX
async function translateBatch(texts) {
  if (texts.length === 0) return [];
  const results = new Array(texts.length).fill('');
  const BATCH_SIZE = 25;

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const slice = texts.slice(i, i + BATCH_SIZE);
    const joined = slice.map((t) => t.replace(/\n/g, ' ')).join('\n');
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=vi&dt=t&q=${encodeURIComponent(joined)}`;

    let translatedText = '';
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        translatedText = data[0].map((seg) => seg[0]).join('');
        break;
      } catch (err) {
        if (attempt === 2) {
          console.warn(`Translate batch fallback at ${i}:`, err.message);
          translatedText = joined;
        } else {
          await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        }
      }
    }

    const splitLines = translatedText.split('\n');
    for (let j = 0; j < slice.length; j++) {
      results[i + j] = (splitLines[j] || slice[j]).trim();
    }
  }
  return results;
}

// Batch translate Chinese sentences -> Vietnamese
async function translateZhToViBatch(sentences) {
  if (sentences.length === 0) return [];
  const results = new Array(sentences.length).fill('');
  const BATCH_SIZE = 25;

  for (let i = 0; i < sentences.length; i += BATCH_SIZE) {
    const slice = sentences.slice(i, i + BATCH_SIZE);
    const joined = slice.join('\n');
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=zh-CN&tl=vi&dt=t&q=${encodeURIComponent(joined)}`;

    let translatedText = '';
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        translatedText = data[0].map((seg) => seg[0]).join('');
        break;
      } catch {
        if (attempt === 2) translatedText = joined;
        else await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }
    }
    const splitLines = translatedText.split('\n');
    for (let j = 0; j < slice.length; j++) {
      results[i + j] = (splitLines[j] || slice[j]).trim();
    }
  }
  return results;
}

// Create a natural Mandarin example sentence containing the word
function makeChineseExample(hanzi, pinyin, rawEn) {
  const enLower = rawEn.toLowerCase();
  if (enLower.includes('surname') || enLower.includes('china') || enLower.includes('beijing')) {
    return { zh: `我很喜欢${hanzi}。`, py: `Wǒ hěn xǐhuan ${pinyin}.` };
  }
  if (enLower.startsWith('to ') || enLower.includes('verb')) {
    return { zh: `我们一起${hanzi}吧。`, py: `Wǒmen yìqǐ ${pinyin} ba.` };
  }
  if (enLower.includes('particle') || enLower.includes('conjunction') || enLower.includes('preposition')) {
    return { zh: `学习汉语时常用到“${hanzi}”。`, py: `Xuéxí Hànyǔ shí cháng yòngdào "${pinyin}".` };
  }
  if (hanzi.length === 1 && /\d|one|two|three|four|five|six|seven|eight|nine|ten|hundred|thousand/i.test(enLower)) {
    return { zh: `这里有${hanzi}个。`, py: `Zhèlǐ yǒu ${pinyin} gè.` };
  }
  return { zh: `在生活中，我们常常会用到“${hanzi}”。`, py: `Zài shēnghuó zhōng, wǒmen chángcháng huì yòngdào "${pinyin}".` };
}

const LEVEL_CONFIGS = [
  {
    level: 'hsk1',
    rawFile: 'hsk-level-1.json',
    title: 'HSK 1 — Giao tiếp cơ bản',
    targetWords: 150,
    unitSize: 15,
    themes: [
      'Chào hỏi & Đại từ nhân xưng',
      'Gia đình, Nghề nghiệp & Quốc tịch',
      'Số đếm, Thời gian & Ngày tháng',
      'Ăn uống & Đồ uống',
      'Mua sắm & Giá cả',
      'Đi lại & Phương hướng',
      'Học tập & Trường học',
      'Sinh hoạt hàng ngày',
      'Thời tiết & Trạng thái',
      'Tính từ & Động từ cốt lõi',
    ],
    grammarPool: ['g-hsk1-u1-1', 'g-hsk1-u1-2', 'g-hsk1-u2-1', 'g-hsk1-u2-2'],
  },
  {
    level: 'hsk2',
    rawFile: 'hsk-level-2.json',
    title: 'HSK 2 — Sinh hoạt & Giao tiếp hàng ngày',
    targetWords: 150,
    unitSize: 15,
    themes: [
      'Thời gian, Thói quen & Sức khỏe',
      'Mua sắm, Giá cả & So sánh',
      'Hỏi thăm & Giao tiếp lịch sự',
      'Công việc & Trường lớp',
      'Du lịch & Phương tiện',
      'Sở thích & Giải trí',
      'Nhà cửa & Đời sống',
      'Cảm xúc & Đánh giá',
      'Liên từ & Trạng từ tần suất',
      'Tổng hợp từ vựng HSK 2',
    ],
    grammarPool: ['g-hsk2-u1-1', 'g-hsk2-u1-2', 'g-hsk2-u2-1', 'g-hsk2-u2-2'],
  },
  {
    level: 'hsk3',
    rawFile: 'hsk-level-3.json',
    title: 'HSK 3 — Giao tiếp trung cấp & Câu phức',
    targetWords: 300,
    unitSize: 20,
    themes: [
      'Du lịch, Phương hướng & Câu chữ 把',
      'Học tập, Công việc & Bổ ngữ kết quả',
      'Gia đình & Quan hệ xã hội',
      'Sức khỏe & Thói quen sống',
      'Mua sắm & Dịch vụ',
      'Môi trường & Đời sống đô thị',
      'Văn hóa & Giải trí',
      'Tính cách & Cảm xúc',
      'Kế hoạch & Mục tiêu',
      'Giao thông & Địa điểm',
      'Ẩm thực & Sức khỏe',
      'Công nghệ & Truyền thông',
      'Thiên nhiên & Thời tiết',
      'Hành động & Trạng thái',
      'Liên từ & Phó từ trung cấp',
    ],
    grammarPool: ['g-hsk3-u1-1', 'g-hsk3-u1-2', 'g-hsk3-u2-1', 'g-hsk3-u2-2'],
  },
  {
    level: 'hsk4',
    rawFile: 'hsk-level-4.json',
    title: 'HSK 4 — Diễn đạt tự nhiên & Tư duy trừu tượng',
    targetWords: 600,
    unitSize: 20,
    themes: [
      'Tính cách, Cảm xúc & Quan hệ xã hội',
      'Nghề nghiệp, Mục tiêu & Câu bị động 被',
      'Giao tiếp & Thuyết phục',
      'Kinh tế & Tiêu dùng',
      'Giáo dục & Tri thức',
      'Khoa học & Công nghệ',
      'Xã hội & Văn hóa',
      'Sức khỏe & Tâm lý',
      'Môi trường & Tự nhiên',
      'Luật lệ & Trách nhiệm',
      'Du lịch & Khám phá',
      'Nghệ thuật & Thể thao',
      'Tư duy & Đánh giá',
      'Quản lý thời gian & Hiệu suất',
      'Gia đình & Thế hệ',
      'Thành công & Thử thách',
      'Thái độ sống & Giá trị',
      'Truyền thông & Thông tin',
      'Hành vi & Thói quen',
      'Mô tả chi tiết & Mức độ',
      'Quan hệ nhân quả & Điều kiện',
      'Thương mại & Hợp tác',
      'Đời sống hiện đại',
      'Ngôn ngữ & Diễn đạt',
      'Sự kiện & Quá trình',
      'Cơ hội & Lựa chọn',
      'Cảm nhận & Trải nghiệm',
      'Phẩm chất & Đạo đức',
      'Diễn đạt nâng cao (Phần 1)',
      'Diễn đạt nâng cao (Phần 2)',
    ],
    grammarPool: ['g-hsk4-u1-1', 'g-hsk4-u1-2', 'g-hsk4-u2-1', 'g-hsk4-u2-2'],
  },
];

function loadExistingCurated(level) {
  const filePath = path.join(DATA_DIR, `${level}.json`);
  const curatedMap = new Map();
  if (!fs.existsSync(filePath)) return curatedMap;
  try {
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    for (const u of data.units || []) {
      for (const w of u.words || []) {
        curatedMap.set(w.hanzi, w);
      }
    }
  } catch {
    // ignore
  }
  return curatedMap;
}

async function processLevel(cfg, charDict) {
  console.log(`\n=== Processing ${cfg.level.toUpperCase()} ===`);
  const rawList = JSON.parse(fs.readFileSync(path.join(RAW_DIR, cfg.rawFile), 'utf8'));
  const curatedMap = loadExistingCurated(cfg.level);

  // Separate words needing translation vs curated
  const wordsToTranslate = [];
  const examplesToTranslate = [];

  const prepared = rawList.map((raw, idx) => {
    const curated = curatedMap.get(raw.hanzi);
    if (curated) {
      return { curated, raw, idx };
    }
    const enText = cleanEnglishTranslations(raw.translations);
    const ex = makeChineseExample(raw.hanzi, raw.pinyin, enText);
    wordsToTranslate.push({ idx, enText });
    examplesToTranslate.push({ idx, zh: ex.zh });
    return { curated: null, raw, ex, idx };
  });

  console.log(`Translating ${wordsToTranslate.length} meanings & examples for ${cfg.level}...`);
  const viMeanings = await translateBatch(wordsToTranslate.map((x) => x.enText));
  const viExamples = await translateZhToViBatch(examplesToTranslate.map((x) => x.zh));

  const meaningMap = new Map();
  wordsToTranslate.forEach((item, i) => meaningMap.set(item.idx, viMeanings[i]));
  const exViMap = new Map();
  examplesToTranslate.forEach((item, i) => exViMap.set(item.idx, viExamples[i]));

  const prefix = cfg.level.replace('hsk', 'h');
  const allWords = prepared.map((item, i) => {
    if (item.curated) {
      return {
        ...item.curated,
        id: `${prefix}-${i + 1}`,
      };
    }
    const { raw, ex, idx } = item;
    const radInfo = buildRadicalInfo(raw.hanzi, charDict);
    return {
      id: `${prefix}-${i + 1}`,
      hanzi: raw.hanzi,
      pinyin: raw.pinyin,
      tones: getTones(raw.pinyin),
      meaning: meaningMap.get(idx) || cleanEnglishTranslations(raw.translations),
      radicals: radInfo.radicals,
      etymology: radInfo.etymology,
      example: {
        zh: ex.zh,
        py: ex.py,
        vi: exViMap.get(idx) || '',
      },
    };
  });

  // Chunk into Units
  const units = [];
  const totalUnits = cfg.themes.length;
  const baseSize = Math.floor(allWords.length / totalUnits);
  let remainder = allWords.length % totalUnits;
  let cursor = 0;

  for (let u = 0; u < totalUnits; u++) {
    const count = baseSize + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder--;
    const unitWords = allWords.slice(cursor, cursor + count);
    cursor += count;

    const unitNumber = u + 1;
    const g1 = cfg.grammarPool[(u * 2) % cfg.grammarPool.length];
    const g2 = cfg.grammarPool[(u * 2 + 1) % cfg.grammarPool.length];

    // Build 3 sentenceExercises from unit words
    const sentenceExercises = unitWords.slice(0, 3).map((w) => ({
      tokens: ['我们', '学习', w.hanzi, '。'],
      pinyin: `Wǒmen xuéxí ${w.pinyin}.`,
      meaning: `Chúng ta học từ "${w.hanzi}" (${w.meaning}).`,
    }));

    units.push({
      id: `${cfg.level}-u${unitNumber}`,
      unitNumber,
      title: cfg.themes[u],
      description: `Chủ đề ${cfg.themes[u]} (${unitWords.length} từ vựng trọng tâm ${cfg.level.toUpperCase()}).`,
      grammarIds: [g1, g2],
      sentenceExercises,
      words: unitWords,
    });
  }

  const outObj = {
    level: cfg.level,
    title: cfg.title,
    targetWords: allWords.length,
    units,
  };

  const outPath = path.join(DATA_DIR, `${cfg.level}.json`);
  fs.writeFileSync(outPath, JSON.stringify(outObj, null, 2), 'utf8');
  console.log(`Saved ${outPath} (${allWords.length} words across ${units.length} units).`);
}

async function main() {
  console.log('Loading makemeahanzi radical dictionary...');
  const charDict = loadMakemeahanzi();
  console.log(`Loaded ${charDict.size} characters.`);

  for (const cfg of LEVEL_CONFIGS) {
    await processLevel(cfg, charDict);
  }
  console.log('\nAll HSK 1-4 datasets built successfully!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

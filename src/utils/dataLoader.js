// Dynamic Import (Lazy Load) data loader — only loads the level currently being studied

const levelCache = {};

const HSK1_THEMES = [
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
];

const HSK2_THEMES = [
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
];

const HSK3_THEMES = [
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
];

const HSK4_THEMES = [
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
];

function buildUnitsMeta(level, themes, wordCountPerUnit) {
  return themes.map((title, idx) => ({
    id: `${level}-u${idx + 1}`,
    unitNumber: idx + 1,
    title,
    wordCount: wordCountPerUnit,
  }));
}

export const ROADMAP_STAGES = [
  {
    id: 'stage-0',
    level: 'pinyin',
    title: 'Chặng 0: Phát âm & Thanh điệu',
    subtitle: 'Pinyin, 4 thanh điệu + thanh nhẹ, biến điệu',
    targetWords: 0,
    badge: 'Nhập môn',
    color: 'amber',
    unitsMeta: [
      { id: 'pinyin-u1', unitNumber: 1, title: 'Bảng Pinyin, Thanh điệu & Biến điệu', wordCount: 0 }
    ]
  },
  {
    id: 'hsk1',
    level: 'hsk1',
    title: 'HSK 1 — Nền tảng giao tiếp',
    subtitle: '150 từ vựng & câu đơn cơ bản (10 Units)',
    targetWords: 150,
    badge: 'Sơ cấp 1',
    color: 'emerald',
    unitsMeta: buildUnitsMeta('hsk1', HSK1_THEMES, 15),
  },
  {
    id: 'hsk2',
    level: 'hsk2',
    title: 'HSK 2 — Sinh hoạt hàng ngày',
    subtitle: '150 từ mới (tổng 300 từ • 10 Units)',
    targetWords: 150,
    badge: 'Sơ cấp 2',
    color: 'sky',
    unitsMeta: buildUnitsMeta('hsk2', HSK2_THEMES, 15),
  },
  {
    id: 'hsk3',
    level: 'hsk3',
    title: 'HSK 3 — Giao tiếp trung cấp',
    subtitle: '299 từ mới (tổng ~600 từ • 15 Units)',
    targetWords: 299,
    badge: 'Trung cấp 1',
    color: 'violet',
    unitsMeta: buildUnitsMeta('hsk3', HSK3_THEMES, 20),
  },
  {
    id: 'hsk4',
    level: 'hsk4',
    title: 'HSK 4 — Diễn đạt tự nhiên',
    subtitle: '601 từ mới (tổng 1.200 từ • 30 Units)',
    targetWords: 601,
    badge: 'Trung cấp 2',
    color: 'rose',
    unitsMeta: buildUnitsMeta('hsk4', HSK4_THEMES, 20),
  }
];

export async function loadLevelData(level) {
  if (levelCache[level]) return levelCache[level];

  let module;
  switch (level) {
    case 'pinyin':
      module = await import('../data/pinyin.json');
      break;
    case 'hsk1':
      module = await import('../data/hsk1.json');
      break;
    case 'hsk2':
      module = await import('../data/hsk2.json');
      break;
    case 'hsk3':
      module = await import('../data/hsk3.json');
      break;
    case 'hsk4':
      module = await import('../data/hsk4.json');
      break;
    default:
      throw new Error(`Unknown level: ${level}`);
  }

  levelCache[level] = module.default;
  return module.default;
}

export async function loadGrammarData() {
  if (levelCache['grammar']) return levelCache['grammar'];
  const module = await import('../data/grammar.json');
  levelCache['grammar'] = module.default;
  return module.default;
}

export async function loadReadingData() {
  if (levelCache['reading']) return levelCache['reading'];
  const module = await import('../data/reading.json');
  levelCache['reading'] = module.default;
  return module.default;
}

export async function loadMockTestsData() {
  if (levelCache['mockTests']) return levelCache['mockTests'];
  const module = await import('../data/mockTests.json');
  levelCache['mockTests'] = module.default;
  return module.default;
}

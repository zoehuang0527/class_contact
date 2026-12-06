import { shiftDay } from './dates.js';

const storageKey = 'class-contact.preview.v1';

function examples(today) {
  const items = [
    ['materials', '攜帶美勞用品', '請準備剪刀、膠水和彩色筆，放入美勞袋。', 0, 1],
    ['homework', '國語習作第八課', '完成習作第 48–51 頁，並檢查錯字。', 0, 2],
    ['exam', '第五單元「分數」', '複習第五單元「分數」，記得帶鉛筆和橡皮擦。', 0, 4],
    ['homework', '閱讀十五分鐘', '選一本喜歡的書，和家人分享一段印象深刻的內容。', 1, null],
    ['materials', '繳交圖書館借閱單', '請將簽名後的借閱單交給老師。', 4, 7],
  ];
  return items.map(([category, title, detail, entryOffset, eventOffset], index) => ({
    id: 'example-' + index,
    category,
    title,
    detail,
    entryDate: shiftDay(today, entryOffset),
    eventDate: eventOffset === null ? null : shiftDay(today, eventOffset),
    createdAt: index,
    ...(category === 'exam' ? { subject: 'math', examType: 'quiz' } : {}),
  }));
}

export function loadPreview(today) {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(stored)) return stored;
  } catch {
    // The example entries are also usable when storage is unavailable.
  }
  return examples(today);
}

export function savePreview(entries) {
  localStorage.setItem(storageKey, JSON.stringify(entries));
}

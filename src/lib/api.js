export async function apiFetch(path, options = {}) {
  const { method = 'GET', body } = options;
  const headers = { ...(options.headers || {}) };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(path, {
    method,
    headers,
    credentials: 'include',
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Yêu cầu thất bại (${res.status})`);
  }
  return data;
}

export const LORE_CATEGORIES = [
  { value: 'character', label: 'Nhân Vật', badge: 'Nhân vật' },
  { value: 'sect', label: 'Tông Môn / Thế Lực', badge: 'Tông môn' },
  { value: 'artifact', label: 'Pháp Bảo / Dị Vật', badge: 'Pháp bảo' },
  { value: 'technique', label: 'Công Pháp / Thần Thông', badge: 'Công pháp' },
  { value: 'location', label: 'Địa Danh / Bí Cảnh', badge: 'Địa danh' },
  { value: 'world_rule', label: 'Thiên Quy / Thiết Luật', badge: 'Thiết luật' },
  { value: 'beast', label: 'Linh Thú / Yêu Tộc', badge: 'Linh thú' },
  { value: 'event', label: 'Đại Sự Kiện / Nhân Quả', badge: 'Nhân quả' }
];

export function getLoreCategoryLabel(val) {
  return LORE_CATEGORIES.find((c) => c.value === val)?.badge || val;
}

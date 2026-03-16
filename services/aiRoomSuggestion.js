const STOP_WORDS = new Set([
  'toi', 'moi', 'can', 'tim', 'thue', 'phong', 'tro', 'o', 'gan', 'va', 'hoac', 'la', 'cho',
  'muc', 'gia', 'duoi', 'tren', 'khoang', 'tam', 'uu', 'tien', 'khu', 'vuc', 'co', 'khong',
]);

function normalizeText(input) {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseBudget(text) {
  const normalized = normalizeText(text);

  const lessThan = normalized.match(/(duoi|toi da|max)\s*(\d+(?:[\.,]\d+)?)\s*(tr|trieu|m)/);
  if (lessThan) {
    const value = Number(lessThan[2].replace(',', '.')) * 1000000;
    return { min: null, max: value };
  }

  const between = normalized.match(/(\d+(?:[\.,]\d+)?)\s*(tr|trieu|m)\s*(den|-|toi)\s*(\d+(?:[\.,]\d+)?)\s*(tr|trieu|m)/);
  if (between) {
    const min = Number(between[1].replace(',', '.')) * 1000000;
    const max = Number(between[4].replace(',', '.')) * 1000000;
    return { min, max };
  }

  const around = normalized.match(/(khoang|tam|gan)\s*(\d+(?:[\.,]\d+)?)\s*(tr|trieu|m)/);
  if (around) {
    const center = Number(around[2].replace(',', '.')) * 1000000;
    return { min: center * 0.8, max: center * 1.2 };
  }

  const single = normalized.match(/(\d+(?:[\.,]\d+)?)\s*(tr|trieu|m)/);
  if (single) {
    const center = Number(single[1].replace(',', '.')) * 1000000;
    return { min: center * 0.75, max: center * 1.25 };
  }

  return { min: null, max: null };
}

function parseArea(text) {
  const normalized = normalizeText(text);

  const largerThan = normalized.match(/(tren|hon)\s*(\d+)\s*(m2|met vuong|m)/);
  if (largerThan) {
    return { min: Number(largerThan[2]), max: null };
  }

  const between = normalized.match(/(\d+)\s*(den|-|toi)\s*(\d+)\s*(m2|met vuong|m)/);
  if (between) {
    return { min: Number(between[1]), max: Number(between[3]) };
  }

  const single = normalized.match(/(\d+)\s*(m2|met vuong|m)/);
  if (single) {
    const center = Number(single[1]);
    return { min: Math.max(0, center - 5), max: center + 5 };
  }

  return { min: null, max: null };
}

function buildKeywords(text) {
  const normalized = normalizeText(text);
  if (!normalized) return [];

  return normalized
    .split(' ')
    .filter((word) => word.length >= 3 && !STOP_WORDS.has(word));
}

function scoreRoom(room, preference) {
  const reasons = [];
  let score = 0;

  const roomText = normalizeText(`${room.title || ''} ${room.address || ''}`);

  if (room.status === 'available') {
    score += 20;
    reasons.push('Con phong trong');
  } else {
    score -= 40;
    reasons.push('Phong da thue');
  }

  const price = Number(room.price) || 0;
  if (preference.budget.min != null || preference.budget.max != null) {
    if (preference.budget.min != null && preference.budget.max != null) {
      if (price >= preference.budget.min && price <= preference.budget.max) {
        score += 30;
        reasons.push('Gia nam trong ngan sach');
      } else {
        const center = (preference.budget.min + preference.budget.max) / 2;
        const distance = Math.abs(price - center) / Math.max(center, 1);
        score += Math.max(-20, 10 - distance * 40);
      }
    } else if (preference.budget.max != null) {
      if (price <= preference.budget.max) {
        score += 28;
        reasons.push('Gia duoi muc toi da');
      } else {
        const distance = (price - preference.budget.max) / Math.max(preference.budget.max, 1);
        score -= Math.min(20, distance * 25);
      }
    } else if (preference.budget.min != null) {
      if (price >= preference.budget.min) {
        score += 12;
      }
    }
  }

  const area = Number(room.area) || 0;
  if (preference.area.min != null || preference.area.max != null) {
    if (preference.area.min != null && preference.area.max != null) {
      if (area >= preference.area.min && area <= preference.area.max) {
        score += 20;
        reasons.push('Dien tich phu hop');
      } else {
        score -= 6;
      }
    } else if (preference.area.min != null) {
      if (area >= preference.area.min) {
        score += 18;
        reasons.push('Dien tich rong');
      } else {
        score -= 8;
      }
    }
  }

  if (preference.keywords.length > 0) {
    let matched = 0;
    for (const keyword of preference.keywords) {
      if (roomText.includes(keyword)) matched += 1;
    }
    if (matched > 0) {
      score += matched * 12;
      reasons.push(`Trung ${matched} tu khoa vi tri`);
    } else {
      score -= 5;
    }
  }

  if (!Number.isFinite(score)) score = 0;

  return {
    room,
    score: Math.round(score),
    reasons,
  };
}

export function suggestRooms(rawRooms, prompt, limit = 6) {
  const rooms = Array.isArray(rawRooms) ? rawRooms : [];
  const userPrompt = String(prompt || '').trim();

  const preference = {
    budget: parseBudget(userPrompt),
    area: parseArea(userPrompt),
    keywords: buildKeywords(userPrompt),
  };

  const scored = rooms.map((room) => scoreRoom(room, preference));

  const ranked = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(1, limit))
    .filter((item) => item.score > -50);

  return {
    preference,
    ranked,
    summary: {
      total: rooms.length,
      suggested: ranked.length,
      hasPrompt: Boolean(userPrompt),
    },
  };
}

export function formatBudgetHint(preference) {
  const { min, max } = preference?.budget || {};
  if (min != null && max != null) {
    return `Ngan sach: ${(min / 1000000).toFixed(1)} - ${(max / 1000000).toFixed(1)} trieu`;
  }
  if (max != null) {
    return `Ngan sach: duoi ${(max / 1000000).toFixed(1)} trieu`;
  }
  if (min != null) {
    return `Ngan sach: tren ${(min / 1000000).toFixed(1)} trieu`;
  }
  return 'Ngan sach: chua ro';
}

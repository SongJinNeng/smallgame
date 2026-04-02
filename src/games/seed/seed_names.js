/**
 * 种子养成游戏 - 名字生成器
 * 包含形容词和名词词库，用于生成随机植物名称
 */

// 形容词词库 - 按稀有度/等级分组
export const ADJECTIVES = {
  // 等级1-2: 普通形容词
  common: [
    '普通的', '朴素的', '淡雅的', '清新的', '温柔的',
    '安静的', '优雅的', '简约的', '纯净的', '自然的',
    '青翠的', '翠绿的', '金黄的', '淡粉的', '浅蓝的',
    '白色的', '淡紫的', '橙黄的', '嫩绿的', '浅绿的',
  ],

  // 等级3-4: 魔法形容词
  magical: [
    '闪烁的', '发光的', '明亮的', '闪烁的', '萤光的',
    '半透明的', '水晶般的', '珍珠色的', '银光的', '星光',
    '彩虹色的', '变色的', '渐变的', '流光的', '梦幻的',
    '迷离的', '幻彩的', '水晶的', '琉璃的', '镜面的',
  ],

  // 等级5-6: 有生命形容词
  living: [
    '活泼的', '跳动的', '会呼吸的', '有眼睛的', '会动的',
    '眨眼的', '微笑的', '跳舞的', '摇摆的', '眨巴的',
    '有生命的', '会说话的', '有表情的', '多动的', '调皮的',
    '古怪的', '调皮的', '可爱的', '萌萌的', '呆萌的',
  ],

  // 等级7-8: 抽象/空间形容词
  abstract: [
    '扭曲的', '变形的', '折叠的', '循环的', '无限延伸的',
    '分形的', '螺旋的', '多维的', '错位的', '镜像的',
    '不可能的', '非欧的', '穿越的', '叠加的', '悖论的',
    '虚幻的', '朦胧的', '模糊的', '重叠的', '碎片的',
  ],

  // 等级9-10: 宇宙/虚无形容词
  cosmic: [
    '虚空的', '深渊的', '黑洞般的', '星云的', '宇宙的',
    '永恒的', '无限的', '不存在的', '时空的', '维度的',
    '混沌的', '创世的', '终焉的', '起源的', '原始的',
    '神圣的', '禁忌的', '古老的', '太古的', '远古的',
  ],

  // 等级11+: 超越形容词
  transcendent: [
    '不可名状的', '超越理解的', '无法描述的', '意识之外的',
    '维度之外', '存在之外', '时间之外', '空间之外', '逻辑之外',
    '不可能存在的', '否定存在的', '存在的悖论', '无限的悖论',
    '真理的', '世界的', '万象的', '一切的', '无的', '有的',
  ],
};

// 名词词库 - 按类型分组
export const NOUNS = {
  // 花卉类
  flowers: [
    '玫瑰', '向日葵', '郁金香', '薰衣草', '百合',
    '樱花', '菊花', '牡丹', '茉莉', '雏菊',
    '蒲公英', '铃兰', '紫罗兰', '康乃馨', '水仙',
  ],

  // 奇特植物类
  exotic: [
    '水晶花', '彩虹花', '月光花', '星尘花', '梦幻草',
    '发光蕨', '星光藤', '彩虹草', '极光花', '星云花',
    '彗星花', '月亮花', '太阳花', '银河花', '宇宙花',
  ],

  // 魔法生物类
  magical: [
    '精灵花', '仙子草', '魔法藤', '巫师花', '龙鳞草',
    '凤凰花', '独角兽花', '精灵草', '仙女花', '魔法花',
  ],

  // 有生命类
  living: [
    '眼睛花', '触手草', '小怪物', '宠物花', '精灵',
    '小妖精', '小精灵', '小怪物', '萌物', '小生物',
  ],

  // 抽象/空间类
  abstract: [
    '漩涡', '裂缝', '镜子', '碎片', '晶体',
    '棱镜', '门户', '通道', '虫洞', '裂隙',
    '幻影', '投影', '倒影', '虚影', '残影',
  ],

  // 宇宙/虚无类
  cosmic: [
    '星云', '黑洞', '星系', '星团', '星辰',
    '虚空', '深渊', '虚无', '混沌', '创世',
    '终焉', '起源', '真理', '本源', '本源',
  ],

  // 超越类
  transcendent: [
    '存在', '非存在', '概念', '意识', '维度',
    '时间', '空间', '因果', '命运', '宿命',
    '无限', '永恒', '虚无', '真理', '一切',
  ],
};

// 特殊前缀 - 用于更高等级
export const PREFIXES = {
  // 等级5+
  special: ['双头', '三头', '多头', '巨型', '迷你', '变异'],
  // 等级8+
  rare: ['时空扭曲的', '维度裂开的', '虚空孕育的', '星尘凝结的'],
  // 等级10+
  legendary: ['创世之初的', '宇宙尽头的', '存在之外的', '禁忌的'],
};

// 特殊后缀
export const SUFFIXES = {
  // 等级3+
  magical: ['之灵', '之心', '之眼', '之泪', '之梦'],
  // 等级6+
  powerful: ['守护者', '使者', '化身', '投影', '碎片'],
  // 等级9+
  cosmic: ['本源', '真理', '终极', '原初', '永恒'],
};

/**
 * 根据等级获取合适的形容词
 * @param {number} level 植物等级
 * @returns {string} 形容词
 */
export function getAdjective(level) {
  let pool = [];

  if (level <= 2) {
    pool = ADJECTIVES.common;
  } else if (level <= 4) {
    pool = [...ADJECTIVES.common, ...ADJECTIVES.magical];
  } else if (level <= 6) {
    pool = [...ADJECTIVES.magical, ...ADJECTIVES.living];
  } else if (level <= 8) {
    pool = [...ADJECTIVES.living, ...ADJECTIVES.abstract];
  } else if (level <= 10) {
    pool = [...ADJECTIVES.abstract, ...ADJECTIVES.cosmic];
  } else {
    pool = [...ADJECTIVES.cosmic, ...ADJECTIVES.transcendent];
  }

  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * 根据等级获取合适的名词
 * @param {number} level 植物等级
 * @returns {string} 名词
 */
export function getNoun(level) {
  let pool = [];

  if (level <= 1) {
    pool = NOUNS.flowers;
  } else if (level <= 3) {
    pool = [...NOUNS.flowers, ...NOUNS.exotic];
  } else if (level <= 5) {
    pool = [...NOUNS.exotic, ...NOUNS.magical];
  } else if (level <= 7) {
    pool = [...NOUNS.magical, ...NOUNS.living];
  } else if (level <= 9) {
    pool = [...NOUNS.living, ...NOUNS.abstract];
  } else if (level <= 11) {
    pool = [...NOUNS.abstract, ...NOUNS.cosmic];
  } else {
    pool = [...NOUNS.cosmic, ...NOUNS.transcendent];
  }

  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * 获取特殊前缀
 * @param {number} level 植物等级
 * @param {number} rarity 稀有度 0-1
 * @returns {string|null} 前缀或null
 */
export function getPrefix(level, rarity) {
  if (level >= 10 && rarity < 0.1) {
    return PREFIXES.legendary[Math.floor(Math.random() * PREFIXES.legendary.length)];
  }
  if (level >= 8 && rarity < 0.2) {
    return PREFIXES.rare[Math.floor(Math.random() * PREFIXES.rare.length)];
  }
  if (level >= 5 && rarity < 0.3) {
    return PREFIXES.special[Math.floor(Math.random() * PREFIXES.special.length)];
  }
  return null;
}

/**
 * 获取特殊后缀
 * @param {number} level 植物等级
 * @param {number} rarity 稀有度 0-1
 * @returns {string|null} 后缀或null
 */
export function getSuffix(level, rarity) {
  if (level >= 9 && rarity < 0.15) {
    return SUFFIXES.cosmic[Math.floor(Math.random() * SUFFIXES.cosmic.length)];
  }
  if (level >= 6 && rarity < 0.25) {
    return SUFFIXES.powerful[Math.floor(Math.random() * SUFFIXES.powerful.length)];
  }
  if (level >= 3 && rarity < 0.35) {
    return SUFFIXES.magical[Math.floor(Math.random() * SUFFIXES.magical.length)];
  }
  return null;
}

/**
 * 生成完整的植物名称
 * @param {number} level 植物等级
 * @param {number} rarity 稀有度 0-1 (越低越稀有)
 * @returns {string} 完整名称
 */
export function generatePlantName(level, rarity = 0.5) {
  const prefix = getPrefix(level, rarity);
  const adjective = getAdjective(level);
  const noun = getNoun(level);
  const suffix = getSuffix(level, rarity);

  let name = '';
  if (prefix) name += prefix;
  name += adjective + noun;
  if (suffix) name += suffix;

  return name;
}

/**
 * 获取稀有度等级名称
 * @param {number} rarity 稀有度 0-1
 * @returns {{name: string, color: string, multiplier: number}}
 */
export function getRarityInfo(rarity) {
  if (rarity < 0.05) {
    return { name: '神话', color: '#FF00FF', multiplier: 5.0 };
  }
  if (rarity < 0.1) {
    return { name: '传说', color: '#FFD700', multiplier: 3.5 };
  }
  if (rarity < 0.2) {
    return { name: '史诗', color: '#FF4500', multiplier: 2.5 };
  }
  if (rarity < 0.4) {
    return { name: '稀有', color: '#9370DB', multiplier: 1.8 };
  }
  if (rarity < 0.6) {
    return { name: '精良', color: '#4169E1', multiplier: 1.4 };
  }
  if (rarity < 0.8) {
    return { name: '普通', color: '#32CD32', multiplier: 1.0 };
  }
  return { name: '平凡', color: '#808080', multiplier: 0.8 };
}
/**
 * 种子养成游戏 - 随机植物生成器
 * 实现无限等级随机植物生成系统
 */

import { generatePlantName, getRarityInfo } from './seed_names.js';

// 花瓣形状
export const PetalShapes = {
  ROUND: 'round',
  POINTED: 'pointed',
  HEART: 'heart',
  STAR: 'star',
  SPIRAL: 'spiral',
  CRYSTAL: 'crystal',
  TENTACLE: 'tentacle',
  FEATHER: 'feather',
  FLAME: 'flame',
  VOID: 'void',
};

// 茎样式
export const StemStyles = {
  STRAIGHT: 'straight',
  CURVED: 'curved',
  SPIRAL: 'spiral',
  TWISTED: 'twisted',
  BRAIDED: 'braided',
  CRYSTALLINE: 'crystalline',
  ETHEREAL: 'ethereal',
};

// 粒子特效类型
export const ParticleEffects = {
  NONE: 'none',
  SPARKLE: 'sparkle',
  BUBBLE: 'bubble',
  STAR: 'star',
  FIRE: 'fire',
  ICE: 'ice',
  VOID: 'void',
  RAINBOW: 'rainbow',
  GALAXY: 'galaxy',
  HEART: 'heart',
};

// 特性列表
export const TRAITS = {
  // 普通特性
  common: [
    { id: 'fast_growth', name: '快速生长', effect: 'growSpeed', value: 0.1 },
    { id: 'water_saving', name: '节水', effect: 'waterDecay', value: -0.1 },
    { id: 'self_healing', name: '自愈', effect: 'healthRegen', value: 0.05 },
  ],
  // 魔法特性
  magical: [
    { id: 'glow', name: '发光', effect: 'glowIntensity', value: 0.3 },
    { id: 'float', name: '漂浮', effect: 'floatOffset', value: 10 },
    { id: 'color_shift', name: '变色', effect: 'colorShift', value: true },
    { id: 'attract_butterflies', name: '吸引蝴蝶', effect: 'butterflies', value: true },
  ],
  // 有生命特性
  living: [
    { id: 'friendly', name: '友好', effect: 'expression', value: 'happy' },
    { id: 'curious', name: '好奇', effect: 'expression', value: 'curious' },
    { id: 'sleepy', name: '瞌睡', effect: 'expression', value: 'sleepy' },
    { id: 'singer', name: '歌唱', effect: 'sings', value: true },
    { id: 'dancer', name: '舞者', effect: 'dances', value: true },
  ],
  // 宇宙特性
  cosmic: [
    { id: 'time_warp', name: '时间扭曲', effect: 'timeWarp', value: true },
    { id: 'space_bend', name: '空间弯曲', effect: 'spaceBend', value: true },
    { id: 'dimension_link', name: '维度连接', effect: 'dimensionLink', value: true },
    { id: 'reality_fracture', name: '现实裂缝', effect: 'realityFracture', value: true },
  ],
};

/**
 * 生成随机颜色
 * @param {number} hue 色相基准 0-360
 * @param {number} saturation 饱和度 0-1
 * @param {number} lightness 亮度 0-1
 * @returns {string} HSL颜色字符串
 */
export function randomColor(hue = null, saturation = null, lightness = null) {
  const h = hue !== null ? hue : Math.random() * 360;
  const s = saturation !== null ? saturation * 100 : 50 + Math.random() * 40;
  const l = lightness !== null ? lightness * 100 : 40 + Math.random() * 30;
  return `hsl(${h}, ${s}%, ${l}%)`;
}

/**
 * HSL转Hex
 */
function hslToHex(h, s, l) {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = n => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/**
 * 生成随机颜色组
 * @param {number} level 等级
 * @returns {{primary: string, secondary: string, glow: string|null}}
 */
function generateColors(level) {
  const baseHue = Math.random() * 360;
  const saturation = level <= 3 ? 0.6 : 0.4 + Math.random() * 0.3;
  const lightness = level <= 3 ? 0.5 : 0.4 + Math.random() * 0.3;

  const primary = hslToHex(baseHue, saturation * 100, lightness * 100);
  const secondary = hslToHex((baseHue + 30 + Math.random() * 60) % 360, saturation * 100, lightness * 100);

  // 等级3以上有发光色
  let glow = null;
  if (level >= 3) {
    glow = hslToHex((baseHue + 180) % 360, 100, 70);
  }

  return { primary, secondary, glow };
}

/**
 * 生成花瓣形状
 * @param {number} level 等级
 * @returns {string} 花瓣形状
 */
function generatePetalShape(level) {
  const shapes = Object.values(PetalShapes);
  if (level <= 2) {
    return shapes[Math.floor(Math.random() * 3)]; // round, pointed, heart
  } else if (level <= 4) {
    return shapes[Math.floor(Math.random() * 5)]; // + star, spiral
  } else if (level <= 7) {
    return shapes[Math.floor(Math.random() * 8)]; // + crystal, tentacle, feather
  }
  return shapes[Math.floor(Math.random() * shapes.length)];
}

/**
 * 生成茎样式
 * @param {number} level 等级
 * @returns {string} 茎样式
 */
function generateStemStyle(level) {
  const styles = Object.values(StemStyles);
  if (level <= 2) {
    return styles[Math.floor(Math.random() * 2)]; // straight, curved
  } else if (level <= 5) {
    return styles[Math.floor(Math.random() * 4)]; // + spiral, twisted
  }
  return styles[Math.floor(Math.random() * styles.length)];
}

/**
 * 生成粒子特效
 * @param {number} level 等级
 * @param {number} rarity 稀有度
 * @returns {string} 粒子特效类型
 */
function generateParticleEffect(level, rarity) {
  if (level < 3 || rarity > 0.5) return ParticleEffects.NONE;

  const effects = Object.values(ParticleEffects).filter(e => e !== 'none');

  if (level <= 5) {
    return effects[Math.floor(Math.random() * 4)]; // sparkle, bubble, star, heart
  } else if (level <= 8) {
    return effects[Math.floor(Math.random() * 7)]; // + fire, ice, rainbow
  }
  return effects[Math.floor(Math.random() * effects.length)];
}

/**
 * 生成特性
 * @param {number} level 等级
 * @param {number} rarity 稀有度
 * @returns {Array} 特性数组
 */
function generateTraits(level, rarity) {
  const traits = [];

  // 普通特性 - 所有等级都有概率获得
  if (Math.random() < 0.4) {
    const commonTraits = TRAITS.common;
    const trait = commonTraits[Math.floor(Math.random() * commonTraits.length)];
    traits.push({ ...trait });
  }

  // 魔法特性 - 等级3+
  if (level >= 3 && Math.random() < 0.3) {
    const magicalTraits = TRAITS.magical;
    const trait = magicalTraits[Math.floor(Math.random() * magicalTraits.length)];
    traits.push({ ...trait });
  }

  // 有生命特性 - 等级5+
  if (level >= 5 && Math.random() < 0.25) {
    const livingTraits = TRAITS.living;
    const trait = livingTraits[Math.floor(Math.random() * livingTraits.length)];
    traits.push({ ...trait });
  }

  // 宇宙特性 - 等级9+
  if (level >= 9 && rarity < 0.2 && Math.random() < 0.5) {
    const cosmicTraits = TRAITS.cosmic;
    const trait = cosmicTraits[Math.floor(Math.random() * cosmicTraits.length)];
    traits.push({ ...trait });
  }

  return traits;
}

/**
 * 生成植物特征
 * @param {number} level 等级
 * @param {number} rarity 稀有度
 * @returns {Object} 特征对象
 */
function generateFeatures(level, rarity) {
  const features = {
    // 基础特征
    petalCount: Math.floor(3 + Math.random() * 10 + level * 0.5),
    petalShape: generatePetalShape(level),
    stemStyle: generateStemStyle(level),
    leafCount: Math.floor(Math.random() * (2 + Math.floor(level / 2))),

    // 高级特征 (等级4+)
    hasEyes: false,
    eyeCount: 0,
    hasMouth: false,
    hasLimbs: false,
    limbCount: 0,

    // 特效 (等级3+)
    floatOffset: 0,
    rotationSpeed: 0,
    glowIntensity: 0,
    particleEffect: ParticleEffects.NONE,

    // 多头 (等级6+)
    headCount: 1,
  };

  // 等级3+: 发光和漂浮
  if (level >= 3) {
    features.glowIntensity = 0.2 + Math.random() * 0.5;
    features.floatOffset = Math.random() * 10 * (level / 10);
    features.rotationSpeed = Math.random() * 0.5;
    features.particleEffect = generateParticleEffect(level, rarity);
  }

  // 等级4+: 有眼睛
  if (level >= 4 && Math.random() < 0.3 + level * 0.05) {
    features.hasEyes = true;
    features.eyeCount = Math.floor(1 + Math.random() * Math.min(level - 3, 5));
  }

  // 等级5+: 有嘴巴
  if (level >= 5 && features.hasEyes && Math.random() < 0.4) {
    features.hasMouth = true;
  }

  // 等级6+: 有肢体
  if (level >= 6 && Math.random() < 0.2 + level * 0.03) {
    features.hasLimbs = true;
    features.limbCount = Math.floor(2 + Math.random() * Math.min(level - 5, 6));
  }

  // 等级6+: 多头
  if (level >= 6 && Math.random() < 0.15 + level * 0.02) {
    features.headCount = Math.floor(2 + Math.random() * Math.min(Math.floor((level - 5) / 2), 4));
  }

  return features;
}

/**
 * 计算种子价格
 * @param {number} level 等级
 * @returns {number} 价格
 */
export function calculateSeedPrice(level) {
  return Math.floor(50 * Math.pow(1.5, level - 1));
}

/**
 * 计算收获奖励
 * @param {number} level 等级
 * @param {number} rarity 稀有度
 * @param {number} health 健康度 0-1
 * @returns {number} 奖励金币
 */
export function calculateReward(level, rarity, health = 1.0) {
  const rarityInfo = getRarityInfo(rarity);
  const baseReward = 30 * Math.pow(1.8, level - 1) * rarityInfo.multiplier;
  return Math.floor(baseReward * health);
}

/**
 * 计算成长时间
 * @param {number} level 等级
 * @returns {number} 成长时间（毫秒）
 */
export function calculateGrowTime(level) {
  const baseTime = 30000; // 30秒基础时间
  return baseTime * (1 + level * 0.15);
}

/**
 * 生成唯一ID
 */
let idCounter = 0;
function generateId() {
  idCounter++;
  return `plant_${Date.now()}_${idCounter}`;
}

/**
 * 生成随机植物数据
 * @param {number} level 目标等级（可选，随机生成）
 * @returns {Object} 植物数据对象
 */
export function generateRandomPlant(level = null) {
  // 如果没有指定等级，随机生成1-5级
  const plantLevel = level || Math.floor(1 + Math.random() * 5);

  // 稀有度: 越低越稀有，等级越高稀有度范围越广
  const minRarity = Math.max(0, 0.3 - plantLevel * 0.02);
  const maxRarity = Math.min(1, 0.9 + plantLevel * 0.01);
  const rarity = minRarity + Math.random() * (maxRarity - minRarity);

  const colors = generateColors(plantLevel);
  const features = generateFeatures(plantLevel, rarity);
  const traits = generateTraits(plantLevel, rarity);
  const name = generatePlantName(plantLevel, rarity);
  const rarityInfo = getRarityInfo(rarity);

  return {
    id: generateId(),
    name,
    level: plantLevel,
    rarity,
    rarityName: rarityInfo.name,
    rarityColor: rarityInfo.color,
    colors,
    features,
    traits,
    price: calculateSeedPrice(plantLevel),
    baseReward: Math.floor(30 * Math.pow(1.8, plantLevel - 1) * rarityInfo.multiplier),
    growTime: calculateGrowTime(plantLevel),
  };
}

/**
 * 根据等级生成购买选项
 * @param {number} maxLevel 最大可选等级
 * @param {number} currentCoins 当前金币
 * @returns {Array} 可购买种子列表
 */
export function generateShopOptions(maxLevel, currentCoins) {
  const options = [];
  const count = Math.min(5, Math.max(3, Math.floor(maxLevel / 2) + 2));

  for (let i = 0; i < count; i++) {
    const level = Math.max(1, Math.min(maxLevel, Math.floor(Math.random() * maxLevel) + 1));
    const plant = generateRandomPlant(level);

    options.push({
      ...plant,
      canAfford: currentCoins >= plant.price,
    });
  }

  // 按等级排序
  options.sort((a, b) => a.level - b.level);

  return options;
}

/**
 * 创建玩家种植的植物实例
 * @param {Object} plantData 植物数据（从商店购买）
 * @returns {Object} 种植实例
 */
export function createPlantInstance(plantData) {
  return {
    ...plantData,
    instanceId: generateId(),
    progress: 0,
    water: 0.5,
    nutrient: 0.5,
    health: 1.0,
    totalGrowTime: 0,
    plantedAt: Date.now(),
    lastUpdateTime: Date.now(),
    weatherEffects: [],
  };
}
/**
 * 猫咪配置数据
 * 定义4种职业猫咪的基础属性和技能
 */

export const CAT_CLASSES = {
  warrior: {
    name: '战士',
    icon: '🛡️',
    color: '#FF8A80',
    baseHp: 150,
    baseAttack: 25,
    baseRange: 80,
    baseAttackSpeed: 1200,
    skill: {
      name: '冲锋斩击',
      cooldown: 15000,
      description: '对前方敌人造成200%伤害'
    }
  },
  archer: {
    name: '射手',
    icon: '🏹',
    color: '#80DEEA',
    baseHp: 80,
    baseAttack: 40,
    baseRange: 180,
    baseAttackSpeed: 800,
    skill: {
      name: '穿透箭矢',
      cooldown: 12000,
      description: '箭矢穿透所有敌人'
    }
  },
  mage: {
    name: '法师',
    icon: '🔮',
    color: '#CE93D8',
    baseHp: 60,
    baseAttack: 30,
    baseRange: 150,
    baseAttackSpeed: 1500,
    skill: {
      name: '魔法风暴',
      cooldown: 20000,
      description: '范围伤害，攻击所有范围内敌人'
    }
  },
  support: {
    name: '辅助',
    icon: '💚',
    color: '#FFF59D',
    baseHp: 70,
    baseAttack: 15,
    baseRange: 120,
    baseAttackSpeed: 2000,
    skill: {
      name: '治愈光环',
      cooldown: 10000,
      description: '治疗范围内所有猫咪15%生命值'
    }
  }
};

// 等级成长系数
export const LEVEL_MULTIPLIERS = {
  1: 1.0,
  2: 1.3,
  3: 1.7,
  4: 2.2,
  5: 2.8,
  6: 3.5,
  7: 4.3,
  8: 5.2,
  9: 6.2,
  10: 7.5
};

// 稀有度配置
export const RARITY = {
  common: { name: '普通', color: '#AAAAAA', expMultiplier: 1.0 },
  rare: { name: '稀有', color: '#4ECDC4', expMultiplier: 1.2 },
  epic: { name: '史诗', color: '#9B59B6', expMultiplier: 1.5 },
  legendary: { name: '传说', color: '#F1C40F', expMultiplier: 2.0 }
};

/**
 * 计算猫咪属性
 * @param {string} catClass - 职业
 * @param {number} level - 等级 (1-10)
 * @returns {object} 属性对象
 */
export function calculateCatStats(catClass, level) {
  const base = CAT_CLASSES[catClass];
  const multiplier = LEVEL_MULTIPLIERS[level] || 1.0;

  return {
    hp: Math.floor(base.baseHp * multiplier),
    attack: Math.floor(base.baseAttack * multiplier),
    range: base.baseRange + (level - 1) * 10,
    attackSpeed: Math.max(400, base.baseAttackSpeed - (level - 1) * 50)
  };
}
/**
 * 敌人配置数据
 * 定义4种敌人类型的属性
 */

export const ENEMY_TYPES = {
  normal: {
    name: '普通老鼠',
    icon: '🐭',
    hp: 50,
    speed: 40,
    damage: 1,
    reward: 5,
    color: '#B8A090',
    size: 20
  },
  fast: {
    name: '疾风鼠',
    icon: '🐀',
    hp: 30,
    speed: 80,
    damage: 1,
    reward: 8,
    color: '#A0C4B8',
    size: 18
  },
  tank: {
    name: '铁甲鼠',
    icon: '🦔',
    hp: 200,
    speed: 25,
    damage: 2,
    reward: 15,
    color: '#8B8B9B',
    size: 28
  },
  boss: {
    name: '鼠王',
    icon: '👑',
    hp: 1000,
    speed: 20,
    damage: 3,
    reward: 100,
    color: '#9B6B6B',
    size: 45
  }
};

// 关卡难度递增配置
export const LEVEL_DIFFICULTY = {
  enemyHpMultiplier: 1.2,      // 每关HP倍率
  enemySpeedMultiplier: 1.05,  // 每关速度倍率
  baseEnemyCount: 5,           // 每波基础敌人数量
  enemyCountIncrease: 2        // 每波增加敌人数量
};

/**
 * 计算敌人属性
 * @param {string} type - 敌人类型
 * @param {number} level - 当前关卡
 * @returns {object} 属性对象
 */
export function calculateEnemyStats(type, level) {
  const base = ENEMY_TYPES[type];
  const levelBonus = Math.pow(LEVEL_DIFFICULTY.enemyHpMultiplier, level - 1);
  const speedBonus = Math.pow(LEVEL_DIFFICULTY.enemySpeedMultiplier, level - 1);

  return {
    hp: Math.floor(base.hp * levelBonus),
    speed: Math.floor(base.speed * speedBonus),
    damage: base.damage,
    reward: Math.floor(base.reward * (1 + (level - 1) * 0.1)),
    size: base.size,
    color: base.color,
    icon: base.icon,
    name: base.name
  };
}
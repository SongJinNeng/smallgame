/**
 * 关卡配置数据
 */

export const LEVELS = [
  {
    id: 1,
    name: '新手村',
    waves: 10,
    startGold: 150,
    gridRows: 6,
    gridCols: 8,
    description: '学习基础操作',
    wavesConfig: [
      { enemies: [{ type: 'normal', count: 3 }] },
      { enemies: [{ type: 'normal', count: 4 }] },
      { enemies: [{ type: 'normal', count: 5 }] },
      { enemies: [{ type: 'normal', count: 4 }, { type: 'fast', count: 2 }] },
      { enemies: [{ type: 'boss', count: 1 }], isBoss: true },
      { enemies: [{ type: 'normal', count: 6 }] },
      { enemies: [{ type: 'normal', count: 4 }, { type: 'fast', count: 3 }] },
      { enemies: [{ type: 'normal', count: 5 }, { type: 'tank', count: 1 }] },
      { enemies: [{ type: 'normal', count: 6 }, { type: 'fast', count: 4 }] },
      { enemies: [{ type: 'boss', count: 1 }, { type: 'normal', count: 5 }], isBoss: true }
    ]
  },
  {
    id: 2,
    name: '草原边境',
    waves: 10,
    startGold: 120,
    gridRows: 6,
    gridCols: 8,
    description: '敌人开始变强',
    wavesConfig: [
      { enemies: [{ type: 'normal', count: 5 }] },
      { enemies: [{ type: 'normal', count: 4 }, { type: 'fast', count: 3 }] },
      { enemies: [{ type: 'normal', count: 6 }, { type: 'tank', count: 1 }] },
      { enemies: [{ type: 'fast', count: 5 }, { type: 'normal', count: 3 }] },
      { enemies: [{ type: 'boss', count: 1 }], isBoss: true },
      { enemies: [{ type: 'normal', count: 6 }, { type: 'tank', count: 2 }] },
      { enemies: [{ type: 'fast', count: 6 }, { type: 'normal', count: 4 }] },
      { enemies: [{ type: 'tank', count: 3 }, { type: 'fast', count: 4 }] },
      { enemies: [{ type: 'normal', count: 8 }, { type: 'tank', count: 2 }] },
      { enemies: [{ type: 'boss', count: 1 }, { type: 'tank', count: 2 }], isBoss: true }
    ]
  },
  {
    id: 3,
    name: '暗黑森林',
    waves: 12,
    startGold: 100,
    gridRows: 6,
    gridCols: 8,
    description: '更艰难的挑战',
    wavesConfig: [
      { enemies: [{ type: 'normal', count: 6 }, { type: 'fast', count: 3 }] },
      { enemies: [{ type: 'tank', count: 2 }, { type: 'fast', count: 5 }] },
      { enemies: [{ type: 'normal', count: 8 }, { type: 'tank', count: 2 }] },
      { enemies: [{ type: 'fast', count: 8 }, { type: 'normal', count: 4 }] },
      { enemies: [{ type: 'boss', count: 1 }], isBoss: true },
      { enemies: [{ type: 'tank', count: 4 }, { type: 'fast', count: 4 }] },
      { enemies: [{ type: 'normal', count: 10 }, { type: 'tank', count: 2 }] },
      { enemies: [{ type: 'fast', count: 10 }, { type: 'tank', count: 1 }] },
      { enemies: [{ type: 'normal', count: 8 }, { type: 'tank', count: 3 }, { type: 'fast', count: 4 }] },
      { enemies: [{ type: 'boss', count: 2 }], isBoss: true },
      { enemies: [{ type: 'normal', count: 12 }, { type: 'fast', count: 6 }] },
      { enemies: [{ type: 'boss', count: 1 }, { type: 'tank', count: 4 }, { type: 'fast', count: 8 }], isBoss: true }
    ]
  }
];

// 无尽模式配置
export const ENDLESS_CONFIG = {
  startWave: 1,
  hpMultiplierPerWave: 1.05,
  countMultiplierPer5Waves: 1.2,
  bossInterval: 5
};
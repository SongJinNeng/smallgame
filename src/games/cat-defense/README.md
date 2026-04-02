# 《猫咪大作战》Cat Defense

> 塔防 + 合成 + 放置 | 微信小游戏

## 游戏概述

玩家通过合成升级猫咪，抵御入侵的老鼠军团。相同等级的猫咪可以合成升级，最高可达 Lv10。猫咪分为4种职业，各有特色技能。

## 核心玩法

| 玩法 | 说明 |
|------|------|
| 合成升级 | 拖动相同等级猫咪合成，Lv1+Lv1=Lv2 |
| 自动战斗 | 猫咪自动攻击范围内的老鼠 |
| 波次防守 | 老鼠按波次进攻，每5波有BOSS |
| 金币奖励 | 击败老鼠获得金币，用于购买新猫咪 |

## 职业系统

| 职业 | 特点 | 技能 |
|------|------|------|
| 战士 | 近战高血量 | 冲锋斩击 |
| 射手 | 远程高输出 | 穿透箭矢 |
| 法师 | 范围伤害 | 魔法风暴 |
| 辅助 | 治疗增益 | 治愈光环 |

---

## 界面设计

### 1. 主界面 (MainUI)

```
┌─────────────────────────────┐
│  ⚙️    猫咪大作战    💎128   │  顶部栏
├─────────────────────────────┤
│                             │
│        ╭─────────╮          │
│        │  🐱     │          │  中央：猫咪待机动画
│        │ (点击交互)│          │     可点击播放动画
│        ╰─────────╯          │
│                             │
├─────────────────────────────┤
│   ┌─────┐  ┌─────┐          │
│   │开始 │  │无尽 │          │  主按钮区
│   │游戏 │  │模式 │          │
│   └─────┘  └─────┘          │
│   ┌─────┐  ┌─────┐          │
│   │猫咪 │  │商店 │          │
│   │图鉴 │  │    │          │
│   └─────┘  └─────┘          │
├─────────────────────────────┤
│  📋任务  🏆排行  👥好友  👤我 │  底部Tab栏
└─────────────────────────────┘
```

**功能要点：**
- 设置按钮：音效开关、音乐开关、退出登录
- 钻石显示：点击可跳转充值
- 猫咪动画：随机播放待机动作，点击触发互动
- 四个主按钮对应四个主要功能入口

### 2. 战斗界面 (BattleUI)

```
┌─────────────────────────────┐
│ ⏸  波次 5/10    💰 500      │  顶部信息栏
├─────────────────────────────┤
│ ←─────────────────────────→ │  敌人区
│    🐭  🐭    🐭             │  老鼠从右向左移动
│         🐭                  │
│ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ │  战斗线(攻击范围边界)
│                             │
│  [🐱Lv3]  [🐱Lv2]  [🐱Lv5]  │  猫咪防御区 (最多6只)
│  战士 82血  射手 45血  法师  │  显示：等级、职业、血量
│                             │
├─────────────────────────────┤
│ [商店] [合成] [技能] [⏩2x]  │  底部操作栏
└─────────────────────────────┘
```

**战斗区布局：**
- 敌人区：右侧生成，向左移动
- 战斗线：猫咪攻击范围边界，敌人越过则扣血
- 防御区：6个格子放置猫咪
- 操作栏：商店购买、合成升级、技能释放、加速

**猫咪状态显示：**
- 等级标识 (Lv1-10)
- 职业图标和颜色
- 当前血量/最大血量
- 攻击力数值

### 3. 合成界面 (MergeUI)

```
┌─────────────────────────────┐
│         猫咪合成             │
├─────────────────────────────┤
│                             │
│    ┌───┐    ┌───┐          │
│    │🐱 │ +  │🐱 │  →  ?     │  合成槽
│    │Lv2│    │Lv2│          │
│    └───┘    └───┘          │
│                             │
├─────────────────────────────┤
│     合成预览                 │
│  ┌─────────────────────┐    │
│  │ 🐱 战士 Lv3          │    │
│  │ HP: 150 → 195 (+30%) │    │
│  │ ATK: 20 → 26 (+30%)  │    │
│  └─────────────────────┘    │
├─────────────────────────────┤
│      [确认合成]  [取消]      │
└─────────────────────────────┘
```

**合成规则：**
- 相同职业 + 相同等级 = 合成
- Lv1+Lv1=Lv2, 属性+50%
- 最高等级 Lv10
- 合成时有动画效果

### 4. 猫咪图鉴界面 (CollectionUI)

```
┌─────────────────────────────┐
│         猫咪图鉴             │
├─────────────────────────────┤
│ [全部] [战士] [射手] [法师] [辅助] │  职业筛选Tab
├─────────────────────────────┤
│  ┌───┐ ┌───┐ ┌───┐ ┌───┐   │
│  │🐱 │ │🐱 │ │?? │ │?? │   │  网格展示
│  │Lv5│ │Lv3│ │   │ │   │   │  已解锁显示等级
│  └───┘ └───┘ └───┘ └───┘   │  未解锁显示"??"|
│  ┌───┐ ┌───┐ ┌───┐ ┌───┐   │
│  │?? │ │?? │ │?? │ │?? │   │
│  └───┘ └───┘ └───┘ └───┘   │
└─────────────────────────────┘
```

**详情弹窗：**
```
┌─────────────────────────────┐
│  🐱 火焰战士                 │
│  等级: Lv5    经验: 450/500  │
├─────────────────────────────┤
│  HP: 195    ATK: 26         │
│  技能: 冲锋斩击 (CD: 15s)    │
│  描述: 对前方敌人造成200%伤害│
├─────────────────────────────┤
│  [升级] [装备] [出战]        │
└─────────────────────────────┘
```

### 5. 商店界面 (ShopUI)

```
┌─────────────────────────────┐
│          商店                │
├─────────────────────────────┤
│  🎁 每日免费礼包 (已领取)    │
├─────────────────────────────┤
│  ┌─────────────────────┐    │
│  │ 普通猫咪箱          │    │
│  │ 💰 100 金币         │    │
│  │ [购买]              │    │
│  └─────────────────────┘    │
│  ┌─────────────────────┐    │
│  │ 稀有猫咪箱          │    │
│  │ 💎 50 钻石          │    │
│  │ [购买]              │    │
│  └─────────────────────┘    │
│  ┌─────────────────────┐    │
│  │ 幸运抽卡            │    │
│  │ 💎 100 钻石         │    │
│  │ 有几率获得传说猫咪! │    │
│  │ [抽卡]              │    │
│  └─────────────────────┘    │
├─────────────────────────────┤
│  💎 充值钻石                 │
│  [60💎 ¥6] [300💎 ¥30] [680💎 ¥68] │
└─────────────────────────────┘
```

### 6. 结算界面 (ResultUI)

**胜利界面：**
```
┌─────────────────────────────┐
│                             │
│        V I C T O R Y        │
│           ⭐⭐⭐             │
│                             │
├─────────────────────────────┤
│  统计数据                    │
│  击败敌人: 156              │
│  合成次数: 8                │
│  获得金币: 320              │
│  获得经验: 150              │
├─────────────────────────────┤
│  [📺 看广告双倍奖励]         │
│  [继续]  [返回主页]          │
└─────────────────────────────┘
```

**失败界面：**
```
┌─────────────────────────────┐
│                             │
│       G A M E O V E R       │
│                             │
├─────────────────────────────┤
│  当前波次: 7/10              │
│  击败敌人: 89               │
│  获得金币: 180              │
├─────────────────────────────┤
│  [📺 看广告复活]             │
│  [💎 50钻石复活]             │
│  [重新开始]  [返回主页]      │
└─────────────────────────────┘
```

---

## UI组件设计

### TabBar (底部导航栏)

```javascript
class TabBar {
  tabs: [
    { id: 'task', icon: '📋', text: '任务' },
    { id: 'rank', icon: '🏆', text: '排行榜' },
    { id: 'friend', icon: '👥', text: '好友' },
    { id: 'profile', icon: '👤', text: '我' }
  ];
  activeTab: string;

  render(ctx): void;
  setActive(tabId): void;
}
```

### CatCard (猫咪卡片)

```javascript
class CatCard {
  cat: Cat;
  size: 'small' | 'medium' | 'large';
  showLevel: boolean;
  showStats: boolean;

  render(ctx, x, y): void;
  renderLocked(ctx, x, y): void;  // 未解锁状态
}
```

### ProgressBar (进度条)

```javascript
class ProgressBar {
  value: number;
  maxValue: number;
  color: string;
  backgroundColor: string;
  width: number;
  height: number;

  render(ctx, x, y): void;
  setValue(value): void;
}
```

### Popup (弹窗)

```javascript
class Popup {
  title: string;
  content: string | Component;
  buttons: Button[];
  onClose: Function;

  show(): void;
  hide(): void;
  render(ctx): void;
}
```

## 文件结构

```
src/games/cat-defense/
├── core/
│   ├── Cat.js              # 猫咪实体类
│   ├── Enemy.js            # 敌人实体类
│   ├── Projectile.js       # 投射物类(箭矢/魔法)
│   └── Effect.js           # 特效类
├── managers/
│   ├── GameManager.js      # 游戏状态管理器
│   ├── BattleManager.js    # 战斗管理器
│   ├── LevelManager.js     # 关卡管理器
│   ├── MergeManager.js     # 合成管理器
│   ├── ResourceManager.js  # 资源管理器(金币/钻石)
│   ├── WaveManager.js      # 波次管理器
│   └── CollectionManager.js # 图鉴/收藏管理器
├── data/
│   ├── cats.js             # 猫咪配置数据
│   ├── enemies.js          # 敌人配置数据
│   ├── levels.js           # 关卡配置
│   ├── skills.js           # 技能配置
│   └── shop.js             # 商店商品配置
├── ui/
│   ├── MainUI.js           # 主界面(首页)
│   ├── BattleUI.js         # 战斗界面
│   ├── MergeUI.js          # 合成界面
│   ├── CollectionUI.js     # 猫咪图鉴界面
│   ├── ShopUI.js           # 商店界面
│   ├── ResultUI.js         # 结算界面
│   ├── TaskUI.js           # 任务界面
│   └── components/         # UI组件
│       ├── CatCard.js      # 猫咪卡片组件
│       ├── EnemyCard.js    # 敌人信息组件
│       ├── ProgressBar.js  # 进度条组件
│       ├── TabBar.js       # 底部导航栏
│       └── Popup.js        # 弹窗组件
└── CatDefenseGame.js       # 游戏主入口
```

---

## 核心类设计

### 1. Cat (猫咪类)

```javascript
class Cat {
  // 基础属性
  id: string;
  level: number;        // 1-10
  class: 'warrior' | 'archer' | 'mage' | 'support';
  position: { x, y };
  gridPosition: { row, col };

  // 战斗属性
  hp: number;
  maxHp: number;
  attack: number;
  attackSpeed: number;  // 攻击间隔(ms)
  attackRange: number;  // 攻击范围
  lastAttackTime: number;

  // 状态
  target: Enemy | null;
  skillCooldown: number;

  // 方法
  update(deltaTime): void;
  attack(): Projectile | null;
  useSkill(): void;
  takeDamage(damage): void;
}
```

### 2. Enemy (敌人类)

```javascript
class Enemy {
  // 基础属性
  id: string;
  type: 'normal' | 'fast' | 'tank' | 'boss';
  position: { x, y };

  // 战斗属性
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;       // 到达终点造成的伤害
  reward: number;       // 击杀奖励金币

  // 状态
  pathIndex: number;    // 当前路径点索引
  effects: Effect[];    // 身上的效果(减速/中毒等)

  // 方法
  update(deltaTime): void;
  move(): void;
  takeDamage(damage): void;
  applyEffect(effect): void;
}
```

### 3. BattleManager (战斗管理器)

```javascript
class BattleManager {
  cats: Cat[];
  enemies: Enemy[];
  projectiles: Projectile[];
  grid: Grid;           // 8x6格子

  // 方法
  addCat(cat): void;
  removeCat(cat): void;
  spawnEnemy(enemy): void;
  update(deltaTime): void;
  checkCollisions(): void;
  findNearestEnemy(cat): Enemy;
  getGridCell(row, col): Cell;
}
```

### 4. LevelManager (关卡管理器)

```javascript
class LevelManager {
  currentLevel: number;
  currentWave: number;
  maxWave: number;
  lives: number;
  isBossWave: boolean;

  // 方法
  startLevel(levelId): void;
  nextWave(): void;
  getCurrentWaveConfig(): WaveConfig;
  checkWinCondition(): boolean;
  checkLoseCondition(): boolean;
}
```

### 5. MergeManager (合成管理器)

```javascript
class MergeManager {
  selectedCat: Cat | null;
  mergeTargets: Cat[];

  // 方法
  selectCat(cat): void;
  findMergeTargets(cat): Cat[];
  canMerge(cat1, cat2): boolean;
  performMerge(cat1, cat2): Cat;  // 返回新猫咪
}
```

### 6. GameManager (游戏状态管理器)

```javascript
class GameManager {
  currentScene: Scene;
  playerData: PlayerData;

  // 方法
  changeScene(sceneId): void;
  saveGame(): void;
  loadGame(): void;
  resetGame(): void;
}

class PlayerData {
  gold: number;
  diamond: number;
  level: number;
  exp: number;
  unlockedLevels: number[];
  collection: CatCollection;
  achievements: string[];
  dailyTasks: DailyTask[];
}
```

### 7. CollectionManager (图鉴管理器)

```javascript
class CollectionManager {
  collection: CatCollection;
  catTypes: CatType[];

  // 方法
  unlockCat(catId): void;
  getCatInfo(catId): CatInfo;
  upgradeCat(catId, materials): void;
  getAllUnlocked(): Cat[];
  filterByClass(classType): Cat[];
}
```

---

## 数据结构设计

### 猫咪配置 (data/cats.js)

```javascript
export const CAT_CLASSES = {
  warrior: {
    name: '战士',
    color: '#FF6B6B',
    baseHp: 150,
    baseAttack: 20,
    baseRange: 60,
    attackSpeed: 1200,
    skill: {
      name: '冲锋斩击',
      cooldown: 15000,
      effect: '对前方敌人造成200%伤害'
    }
  },
  archer: {
    name: '射手',
    color: '#4ECDC4',
    baseHp: 80,
    baseAttack: 35,
    baseRange: 180,
    attackSpeed: 800,
    skill: {
      name: '穿透箭矢',
      cooldown: 12000,
      effect: '箭矢穿透所有敌人'
    }
  },
  mage: {
    name: '法师',
    color: '#9B59B6',
    baseHp: 60,
    baseAttack: 25,
    baseRange: 150,
    attackSpeed: 1500,
    skill: {
      name: '魔法风暴',
      cooldown: 20000,
      effect: '范围伤害，攻击所有范围内敌人'
    }
  },
  support: {
    name: '辅助',
    color: '#F1C40F',
    baseHp: 70,
    baseAttack: 10,
    baseRange: 120,
    attackSpeed: 2000,
    skill: {
      name: '治愈光环',
      cooldown: 10000,
      effect: '治疗范围内所有猫咪15%生命值'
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
```

### 敌人配置 (data/enemies.js)

```javascript
export const ENEMY_TYPES = {
  normal: {
    name: '普通老鼠',
    hp: 50,
    speed: 40,
    damage: 1,
    reward: 5,
    color: '#8B7355'
  },
  fast: {
    name: '疾风鼠',
    hp: 30,
    speed: 80,
    damage: 1,
    reward: 8,
    color: '#A0522D'
  },
  tank: {
    name: '铁甲鼠',
    hp: 200,
    speed: 25,
    damage: 2,
    reward: 15,
    color: '#4A4A4A'
  },
  boss: {
    name: '鼠王',
    hp: 1000,
    speed: 20,
    damage: 3,
    reward: 100,
    color: '#8B0000'
  }
};

// 随关卡难度递增
export const LEVEL_DIFFICULTY = {
  enemyHpMultiplier: 1.2,    // 每关HP倍率
  enemySpeedMultiplier: 1.05, // 每关速度倍率
  waveEnemyCount: 5          // 每波增加敌人数量
};
```

### 关卡配置 (data/levels.js)

```javascript
export const LEVELS = [
  {
    id: 1,
    name: '新手村',
    waves: 10,
    path: [[0,2], [3,2], [3,4], [6,4], [6,1], [8,1]],
    waves: [
      { enemies: [{ type: 'normal', count: 5 }] },
      { enemies: [{ type: 'normal', count: 7 }] },
      { enemies: [{ type: 'normal', count: 5 }, { type: 'fast', count: 2 }] },
      { enemies: [{ type: 'normal', count: 8 }] },
      { enemies: [{ type: 'boss', count: 1 }], isBoss: true },
      // ... 更多波次
    ],
    startGold: 100,
    gridRows: 6,
    gridCols: 8
  },
  // ... 更多关卡
];
```

### 商店配置 (data/shop.js)

```javascript
export const SHOP_ITEMS = {
  // 每日免费礼包
  dailyFree: {
    reward: { gold: 50, exp: 20 },
    cooldown: 86400000, // 24小时
  },

  // 猫咪箱
  catBoxes: [
    {
      id: 'normal_box',
      name: '普通猫咪箱',
      cost: { type: 'gold', amount: 100 },
      rewards: {
        guaranteed: { catRarity: 'common' },
        chance: { rare: 0.1 } // 10%几率稀有
      }
    },
    {
      id: 'rare_box',
      name: '稀有猫咪箱',
      cost: { type: 'diamond', amount: 50 },
      rewards: {
        guaranteed: { catRarity: 'rare' },
        chance: { epic: 0.15, legendary: 0.03 }
      }
    }
  ],

  // 抽卡
  gacha: {
    singleCost: { type: 'diamond', amount: 100 },
    tenCost: { type: 'diamond', amount: 900 }, // 9折
    rates: {
      common: 0.60,
      rare: 0.25,
      epic: 0.12,
      legendary: 0.03
    }
  },

  // 钻石充值
  diamondPacks: [
    { diamonds: 60, price: 6 },
    { diamonds: 300, price: 30, bonus: 30 },
    { diamonds: 680, price: 68, bonus: 100 },
    { diamonds: 1980, price: 198, bonus: 400 }
  ]
};
```

### 任务配置 (data/tasks.js)

```javascript
export const DAILY_TASKS = [
  { id: 'win_3', desc: '胜利3次', target: 3, reward: { gold: 50 } },
  { id: 'merge_10', desc: '合成10次', target: 10, reward: { gold: 30 } },
  { id: 'kill_100', desc: '击败100只老鼠', target: 100, reward: { diamond: 10 } },
  { id: 'play_5', desc: '游玩5局', target: 5, reward: { gold: 40 } },
];

export const ACHIEVEMENTS = [
  { id: 'first_win', desc: '首次胜利', reward: { diamond: 20 } },
  { id: 'merge_master', desc: '合成100次', target: 100, reward: { diamond: 50 } },
  { id: 'cat_collector', desc: '解锁20种猫咪', target: 20, reward: { diamond: 100 } },
  { id: 'boss_slayer', desc: '击败10只BOSS', target: 10, reward: { diamond: 30 } },
];
```

### 图鉴数据结构

```javascript
class CatCollection {
  // 已解锁猫咪
  unlockedCats: Map<string, {
    catId: string;
    level: number;
    exp: number;
    unlockedAt: Date;
  }>;

  // 方法
  unlockCat(catId): void;
  upgradeCat(catId, exp): void;
  isUnlocked(catId): boolean;
  getCatLevel(catId): number;
}

// 猫咪稀有度
const RARITY = {
  common: { name: '普通', color: '#AAAAAA', expMultiplier: 1.0 },
  rare: { name: '稀有', color: '#4ECDC4', expMultiplier: 1.2 },
  epic: { name: '史诗', color: '#9B59B6', expMultiplier: 1.5 },
  legendary: { name: '传说', color: '#F1C40F', expMultiplier: 2.0 }
};
```

### 结算数据结构

```javascript
class BattleResult {
  isVictory: boolean;
  stars: number;           // 1-3星评价
  waveReached: number;
  totalWaves: number;

  // 统计数据
  stats: {
    enemiesKilled: number;
    mergeCount: number;
    damageDealt: number;
    damageTaken: number;
  };

  // 奖励
  rewards: {
    gold: number;
    exp: number;
    items: Item[];
  };

  // 双倍奖励(看广告后)
  doubleRewards(): void;
}
```

---

## 游戏流程

```
启动游戏
    ↓
[主界面] ←──────────────────────┐
    ↓                          │
┌───┴───┬───────┬───────┬─────┐│
│开始游戏│无尽模式│猫咪图鉴│商店 ││
└───┬───┴───────┴───────┴─────┘│
    ↓                          │
选择关卡                        │
    ↓                          │
[战斗界面]                      │
    ↓                          │
波次开始                        │
    ↓                          │
[战斗循环] ←───────────────┐    │
    ↓                     │    │
生成敌人 → 敌人移动 → 猫咪攻击  │    │
    ↓                     │    │
敌人死亡? → 获得金币         │    │
    ↓                     │    │
所有敌人清除? ─ 否 ─────────┘    │
    ↓ 是                          │
胜利条件? ─ 否 → 失败 → [结算界面]│
    ↓ 是                          │
[结算界面] ──────────────────────┘
```

### 界面跳转关系

```
主界面
  ├── 开始游戏 → 关卡选择 → 战斗界面
  ├── 无尽模式 → 战斗界面(无尽配置)
  ├── 猫咪图鉴 → 图鉴界面
  ├── 商店 → 商店界面
  ├── 任务 → 任务界面
  ├── 排行榜 → 排行界面
  ├── 好友 → 好友界面
  └── 我 → 个人中心

战斗界面
  ├── 暂停 → 暂停弹窗
  ├── 商店 → 购买猫咪弹窗
  ├── 合成 → 合成界面
  └── 结束 → 结算界面
```

## 合成系统

```
合成规则:
- 只能合成相同职业的猫咪
- 必须相同等级才能合成
- 合成后等级+1，属性提升
- 最高等级为Lv10

示例:
  [战士Lv1] + [战士Lv1] = [战士Lv2]
  [射手Lv3] + [射手Lv3] = [射手Lv4]
  [法师Lv2] + [法师Lv2] = [法师Lv3]
```

## 技术栈

- Canvas 2D 渲染
- 原生 JavaScript (ES6+)
- 微信小游戏 API
- 状态管理: 简单观察者模式

## 性能优化

1. **对象池**: 复用投射物和特效对象
2. **空间分区**: 格子化地图，减少碰撞检测
3. **帧率控制**: 固定时间步进，稳定60fps
4. **离屏渲染**: 预渲染静态UI元素

---

*可爱猫咪 + 策略塔防 = 无限乐趣*
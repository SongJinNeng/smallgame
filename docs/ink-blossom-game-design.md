# 《墨韵飞花》游戏设计文档

> 国风水墨风格弹幕射击游戏

## 一、游戏概述

### 1.1 核心概念
玩家控制一朵飘落的花瓣，在墨色弹幕中穿梭躲避，同时点击屏幕释放墨滴击碎敌方墨块。融合弹幕躲避与节奏射击的国风休闲游戏。

### 1.2 目标平台
- 微信小游戏（主要）
- 抖音小游戏（次要）

### 1.3 目标用户
- 弹幕游戏爱好者
- 国风美学爱好者
- 18-35岁休闲玩家

## 二、核心玩法

### 2.1 操作方式
```
移动：触摸拖动控制花瓣位置（自动飘动 + 手动控制）
攻击：点击屏幕空白处释放墨滴
技能：双击释放"墨花绽放"清屏技能（有冷却）
```

### 2.2 弹幕类型
```typescript
enum BulletType {
  INK_DOT = "ink_dot",       // 墨点：小圆点，密集
  INK_LINE = "ink_line",     // 墨线：直线弹幕
  INK_RING = "ink_ring",     // 墨环：环形弹幕
  INK_WAVE = "ink_wave",     // 墨波：波浪形弹幕
  INK_RAIN = "ink_rain",     // 墨雨：下落弹幕
}
```

### 2.3 敌方单位
```typescript
interface Enemy {
  id: number;
  type: "ink_block" | "ink_blob" | "boss";
  hp: number;
  position: Vec2;
  movePattern: "straight" | "wave" | "chase";
  shootPattern: "spray" | "aimed" | "ring";
  score: number;
}
```

### 2.4 连击系统
- 连续击中敌人累计连击数
- 连击越高，墨滴越大、伤害越高
- 被击中或长时间未击中，连击归零
- 连击里程碑特效：10连击/50连击/100连击

### 2.5 技能系统
```typescript
interface Skill {
  name: string;
  cooldown: number;        // 冷却时间（秒）
  duration: number;        // 持续时间
  effect: "clear" | "shield" | "slow" | "bomb";
}

// 初始技能
const SKILLS = {
  inkBlossom: { name: "墨花绽放", cooldown: 30, effect: "clear" },
  inkShield: { name: "墨盾护体", cooldown: 45, effect: "shield" },
  inkSlow: { name: "墨境缓流", cooldown: 60, effect: "slow" },
};
```

## 三、关卡设计

### 3.1 章节结构
```
第一章：初入墨境（教学）
  - 关卡1-1：基础移动（无弹幕）
  - 关卡1-2：基础射击（静止靶）
  - 关卡1-3：简单弹幕躲避
  - Boss：墨麒麟

第二章：落花流水
  - 关卡2-1~2-5：弹幕升级
  - Boss：墨凤凰

第三章：笔走龙蛇
  - 关卡3-1~3-5：高速弹幕
  - Boss：墨龙
```

### 3.2 Boss机制
```typescript
interface Boss {
  name: string;
  phases: BossPhase[];
  theme: string;           // 美术主题
}

interface BossPhase {
  hpThreshold: number;     // 触发血量百分比
  patterns: BulletPattern[];
  duration: number;
}

// Boss示例
const INK_KIRIN: Boss = {
  name: "墨麒麟",
  theme: "山峦叠嶂",
  phases: [
    { hpThreshold: 1.0, patterns: ["spray"], duration: 30 },
    { hpThreshold: 0.5, patterns: ["spray", "ring"], duration: 20 },
    { hpThreshold: 0.2, patterns: ["ring", "wave"], duration: 15 },
  ],
};
```

## 四、美术风格

### 4.1 视觉元素
- **背景**: 渐变墨色（深灰到浅灰）
- **玩家花瓣**: 淡粉色樱花花瓣，带墨边
- **墨滴**: 黑色圆点，带拖尾效果
- **弹幕**: 黑色墨点/墨线，带透明度变化
- **敌人**: 黑色不规则墨块

### 4.2 特效
- 击中敌人：墨迹飞溅
- 连击特效：墨色光晕
- 技能释放：墨花绽放粒子
- 被击中：花瓣颤抖 + 屏幕边缘泛红

### 4.3 UI风格
- 古风边框
- 朱砂红强调色
- 竖排文字（关卡名）
- 卷轴式分数显示

## 五、系统设计

### 5.1 核心模块
```
src/ink-blossom/
├── core/
│   ├── Petal.ts           # 玩家花瓣类
│   ├── Bullet.ts          # 弹幕类
│   ├── InkDrop.ts         # 墨滴（玩家攻击）类
│   ├── Enemy.ts           # 敌人类
│   └── CollisionSystem.ts # 碰撞检测
├── managers/
│   ├── BulletManager.ts   # 弹幕管理（生成、移动、回收）
│   ├── EnemyManager.ts    # 敌人管理
│   ├── ComboManager.ts    # 连击系统
│   ├── SkillManager.ts    # 技能系统
│   ├── LevelManager.ts    # 关卡管理
│   └── ScoreManager.ts    # 分数系统
├── patterns/
│   ├── BulletPattern.ts   # 弹幕模式基类
│   ├── SprayPattern.ts    # 喷射模式
│   ├── RingPattern.ts     # 环形模式
│   └── WavePattern.ts     # 波浪模式
├── bosses/
│   ├── Boss.ts            # Boss基类
│   ├── InkKirin.ts        # 墨麒麟
│   ├── InkPhoenix.ts      # 墨凤凰
│   └── InkDragon.ts       # 墨龙
├── ui/
│   ├── GameUI.ts          # 游戏主UI（分数、连击、技能CD）
│   ├── PauseUI.ts         # 暂停界面
│   └── ResultUI.ts        # 结算界面
└── data/
    └── levels/            # 关卡配置
```

### 5.2 碰撞检测（简化版）
```typescript
function checkCollision(
  a: { position: Vec2; radius: number },
  b: { position: Vec2; radius: number }
): boolean {
  const dist = Vec2.distance(a.position, b.position);
  return dist < a.radius + b.radius;
}

// 玩家花瓣被弹幕击中
function checkPlayerHit(
  player: Petal,
  bullets: Bullet[]
): Bullet | null {
  for (const bullet of bullets) {
    if (checkCollision(player, bullet)) {
      return bullet;
    }
  }
  return null;
}
```

### 5.3 弹幕生成示例
```typescript
// 环形弹幕
function createRingPattern(
  center: Vec2,
  count: number,
  speed: number
): Bullet[] {
  const bullets: Bullet[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count;
    bullets.push({
      position: center.clone(),
      velocity: Vec2.fromAngle(angle).multiply(speed),
      type: BulletType.INK_DOT,
    });
  }
  return bullets;
}
```

## 六、商业化设计

### 6.1 广告位
- 关卡失败：激励视频复活
- Boss战前：激励视频获得临时强化
- 结算界面：激励视频双倍分数

### 6.2 内购
- 去除广告
- 解锁花瓣皮肤
- 解锁技能槽位

### 6.3 社交
- 分享最高分
- 好友排行榜
- 每日挑战

## 七、开发计划

### Phase 1: 核心玩法（3天）
- [ ] 玩家花瓣控制
- [ ] 墨滴攻击
- [ ] 基础弹幕生成
- [ ] 碰撞检测

### Phase 2: 敌人与关卡（2天）
- [ ] 敌人类
- [ ] 关卡配置
- [ ] Boss基础框架

### Phase 3: 系统完善（2天）
- [ ] 连击系统
- [ ] 技能系统
- [ ] 分数系统

### Phase 4: UI与美术（2天）
- [ ] 游戏UI
- [ ] 特效系统
- [ ] 音效

### Phase 5: 打包发布（1天）
- [ ] 性能优化
- [ ] 微信小游戏构建
- [ ] 测试修复

---

**创建时间**: 2026-03-20
**创建者**: Clawd (OpenClaw AI Agent)
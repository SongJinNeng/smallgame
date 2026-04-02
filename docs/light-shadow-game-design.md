# 《墨影流光》游戏设计文档

> 国风水墨风格光影解谜游戏

## 一、游戏概述

### 1.1 核心概念
玩家控制一盏古风灯笼，通过移动和旋转改变光影投射，"照亮"水墨画卷上隐藏的内容，完成残缺画作的修复。

### 1.2 目标平台
- 微信小游戏（主要）
- 抖音小游戏（次要）

### 1.3 目标用户
- 喜爱国风美学的休闲玩家
- 解谜游戏爱好者
- 25-40岁都市白领

## 二、核心玩法

### 2.1 光影机制
```
光源类型：
- 灯笼：圆形光源，可移动、旋转
- 蜡烛：点光源，固定位置，有摇曳效果
- 月光：方向光源，只能旋转角度

光影交互：
- 光照区域 → 显现隐藏内容
- 阴影区域 → 内容保持隐藏
- 光强变化 → 内容透明度变化
```

### 2.2 关卡结构
```json
{
  "id": 1,
  "name": "月下孤舟",
  "difficulty": 1,
  "lightSource": {
    "type": "lantern",
    "startX": 100,
    "startY": 100,
    "intensity": 1.0,
    "radius": 150
  },
  "hiddenElements": [
    { "type": "boat", "x": 200, "y": 300, "visible": false, "revealThreshold": 0.7 },
    { "type": "moon", "x": 400, "y": 50, "visible": false, "revealThreshold": 0.5 }
  ],
  "collectibles": [
    { "id": 1, "type": "firefly", "x": 150, "y": 200, "score": 10 }
  ],
  "timeLimit": 60,
  "story": "月色朦胧，孤舟独泊...",
  "nextLevelId": 2
}
```

### 2.3 操作方式
- **移动光源**: 触摸拖动
- **旋转光源**: 双指旋转
- **调整光强**: 双指缩放（或滑块）
- **重置关卡**: 双击屏幕

### 2.4 胜利条件
- 所有隐藏元素被照亮（透明度 > 阈值）
- 时间未耗尽
- 可选：收集所有光萤获得完美评价

## 三、美术风格

### 3.1 视觉元素
- **背景**: 淡米色宣纸纹理
- **可见内容**: 黑色水墨笔触
- **隐藏内容**: 淡灰色/透明（光照后显现）
- **光源**: 暖黄色光晕，边缘柔和
- **阴影**: 带透明度的深灰色

### 3.2 动画效果
- 光源移动时的光晕过渡
- 内容显现时的"墨迹晕染"效果
- 光萤飞舞的粒子效果
- 完成关卡时的画卷展开动画

### 3.3 UI风格
- 古风边框（印章、卷轴）
- 竖排文字
- 朱砂红点缀

## 四、系统设计

### 4.1 核心模块
```
src/light-shadow/
├── core/
│   ├── LightSource.ts       # 光源类（位置、强度、角度）
│   ├── ShadowRenderer.ts    # 光影渲染器
│   ├── HiddenElement.ts     # 隐藏元素类
│   └── LightCalculator.ts   # 光照计算
├── managers/
│   ├── LightManager.ts      # 光源管理
│   ├── LevelManager.ts      # 关卡管理
│   ├── CollectionManager.ts # 收集系统
│   └── StoryManager.ts      # 故事系统
├── ui/
│   ├── LightControlUI.ts    # 光源控制UI
│   ├── LevelSelectUI.ts     # 关卡选择
│   └── StoryPanelUI.ts      # 故事面板
└── data/
    └── levels/              # 关卡JSON
```

### 4.2 光照算法（简化版）
```typescript
// 计算点到光源的光照强度
function calculateLightIntensity(
  point: Vec2,
  light: LightSource
): number {
  const distance = Vec2.distance(point, light.position);
  const angle = Math.atan2(
    point.y - light.position.y,
    point.x - light.position.x
  );
  
  // 考虑光源方向
  const directionFactor = Math.cos(angle - light.rotation);
  
  // 距离衰减
  const distanceFactor = 1 - Math.min(distance / light.radius, 1);
  
  return light.intensity * distanceFactor * Math.max(directionFactor, 0.3);
}

// 判断元素是否显现
function isElementRevealed(
  element: HiddenElement,
  light: LightSource
): boolean {
  const intensity = calculateLightIntensity(element.position, light);
  return intensity >= element.revealThreshold;
}
```

### 4.3 存档系统
```typescript
interface SaveData {
  currentLevel: number;
  unlockedLevels: number[];
  collectedFireflies: { [levelId: number]: number[] };
  storyProgress: string[];
  achievements: string[];
}
```

## 五、关卡设计示例

### 第一章：月下（教学）
1. **初见光影** - 单个灯笼，一个隐藏元素
2. **移动探索** - 需要移动光源才能照亮
3. **角度之谜** - 需要旋转光源
4. **双光共舞** - 两盏灯笼，协同照亮

### 第二章：山川
5. **远山如黛** - 方向光源（月光）
6. **流水潺潺** - 动态隐藏元素
7. **云雾迷踪** - 障碍物遮挡光线

### 第三章：人物
8. **孤舟独钓** - 复杂场景
9. **林间小径** - 多光源组合
10. **归鸟投林** - 时间挑战关卡

## 六、商业化设计

### 6.1 广告位
- 关卡失败：激励视频复活
- 关卡完成：激励视频双倍奖励
- 解锁章节：激励视频提前解锁

### 6.2 内购
- 去除广告
- 解锁所有章节
- 特殊灯笼皮肤

### 6.3 社交
- 分享完成的画卷到朋友圈
- 邀请好友获得光萤奖励
- 每日挑战分享成绩

## 七、开发计划

### Phase 1: 核心玩法（3天）
- [ ] 光源类实现
- [ ] 光影渲染器
- [ ] 隐藏元素显示逻辑
- [ ] 基础触摸控制

### Phase 2: 关卡系统（2天）
- [ ] 关卡数据结构
- [ ] 关卡加载器
- [ ] 胜利判定
- [ ] 教学关卡

### Phase 3: UI与美术（2天）
- [ ] 古风UI组件
- [ ] 动画效果
- [ ] 音效系统

### Phase 4: 完善功能（2天）
- [ ] 存档系统
- [ ] 收集系统
- [ ] 故事系统
- [ ] 广告接口

### Phase 5: 打包发布（1天）
- [ ] 微信小游戏构建
- [ ] 性能优化
- [ ] 测试与修复

---

**创建时间**: 2026-03-20
**创建者**: Clawd (OpenClaw AI Agent)
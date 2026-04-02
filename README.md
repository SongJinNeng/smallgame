# 《墨境逃脱》微信小游戏

一款国风水墨风格的休闲解谜游戏，采用一笔画玩法。

## 游戏简介

在《墨境逃脱》中，玩家需要通过手指滑动，一笔连接所有发光的竹子节点，帮助小熊猫回家。路径不可重复，需要避开移动的云雾障碍，收集朱砂红色的露珠。

## 技术栈

- **游戏引擎**: Cocos Creator 3.8+
- **开发语言**: TypeScript
- **目标平台**: 微信小游戏

## 项目结构

```
AIGame/
├── assets/
│   ├── scenes/                    # 场景文件
│   ├── scripts/
│   │   ├── data/
│   │   │   └── GameData.ts       # 数据类型定义
│   │   ├── managers/
│   │   │   ├── GameManager.ts    # 游戏主控制器
│   │   │   ├── GridManager.ts    # 网格管理
│   │   │   ├── LevelManager.ts   # 关卡管理
│   │   │   ├── UIManager.ts      # UI管理
│   │   │   ├── AdManager.ts      # 广告管理
│   │   │   └── SoundManager.ts   # 音效管理
│   │   ├── gameplay/
│   │   │   ├── TouchHandler.ts   # 触摸处理
│   │   │   ├── PathRenderer.ts   # 路径渲染
│   │   │   └── ObstacleController.ts # 障碍物控制
│   │   └── ui/
│   │       ├── HomeUI.ts         # 首页UI
│   │       ├── GameUI.ts         # 游戏UI
│   │       ├── PopupUI.ts        # 弹窗UI
│   │       └── SettingsUI.ts     # 设置UI
│   └── resources/
│       └── levels/
│           └── level1.json       # 关卡数据
└── README.md
```

## 核心功能

### 1. 一笔画玩法
- 从起点（小熊猫）开始滑动
- 只能水平或垂直移动
- 路径不可重复
- 必须覆盖所有节点

### 2. 障碍物系统
- 移动的云雾：半透明，缓慢飘动
- 触碰即失败

### 3. 收集物系统
- 朱砂红色露珠
- 收集获得分数和时间奖励

### 4. 时间机制
- "墨干"倒计时
- 时间耗尽即失败

### 5. 商业化预留
- 激励视频广告复活
- 内购移除广告（UI预留）

## 快速开始

### 环境要求

1. Cocos Creator 3.8 或更高版本
2. Node.js 16+
3. 微信开发者工具（用于小游戏发布）

### 运行步骤

1. **克隆项目**
   ```bash
   git clone <repository-url>
   cd AIGame
   ```

2. **用 Cocos Creator 打开项目**
   - 启动 Cocos Creator
   - 选择"打开其他项目"
   - 选择 `AIGame` 文件夹

3. **创建场景**
   在 Cocos Creator 中创建以下场景：
   - `assets/scenes/HomeScene.scene` - 首页场景
   - `assets/scenes/GameScene.scene` - 游戏场景

4. **设置场景节点**

   **HomeScene 节点结构**:
   ```
   Canvas
   ├── HomeUI (挂载 HomeUI.ts)
   ├── StartButton (Button)
   ├── SettingsButton (Button)
   └── SettingsPanel (挂载 SettingsUI.ts)
   ```

   **GameScene 节点结构**:
   ```
   Canvas
   ├── GameManager (挂载 GameManager.ts 及所有管理器)
   ├── GridManager (挂载 GridManager.ts)
   ├── TouchHandler (挂载 TouchHandler.ts)
   ├── PathRenderer (挂载 PathRenderer.ts, 添加 Graphics 组件)
   ├── ObstacleController (挂载 ObstacleController.ts)
   ├── GameUI (挂载 GameUI.ts)
   └── PopupUI (挂载 PopupUI.ts)
   ```

5. **运行预览**
   - 点击编辑器顶部的播放按钮
   - 选择浏览器预览或模拟器预览

### 微信小游戏发布

1. 在 Cocos Creator 中选择"项目" -> "构建发布"
2. 选择发布平台：微信小游戏
3. 配置构建选项：
   - 初始场景：HomeScene
   - 包体大小优化：勾选压缩
4. 点击"构建"
5. 构建完成后点击"运行"，会用微信开发者工具打开

## 关卡配置

关卡数据以 JSON 格式存储，字段说明：

```json
{
    "id": 1,                    // 关卡ID
    "name": "初入墨境",          // 关卡名称
    "gridSize": 6,              // 网格大小
    "nodes": [                  // 节点列表
        { "x": 0, "y": 0, "type": 2 }  // type: 0=空, 1=竹子, 2=起点, 3=终点, 4=落石
    ],
    "obstacles": [              // 障碍物列表
        {
            "id": 1,
            "type": 0,          // 0=云雾
            "startX": 2,
            "startY": 3,
            "endX": 4,
            "endY": 3,
            "speed": 0.3
        }
    ],
    "collectibles": [           // 收集物列表
        { "id": 1, "x": 2, "y": 1, "type": 1, "score": 50 }
    ],
    "timeLimit": 45,            // 时间限制（秒）
    "difficulty": 1,            // 难度 1-5
    "nextLevelId": 2            // 下一关ID
}
```

## 美术风格

游戏采用国风水墨风格：
- **主色调**: 黑白灰
- **点缀色**: 朱砂红（印章、露珠）
- **路径绘制**: 水墨笔触效果
- **节点**: 发光效果的圆形节点

## 开发状态

当前为 MVP（最小可行产品）版本，已实现：

- [x] 核心一笔画玩法
- [x] 网格系统和路径计算
- [x] 触摸绘制和回退功能
- [x] 水墨风格路径渲染（代码绘制）
- [x] 移动云雾障碍物
- [x] 露珠收集系统
- [x] 时间倒计时机制
- [x] UI界面和弹窗
- [x] 关卡数据管理
- [x] 广告接口预留
- [x] 存档系统

待实现：
- [ ] 完整的美术资源
- [ ] 音效系统
- [ ] 更多关卡
- [ ] 好友排行榜
- [ ] 分享功能
- [ ] 内购系统

## 许可证

MIT License

## 联系方式

如有问题或建议，欢迎提 Issue。"# smallgame" 

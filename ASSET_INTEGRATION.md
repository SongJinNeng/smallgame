# 游戏美术资源集成指南

## 📥 已生成的图片（2026-03-24）

### Boss 角色图片

| 角色 | 文件名 | 下载链接 |
|------|--------|----------|
| 麒麟Boss | boss-kirin.png | [下载](https://s3.siliconflow.cn/default/outputs/2xwcaxnycekxi_10872ee4852ef7958fea111a...) |
| 凤凰Boss | boss-phoenix.png | [下载](https://s3.siliconflow.cn/default/outputs/2dxfap0kxoxk8_c1e392f921638e87b95bf68b...) |
| 龙Boss | boss-dragon.png | [下载](https://s3.siliconflow.cn/default/outputs/2f76nx6kx42ki_9ede0da82e1d1303d7eb7c3e...) |

### 背景图片

| 场景 | 文件名 | 下载链接 |
|------|--------|----------|
| 主菜单背景 | main-menu-bg.png | [下载](https://s3.siliconflow.cn/default/outputs/27yqfr0m7bgtm_2eea1e8eab3317a21087dbd7...) |

---

## 📁 资源目录结构

```
D:\work\Open\AIGame\assets\
├── textures\
│   ├── bg-main-menu.png      (主菜单背景)
│   ├── bg-level-1.png        (第1关背景)
│   ├── bg-level-2.png        (第2关背景)
│   └── ...
├── sprites\
│   ├── boss-kirin.png        (麒麟Boss)
│   ├── boss-phoenix.png      (凤凰Boss)
│   ├── boss-dragon.png       (龙Boss)
│   ├── item-heal.png         (回血道具)
│   ├── item-shield.png       (护盾道具)
│   └── ...
└── ui\
    ├── title-logo.png
    ├── button-normal.png
    └── ...
```

---

## 🔧 集成步骤

### 步骤 1：下载图片

1. 点击上方下载链接
2. 浏览器会打开图片
3. 右键 → "另存为"
4. 保存到对应目录

### 步骤 2：放置图片

将下载的图片移动到：
```
D:\work\Open\AIGame\assets\
```

### 步骤 3：在 Cocos Creator 中导入

1. 打开 Cocos Creator
2. 打开项目 `D:\work\Open\AIGame`
3. assets 文件夹会自动刷新
4. 图片会显示在资源面板中

### 步骤 4：在场景中使用

在 Cocos Creator 中：
1. 打开场景文件
2. 选择需要的节点
3. 在属性面板中点击 Sprite 的属性
4. 选择对应的图片资源

---

## 🎮 使用配置

在代码中使用：

```typescript
import { AssetConfig, assetLoader } from './config/AssetConfig';

// 加载所有资源
await assetLoader.preloadAll();

// 使用资源
const sprite = node.getComponent(cc.Sprite);
sprite.spriteFrame = assetLoader.getAsset(AssetConfig.backgrounds.mainMenu);
```

---

## 📝 后续生成更多图片

如需生成更多图片（如关卡背景、道具图标），运行：

```bash
node C:\Users\jjsyF\.qclaw\workspace\gen-assets-v3.js
```

或在代码中添加更多资源到生成列表。

---

**生成时间**：2026-03-24
**API**：硅基流动 (Kwai-Kolors/Kolors)

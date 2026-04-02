# 微信小游戏发布指南

## 📋 发布前检查清单

### ✅ 代码检查
- [ ] 游戏逻辑完整
- [ ] 所有 UI 组件连接正确
- [ ] 资源文件齐全（图片、音频）
- [ ] 配置文件正确

### ✅ 微信小程序后台配置
- [ ] 注册微信小程序账号
- [ ] 创建小游戏项目
- [ ] 获取 AppID
- [ ] 配置服务器域名（如有需要）
- [ ] 配置业务域名（如有需要）

---

## 🚀 发布流程

### 步骤 1：获取 AppID

1. 访问 [微信公众平台](https://mp.weixin.qq.com/)
2. 注册小程序账号（选择"小游戏"类目）
3. 获取 AppID（格式：wxxxxxxxxxxxxxxxx）

### 步骤 2：更新配置

编辑 `project.config.json`，替换 `appid`：

```json
{
  "appid": "你的真实AppID"
}
```

### 步骤 3：在 Cocos Creator 中发布

1. 打开 Cocos Creator
2. 打开项目：`D:\work\Open\AIGame`
3. 菜单：项目 → 构建发布
4. 选择平台：**微信小游戏**
5. 点击"构建"
6. 构建完成后，点击"生成二维码"

### 步骤 4：真机测试

1. 手机打开微信
2. 扫描构建生成的二维码
3. 测试游戏功能

### 步骤 5：提交审核

1. 在微信公众平台上传代码
2. 填写版本信息
3. 提交审核（通常 1-7 天）

### 步骤 6：发布上线

审核通过后，点击"发布"

---

## 🔧 常用配置

### 广告位 ID（可选）

需要在微信后台创建：

| 广告类型 | 用途 | 申请位置 |
|---------|------|----------|
| 激励视频 | 复活、领取奖励 | 流量主 → 激励视频 |
| Banner | 底部常驻 | 流量主 → Banner |
| 插屏 | 关卡结束后 | 流量主 → 插屏 |

### 分享配置

在 `WxAdapter.ts` 中配置分享文案：

```typescript
wx.onShareAppMessage(() => ({
    title: '一起来玩《墨韵飞花》！',
    imageUrl: 'assets/share/cover.png',
    query: 'from=friend'
}));
```

---

## 📁 项目文件结构

```
D:\work\Open\AIGame\
├── src\ink-blossom\
│   ├── InkBlossomMiniGame.ts   # 微信小游戏入口
│   ├── platform\               # 平台适配
│   │   └── WxAdapter.ts        # 微信API适配
│   ├── config\
│   │   └── AssetConfig.ts      # 资源配置
│   └── ...
├── assets\                     # 游戏资源（图、音频）
│   ├── textures\               # 背景图片
│   ├── sprites\                # 精灵图片
│   ├── audio\                 # 音频文件
│   └── ui\                    # UI资源
├── project.config.json         # 微信项目配置
├── game.js                    # Cocos构建输出
└── ...
```

---

## ⚠️ 常见问题

### Q: 构建失败
**A**: 检查 Node.js 版本（推荐 18+），检查 Cocos Creator 版本

### Q: 真机无法加载资源
**A**: 检查 `resources` 目录是否包含在发布包中

### Q: 分享功能不生效
**A**: 确保在微信后台启用"分享"能力

### Q: 广告不显示
**A**: 
1. 检查广告位 ID 是否正确
2. 确保已开通流量主
3. 测试环境可能不显示广告

---

## 📞 技术支持

- **Cocos Creator 文档**: https://docs.cocos.com/creator/
- **微信小游戏文档**: https://developers.weixin.qq.com/minigame/
- **问题排查**: 查看 Cocos Creator 控制台输出

---

**文档更新**: 2026-03-24
**适用版本**: Cocos Creator 3.8+

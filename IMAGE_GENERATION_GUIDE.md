# 微信小游戏UI图片生成指南

## 说明
由于无法直接生成PNG文件，我们创建了一个HTML页面来展示所有UI图片的设计概念。请按照以下步骤生成实际的PNG图片。

## 如何生成图片

### 方法1：使用浏览器开发者工具
1. 在Chrome/Firefox等现代浏览器中打开 design_images.html 文件
2. 对每个canvas元素：
   - 右键点击画布
   - 选择"检查元素"或"Inspect"
   - 在开发者工具中右键点击canvas标签
   - 选择"Save as PNG"或"Save image as"

### 方法2：使用JavaScript自动保存
在浏览器控制台中运行以下代码来保存每个画布为图片：

```javascript
// 保存背景图片
function downloadCanvas(id, filename) {
    const canvas = document.getElementById(id);
    const link = document.createElement('a');
    link.download = filename;
    link.href = canvas.toDataURL('image/png');
    link.click();
}

// 依次保存所有图片
downloadCanvas('background', 'background.png');
downloadCanvas('title', 'title.png');
downloadCanvas('btnJump', 'btn_jump.png');
downloadCanvas('btnMole', 'btn_mole.png');
downloadCanvas('btnWaterSort', 'btn_water_sort.png');
```

### 方法3：使用截图工具
1. 打开 design_images.html 文件
2. 使用截图工具截取每个画布区域
3. 裁剪为合适的尺寸并保存为PNG格式

## 图片规格
- background.png: 推荐尺寸 400x600 (可根据设备屏幕调整)
- title.png: 250x80
- btn_jump.png: 220x80
- btn_mole.png: 220x80
- btn_water_sort.png: 220x80

## 设计特点
- 卡通扁平风格
- 渐变色彩搭配
- 圆角矩形设计
- 阴影效果增强立体感
- 清晰易读的文字

## 替换步骤
1. 生成上述PNG图片文件
2. 将它们复制到项目目录: src/assets/images/
3. 替换原有的占位符图片文件
4. 确保文件名完全一致
5. 重新启动微信开发者工具

这样就能解决"Failed to load image: background"等图片加载错误问题。
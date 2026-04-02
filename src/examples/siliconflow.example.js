/**
 * 硅基流动图片生成使用示例
 * 在微信小游戏或其他环境中使用
 */

// 引入服务
const { siliconFlowService } = require('./services/siliconflow.service');

// ============================================
// 示例 1: 基础图片生成
// ============================================
async function basicGenerateExample() {
  try {
    const result = await siliconFlowService.generateImage({
      prompt: '一只可爱的卡通猫咪，扁平风格，蓝色背景',
      size: '512x512',
    });

    console.log('生成的图片URL:', result.data[0].url);
    return result;
  } catch (error) {
    console.error('生成失败:', error);
  }
}

// ============================================
// 示例 2: 使用不同模型生成
// ============================================
async function modelSelectExample() {
  const models = siliconFlowService.getAvailableModels();

  try {
    // 使用 FLUX.1-dev-Free 模型 (质量更好，速度稍慢)
    const result = await siliconFlowService.generateImage({
      prompt: '游戏UI按钮，绿色渐变，圆角矩形，写有"开始游戏"',
      model: models.fluxDevFree,
      size: '512x256',
    });

    console.log('生成的图片:', result.data[0].url);
    return result;
  } catch (error) {
    console.error('生成失败:', error);
  }
}

// ============================================
// 示例 3: 生成游戏UI元素
// ============================================
async function generateGameUI() {
  const uiElements = [
    { name: 'btn_start', prompt: '游戏开始按钮，绿色渐变，圆角，扁平风格，写有"开始"' },
    { name: 'btn_pause', prompt: '游戏暂停按钮，橙色渐变，圆角，扁平风格，写有"暂停"' },
    { name: 'btn_restart', prompt: '重新开始按钮，蓝色渐变，圆角，扁平风格，写有"重玩"' },
    { name: 'bg_main', prompt: '游戏主菜单背景，渐变蓝色天空，卡通云朵装饰，扁平风格' },
  ];

  const results = [];

  for (const element of uiElements) {
    try {
      console.log(`正在生成: ${element.name}...`);
      const result = await siliconFlowService.generateImage({
        prompt: element.prompt,
        size: '512x256',
      });
      results.push({
        name: element.name,
        url: result.data[0].url,
      });
      console.log(`${element.name} 生成完成!`);
    } catch (error) {
      console.error(`${element.name} 生成失败:`, error);
    }
  }

  return results;
}

// ============================================
// 示例 4: 在微信小游戏中生成并保存图片
// ============================================
async function generateAndSaveToGame() {
  try {
    // 生成图片并保存到微信小游戏临时目录
    const tempPath = await siliconFlowService.generateAndSave({
      prompt: '游戏角色头像，可爱卡通风格',
      size: '256x256',
    });

    console.log('图片已保存到:', tempPath);

    // 在游戏中使用这个图片
    // 例如: ctx.drawImage(tempPath, x, y, width, height);

    return tempPath;
  } catch (error) {
    console.error('生成保存失败:', error);
  }
}

// ============================================
// 示例 5: 带参数的高级生成
// ============================================
async function advancedGenerateExample() {
  try {
    const result = await siliconFlowService.generateImage({
      prompt: '一只可爱的卡通小狗在草地上玩耍，阳光明媚，卡通风格',
      negative_prompt: '低质量, 模糊, 变形',  // 负向提示词
      size: '1024x1024',
      guidance_scale: 7.5,      // 引导系数，越高越贴近提示词
      num_inference_steps: 20,   // 推理步数，越高质量越好但越慢
      seed: 12345,               // 固定种子可以复现相同结果
    });

    console.log('高级生成结果:', result.data[0].url);
    return result;
  } catch (error) {
    console.error('高级生成失败:', error);
  }
}

// ============================================
// 导出示例函数
// ============================================
module.exports = {
  basicGenerateExample,
  modelSelectExample,
  generateGameUI,
  generateAndSaveToGame,
  advancedGenerateExample,
};
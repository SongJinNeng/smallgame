/**
 * 硅基流动 API 配置
 * 文档: https://docs.siliconflow.cn/cn/api-reference/images/images-generations
 */

const SILICON_FLOW_CONFIG = {
  // API 基础地址
  baseUrl: 'https://api.siliconflow.cn/v1',

  // API Key - 请替换为你自己的 Key
  apiKey: 'sk-ormecjbuxyotpevdzfzsgilklhtzxbnhugltsizilmsorobx',

  // 图片生成模型列表 (免费模型)
  models: {
    // 快手可图 - 推荐，速度快
    kolors: 'Kwai-Kolors/Kolors',
    // FLUX.1-schnell - 快速生成
    fluxSchnell: 'black-forest-labs/FLUX.1-schnell',
    // FLUX.1-dev - 高质量
    fluxDev: 'black-forest-labs/FLUX.1-dev',
  },

  // 默认配置
  defaults: {
    model: 'Kwai-Kolors/Kolors',
    size: '1024x1024',
    n: 1,
  }
};

// 支持的图片尺寸
const SUPPORTED_SIZES = [
  '256x256',
  '512x512',
  '1024x1024',
  '1024x576',  // 16:9
  '576x1024',  // 9:16
  '768x768',
  '768x512',
  '512x768',
];

module.exports = {
  SILICON_FLOW_CONFIG,
  SUPPORTED_SIZES
};
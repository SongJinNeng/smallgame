/**
 * 硅基流动图片生成服务
 * API 文档: https://docs.siliconflow.cn/cn/api-reference/images/images-generations
 */

const { SILICON_FLOW_CONFIG, SUPPORTED_SIZES } = require('./siliconflow.config');

class SiliconFlowImageService {
  constructor() {
    this.config = SILICON_FLOW_CONFIG;
    this.baseUrl = this.config.baseUrl;
    this.apiKey = this.config.apiKey;
  }

  /**
   * 生成图片
   * @param {Object} options - 生成选项
   * @param {string} options.prompt - 图片描述 (必填)
   * @param {string} [options.model] - 模型名称
   * @param {string} [options.size] - 图片尺寸
   * @param {number} [options.n] - 生成数量
   * @param {string} [options.negative_prompt] - 负向提示词
   * @param {number} [options.seed] - 随机种子
   * @param {number} [options.guidance_scale] - 引导系数
   * @param {number} [options.num_inference_steps] - 推理步数
   * @returns {Promise<Object>} - 生成结果
   */
  async generateImage(options) {
    const {
      prompt,
      model = this.config.defaults.model,
      size = this.config.defaults.size,
      n = this.config.defaults.n,
      negative_prompt,
      seed,
      guidance_scale,
      num_inference_steps,
    } = options;

    if (!prompt) {
      throw new Error('prompt 是必填参数');
    }

    if (!SUPPORTED_SIZES.includes(size)) {
      console.warn(`尺寸 ${size} 可能不被支持，支持的尺寸: ${SUPPORTED_SIZES.join(', ')}`);
    }

    const requestBody = {
      model,
      prompt,
      size,
      n,
    };

    // 添加可选参数
    if (negative_prompt) requestBody.negative_prompt = negative_prompt;
    if (seed !== undefined) requestBody.seed = seed;
    if (guidance_scale !== undefined) requestBody.guidance_scale = guidance_scale;
    if (num_inference_steps !== undefined) requestBody.num_inference_steps = num_inference_steps;

    try {
      const response = await fetch(`${this.baseUrl}/images/generations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`API 请求失败: ${response.status} - ${JSON.stringify(errorData)}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('图片生成失败:', error);
      throw error;
    }
  }

  /**
   * 生成图片并下载为临时文件 (微信小游戏环境)
   * @param {Object} options - 生成选项
   * @param {string} [options.savePath] - 保存路径 (可选，不填则自动生成)
   * @returns {Promise<string>} - 临时文件路径
   */
  async generateAndSave(options, savePath) {
    const result = await this.generateImage(options);

    if (!result.data || !result.data[0]) {
      throw new Error('生成结果中没有图片数据');
    }

    const imageUrl = result.data[0].url;

    // 下载图片到本地
    const fs = wx.getFileSystemManager();
    const tempPath = savePath || `${wx.env.USER_DATA_PATH}/generated_${Date.now()}.png`;

    return new Promise((resolve, reject) => {
      wx.downloadFile({
        url: imageUrl,
        filePath: tempPath,
        success: (res) => {
          resolve(res.tempFilePath || res.filePath);
        },
        fail: (err) => {
          reject(new Error(`下载图片失败: ${err.errMsg}`));
        }
      });
    });
  }

  /**
   * 获取可用的模型列表
   * @returns {Object} - 模型列表
   */
  getAvailableModels() {
    return this.config.models;
  }

  /**
   * 获取支持的图片尺寸
   * @returns {string[]} - 尺寸列表
   */
  getSupportedSizes() {
    return SUPPORTED_SIZES;
  }

  /**
   * 设置 API Key
   * @param {string} apiKey - 新的 API Key
   */
  setApiKey(apiKey) {
    this.apiKey = apiKey;
    this.config.apiKey = apiKey;
  }
}

// 创建单例实例
const siliconFlowService = new SiliconFlowImageService();

module.exports = {
  SiliconFlowImageService,
  siliconFlowService,
};
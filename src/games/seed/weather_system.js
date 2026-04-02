/**
 * 种子养成游戏 - 天气系统
 * 实现多种天气类型及其对植物成长的影响
 */

// 天气类型定义
export const WeatherTypes = {
  SUNNY: {
    id: 'sunny',
    name: '晴天',
    icon: '☀️',
    description: '阳光明媚，适合生长',
    growthModifier: 1.0,
    waterDecayModifier: 1.0,
    specialEffect: null,
    bgColor: ['#87CEEB', '#E0F7FA'],
    particleColor: null,
  },
  RAINY: {
    id: 'rainy',
    name: '雨天',
    icon: '🌧️',
    description: '细雨绵绵，自动浇水',
    growthModifier: 1.3,
    waterDecayModifier: 0, // 不消耗水分
    specialEffect: 'auto_water',
    bgColor: ['#778899', '#B0C4DE'],
    particleColor: '#4169E1',
  },
  STORM: {
    id: 'storm',
    name: '暴雨',
    icon: '⛈️',
    description: '暴雨倾盆，需保护植物',
    growthModifier: 1.5,
    waterDecayModifier: 0,
    specialEffect: 'need_protection',
    healthRisk: 0.1,
    bgColor: ['#4A4A4A', '#696969'],
    particleColor: '#1C1C1C',
  },
  RAINBOW: {
    id: 'rainbow',
    name: '彩虹天',
    icon: '🌈',
    description: '彩虹出现，收获翻倍',
    growthModifier: 1.0,
    waterDecayModifier: 1.0,
    specialEffect: 'double_reward',
    bgColor: ['#87CEEB', '#FFF8DC'],
    particleColor: 'rainbow',
  },
  MOONLIGHT: {
    id: 'moonlight',
    name: '月光夜',
    icon: '🌙',
    description: '月光如水，高等级概率提升',
    growthModifier: 0.8,
    waterDecayModifier: 0.8,
    specialEffect: 'high_level_boost',
    bgColor: ['#191970', '#2F2F4F'],
    particleColor: '#C0C0C0',
  },
  METEOR: {
    id: 'meteor',
    name: '流星雨',
    icon: '☄️',
    description: '流星划过，下次购买半价',
    growthModifier: 1.0,
    waterDecayModifier: 1.0,
    specialEffect: 'half_price_next',
    bgColor: ['#0D0D2B', '#1A1A3E'],
    particleColor: '#FFD700',
  },
  CHAOS: {
    id: 'chaos',
    name: '混沌风暴',
    icon: '🌀',
    description: '混沌涌动，可能变异',
    growthModifier: 0.5 + Math.random(), // 随机0.5-1.5
    waterDecayModifier: 0.5 + Math.random(),
    specialEffect: 'mutation_chance',
    bgColor: ['#2D1B4E', '#4A235A'],
    particleColor: '#9B59B6',
  },
};

// 天气概率权重（影响出现频率）
const WEATHER_WEIGHTS = {
  sunny: 30,
  rainy: 15,
  storm: 5,
  rainbow: 3,
  moonlight: 12,
  meteor: 5,
  chaos: 3,
};

// 天气持续时间配置（毫秒）
const WEATHER_DURATION = {
  min: 30000, // 30秒
  max: 90000, // 90秒
};

/**
 * 天气系统类
 */
export class WeatherSystem {
  constructor() {
    this.currentWeather = WeatherTypes.SUNNY;
    this.weatherStartTime = Date.now();
    this.weatherDuration = this.getRandomDuration();
    this.transitionProgress = 0;
    this.particles = [];
    this.lightningTimer = 0;
    this.isLightning = false;

    // 特殊效果状态
    this.halfPriceActive = false;
    this.doubleRewardActive = false;
  }

  /**
   * 获取随机天气持续时间
   */
  getRandomDuration() {
    return WEATHER_DURATION.min + Math.random() * (WEATHER_DURATION.max - WEATHER_DURATION.min);
  }

  /**
   * 随机选择新天气
   */
  selectRandomWeather() {
    const weights = Object.entries(WEATHER_WEIGHTS);
    const totalWeight = weights.reduce((sum, [, w]) => sum + w, 0);
    let random = Math.random() * totalWeight;

    for (const [weatherId, weight] of weights) {
      random -= weight;
      if (random <= 0) {
        return Object.values(WeatherTypes).find(w => w.id === weatherId) || WeatherTypes.SUNNY;
      }
    }

    return WeatherTypes.SUNNY;
  }

  /**
   * 切换到新天气
   */
  changeWeather() {
    const newWeather = this.selectRandomWeather();
    this.currentWeather = newWeather;
    this.weatherStartTime = Date.now();
    this.weatherDuration = this.getRandomDuration();
    this.transitionProgress = 0;

    // 重置特殊效果
    if (newWeather.specialEffect === 'double_reward') {
      this.doubleRewardActive = true;
    }
    if (newWeather.specialEffect === 'half_price_next') {
      this.halfPriceActive = true;
    }

    return newWeather;
  }

  /**
   * 使用半价效果
   */
  useHalfPrice() {
    if (this.halfPriceActive) {
      this.halfPriceActive = false;
      return true;
    }
    return false;
  }

  /**
   * 使用双倍奖励效果
   */
  useDoubleReward() {
    if (this.doubleRewardActive) {
      this.doubleRewardActive = false;
      return true;
    }
    return false;
  }

  /**
   * 更新天气状态
   * @param {number} deltaTime 时间增量（毫秒）
   */
  update(deltaTime) {
    const now = Date.now();
    const elapsed = now - this.weatherStartTime;

    // 检查是否需要切换天气
    if (elapsed >= this.weatherDuration) {
      this.changeWeather();
    }

    // 计算过渡进度（用于淡入淡出效果）
    this.transitionProgress = Math.min(1, elapsed / 2000);

    // 更新粒子
    this.updateParticles(deltaTime);

    // 更新闪电（暴雨天气）
    if (this.currentWeather.id === 'storm') {
      this.updateLightning(deltaTime);
    }
  }

  /**
   * 更新天气粒子
   */
  updateParticles(deltaTime) {
    const weather = this.currentWeather;

    // 根据天气类型生成粒子
    if (weather.id === 'rainy' || weather.id === 'storm') {
      this.generateRainParticles();
    } else if (weather.id === 'meteor') {
      this.generateMeteorParticles();
    } else if (weather.id === 'chaos') {
      this.generateChaosParticles();
    }

    // 更新粒子位置
    this.particles = this.particles.filter(p => {
      p.x += p.vx * (deltaTime / 16);
      p.y += p.vy * (deltaTime / 16);
      p.life -= deltaTime;
      p.alpha = Math.max(0, p.life / p.maxLife);

      return p.life > 0 && p.y < 800;
    });
  }

  /**
   * 生成雨滴粒子
   */
  generateRainParticles() {
    if (this.particles.length < 100) {
      for (let i = 0; i < 3; i++) {
        this.particles.push({
          x: Math.random() * 500,
          y: -10,
          vx: -2,
          vy: 8 + Math.random() * 4,
          size: 2 + Math.random() * 2,
          life: 3000,
          maxLife: 3000,
          alpha: 1,
          type: 'rain',
        });
      }
    }
  }

  /**
   * 生成流星粒子
   */
  generateMeteorParticles() {
    if (this.particles.length < 20 && Math.random() < 0.05) {
      this.particles.push({
        x: 100 + Math.random() * 300,
        y: -10,
        vx: 3 + Math.random() * 2,
        vy: 5 + Math.random() * 3,
        size: 3 + Math.random() * 3,
        life: 2000,
        maxLife: 2000,
        alpha: 1,
        type: 'meteor',
        trail: [],
      });
    }
  }

  /**
   * 生成混沌粒子
   */
  generateChaosParticles() {
    if (this.particles.length < 50 && Math.random() < 0.1) {
      this.particles.push({
        x: Math.random() * 500,
        y: Math.random() * 600,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4,
        size: 2 + Math.random() * 4,
        life: 2000,
        maxLife: 2000,
        alpha: 1,
        type: 'chaos',
        hue: Math.random() * 360,
      });
    }
  }

  /**
   * 更新闪电效果
   */
  updateLightning(deltaTime) {
    this.lightningTimer -= deltaTime;

    if (this.lightningTimer <= 0) {
      // 随机触发闪电
      if (Math.random() < 0.02) {
        this.isLightning = true;
        this.lightningTimer = 100 + Math.random() * 200;
      }
    } else if (this.lightningTimer <= 0) {
      this.isLightning = false;
      this.lightningTimer = 3000 + Math.random() * 5000;
    }
  }

  /**
   * 获取成长速度修正
   */
  getGrowthModifier() {
    return this.currentWeather.growthModifier;
  }

  /**
   * 获取水分衰减修正
   */
  getWaterDecayModifier() {
    return this.currentWeather.waterDecayModifier;
  }

  /**
   * 检查是否需要保护
   */
  needsProtection() {
    return this.currentWeather.specialEffect === 'need_protection';
  }

  /**
   * 获取健康风险
   */
  getHealthRisk() {
    return this.currentWeather.healthRisk || 0;
  }

  /**
   * 检查是否有自动浇水
   */
  hasAutoWater() {
    return this.currentWeather.specialEffect === 'auto_water';
  }

  /**
   * 检查是否有高等级提升
   */
  hasHighLevelBoost() {
    return this.currentWeather.specialEffect === 'high_level_boost';
  }

  /**
   * 检查是否有变异机会
   */
  hasMutationChance() {
    return this.currentWeather.specialEffect === 'mutation_chance';
  }

  /**
   * 绘制天气效果
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  draw(ctx, width, height) {
    const weather = this.currentWeather;

    // 绘制背景渐变
    const bgGradient = ctx.createLinearGradient(0, 0, 0, height * 0.6);
    bgGradient.addColorStop(0, weather.bgColor[0]);
    bgGradient.addColorStop(1, weather.bgColor[1]);
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, width, height * 0.6);

    // 绘制天气图标
    ctx.font = '32px Arial';
    ctx.fillText(weather.icon, 20, 40);

    // 绘制天气名称
    ctx.font = 'bold 16px Arial';
    ctx.fillStyle = '#fff';
    ctx.fillText(weather.name, 55, 38);

    // 绘制天气描述
    ctx.font = '12px Arial';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText(weather.description, 55, 55);

    // 绘制粒子效果
    this.drawParticles(ctx);

    // 绘制闪电
    if (this.isLightning) {
      this.drawLightning(ctx, width, height);
    }

    // 绘制彩虹
    if (weather.id === 'rainbow') {
      this.drawRainbow(ctx, width, height);
    }

    // 绘制月亮
    if (weather.id === 'moonlight') {
      this.drawMoon(ctx, width);
    }
  }

  /**
   * 绘制粒子
   */
  drawParticles(ctx) {
    this.particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.alpha;

      if (p.type === 'rain') {
        ctx.strokeStyle = '#4169E1';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 3, p.y - p.vy * 3);
        ctx.stroke();
      } else if (p.type === 'meteor') {
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();

        // 绘制尾迹
        ctx.strokeStyle = 'rgba(255, 215, 0, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 10, p.y - p.vy * 10);
        ctx.stroke();
      } else if (p.type === 'chaos') {
        ctx.fillStyle = `hsl(${p.hue}, 70%, 60%)`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    });
  }

  /**
   * 绘制闪电
   */
  drawLightning(ctx, width, height) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = '#FFF';
    ctx.lineWidth = 3;
    ctx.beginPath();

    let x = Math.random() * width;
    let y = 0;

    ctx.moveTo(x, y);

    while (y < height * 0.5) {
      x += (Math.random() - 0.5) * 50;
      y += 20 + Math.random() * 30;
      ctx.lineTo(x, y);
    }

    ctx.stroke();
    ctx.restore();
  }

  /**
   * 绘制彩虹
   */
  drawRainbow(ctx, width, height) {
    const centerX = width / 2;
    const centerY = height * 0.8;
    const colors = ['#FF0000', '#FF7F00', '#FFFF00', '#00FF00', '#0000FF', '#4B0082', '#9400D3'];

    ctx.save();
    ctx.globalAlpha = 0.5;

    colors.forEach((color, i) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 200 - i * 10, Math.PI, 0, true);
      ctx.stroke();
    });

    ctx.restore();
  }

  /**
   * 绘制月亮
   */
  drawMoon(ctx, width) {
    const moonX = width - 60;
    const moonY = 60;

    ctx.save();

    // 月光光晕
    const glowGradient = ctx.createRadialGradient(moonX, moonY, 0, moonX, moonY, 50);
    glowGradient.addColorStop(0, 'rgba(255, 255, 200, 0.3)');
    glowGradient.addColorStop(1, 'rgba(255, 255, 200, 0)');
    ctx.fillStyle = glowGradient;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 50, 0, Math.PI * 2);
    ctx.fill();

    // 月亮本体
    const moonGradient = ctx.createRadialGradient(moonX - 5, moonY - 5, 0, moonX, moonY, 25);
    moonGradient.addColorStop(0, '#FFFACD');
    moonGradient.addColorStop(1, '#F0E68C');
    ctx.fillStyle = moonGradient;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 25, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * 序列化为JSON
   */
  toJSON() {
    return {
      weatherId: this.currentWeather.id,
      startTime: this.weatherStartTime,
      duration: this.weatherDuration,
      halfPriceActive: this.halfPriceActive,
      doubleRewardActive: this.doubleRewardActive,
    };
  }

  /**
   * 从JSON恢复
   */
  static fromJSON(data) {
    const system = new WeatherSystem();
    if (data) {
      system.currentWeather = Object.values(WeatherTypes).find(w => w.id === data.weatherId) || WeatherTypes.SUNNY;
      system.weatherStartTime = data.startTime || Date.now();
      system.weatherDuration = data.duration || system.getRandomDuration();
      system.halfPriceActive = data.halfPriceActive || false;
      system.doubleRewardActive = data.doubleRewardActive || false;
    }
    return system;
  }
}

/**
 * 获取所有天气类型
 */
export function getAllWeatherTypes() {
  return Object.values(WeatherTypes);
}
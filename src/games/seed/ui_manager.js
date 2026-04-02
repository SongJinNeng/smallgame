/**
 * 种子养成游戏 - UI管理器和动画效果
 * 统一管理UI组件、动画、过渡效果
 */

import { COLORS, drawRoundedRect } from '../../utils/ui_helper.js';

// 动画类型
export const AnimationTypes = {
  FADE_IN: 'fade_in',
  FADE_OUT: 'fade_out',
  SLIDE_UP: 'slide_up',
  SLIDE_DOWN: 'slide_down',
  SCALE_IN: 'scale_in',
  SCALE_OUT: 'scale_out',
  SHAKE: 'shake',
  BOUNCE: 'bounce',
  PULSE: 'pulse',
  FLOAT: 'float',
};

// 缓动函数
export const EasingFunctions = {
  linear: (t) => t,
  easeInQuad: (t) => t * t,
  easeOutQuad: (t) => t * (2 - t),
  easeInOutQuad: (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
  easeInCubic: (t) => t * t * t,
  easeOutCubic: (t) => --t * t * t + 1,
  easeInOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1),
  easeOutBounce: (t) => {
    if (t < 1 / 2.75) {
      return 7.5625 * t * t;
    } else if (t < 2 / 2.75) {
      return 7.5625 * (t -= 1.5 / 2.75) * t + 0.75;
    } else if (t < 2.5 / 2.75) {
      return 7.5625 * (t -= 2.25 / 2.75) * t + 0.9375;
    } else {
      return 7.5625 * (t -= 2.625 / 2.75) * t + 0.984375;
    }
  },
  easeOutElastic: (t) => {
    const p = 0.3;
    return Math.pow(2, -10 * t) * Math.sin((t - p / 4) * (2 * Math.PI) / p) + 1;
  },
};

/**
 * 动画对象
 */
class Animation {
  constructor(options = {}) {
    this.type = options.type || AnimationTypes.FADE_IN;
    this.duration = options.duration || 300;
    this.delay = options.delay || 0;
    this.easing = options.easing || EasingFunctions.easeOutQuad;
    this.onStart = options.onStart;
    this.onUpdate = options.onUpdate;
    this.onComplete = options.onComplete;

    this.startTime = 0;
    this.isRunning = false;
    this.isCompleted = false;
    this.progress = 0;
  }

  start() {
    this.startTime = Date.now() + this.delay;
    this.isRunning = true;
    this.isCompleted = false;

    if (this.onStart) {
      this.onStart();
    }
  }

  update() {
    if (!this.isRunning || this.isCompleted) return;

    const now = Date.now();
    if (now < this.startTime) return;

    const elapsed = now - this.startTime;
    this.progress = Math.min(1, elapsed / this.duration);
    const easedProgress = this.easing(this.progress);

    if (this.onUpdate) {
      this.onUpdate(easedProgress, this.progress);
    }

    if (this.progress >= 1) {
      this.isCompleted = true;
      this.isRunning = false;
      if (this.onComplete) {
        this.onComplete();
      }
    }
  }

  stop() {
    this.isRunning = false;
  }
}

/**
 * UI管理器
 */
export class UIManager {
  constructor(ctx, width, height) {
    this.ctx = ctx;
    this.width = width;
    this.height = height;

    // 动画队列
    this.animations = [];

    // 弹窗栈
    this.popupStack = [];

    // Toast队列
    this.toastQueue = [];

    // 按钮列表
    this.buttons = [];

    // 时间
    this.time = 0;
  }

  /**
   * 创建动画
   */
  createAnimation(options) {
    const animation = new Animation(options);
    this.animations.push(animation);
    animation.start();
    return animation;
  }

  /**
   * 淡入动画
   */
  fadeIn(duration = 300, callback) {
    return this.createAnimation({
      type: AnimationTypes.FADE_IN,
      duration,
      onUpdate: (progress) => {
        this.ctx.globalAlpha = progress;
      },
      onComplete: callback,
    });
  }

  /**
   * 淡出动画
   */
  fadeOut(duration = 300, callback) {
    return this.createAnimation({
      type: AnimationTypes.FADE_OUT,
      duration,
      onUpdate: (progress) => {
        this.ctx.globalAlpha = 1 - progress;
      },
      onComplete: callback,
    });
  }

  /**
   * 弹跳动画
   */
  bounce(target, property, startValue, endValue, duration = 500, callback) {
    return this.createAnimation({
      type: AnimationTypes.BOUNCE,
      duration,
      easing: EasingFunctions.easeOutBounce,
      onUpdate: (progress) => {
        target[property] = startValue + (endValue - startValue) * progress;
      },
      onComplete: callback,
    });
  }

  /**
   * 震动动画
   */
  shake(intensity = 5, duration = 300, callback) {
    const originalTransform = this.ctx.getTransform();
    let shakeX = 0;
    let shakeY = 0;

    return this.createAnimation({
      type: AnimationTypes.SHAKE,
      duration,
      onUpdate: (progress) => {
        const remaining = 1 - progress;
        shakeX = (Math.random() - 0.5) * intensity * remaining;
        shakeY = (Math.random() - 0.5) * intensity * remaining;
        this.ctx.setTransform(originalTransform);
        this.ctx.translate(shakeX, shakeY);
      },
      onComplete: () => {
        this.ctx.setTransform(originalTransform);
        if (callback) callback();
      },
    });
  }

  /**
   * 脉冲动画
   */
  pulse(target, property, baseValue, pulseRange = 0.1, speed = 1) {
    const time = this.time * 0.001 * speed;
    target[property] = baseValue * (1 + Math.sin(time) * pulseRange);
  }

  /**
   * 漂浮动画
   */
  float(y, amplitude = 5, speed = 1) {
    return y + Math.sin(this.time * 0.002 * speed) * amplitude;
  }

  /**
   * 显示Toast
   */
  showToast(message, duration = 2000, icon = null) {
    this.toastQueue.push({
      message,
      duration,
      icon,
      startTime: Date.now(),
      alpha: 0,
      y: 0,
    });
  }

  /**
   * 显示弹窗
   */
  showPopup(popupConfig) {
    this.popupStack.push({
      ...popupConfig,
      animation: null,
      visible: true,
    });

    // 启动弹入动画
    const popup = this.popupStack[this.popupStack.length - 1];
    popup.animation = this.createAnimation({
      type: AnimationTypes.SCALE_IN,
      duration: 300,
      easing: EasingFunctions.easeOutBack,
    });
  }

  /**
   * 关闭弹窗
   */
  closePopup(callback) {
    const popup = this.popupStack[this.popupStack.length - 1];
    if (!popup) {
      if (callback) callback();
      return;
    }

    popup.animation = this.createAnimation({
      type: AnimationTypes.SCALE_OUT,
      duration: 200,
      onComplete: () => {
        this.popupStack.pop();
        if (callback) callback();
      },
    });
  }

  /**
   * 绘制Toast
   */
  drawToasts() {
    const ctx = this.ctx;
    const now = Date.now();

    this.toastQueue = this.toastQueue.filter(toast => {
      const elapsed = now - toast.startTime;

      // 淡入
      if (elapsed < 200) {
        toast.alpha = elapsed / 200;
        toast.y = -20 + (elapsed / 200) * 20;
      }
      // 显示
      else if (elapsed < toast.duration - 200) {
        toast.alpha = 1;
        toast.y = 0;
      }
      // 淡出
      else if (elapsed < toast.duration) {
        toast.alpha = (toast.duration - elapsed) / 200;
        toast.y = (toast.duration - elapsed) / 200 * 20;
      }
      // 结束
      else {
        return false;
      }

      // 绘制Toast
      ctx.save();
      ctx.globalAlpha = toast.alpha;

      const toastWidth = ctx.measureText(toast.message).width + 40;
      const toastX = (this.width - toastWidth) / 2;
      const toastY = this.height * 0.3 + toast.y;

      // 背景
      ctx.fillStyle = 'rgba(0,0,0,0.8)';
      ctx.beginPath();
      ctx.roundRect(toastX, toastY, toastWidth, 40, 20);
      ctx.fill();

      // 图标
      if (toast.icon) {
        ctx.font = '20px Arial';
        ctx.fillText(toast.icon, toastX + 15, toastY + 27);
      }

      // 文字
      ctx.fillStyle = '#FFF';
      ctx.font = '14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(toast.message, this.width / 2 + (toast.icon ? 10 : 0), toastY + 27);

      ctx.restore();
      return true;
    });
  }

  /**
   * 绘制弹窗
   */
  drawPopups() {
    const ctx = this.ctx;

    this.popupStack.forEach(popup => {
      if (!popup.visible) return;

      // 更新动画
      if (popup.animation) {
        popup.animation.update();
      }

      // 绘制遮罩
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, 0, this.width, this.height);

      // 绘制弹窗内容
      ctx.save();

      // 应用缩放动画
      if (popup.animation) {
        const scale = popup.animation.type === AnimationTypes.SCALE_IN
          ? 0.8 + popup.animation.progress * 0.2
          : 1 - popup.animation.progress * 0.2;
        ctx.translate(this.width / 2, this.height / 2);
        ctx.scale(scale, scale);
        ctx.translate(-this.width / 2, -this.height / 2);
      }

      // 绘制弹窗背景
      ctx.fillStyle = popup.bgColor || '#FFF';
      ctx.beginPath();
      ctx.roundRect(
        (this.width - popup.width) / 2,
        (this.height - popup.height) / 2,
        popup.width,
        popup.height,
        popup.borderRadius || 15
      );
      ctx.fill();

      // 绘制标题
      if (popup.title) {
        ctx.fillStyle = popup.titleColor || '#333';
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(popup.title, this.width / 2, (this.height - popup.height) / 2 + 40);
      }

      // 绘制内容
      if (popup.content) {
        ctx.fillStyle = popup.contentColor || '#666';
        ctx.font = '14px Arial';
        ctx.fillText(popup.content, this.width / 2, (this.height - popup.height) / 2 + 70);
      }

      // 绘制按钮
      if (popup.buttons) {
        popup.buttons.forEach((btn, index) => {
          const btnY = (this.height + popup.height) / 2 - 60;
          const btnX = (this.width - popup.width) / 2 + 20 + index * (popup.width - 40) / popup.buttons.length;

          ctx.fillStyle = btn.color || COLORS.primary.green;
          ctx.beginPath();
          ctx.roundRect(btnX, btnY, (popup.width - 40) / popup.buttons.length - 10, 40, 8);
          ctx.fill();

          ctx.fillStyle = '#FFF';
          ctx.font = 'bold 14px Arial';
          ctx.fillText(btn.text, btnX + ((popup.width - 40) / popup.buttons.length - 10) / 2, btnY + 27);
        });
      }

      ctx.restore();
    });
  }

  /**
   * 绘制加载动画
   */
  drawLoading(x, y, size = 30) {
    const ctx = this.ctx;
    const time = this.time * 0.005;

    ctx.save();
    ctx.translate(x, y);

    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + time;
      const alpha = 0.3 + 0.7 * ((Math.sin(time * 2 + i) + 1) / 2);

      ctx.globalAlpha = alpha;
      ctx.fillStyle = COLORS.primary.green;
      ctx.beginPath();
      ctx.arc(
        Math.cos(angle) * size * 0.6,
        Math.sin(angle) * size * 0.6,
        size * 0.15,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * 绘制进度条
   */
  drawProgressBar(x, y, width, height, progress, options = {}) {
    const ctx = this.ctx;

    const bgColor = options.bgColor || '#E0E0E0';
    const fillColor = options.fillColor || COLORS.primary.green;
    const radius = options.radius || height / 2;
    const showText = options.showText !== false;
    const animated = options.animated;

    // 背景
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fill();

    // 进度
    let progressWidth = width * Math.min(1, Math.max(0, progress));
    if (animated) {
      // 添加光效
      const shimmerX = (this.time * 0.1) % width;
      const gradient = ctx.createLinearGradient(x + shimmerX - 50, y, x + shimmerX + 50, y);
      gradient.addColorStop(0, fillColor);
      gradient.addColorStop(0.5, this.lightenColor(fillColor, 30));
      gradient.addColorStop(1, fillColor);
      ctx.fillStyle = gradient;
    } else {
      ctx.fillStyle = fillColor;
    }

    if (progressWidth > 0) {
      ctx.beginPath();
      ctx.roundRect(x, y, progressWidth, height, radius);
      ctx.fill();
    }

    // 文字
    if (showText) {
      ctx.fillStyle = options.textColor || '#333';
      ctx.font = `${options.fontSize || 12}px Arial`;
      ctx.textAlign = 'center';
      ctx.fillText(
        `${Math.round(progress * 100)}%`,
        x + width / 2,
        y + height / 2 + (options.fontSize || 12) / 3
      );
    }
  }

  /**
   * 绘制徽章
   */
  drawBadge(x, y, text, color = COLORS.primary.orange, size = 20) {
    const ctx = this.ctx;

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFF';
    ctx.font = `bold ${size * 0.7}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  }

  /**
   * 绘制星星评分
   */
  drawStars(x, y, count, maxCount = 5, size = 20, spacing = 25) {
    const ctx = this.ctx;

    for (let i = 0; i < maxCount; i++) {
      const starX = x + i * spacing;
      const filled = i < count;

      ctx.font = `${size}px Arial`;
      ctx.fillText(filled ? '⭐' : '☆', starX, y);
    }
  }

  /**
   * 绘制金币动画
   */
  drawCoinAnimation(x, y, amount, progress) {
    const ctx = this.ctx;

    // 金币图标
    const coinY = y - progress * 50;
    const alpha = 1 - progress;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, coinY);

    // 金币
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#B8860B';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('$', 0, 4);

    // 数量
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 20px Arial';
    ctx.fillText(`+${amount}`, 0, -30);

    ctx.restore();
  }

  /**
   * 颜色变亮
   */
  lightenColor(color, percent) {
    const num = parseInt(color.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) + amt;
    const G = (num >> 8 & 0x00FF) + amt;
    const B = (num & 0x0000FF) + amt;

    return '#' + (
      0x1000000 +
      (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
      (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
      (B < 255 ? B < 1 ? 0 : B : 255)
    ).toString(16).slice(1);
  }

  /**
   * 更新所有动画
   */
  update(deltaTime) {
    this.time += deltaTime;

    // 更新动画
    this.animations = this.animations.filter(animation => {
      animation.update();
      return animation.isRunning || !animation.isCompleted;
    });
  }

  /**
   * 清理资源
   */
  clear() {
    this.animations = [];
    this.popupStack = [];
    this.toastQueue = [];
    this.buttons = [];
  }
}

/**
 * 粒子效果管理器
 */
export class ParticleManager {
  constructor() {
    this.particles = [];
  }

  /**
   * 发射粒子
   */
  emit(x, y, count, options = {}) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * (options.speed || 5),
        vy: (Math.random() - 0.5) * (options.speed || 5) - (options.gravity ? 2 : 0),
        size: options.size || 3 + Math.random() * 3,
        color: options.colors ? options.colors[Math.floor(Math.random() * options.colors.length)] : '#FFF',
        life: options.life || 1000,
        maxLife: options.life || 1000,
        gravity: options.gravity || 0,
      });
    }
  }

  /**
   * 发射烟花效果
   */
  emitFirework(x, y, color) {
    for (let i = 0; i < 30; i++) {
      const angle = (i / 30) * Math.PI * 2;
      const speed = 3 + Math.random() * 3;

      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2 + Math.random() * 2,
        color,
        life: 800 + Math.random() * 400,
        maxLife: 1200,
        gravity: 0.1,
      });
    }
  }

  /**
   * 发射星星效果
   */
  emitStars(x, y, count = 5) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 50,
        y: y + (Math.random() - 0.5) * 50,
        vx: (Math.random() - 0.5) * 2,
        vy: -1 - Math.random() * 2,
        size: 8 + Math.random() * 8,
        color: '#FFD700',
        life: 1000,
        maxLife: 1000,
        type: 'star',
      });
    }
  }

  /**
   * 更新粒子
   */
  update(deltaTime) {
    this.particles = this.particles.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity || 0;
      p.life -= deltaTime;

      return p.life > 0;
    });
  }

  /**
   * 绘制粒子
   */
  draw(ctx) {
    this.particles.forEach(p => {
      const alpha = p.life / p.maxLife;

      ctx.save();
      ctx.globalAlpha = alpha;

      if (p.type === 'star') {
        ctx.font = `${p.size}px Arial`;
        ctx.fillText('⭐', p.x, p.y);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    });
  }
}

export default UIManager;
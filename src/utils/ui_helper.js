/**
 * UI 绘制工具类
 * 提供卡通风格的 Canvas 绘制函数
 */

// 配色方案
export const COLORS = {
  primary: {
    purple: '#8B5CF6',
    pink: '#EC4899',
    blue: '#3B82F6',
    green: '#10B981',
    orange: '#F59E0B',
  },
  background: {
    warm: '#FFF7ED',
    lightYellow: '#FEF3C7',
    lightBlue: '#E0F2FE',
    lightPink: '#FCE7F3',
    lightGreen: '#D1FAE5',
  },
  card: '#FFFFFF',
  shadow: 'rgba(0,0,0,0.15)',
  highlight: '#FCD34D',
  white: '#FFFFFF',
  black: '#1F2937',
};

/**
 * 绘制圆角矩形
 */
export function drawRoundedRect(ctx, x, y, width, height, radius, fill = true, stroke = false) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();

  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}

/**
 * 绘制带阴影的圆角矩形
 */
export function drawShadowRoundedRect(ctx, x, y, width, height, radius, fillColor, shadowColor = COLORS.shadow, shadowBlur = 10, shadowOffsetY = 4) {
  ctx.save();
  ctx.shadowColor = shadowColor;
  ctx.shadowBlur = shadowBlur;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = shadowOffsetY;
  ctx.fillStyle = fillColor;
  drawRoundedRect(ctx, x, y, width, height, radius);
  ctx.restore();
}

/**
 * 绘制渐变背景
 */
export function drawGradientBackground(ctx, width, height, color1, color2, direction = 'vertical') {
  let gradient;
  if (direction === 'vertical') {
    gradient = ctx.createLinearGradient(0, 0, 0, height);
  } else if (direction === 'horizontal') {
    gradient = ctx.createLinearGradient(0, 0, width, 0);
  } else {
    gradient = ctx.createLinearGradient(0, 0, width, height);
  }
  gradient.addColorStop(0, color1);
  gradient.addColorStop(1, color2);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  return gradient;
}

/**
 * 绘制卡通按钮
 */
export function drawCartoonButton(ctx, x, y, width, height, text, color, textColor = COLORS.white, options = {}) {
  const radius = options.radius || 16;
  const fontSize = options.fontSize || 24;
  const fontWeight = options.fontWeight || 'bold';

  // 阴影
  ctx.save();
  ctx.shadowColor = COLORS.shadow;
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;

  // 按钮主体
  ctx.fillStyle = color;
  drawRoundedRect(ctx, x, y, width, height, radius);

  ctx.restore();

  // 高光
  ctx.save();
  const highlightGradient = ctx.createLinearGradient(x, y, x, y + height * 0.5);
  highlightGradient.addColorStop(0, 'rgba(255,255,255,0.3)');
  highlightGradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = highlightGradient;
  drawRoundedRect(ctx, x + 2, y + 2, width - 4, height * 0.5, radius - 2);
  ctx.restore();

  // 文字
  ctx.fillStyle = textColor;
  ctx.font = `${fontWeight} ${fontSize}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + width / 2, y + height / 2);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

/**
 * 绘制卡通圆形按钮
 */
export function drawCircularButton(ctx, x, y, radius, color, icon = null, iconColor = COLORS.white) {
  // 阴影
  ctx.save();
  ctx.shadowColor = COLORS.shadow;
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // 高光
  ctx.save();
  const gradient = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 0, x, y, radius);
  gradient.addColorStop(0, 'rgba(255,255,255,0.4)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 绘制箭头图标
  if (icon === 'back') {
    ctx.strokeStyle = iconColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 5, y - 8);
    ctx.lineTo(x - 5, y);
    ctx.lineTo(x + 5, y + 8);
    ctx.stroke();
  }
}

/**
 * 绘制彩虹渐变文字
 */
export function drawRainbowText(ctx, text, x, y, fontSize = 48, options = {}) {
  const fontWeight = options.fontWeight || 'bold';

  ctx.save();
  ctx.font = `${fontWeight} ${fontSize}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 创建彩虹渐变
  const gradient = ctx.createLinearGradient(x - text.length * fontSize * 0.3, y, x + text.length * fontSize * 0.3, y);
  gradient.addColorStop(0, '#FF6B6B');
  gradient.addColorStop(0.2, '#FFA500');
  gradient.addColorStop(0.4, '#FFD93D');
  gradient.addColorStop(0.6, '#6BCB77');
  gradient.addColorStop(0.8, '#4D96FF');
  gradient.addColorStop(1, '#9B59B6');

  ctx.fillStyle = gradient;
  ctx.fillText(text, x, y);

  ctx.restore();
}

/**
 * 绘制装饰性星星
 */
export function drawStar(ctx, x, y, radius, color = COLORS.highlight, points = 5) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();

  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.4;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }

  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * 绘制装饰性云朵
 */
export function drawCloud(ctx, x, y, scale = 1, color = 'rgba(255,255,255,0.8)') {
  ctx.save();
  ctx.fillStyle = color;

  const s = scale;
  ctx.beginPath();
  ctx.arc(x, y, 25 * s, 0, Math.PI * 2);
  ctx.arc(x + 30 * s, y - 10 * s, 30 * s, 0, Math.PI * 2);
  ctx.arc(x + 60 * s, y, 25 * s, 0, Math.PI * 2);
  ctx.arc(x + 30 * s, y + 10 * s, 20 * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * 绘制装饰性圆点
 */
export function drawDot(ctx, x, y, radius, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * 绘制卡通弹窗
 */
export function drawCartoonPopup(ctx, x, y, width, height, title, content, options = {}) {
  const bgColor = options.bgColor || COLORS.white;
  const borderColor = options.borderColor || COLORS.primary.purple;
  const radius = options.radius || 20;

  // 遮罩
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, 0, ctx.canvas.width || 400, ctx.canvas.height || 700);
  ctx.restore();

  // 弹窗阴影
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.3)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 10;

  // 弹窗主体
  ctx.fillStyle = bgColor;
  drawRoundedRect(ctx, x, y, width, height, radius);
  ctx.restore();

  // 边框
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, x, y, width, height, radius, false, true);

  // 标题
  if (title) {
    ctx.fillStyle = COLORS.black;
    ctx.font = 'bold 32px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, x + width / 2, y + 60);
  }

  // 内容
  if (content) {
    ctx.fillStyle = COLORS.black;
    ctx.font = '24px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(content, x + width / 2, y + height / 2);
  }

  ctx.textAlign = 'left';
}

/**
 * 绘制分数标签
 */
export function drawScoreLabel(ctx, x, y, score, options = {}) {
  const bgColor = options.bgColor || COLORS.primary.purple;
  const fontSize = options.fontSize || 24;

  const text = `分数: ${score}`;
  ctx.font = `bold ${fontSize}px Arial, sans-serif`;
  const textWidth = ctx.measureText(text).width;
  const padding = 20;
  const boxWidth = textWidth + padding * 2;
  const boxHeight = fontSize + padding;

  // 背景
  drawShadowRoundedRect(ctx, x, y - boxHeight / 2, boxWidth, boxHeight, boxHeight / 2, bgColor);

  // 文字
  ctx.fillStyle = COLORS.white;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + padding, y);
}

/**
 * 绘制计时器标签
 */
export function drawTimerLabel(ctx, x, y, seconds, options = {}) {
  const bgColor = options.bgColor || COLORS.primary.orange;
  const fontSize = options.fontSize || 24;

  const text = `时间: ${seconds}s`;
  ctx.font = `bold ${fontSize}px Arial, sans-serif`;
  const textWidth = ctx.measureText(text).width;
  const padding = 20;
  const boxWidth = textWidth + padding * 2;
  const boxHeight = fontSize + padding;

  // 背景
  drawShadowRoundedRect(ctx, x - boxWidth, y - boxHeight / 2, boxWidth, boxHeight, boxHeight / 2, bgColor);

  // 文字
  ctx.fillStyle = COLORS.white;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x - padding, y);
}

/**
 * 绘制关卡标签
 */
export function drawLevelLabel(ctx, x, y, level, options = {}) {
  const bgColor = options.bgColor || COLORS.primary.blue;
  const fontSize = options.fontSize || 24;

  const text = `关卡 ${level + 1}`;
  ctx.font = `bold ${fontSize}px Arial, sans-serif`;
  const textWidth = ctx.measureText(text).width;
  const padding = 20;
  const boxWidth = textWidth + padding * 2;
  const boxHeight = fontSize + padding;

  // 背景
  drawShadowRoundedRect(ctx, x, y - boxHeight / 2, boxWidth, boxHeight, boxHeight / 2, bgColor);

  // 文字
  ctx.fillStyle = COLORS.white;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + padding, y);
}

/**
 * 绘制卡通眼睛
 */
export function drawCartoonEyes(ctx, x, y, size, lookDirection = { x: 0, y: 0 }) {
  const eyeSpacing = size * 0.35;
  const eyeSize = size * 0.2;
  const pupilSize = eyeSize * 0.5;

  // 左眼
  ctx.fillStyle = COLORS.white;
  ctx.beginPath();
  ctx.ellipse(x - eyeSpacing, y, eyeSize, eyeSize * 1.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // 左眼瞳孔
  ctx.fillStyle = COLORS.black;
  ctx.beginPath();
  ctx.arc(x - eyeSpacing + lookDirection.x * pupilSize * 0.3, y + lookDirection.y * pupilSize * 0.3, pupilSize, 0, Math.PI * 2);
  ctx.fill();

  // 左眼高光
  ctx.fillStyle = COLORS.white;
  ctx.beginPath();
  ctx.arc(x - eyeSpacing - pupilSize * 0.3, y - pupilSize * 0.3, pupilSize * 0.4, 0, Math.PI * 2);
  ctx.fill();

  // 右眼
  ctx.fillStyle = COLORS.white;
  ctx.beginPath();
  ctx.ellipse(x + eyeSpacing, y, eyeSize, eyeSize * 1.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // 右眼瞳孔
  ctx.fillStyle = COLORS.black;
  ctx.beginPath();
  ctx.arc(x + eyeSpacing + lookDirection.x * pupilSize * 0.3, y + lookDirection.y * pupilSize * 0.3, pupilSize, 0, Math.PI * 2);
  ctx.fill();

  // 右眼高光
  ctx.fillStyle = COLORS.white;
  ctx.beginPath();
  ctx.arc(x + eyeSpacing - pupilSize * 0.3, y - pupilSize * 0.3, pupilSize * 0.4, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * 绘制笑脸嘴巴
 */
export function drawSmile(ctx, x, y, width, color = COLORS.black) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y, width * 0.3, Math.PI * 0.2, Math.PI * 0.8);
  ctx.stroke();
}

/**
 * 绘制惊讶的嘴巴
 */
export function drawSurprisedMouth(ctx, x, y, size, color = COLORS.black) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, size * 0.3, size * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * 绘制弹簧效果
 */
export function drawSpring(ctx, x, y, width, height, compression = 1, color = COLORS.primary.green) {
  const coils = 5;
  const coilHeight = (height * compression) / coils;

  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(x, y);

  for (let i = 0; i < coils; i++) {
    const cy = y + i * coilHeight + coilHeight / 2;
    ctx.lineTo(x + width, cy - coilHeight * 0.25);
    ctx.lineTo(x, cy + coilHeight * 0.25);
  }

  ctx.stroke();
}

/**
 * 动画辅助类
 */
export class AnimationHelper {
  constructor() {
    this.animations = [];
    this.time = 0;
  }

  update(deltaTime) {
    this.time += deltaTime;
    this.animations = this.animations.filter(anim => {
      anim.progress = (this.time - anim.startTime) / anim.duration;
      if (anim.progress >= 1) {
        if (anim.onComplete) anim.onComplete();
        return false;
      }
      return true;
    });
  }

  addAnimation(id, duration, onComplete) {
    this.animations.push({
      id,
      startTime: this.time,
      duration,
      progress: 0,
      onComplete,
    });
  }

  getProgress(id) {
    const anim = this.animations.find(a => a.id === id);
    return anim ? anim.progress : 1;
  }

  // 弹性缓动函数
  static easeOutBounce(t) {
    const n1 = 7.5625;
    const d1 = 2.75;

    if (t < 1 / d1) {
      return n1 * t * t;
    } else if (t < 2 / d1) {
      return n1 * (t -= 1.5 / d1) * t + 0.75;
    } else if (t < 2.5 / d1) {
      return n1 * (t -= 2.25 / d1) * t + 0.9375;
    } else {
      return n1 * (t -= 2.625 / d1) * t + 0.984375;
    }
  }

  // 弹性缓动函数
  static easeOutElastic(t) {
    const c4 = (2 * Math.PI) / 3;
    return t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
  }

  // 平滑缓动
  static easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  // 正弦波动
  static sineWave(time, frequency = 1, amplitude = 1, phase = 0) {
    return Math.sin(time * frequency + phase) * amplitude;
  }
}

/**
 * 粒子系统（用于庆祝效果等）
 */
export class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  emit(x, y, count, options = {}) {
    const colors = options.colors || [COLORS.primary.purple, COLORS.primary.pink, COLORS.primary.blue, COLORS.primary.green, COLORS.primary.orange, COLORS.highlight];

    for (let i = 0; i < count; i++) {
      this.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * (options.speed || 10),
        vy: (Math.random() - 0.5) * (options.speed || 10) - 3,
        size: Math.random() * (options.maxSize || 8) + (options.minSize || 4),
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
        decay: 0.01 + Math.random() * 0.02,
        type: options.type || 'circle',
      });
    }
  }

  update() {
    this.particles = this.particles.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.2; // 重力
      p.life -= p.decay;
      return p.life > 0;
    });
  }

  draw(ctx) {
    this.particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;

      if (p.type === 'star') {
        drawStar(ctx, p.x, p.y, p.size, p.color);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    });
  }
}

// ============================================
// 主题系统
// ============================================

export const Theme = {
  LIGHT: 'light',
  DARK: 'dark',
};

// 主题配色
export const THEMES = {
  [Theme.LIGHT]: {
    background: '#FFFFFF',
    backgroundGradient: ['#E0F2FE', '#FFFFFF'],
    card: '#FFFFFF',
    text: '#1F2937',
    textSecondary: '#6B7280',
    border: '#E5E7EB',
    shadow: 'rgba(0,0,0,0.1)',
    primary: {
      purple: '#8B5CF6',
      pink: '#EC4899',
      blue: '#3B82F6',
      green: '#10B981',
      orange: '#F59E0B',
    },
  },
  [Theme.DARK]: {
    background: '#1F2937',
    backgroundGradient: ['#111827', '#1F2937'],
    card: '#374151',
    text: '#F9FAFB',
    textSecondary: '#9CA3AF',
    border: '#4B5563',
    shadow: 'rgba(0,0,0,0.3)',
    primary: {
      purple: '#A78BFA',
      pink: '#F472B6',
      blue: '#60A5FA',
      green: '#34D399',
      orange: '#FBBF24',
    },
  },
};

// 当前主题
let currentTheme = Theme.LIGHT;

export function getCurrentTheme() {
  return currentTheme;
}

export function setTheme(theme) {
  currentTheme = theme;
  try {
    wx.setStorageSync('app_theme', theme);
  } catch (e) {}
}

export function getThemeColors() {
  return THEMES[currentTheme];
}

export function initTheme() {
  try {
    const saved = wx.getStorageSync('app_theme');
    if (saved && THEMES[saved]) {
      currentTheme = saved;
    }
  } catch (e) {}
}

// ============================================
// 动画系统
// ============================================

/**
 * 按钮点击动画
 */
export class ButtonAnimator {
  constructor() {
    this.buttons = new Map();
  }

  press(id) {
    this.buttons.set(id, {
      scale: 0.95,
      time: Date.now(),
    });
  }

  release(id) {
    const btn = this.buttons.get(id);
    if (btn) {
      btn.released = true;
    }
  }

  update() {
    const now = Date.now();
    this.buttons.forEach((btn, id) => {
      if (btn.released) {
        btn.scale += (1 - btn.scale) * 0.2;
        if (Math.abs(btn.scale - 1) < 0.01) {
          this.buttons.delete(id);
        }
      }
    });
  }

  getScale(id) {
    const btn = this.buttons.get(id);
    return btn ? btn.scale : 1;
  }
}

/**
 * 页面过渡动画
 */
export class TransitionManager {
  constructor() {
    this.transitions = [];
  }

  fadeOut(duration = 300, callback) {
    this.transitions.push({
      type: 'fadeOut',
      alpha: 1,
      duration,
      startTime: Date.now(),
      callback,
    });
  }

  fadeIn(duration = 300, callback) {
    this.transitions.push({
      type: 'fadeIn',
      alpha: 0,
      duration,
      startTime: Date.now(),
      callback,
    });
  }

  update() {
    const now = Date.now();
    this.transitions = this.transitions.filter(t => {
      const elapsed = now - t.startTime;
      const progress = Math.min(1, elapsed / t.duration);

      if (t.type === 'fadeOut') {
        t.alpha = 1 - progress;
      } else {
        t.alpha = progress;
      }

      if (progress >= 1) {
        if (t.callback) t.callback();
        return false;
      }
      return true;
    });
  }

  draw(ctx, width, height) {
    this.transitions.forEach(t => {
      ctx.save();
      ctx.globalAlpha = t.alpha;
      if (t.type === 'fadeOut') {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.restore();
    });
  }
}

/**
 * 加载动画
 */
export function drawLoadingAnimation(ctx, x, y, radius, time, color = COLORS.primary.blue) {
  const dots = 8;
  const angle = time * 0.005;

  ctx.save();
  for (let i = 0; i < dots; i++) {
    const dotAngle = angle + (i * Math.PI * 2) / dots;
    const alpha = 0.3 + ((i + Math.floor(time / 100)) % dots) / dots * 0.7;

    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(
      x + Math.cos(dotAngle) * radius,
      y + Math.sin(dotAngle) * radius,
      4,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.restore();
}

/**
 * 绘制脉冲圆环动画
 */
export function drawPulseRing(ctx, x, y, time, color = COLORS.primary.purple, maxRadius = 50) {
  const progress = (time % 1000) / 1000;
  const radius = progress * maxRadius;
  const alpha = 1 - progress;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
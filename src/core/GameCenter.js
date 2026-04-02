import { JumpGame } from '../games/jump/jump_game';
import { MoleGame } from '../games/mole/mole_game';
import { WaterSortGame } from '../games/water_sort/water_sort_game';
import { SeedGame } from '../games/seed/seed_game';
import { CatDefenseGame } from '../games/cat-defense/CatDefenseGame';
import {
  COLORS,
  drawGradientBackground,
  drawCartoonButton,
  drawCircularButton,
  drawRainbowText,
  drawStar,
  drawCloud,
  drawDot,
  AnimationHelper,
} from '../utils/ui_helper.js';

export class GameCenter {
  constructor(canvas, context) {
    this.canvas = canvas;
    this.context = context;
    const { windowWidth, windowHeight } = wx.getSystemInfoSync();
    this.windowWidth = windowWidth;
    this.windowHeight = windowHeight;

    this.currentScene = 'MENU';
    this.game = null;
    this.animHelper = new AnimationHelper();
    this.time = 0;

    // 装饰元素
    this.decorations = [];
    this.initDecorations();

    // 按钮状态
    this.pressedButton = null;

    this.init();
  }

  initDecorations() {
    // 随机生成装饰元素
    for (let i = 0; i < 8; i++) {
      this.decorations.push({
        type: 'star',
        x: Math.random() * this.windowWidth,
        y: Math.random() * this.windowHeight * 0.6,
        size: Math.random() * 10 + 5,
        speed: Math.random() * 0.5 + 0.2,
        phase: Math.random() * Math.PI * 2,
      });
    }

    for (let i = 0; i < 5; i++) {
      this.decorations.push({
        type: 'dot',
        x: Math.random() * this.windowWidth,
        y: Math.random() * this.windowHeight,
        size: Math.random() * 8 + 4,
        color: [COLORS.primary.pink, COLORS.primary.blue, COLORS.primary.green, COLORS.primary.orange][Math.floor(Math.random() * 4)],
        speed: Math.random() * 0.3 + 0.1,
        phase: Math.random() * Math.PI * 2,
      });
    }

    for (let i = 0; i < 3; i++) {
      this.decorations.push({
        type: 'cloud',
        x: Math.random() * this.windowWidth,
        y: Math.random() * this.windowHeight * 0.4 + 50,
        scale: Math.random() * 0.5 + 0.5,
        speed: Math.random() * 0.2 + 0.1,
      });
    }
  }

  init() {
    this.menuButtons = [
      {
        id: 'JUMP',
        text: '跳一跳',
        icon: 'jump',
        y: this.windowHeight / 2 - 160,
        color: COLORS.primary.green,
        description: '跳跃冒险',
      },
      {
        id: 'MOLE',
        text: '打地鼠',
        icon: 'mole',
        y: this.windowHeight / 2 - 80,
        color: COLORS.primary.orange,
        description: '快速反应',
      },
      {
        id: 'WATER_SORT',
        text: '倒水排序',
        icon: 'water',
        y: this.windowHeight / 2,
        color: COLORS.primary.blue,
        description: '益智挑战',
      },
      {
        id: 'SEED',
        text: '种子养成',
        icon: 'seed',
        y: this.windowHeight / 2 + 80,
        color: COLORS.primary.pink,
        description: '种植收获',
      },
      {
        id: 'CAT_DEFENSE',
        text: '猫咪大作战',
        icon: 'cat',
        y: this.windowHeight / 2 + 160,
        color: '#FF6B6B',
        description: '塔防合成',
      },
    ];

    this.bindEvents();
    this.loop();
  }

  bindEvents() {
    wx.onTouchStart((res) => {
      if (this.currentScene === 'MENU') {
        const touch = res.touches[0];
        const tx = touch.clientX;
        const ty = touch.clientY;

        const btnWidth = 240;
        const btnHeight = 70;
        this.menuButtons.forEach(btn => {
          const btnX = (this.windowWidth - btnWidth) / 2;
          const btnY = btn.y - btnHeight / 2;
          if (tx > btnX && tx < btnX + btnWidth && ty > btnY && ty < btnY + btnHeight) {
            this.pressedButton = btn.id;
          }
        });
      } else if (this.game) {
        const touch = res.touches[0];
        const tx = touch.clientX;
        const ty = touch.clientY;

        // 检查是否点击了返回按钮
        if (Math.sqrt(Math.pow(tx - 40, 2) + Math.pow(ty - 40, 2)) < 35) {
          // 对于有内部场景的游戏，先让游戏处理返回
          if (this.game.scene !== undefined && this.game.scene !== 'menu') {
            // 游戏有内部场景，返回到游戏菜单
            this.game.scene = 'menu';
          } else {
            // 没有内部场景或已在菜单，退出到 GameCenter 菜单
            this.currentScene = 'MENU';
            this.game = null;
          }
          return;
        }

        this.game.handleTouchStart(res);
      }
    });

    wx.onTouchEnd((res) => {
      if (this.currentScene === 'MENU' && this.pressedButton) {
        const touch = res.changedTouches[0];
        const tx = touch.clientX;
        const ty = touch.clientY;

        const btnWidth = 240;
        const btnHeight = 70;
        const btn = this.menuButtons.find(b => b.id === this.pressedButton);
        if (btn) {
          const btnX = (this.windowWidth - btnWidth) / 2;
          const btnY = btn.y - btnHeight / 2;
          if (tx > btnX && tx < btnX + btnWidth && ty > btnY && ty < btnY + btnHeight) {
            this.startLevel(btn.id);
          }
        }
        this.pressedButton = null;
      } else if (this.game) {
        this.game.handleTouchEnd(res);
      }
    });
  }

  startLevel(id) {
    this.currentScene = id;
    if (id === 'JUMP') {
      this.game = new JumpGame(this.canvas, this.context);
    } else if (id === 'MOLE') {
      this.game = new MoleGame(this.canvas, this.context);
    } else if (id === 'WATER_SORT') {
      this.game = new WaterSortGame(this.canvas, this.context);
    } else if (id === 'SEED') {
      this.game = new SeedGame(this.canvas, this.context);
    } else if (id === 'CAT_DEFENSE') {
      this.game = new CatDefenseGame(this.canvas, this.context);
    }
  }

  update() {
    this.time += 16;
    this.animHelper.update(16);

    if (this.game && this.currentScene !== 'MENU') {
      this.game.update();
    }
  }

  draw() {
    if (this.currentScene === 'MENU') {
      this.drawMenu();
    } else if (this.game) {
      this.game.draw();
      this.drawBackButton();
    }
  }

  drawMenu() {
    const ctx = this.context;

    // 渐变背景
    drawGradientBackground(ctx, this.windowWidth, this.windowHeight, COLORS.background.lightYellow, '#FED7AA');

    // 绘制装饰元素
    this.decorations.forEach(dec => {
      if (dec.type === 'star') {
        const bounce = Math.sin(this.time * 0.002 * dec.speed + dec.phase) * 3;
        const rotation = this.time * 0.001 * dec.speed;
        ctx.save();
        ctx.translate(dec.x, dec.y + bounce);
        ctx.rotate(rotation);
        drawStar(ctx, 0, 0, dec.size, COLORS.highlight, 5);
        ctx.restore();
      } else if (dec.type === 'dot') {
        const bounce = Math.sin(this.time * 0.003 * dec.speed + dec.phase) * 5;
        drawDot(ctx, dec.x, dec.y + bounce, dec.size, dec.color);
      } else if (dec.type === 'cloud') {
        const moveX = (this.time * dec.speed * 0.1) % (this.windowWidth + 200) - 100;
        drawCloud(ctx, moveX, dec.y, dec.scale, 'rgba(255,255,255,0.6)');
      }
    });

    // 标题动画
    const titleBounce = Math.sin(this.time * 0.003) * 5;
    drawRainbowText(ctx, '游戏乐园', this.windowWidth / 2, 120 + titleBounce, 44, { fontWeight: 'bold' });

    // 副标题
    ctx.fillStyle = '#666';
    ctx.font = '16px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('选择你喜欢的游戏开始冒险吧！', this.windowWidth / 2, 170);
    ctx.textAlign = 'left';

    // 绘制游戏按钮
    this.menuButtons.forEach(btn => {
      const btnWidth = 240;
      const btnHeight = 70;
      const btnX = (this.windowWidth - btnWidth) / 2;
      const btnY = btn.y - btnHeight / 2;

      const isPressed = this.pressedButton === btn.id;
      const scale = isPressed ? 0.95 : 1;

      ctx.save();
      if (scale !== 1) {
        ctx.translate(btnX + btnWidth / 2, btnY + btnHeight / 2);
        ctx.scale(scale, scale);
        ctx.translate(-(btnX + btnWidth / 2), -(btnY + btnHeight / 2));
      }

      // 按钮背景
      drawCartoonButton(ctx, btnX, btnY, btnWidth, btnHeight, '', btn.color, COLORS.white, { radius: 18, fontSize: 28 });

      // 游戏图标 - 移到左侧
      this.drawGameIcon(ctx, btnX + 35, btn.y, btn.icon, btn.color);

      // 游戏名称
      ctx.fillStyle = COLORS.white;
      ctx.font = 'bold 22px Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(btn.text, btnX + 60, btn.y - 6);

      // 游戏描述
      ctx.font = '11px Arial, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillText(btn.description, btnX + 60, btn.y + 12);

      ctx.restore();
    });

    // 底部装饰
    ctx.fillStyle = '#999';
    ctx.font = '14px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('点击开始游戏', this.windowWidth / 2, this.windowHeight - 50);
    ctx.textAlign = 'left';
  }

  drawGameIcon(ctx, x, y, type, color) {
    ctx.save();
    ctx.translate(x, y);

    if (type === 'jump') {
      // 跳跃小人图标
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0, -10, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-3, 0, 6, 15);
      ctx.fillRect(-8, 15, 16, 5);
    } else if (type === 'mole') {
      // 地鼠图标
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      // 眼睛
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(-4, -2, 2, 0, Math.PI * 2);
      ctx.arc(4, -2, 2, 0, Math.PI * 2);
      ctx.fill();
      // 鼻子
      ctx.beginPath();
      ctx.arc(0, 3, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'water') {
      // 试管图标
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, -15);
      ctx.lineTo(-6, 8);
      ctx.quadraticCurveTo(-6, 15, 0, 15);
      ctx.quadraticCurveTo(6, 15, 6, 8);
      ctx.lineTo(6, -15);
      ctx.stroke();
      // 液体
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.moveTo(-5, 0);
      ctx.lineTo(-5, 8);
      ctx.quadraticCurveTo(-5, 14, 0, 14);
      ctx.quadraticCurveTo(5, 14, 5, 8);
      ctx.lineTo(5, 0);
      ctx.closePath();
      ctx.fill();
    } else if (type === 'seed') {
      // 种子图标 - 花朵
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(angle) * 8, Math.sin(angle) * 8 - 2, 5, 8, angle, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.arc(0, -2, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'cat') {
      // 猫咪图标
      ctx.fillStyle = '#fff';
      // 头
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      // 耳朵
      ctx.beginPath();
      ctx.moveTo(-8, -8);
      ctx.lineTo(-5, -15);
      ctx.lineTo(-2, -8);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(8, -8);
      ctx.lineTo(5, -15);
      ctx.lineTo(2, -8);
      ctx.fill();
      // 眼睛
      ctx.fillStyle = '#FF6B6B';
      ctx.beginPath();
      ctx.arc(-4, 0, 2, 0, Math.PI * 2);
      ctx.arc(4, 0, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawBackButton() {
    const ctx = this.context;
    drawCircularButton(ctx, 40, 40, 28, COLORS.primary.purple, 'back', COLORS.white);
  }

  loop() {
    this.update();
    this.draw();
    requestAnimationFrame(() => this.loop());
  }
}
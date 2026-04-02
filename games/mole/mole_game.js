/**
 * 微信小游戏：打地鼠 (Hit the Mole)
 * 核心逻辑实现
 */

export class MoleGame {
  constructor(canvas, context) {
    this.canvas = canvas;
    this.context = context;
    const { windowWidth, windowHeight } = wx.getSystemInfoSync();
    this.width = windowWidth;
    this.height = windowHeight;

    this.CONFIG = {
      COLS: 3,
      ROWS: 3,
      MOLE_SIZE: 80,
      MOLE_APPEAR_TIME: 1000,
      MOLE_STAY_TIME: 800,
    };

    this.init();
  }

  init() {
    this.score = 0;
    this.gameState = 'PLAYING';
    this.moles = [];
    
    // 初始化地鼠洞
    const startX = (this.width - this.CONFIG.COLS * 100) / 2 + 50;
    const startY = (this.height - this.CONFIG.ROWS * 100) / 2 + 50;
    
    for (let r = 0; r < this.CONFIG.ROWS; r++) {
      for (let c = 0; c < this.CONFIG.COLS; c++) {
        this.moles.push({
          x: startX + c * 100,
          y: startY + r * 100,
          active: false,
          lastChangeTime: 0,
        });
      }
    }
    
    this.lastSpawnTime = 0;
  }

  handleTouchStart(res) {
    if (this.gameState === 'OVER') {
      this.init();
      return;
    }

    const touch = res.touches[0];
    const tx = touch.clientX;
    const ty = touch.clientY;

    this.moles.forEach(mole => {
      if (mole.active) {
        const dx = tx - mole.x;
        const dy = ty - mole.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < this.CONFIG.MOLE_SIZE / 2) {
          mole.active = false;
          this.score++;
          // 可以在这里播放击中音效
        }
      }
    });
  }

  handleTouchEnd() {}

  update() {
    if (this.gameState !== 'PLAYING') return;

    const now = Date.now();
    
    // 随机出现地鼠
    if (now - this.lastSpawnTime > this.CONFIG.MOLE_APPEAR_TIME) {
      const inactiveMoles = this.moles.filter(m => !m.active);
      if (inactiveMoles.length > 0) {
        const randomMole = inactiveMoles[Math.floor(Math.random() * inactiveMoles.length)];
        randomMole.active = true;
        randomMole.lastChangeTime = now;
        this.lastSpawnTime = now;
      }
    }

    // 地鼠消失
    this.moles.forEach(mole => {
      if (mole.active && now - mole.lastChangeTime > this.CONFIG.MOLE_STAY_TIME) {
        mole.active = false;
      }
    });

    // 简单的时间限制（比如 30 秒）
    if (!this.startTime) this.startTime = now;
    if (now - this.startTime > 30000) {
      this.gameState = 'OVER';
    }
  }

  draw() {
    // 背景
    this.context.fillStyle = '#7cfc00'; // 草地颜色
    this.context.fillRect(0, 0, this.width, this.height);
    
    // 绘制洞和地鼠
    this.moles.forEach(mole => {
      // 洞
      this.context.fillStyle = '#8b4513'; // 泥土颜色
      this.context.beginPath();
      this.context.arc(mole.x, mole.y, 40, 0, Math.PI * 2);
      this.context.fill();
      
      if (mole.active) {
        // 地鼠
        this.context.fillStyle = '#ff4500';
        this.context.beginPath();
        this.context.arc(mole.x, mole.y, 30, 0, Math.PI * 2);
        this.context.fill();
        
        // 眼睛
        this.context.fillStyle = '#000';
        this.context.beginPath();
        this.context.arc(mole.x - 10, mole.y - 10, 3, 0, Math.PI * 2);
        this.context.arc(mole.x + 10, mole.y - 10, 3, 0, Math.PI * 2);
        this.context.fill();
      }
    });
    
    // 分数和倒计时
    this.context.fillStyle = '#fff';
    this.context.font = '24px Arial';
    this.context.fillText(`Score: ${this.score}`, 20, 50);
    
    const remaining = Math.max(0, 30 - Math.floor((Date.now() - (this.startTime || Date.now())) / 1000));
    this.context.fillText(`Time: ${remaining}s`, this.width - 120, 50);

    if (this.gameState === 'OVER') {
      this.drawGameOver();
    }
  }

  drawGameOver() {
    this.context.fillStyle = 'rgba(0,0,0,0.5)';
    this.context.fillRect(0, 0, this.width, this.height);
    this.context.fillStyle = '#fff';
    this.context.font = '40px Arial';
    this.context.textAlign = 'center';
    this.context.fillText('GAME OVER', this.width / 2, this.height / 2);
    this.context.font = '30px Arial';
    this.context.fillText(`Final Score: ${this.score}`, this.width / 2, this.height / 2 + 50);
    this.context.font = '20px Arial';
    this.context.fillText('Tap to Restart', this.width / 2, this.height / 2 + 100);
    this.context.textAlign = 'left';
  }
}

/**
 * 微信小游戏：跳一跳 (Jump and Jump)
 * 模块化实现
 */

export class JumpGame {
  constructor(canvas, context) {
    this.canvas = canvas;
    this.context = context;
    const { windowWidth, windowHeight } = wx.getSystemInfoSync();
    this.width = windowWidth;
    this.height = windowHeight;

    this.CONFIG = {
      GRAVITY: 0.5,
      MAX_CHARGE_TIME: 1500,
      CHARGE_COEFFICIENT: 0.05,
      PLATFORM_WIDTH: 80,
      PLATFORM_HEIGHT: 40,
      PLAYER_SIZE: 30,
    };

    this.init();
  }

  init() {
    this.score = 0;
    this.gameState = 'IDLE';
    this.chargeStartTime = 0;
    
    // 初始化平台
    this.platforms = [];
    const startPlatform = {
      x: this.width / 2 - this.CONFIG.PLATFORM_WIDTH / 2,
      y: this.height - 150,
      width: this.CONFIG.PLATFORM_WIDTH,
      height: this.CONFIG.PLATFORM_HEIGHT,
    };
    this.platforms.push(startPlatform);
    
    // 初始化玩家
    this.player = {
      x: startPlatform.x + (this.CONFIG.PLATFORM_WIDTH - this.CONFIG.PLAYER_SIZE) / 2,
      y: startPlatform.y - this.CONFIG.PLAYER_SIZE,
      vx: 0,
      vy: 0,
      width: this.CONFIG.PLAYER_SIZE,
      height: this.CONFIG.PLAYER_SIZE,
    };
    
    this.spawnPlatform();
  }

  spawnPlatform() {
    const lastPlatform = this.platforms[this.platforms.length - 1];
    const distance = 100 + Math.random() * 150;
    const direction = Math.random() > 0.5 ? 1 : -1;
    
    const nextPlatform = {
      x: lastPlatform.x + direction * distance,
      y: lastPlatform.y - 100,
      width: this.CONFIG.PLATFORM_WIDTH,
      height: this.CONFIG.PLATFORM_HEIGHT,
    };
    
    if (nextPlatform.x < 20) nextPlatform.x = 20;
    if (nextPlatform.x > this.width - this.CONFIG.PLATFORM_WIDTH - 20) {
      nextPlatform.x = this.width - this.CONFIG.PLATFORM_WIDTH - 20;
    }
    
    this.platforms.push(nextPlatform);
  }

  handleTouchStart() {
    if (this.gameState === 'IDLE') {
      this.gameState = 'CHARGING';
      this.chargeStartTime = Date.now();
    } else if (this.gameState === 'OVER') {
      this.init();
    }
  }

  handleTouchEnd() {
    if (this.gameState === 'CHARGING') {
      const chargeTime = Math.min(Date.now() - this.chargeStartTime, this.CONFIG.MAX_CHARGE_TIME);
      const jumpPower = chargeTime * this.CONFIG.CHARGE_COEFFICIENT;
      
      const targetPlatform = this.platforms[this.platforms.length - 1];
      const dx = targetPlatform.x - this.player.x;
      const dy = targetPlatform.y - this.player.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      this.player.vx = (dx / distance) * jumpPower;
      this.player.vy = -jumpPower;
      
      this.gameState = 'JUMPING';
    }
  }

  update() {
    if (this.gameState === 'JUMPING') {
      this.player.vy += this.CONFIG.GRAVITY;
      this.player.x += this.player.vx;
      this.player.y += this.player.vy;
      
      for (let i = 0; i < this.platforms.length; i++) {
        const p = this.platforms[i];
        if (
          this.player.vy > 0 &&
          this.player.x + this.player.width > p.x &&
          this.player.x < p.x + p.width &&
          this.player.y + this.player.height > p.y &&
          this.player.y + this.player.height < p.y + p.height + this.player.vy
        ) {
          this.player.y = p.y - this.player.height;
          this.player.vx = 0;
          this.player.vy = 0;
          
          if (i === this.platforms.length - 1) {
            this.score++;
            this.gameState = 'IDLE';
            this.spawnPlatform();
            this.scrollCamera();
          } else {
            this.gameState = 'IDLE';
          }
          return;
        }
      }
      
      if (this.player.y > this.height) {
        this.gameState = 'OVER';
      }
    }
  }

  scrollCamera() {
    const targetY = this.height - 150;
    const dy = targetY - this.platforms[this.platforms.length - 1].y;
    
    this.platforms.forEach(p => p.y += dy);
    this.player.y += dy;
  }

  draw() {
    // 背景
    this.context.fillStyle = '#f0f0f0';
    this.context.fillRect(0, 0, this.width, this.height);
    
    // 平台
    this.context.fillStyle = '#888';
    this.platforms.forEach(p => {
      this.context.fillRect(p.x, p.y, p.width, p.height);
    });
    
    // 玩家
    let playerColor = '#00f';
    if (this.gameState === 'CHARGING') {
      playerColor = '#f00';
    }
    this.context.fillStyle = playerColor;
    this.context.fillRect(this.player.x, this.player.y, this.player.width, this.player.height);
    
    // 分数
    this.context.fillStyle = '#333';
    this.context.font = '24px Arial';
    this.context.fillText(`Score: ${this.score}`, 20, 50);
    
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
    this.context.font = '20px Arial';
    this.context.fillText('Tap to Restart', this.width / 2, this.height / 2 + 50);
    this.context.textAlign = 'left';
  }
}

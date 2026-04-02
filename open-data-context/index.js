/**
 * 微信开放数据域 - 排行榜
 * 用于显示好友排行榜
 */

const canvas = wx.createCanvas();
const ctx = canvas.getContext('2d');

const { windowWidth, windowHeight } = wx.getSystemInfoSync();

// 颜色配置
const COLORS = {
  primary: {
    blue: '#3B82F6',
    green: '#10B981',
    pink: '#EC4899',
    purple: '#8B5CF6',
    orange: '#F59E0B',
  },
  background: '#F8FAFC',
  white: '#FFFFFF',
  text: '#1E293B',
  textLight: '#64748B',
  highlight: '#FFD700',
};

// 排行榜数据
let leaderboardData = [];
let currentPage = 0;
const pageSize = 10;

// 绘制背景
function drawBackground() {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, windowWidth, windowHeight);

  // 顶部渐变
  const gradient = ctx.createLinearGradient(0, 0, 0, 150);
  gradient.addColorStop(0, COLORS.primary.purple);
  gradient.addColorStop(1, COLORS.primary.blue);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, windowWidth, 150);
}

// 绘制标题
function drawTitle() {
  ctx.fillStyle = COLORS.white;
  ctx.font = 'bold 28px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('好友排行榜', windowWidth / 2, 40);

  ctx.font = '14px Arial';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('看看谁最厉害！', windowWidth / 2, 80);
}

// 绘制排行榜项
function drawLeaderboardItem(item, index, y) {
  const x = 20;
  const width = windowWidth - 40;
  const height = 60;

  // 背景
  ctx.fillStyle = COLORS.white;
  roundRect(ctx, x, y, width, height, 10);
  ctx.fill();

  // 排名
  let rankColor = COLORS.textLight;
  let rankText = (currentPage * pageSize + index + 1).toString();

  if (currentPage === 0 && index < 3) {
    rankColor = [COLORS.highlight, '#C0C0C0', '#CD7F32'][index];
    // 绘制奖牌
    ctx.fillStyle = rankColor;
    ctx.beginPath();
    ctx.arc(x + 30, y + 30, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.white;
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(rankText, x + 30, y + 32);
  } else {
    ctx.fillStyle = rankColor;
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(rankText, x + 30, y + 35);
  }

  // 头像（简化版）
  ctx.fillStyle = COLORS.primary.blue;
  ctx.beginPath();
  ctx.arc(x + 80, y + 30, 22, 0, Math.PI * 2);
  ctx.fill();

  // 昵称
  ctx.fillStyle = COLORS.text;
  ctx.font = '16px Arial';
  ctx.textAlign = 'left';
  const nickname = item.nickname || '神秘玩家';
  ctx.fillText(nickname.length > 6 ? nickname.slice(0, 6) + '...' : nickname, x + 110, y + 28);

  // 分数
  ctx.fillStyle = COLORS.primary.orange;
  ctx.font = 'bold 18px Arial';
  ctx.textAlign = 'right';
  ctx.fillText(item.score || 0, x + width - 20, y + 38);

  // 分数标签
  ctx.fillStyle = COLORS.textLight;
  ctx.font = '12px Arial';
  ctx.fillText('分', x + width - 20, y + 52);
}

// 圆角矩形
function roundRect(ctx, x, y, width, height, radius) {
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
}

// 绘制排行榜
function drawLeaderboard() {
  drawBackground();
  drawTitle();

  if (leaderboardData.length === 0) {
    ctx.fillStyle = COLORS.textLight;
    ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('暂无排行数据', windowWidth / 2, windowHeight / 2);
    ctx.fillText('快去游戏获取分数吧！', windowWidth / 2, windowHeight / 2 + 30);
    return;
  }

  const startY = 170;
  const itemHeight = 70;

  leaderboardData.forEach((item, index) => {
    drawLeaderboardItem(item, index, startY + index * itemHeight);
  });
}

// 获取好友排行榜
function getFriendLeaderboard(gameId) {
  wx.getFriendCloudStorage({
    keyList: ['game_scores'],
    success: (res) => {
      console.log('获取好友排行成功', res);

      leaderboardData = res.data.map(item => {
        let scores = {};
        try {
          scores = JSON.parse(item.KVDataList.find(d => d.key === 'game_scores')?.value || '{}');
        } catch (e) {
          console.log('解析分数失败', e);
        }

        return {
          nickname: item.nickname,
          avatarUrl: item.avatarUrl,
          score: scores[gameId] || 0,
        };
      });

      // 按分数排序
      leaderboardData.sort((a, b) => b.score - a.score);

      // 分页
      leaderboardData = leaderboardData.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

      drawLeaderboard();
    },
    fail: (err) => {
      console.log('获取好友排行失败', err);
      leaderboardData = [];
      drawLeaderboard();
    },
  });
}

// 提交分数
function submitScore(gameId, score) {
  wx.getFriendCloudStorage({
    keyList: ['game_scores'],
    success: (res) => {
      const myData = res.data.find(d => d.self);
      let scores = {};

      if (myData) {
        try {
          scores = JSON.parse(myData.KVDataList.find(k => k.key === 'game_scores')?.value || '{}');
        } catch (e) {
          console.log('解析分数失败', e);
        }
      }

      // 更新分数（只保存最高分）
      if (!scores[gameId] || scores[gameId] < score) {
        scores[gameId] = score;

        wx.setUserCloudStorage({
          KVDataList: [{
            key: 'game_scores',
            value: JSON.stringify(scores),
          }],
          success: () => {
            console.log('提交分数成功');
          },
          fail: (err) => {
            console.log('提交分数失败', err);
          },
        });
      }
    },
  });
}

// 监听主域消息
wx.onMessage((data) => {
  console.log('开放数据域收到消息:', data);

  if (data.type === 'getLeaderboard') {
    getFriendLeaderboard(data.gameId);
  } else if (data.type === 'submitScore') {
    submitScore(data.gameId, data.score);
  }
});

// 初始绘制
drawLeaderboard();
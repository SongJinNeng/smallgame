/**
 * 微信小游戏入口
 * 负责初始化画布和启动游戏中心
 */

import { GameCenter } from './src/core/GameCenter';

const canvas = wx.createCanvas();
const context = canvas.getContext('2d');

// 启动游戏中心
new GameCenter(canvas, context);

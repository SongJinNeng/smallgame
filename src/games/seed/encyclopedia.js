/**
 * 种子养成游戏 - 植物图鉴系统
 * 展示已收集的植物，支持筛选、排序、详情查看
 */

import {
  loadSeedCollection,
  loadSeedAchievements,
} from './seed_storage.js';
import { getRarityInfo } from './seed_names.js';
import { COLORS, drawRoundedRect, drawCartoonButton } from '../../utils/ui_helper.js';

// 稀有度排序权重
const RARITY_WEIGHTS = {
  '神话': 7,
  '传说': 6,
  '史诗': 5,
  '稀有': 4,
  '精良': 3,
  '普通': 2,
  '平凡': 1,
};

// 筛选类型
export const FilterTypes = {
  ALL: { id: 'all', name: '全部' },
  MYTHIC: { id: 'mythic', name: '神话' },
  LEGENDARY: { id: 'legendary', name: '传说' },
  EPIC: { id: 'epic', name: '史诗' },
  RARE: { id: 'rare', name: '稀有' },
};

// 排序类型
export const SortTypes = {
  TIME: { id: 'time', name: '收集时间' },
  LEVEL: { id: 'level', name: '等级' },
  RARITY: { id: 'rarity', name: '稀有度' },
};

/**
 * 图鉴管理器类
 */
export class EncyclopediaManager {
  constructor() {
    this.collection = null;
    this.achievements = null;

    // 当前筛选和排序
    this.currentFilter = FilterTypes.ALL.id;
    this.currentSort = SortTypes.TIME.id;

    // UI状态
    this.scrollOffset = 0;
    this.selectedPlantIndex = -1;
    this.showDetailPopup = false;

    // 过滤后的列表
    this.filteredList = [];

    // 初始化
    this.load();
  }

  /**
   * 加载数据
   */
  load() {
    this.collection = loadSeedCollection();
    this.achievements = loadSeedAchievements();
    this.applyFilterAndSort();
  }

  /**
   * 应用筛选和排序
   */
  applyFilterAndSort() {
    let list = [...this.collection.collectedPlants];

    // 筛选
    if (this.currentFilter !== FilterTypes.ALL.id) {
      const rarityMap = {
        'mythic': '神话',
        'legendary': '传说',
        'epic': '史诗',
        'rare': '稀有',
      };
      const targetRarity = rarityMap[this.currentFilter];
      list = list.filter(p => p.rarityName === targetRarity);
    }

    // 排序
    switch (this.currentSort) {
      case SortTypes.LEVEL.id:
        list.sort((a, b) => b.level - a.level);
        break;
      case SortTypes.RARITY.id:
        list.sort((a, b) => {
          const weightA = RARITY_WEIGHTS[a.rarityName] || 0;
          const weightB = RARITY_WEIGHTS[b.rarityName] || 0;
          return weightB - weightA;
        });
        break;
      case SortTypes.TIME.id:
      default:
        list.sort((a, b) => (b.harvestedAt || 0) - (a.harvestedAt || 0));
        break;
    }

    this.filteredList = list;
  }

  /**
   * 设置筛选类型
   */
  setFilter(filterId) {
    this.currentFilter = filterId;
    this.scrollOffset = 0;
    this.applyFilterAndSort();
  }

  /**
   * 设置排序类型
   */
  setSort(sortId) {
    this.currentSort = sortId;
    this.scrollOffset = 0;
    this.applyFilterAndSort();
  }

  /**
   * 获取统计信息
   */
  getStats() {
    const plants = this.collection.collectedPlants;
    const stats = {
      total: plants.length,
      byRarity: {},
      byLevel: {
        max: 0,
        avg: 0,
      },
    };

    let totalLevel = 0;

    plants.forEach(p => {
      // 按稀有度统计
      if (!stats.byRarity[p.rarityName]) {
        stats.byRarity[p.rarityName] = 0;
      }
      stats.byRarity[p.rarityName]++;

      // 等级统计
      totalLevel += p.level;
      if (p.level > stats.byLevel.max) {
        stats.byLevel.max = p.level;
      }
    });

    if (plants.length > 0) {
      stats.byLevel.avg = Math.round(totalLevel / plants.length);
    }

    return stats;
  }

  /**
   * 重置滚动
   */
  resetScroll() {
    this.scrollOffset = 0;
    this.selectedPlantIndex = -1;
    this.showDetailPopup = false;
  }
}

/**
 * 图鉴渲染器
 */
export class EncyclopediaRenderer {
  constructor(ctx, width, height) {
    this.ctx = ctx;
    this.width = width;
    this.height = height;

    // UI配置
    this.headerHeight = 120;
    this.filterBarHeight = 50;
    this.itemHeight = 80;
    this.padding = 15;

    // 滚动状态
    this.maxScrollOffset = 0;

    // 按钮区域
    this.buttons = [];
    this.filterButtons = [];
    this.sortButtons = [];

    // 动画
    this.time = 0;
  }

  /**
   * 绘制图鉴界面
   */
  draw(manager) {
    const ctx = this.ctx;

    // 背景
    this.drawBackground();

    // 标题区域
    this.drawHeader(manager);

    // 筛选栏
    this.drawFilterBar(manager);

    // 植物列表
    this.drawPlantList(manager);

    // 统计信息
    this.drawStats(manager);

    // 详情弹窗
    if (manager.showDetailPopup) {
      this.drawDetailPopup(manager);
    }
  }

  /**
   * 绘制背景
   */
  drawBackground() {
    const ctx = this.ctx;

    // 渐变背景
    const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
    gradient.addColorStop(0, '#F5E6D3');
    gradient.addColorStop(0.5, '#FFF8F0');
    gradient.addColorStop(1, '#F5E6D3');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);

    // 装饰图案
    ctx.fillStyle = 'rgba(200, 150, 100, 0.05)';
    for (let i = 0; i < 10; i++) {
      const x = (i * 50 + this.time * 0.02) % (this.width + 100) - 50;
      ctx.beginPath();
      ctx.arc(x, 100 + Math.sin(i) * 50, 30, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /**
   * 绘制标题区域
   */
  drawHeader(manager) {
    const ctx = this.ctx;
    const y = 40;

    // 标题
    ctx.fillStyle = '#5D4037';
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('植物图鉴', this.width / 2, y);

    // 收集进度
    const stats = manager.getStats();
    ctx.fillStyle = '#8D6E63';
    ctx.font = '14px Arial';
    ctx.fillText(`已收集 ${stats.total} 种植物`, this.width / 2, y + 25);

    // 返回按钮
    this.buttons.push({
      id: 'back',
      x: 15,
      y: 20,
      width: 60,
      height: 35,
    });

    ctx.fillStyle = '#8D6E63';
    drawRoundedRect(ctx, 15, 20, 60, 35, 8, true, false);
    ctx.fillStyle = '#FFF';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('返回', 45, 43);
    ctx.textAlign = 'left';
  }

  /**
   * 绘制筛选栏
   */
  drawFilterBar(manager) {
    const ctx = this.ctx;
    const y = this.headerHeight;
    const buttonWidth = 55;
    const spacing = 8;

    // 背景
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    drawRoundedRect(ctx, 10, y, this.width - 20, this.filterBarHeight, 10, true, false);

    // 筛选按钮
    this.filterButtons = [];
    const filters = Object.values(FilterTypes);
    const startX = 20;

    filters.forEach((filter, index) => {
      const x = startX + index * (buttonWidth + spacing);
      const isActive = manager.currentFilter === filter.id;

      ctx.fillStyle = isActive ? '#4CAF50' : '#E0E0E0';
      drawRoundedRect(ctx, x, y + 10, buttonWidth, 30, 15, true, false);

      ctx.fillStyle = isActive ? '#FFF' : '#666';
      ctx.font = '12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(filter.name, x + buttonWidth / 2, y + 30);

      this.filterButtons.push({
        id: filter.id,
        x,
        y: y + 10,
        width: buttonWidth,
        height: 30,
      });
    });

    ctx.textAlign = 'left';

    // 排序按钮
    const sortX = this.width - 100;
    ctx.fillStyle = '#8D6E63';
    ctx.font = '12px Arial';
    ctx.fillText('排序:', sortX, y + 30);

    // 排序下拉指示
    const currentSort = Object.values(SortTypes).find(s => s.id === manager.currentSort);
    ctx.fillText(currentSort ? currentSort.name : '时间', sortX + 35, y + 30);

    this.sortButtons.push({
      id: 'sort',
      x: sortX,
      y: y + 10,
      width: 85,
      height: 30,
    });
  }

  /**
   * 绘制植物列表
   */
  drawPlantList(manager) {
    const ctx = this.ctx;
    const startY = this.headerHeight + this.filterBarHeight + 10;
    const listHeight = this.height - startY - 80;
    const list = manager.filteredList;

    // 计算最大滚动
    const totalHeight = list.length * this.itemHeight;
    this.maxScrollOffset = Math.max(0, totalHeight - listHeight);

    // 裁剪区域
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, startY, this.width, listHeight);
    ctx.clip();

    // 绘制列表项
    list.forEach((plant, index) => {
      const y = startY + index * this.itemHeight - manager.scrollOffset;

      // 只绘制可见区域内的项
      if (y > startY - this.itemHeight && y < startY + listHeight) {
        this.drawPlantItem(plant, index, y, manager);
      }
    });

    ctx.restore();

    // 滚动指示器
    if (this.maxScrollOffset > 0) {
      const scrollBarHeight = listHeight * listHeight / totalHeight;
      const scrollBarY = startY + (manager.scrollOffset / this.maxScrollOffset) * (listHeight - scrollBarHeight);

      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.roundRect(this.width - 8, scrollBarY, 4, scrollBarHeight, 2);
      ctx.fill();
    }
  }

  /**
   * 绘制单个植物项
   */
  drawPlantItem(plant, index, y, manager) {
    const ctx = this.ctx;
    const isSelected = manager.selectedPlantIndex === index;
    const x = this.padding;
    const width = this.width - this.padding * 2;

    // 背景
    ctx.fillStyle = isSelected ? 'rgba(76,175,80,0.2)' : 'rgba(255,255,255,0.9)';
    drawRoundedRect(ctx, x, y, width, this.itemHeight - 5, 10, true, false);

    // 稀有度边框
    if (isSelected) {
      ctx.strokeStyle = plant.rarityColor;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, x, y, width, this.itemHeight - 5, 10, false, true);
    }

    // 植物图标（简化绘制）
    ctx.fillStyle = plant.colors.primary;
    ctx.beginPath();
    ctx.arc(x + 35, y + 35, 25, 0, Math.PI * 2);
    ctx.fill();

    // 稀有度标签
    ctx.fillStyle = plant.rarityColor;
    ctx.font = 'bold 11px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`[${plant.rarityName}]`, x + 70, y + 25);

    // 名称
    ctx.fillStyle = '#333';
    ctx.font = 'bold 16px Arial';
    ctx.fillText(plant.name, x + 70, y + 45);

    // 等级
    ctx.fillStyle = '#666';
    ctx.font = '12px Arial';
    ctx.fillText(`Lv.${plant.level}`, x + 70, y + 62);

    // 收集时间
    if (plant.harvestedAt) {
      const date = new Date(plant.harvestedAt);
      const dateStr = `${date.getMonth() + 1}/${date.getDate()}`;
      ctx.fillStyle = '#999';
      ctx.font = '10px Arial';
      ctx.textAlign = 'right';
      ctx.fillText(dateStr, x + width - 10, y + 62);
    }

    ctx.textAlign = 'left';
  }

  /**
   * 绘制统计信息
   */
  drawStats(manager) {
    const ctx = this.ctx;
    const stats = manager.getStats();
    const y = this.height - 60;

    // 背景
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    drawRoundedRect(ctx, 10, y, this.width - 20, 50, 10, true, false);

    // 统计数据
    ctx.fillStyle = '#5D4037';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';

    ctx.fillText(`最高: Lv.${stats.byLevel.max}`, this.width * 0.25, y + 20);
    ctx.fillText(`平均: Lv.${stats.byLevel.avg}`, this.width * 0.5, y + 20);
    ctx.fillText(`收集: ${stats.total}种`, this.width * 0.75, y + 20);

    // 稀有度分布
    const rarityText = Object.entries(stats.byRarity)
      .slice(0, 3)
      .map(([name, count]) => `${name}:${count}`)
      .join(' ');
    ctx.fillStyle = '#8D6E63';
    ctx.font = '10px Arial';
    ctx.fillText(rarityText, this.width / 2, y + 40);

    ctx.textAlign = 'left';
  }

  /**
   * 绘制详情弹窗
   */
  drawDetailPopup(manager) {
    const ctx = this.ctx;
    const plant = manager.filteredList[manager.selectedPlantIndex];
    if (!plant) return;

    // 遮罩
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, this.width, this.height);

    // 弹窗
    const popupWidth = this.width - 60;
    const popupHeight = 350;
    const popupX = 30;
    const popupY = (this.height - popupHeight) / 2;

    ctx.fillStyle = '#FFF';
    drawRoundedRect(ctx, popupX, popupY, popupWidth, popupHeight, 15, true, false);

    // 关闭按钮
    ctx.fillStyle = '#999';
    ctx.font = '20px Arial';
    ctx.textAlign = 'right';
    ctx.fillText('×', popupX + popupWidth - 15, popupY + 25);

    // 植物图标
    ctx.fillStyle = plant.colors.primary;
    ctx.beginPath();
    ctx.arc(this.width / 2, popupY + 80, 50, 0, Math.PI * 2);
    ctx.fill();

    // 稀有度和等级
    ctx.fillStyle = plant.rarityColor;
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`[${plant.rarityName}] Lv.${plant.level}`, this.width / 2, popupY + 150);

    // 名称
    ctx.fillStyle = '#333';
    ctx.font = 'bold 22px Arial';
    ctx.fillText(plant.name, this.width / 2, popupY + 180);

    // 属性
    ctx.font = '14px Arial';
    ctx.fillStyle = '#666';
    ctx.fillText(`稀有度值: ${(plant.rarity * 100).toFixed(1)}%`, this.width / 2, popupY + 220);

    // 收集时间
    if (plant.harvestedAt) {
      const date = new Date(plant.harvestedAt);
      const dateStr = `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
      ctx.fillText(`收集于: ${dateStr}`, this.width / 2, popupY + 250);
    }

    // 分享按钮
    const btnY = popupY + popupHeight - 60;
    ctx.fillStyle = '#4CAF50';
    drawRoundedRect(ctx, popupX + 30, btnY, popupWidth - 60, 40, 20, true, false);
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 16px Arial';
    ctx.fillText('分享给好友', this.width / 2, btnY + 27);

    ctx.textAlign = 'left';

    // 记录按钮区域
    this.buttons.push({
      id: 'close_detail',
      x: popupX + popupWidth - 40,
      y: popupY,
      width: 30,
      height: 30,
    });

    this.buttons.push({
      id: 'share',
      x: popupX + 30,
      y: btnY,
      width: popupWidth - 60,
      height: 40,
    });
  }

  /**
   * 处理触摸
   */
  handleTouch(tx, ty, manager) {
    // 检查详情弹窗
    if (manager.showDetailPopup) {
      for (const btn of this.buttons) {
        if (tx >= btn.x && tx <= btn.x + btn.width && ty >= btn.y && ty <= btn.y + btn.height) {
          return btn.id;
        }
      }
      return null;
    }

    // 检查返回按钮
    for (const btn of this.buttons) {
      if (tx >= btn.x && tx <= btn.x + btn.width && ty >= btn.y && ty <= btn.y + btn.height) {
        return btn.id;
      }
    }

    // 检查筛选按钮
    for (const btn of this.filterButtons) {
      if (tx >= btn.x && tx <= btn.x + btn.width && ty >= btn.y && ty <= btn.y + btn.height) {
        return `filter_${btn.id}`;
      }
    }

    // 检查排序按钮
    for (const btn of this.sortButtons) {
      if (tx >= btn.x && tx <= btn.x + btn.width && ty >= btn.y && ty <= btn.y + btn.height) {
        return btn.id;
      }
    }

    // 检查列表项点击
    const startY = this.headerHeight + this.filterBarHeight + 10;
    const listY = ty - startY + manager.scrollOffset;
    const itemIndex = Math.floor(listY / this.itemHeight);

    if (itemIndex >= 0 && itemIndex < manager.filteredList.length) {
      manager.selectedPlantIndex = itemIndex;
      manager.showDetailPopup = true;
      return 'show_detail';
    }

    return null;
  }

  /**
   * 处理滚动
   */
  handleScroll(deltaY, manager) {
    if (manager.showDetailPopup) return;

    manager.scrollOffset = Math.max(0, Math.min(this.maxScrollOffset, manager.scrollOffset + deltaY));
  }

  /**
   * 更新
   */
  update(deltaTime) {
    this.time += deltaTime;
    this.buttons = [];
    this.filterButtons = [];
    this.sortButtons = [];
  }
}

export default EncyclopediaManager;
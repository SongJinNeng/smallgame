/**
 * 资源管理器
 */

export class ResourceManager {
  constructor() {
    this.gold = 100;
    this.diamond = 0;

    this.listeners = [];
  }

  /**
   * 添加金币
   */
  addGold(amount) {
    this.gold += amount;
    this.notifyListeners('gold', this.gold);
    return this.gold;
  }

  /**
   * 消费金币
   */
  spendGold(amount) {
    if (this.gold >= amount) {
      this.gold -= amount;
      this.notifyListeners('gold', this.gold);
      return true;
    }
    return false;
  }

  /**
   * 添加钻石
   */
  addDiamond(amount) {
    this.diamond += amount;
    this.notifyListeners('diamond', this.diamond);
    return this.diamond;
  }

  /**
   * 消费钻石
   */
  spendDiamond(amount) {
    if (this.diamond >= amount) {
      this.diamond -= amount;
      this.notifyListeners('diamond', this.diamond);
      return true;
    }
    return false;
  }

  /**
   * 设置金币
   */
  setGold(amount) {
    this.gold = amount;
    this.notifyListeners('gold', this.gold);
  }

  /**
   * 获取金币
   */
  getGold() {
    return this.gold;
  }

  /**
   * 获取钻石
   */
  getDiamond() {
    return this.diamond;
  }

  /**
   * 检查是否有足够金币
   */
  hasEnoughGold(amount) {
    return this.gold >= amount;
  }

  /**
   * 检查是否有足够钻石
   */
  hasEnoughDiamond(amount) {
    return this.diamond >= amount;
  }

  /**
   * 添加监听器
   */
  addListener(callback) {
    this.listeners.push(callback);
  }

  /**
   * 移除监听器
   */
  removeListener(callback) {
    const index = this.listeners.indexOf(callback);
    if (index >= 0) {
      this.listeners.splice(index, 1);
    }
  }

  /**
   * 通知监听器
   */
  notifyListeners(type, value) {
    this.listeners.forEach(callback => {
      callback(type, value);
    });
  }

  /**
   * 保存数据
   */
  save() {
    return {
      gold: this.gold,
      diamond: this.diamond
    };
  }

  /**
   * 加载数据
   */
  load(data) {
    if (data) {
      this.gold = data.gold || 100;
      this.diamond = data.diamond || 0;
    }
  }
}
/**
 * 性能优化系统 - 《墨韵飞花》
 * 包含对象池、内存管理、渲染优化
 */

// ========== 对象池基类 ==========
export class ObjectPool<T> {
    private available: T[] = [];
    private inUse: T[] = [];
    private factory: () => T;
    private reset: (obj: T) => void;
    private maxSize: number;

    constructor(factory: () => T, reset: (obj: T) => void, initialSize: number = 10, maxSize: number = 100) {
        this.factory = factory;
        this.reset = reset;
        this.maxSize = maxSize;

        // 预创建对象
        for (let i = 0; i < initialSize; i++) {
            this.available.push(factory());
        }
    }

    // 获取对象
    get(): T {
        let obj: T;
        
        if (this.available.length > 0) {
            obj = this.available.pop()!;
        } else if (this.inUse.length < this.maxSize) {
            obj = this.factory();
        } else {
            // 池已满，返回最旧的对象
            obj = this.inUse.shift()!;
        }

        this.inUse.push(obj);
        return obj;
    }

    // 归还对象
    return(obj: T): void {
        const index = this.inUse.indexOf(obj);
        if (index !== -1) {
            this.inUse.splice(index, 1);
            this.reset(obj);
            this.available.push(obj);
        }
    }

    // 获取统计信息
    getStats(): { available: number; inUse: number; total: number } {
        return {
            available: this.available.length,
            inUse: this.inUse.length,
            total: this.available.length + this.inUse.length
        };
    }

    // 清空池
    clear(): void {
        this.available = [];
        this.inUse = [];
    }
}

// ========== 弹幕对象池 ==========
export class BulletPool {
    private pool: ObjectPool<any>;

    constructor() {
        this.pool = new ObjectPool(
            () => ({ x: 0, y: 0, vx: 0, vy: 0, active: false, life: 0 }),
            (bullet) => {
                bullet.active = false;
                bullet.life = 0;
            },
            50,  // 初始大小
            200  // 最大大小
        );
    }

    get(): any {
        return this.pool.get();
    }

    return(bullet: any): void {
        this.pool.return(bullet);
    }

    getStats(): any {
        return this.pool.getStats();
    }
}

// ========== 道具对象池 ==========
export class ItemPool {
    private pool: ObjectPool<any>;

    constructor() {
        this.pool = new ObjectPool(
            () => ({ x: 0, y: 0, type: '', active: false, life: 0 }),
            (item) => {
                item.active = false;
                item.life = 0;
            },
            20,  // 初始大小
            50   // 最大大小
        );
    }

    get(): any {
        return this.pool.get();
    }

    return(item: any): void {
        this.pool.return(item);
    }

    getStats(): any {
        return this.pool.getStats();
    }
}

// ========== 内存管理器 ==========
export class MemoryManager {
    private bulletPool: BulletPool;
    private itemPool: ItemPool;
    private lastGarbageCollect: number = 0;
    private gcInterval: number = 5; // 5 秒进行一次垃圾回收

    constructor() {
        this.bulletPool = new BulletPool();
        this.itemPool = new ItemPool();
    }

    // 获取弹幕池
    getBulletPool(): BulletPool {
        return this.bulletPool;
    }

    // 获取道具池
    getItemPool(): ItemPool {
        return this.itemPool;
    }

    // 更新（定期垃圾回收）
    update(dt: number): void {
        this.lastGarbageCollect += dt;

        if (this.lastGarbageCollect >= this.gcInterval) {
            this.lastGarbageCollect = 0;
            this.performGarbageCollection();
        }
    }

    // 垃圾回收
    private performGarbageCollection(): void {
        // 清理不活跃的对象
        // 这里可以添加更复杂的垃圾回收逻辑
    }

    // 获取内存统计
    getMemoryStats(): any {
        return {
            bullets: this.bulletPool.getStats(),
            items: this.itemPool.getStats(),
            timestamp: Date.now()
        };
    }

    // 清空所有池
    clear(): void {
        this.bulletPool.getStats();
        this.itemPool.getStats();
    }
}

// ========== 渲染优化器 ==========
export class RenderOptimizer {
    private visibleObjects: any[] = [];
    private culledObjects: any[] = [];
    private viewportWidth: number = 750;
    private viewportHeight: number = 1400;

    // 视锥剔除（Frustum Culling）
    updateVisibility(objects: any[]): void {
        this.visibleObjects = [];
        this.culledObjects = [];

        for (const obj of objects) {
            if (this.isInViewport(obj)) {
                this.visibleObjects.push(obj);
            } else {
                this.culledObjects.push(obj);
            }
        }
    }

    // 检查对象是否在视口内
    private isInViewport(obj: any): boolean {
        const margin = 50; // 边界外延
        return obj.x > -margin && obj.x < this.viewportWidth + margin &&
               obj.y > -margin && obj.y < this.viewportHeight + margin;
    }

    // 获取可见对象
    getVisibleObjects(): any[] {
        return this.visibleObjects;
    }

    // 获取被剔除的对象
    getCulledObjects(): any[] {
        return this.culledObjects;
    }

    // 获取优化统计
    getStats(): any {
        return {
            visible: this.visibleObjects.length,
            culled: this.culledObjects.length,
            total: this.visibleObjects.length + this.culledObjects.length
        };
    }
}

// ========== 性能监控器 ==========
export class PerformanceMonitor {
    private frameCount: number = 0;
    private fps: number = 0;
    private lastTime: number = Date.now();
    private frameTime: number[] = [];
    private maxFrameHistory: number = 60;

    update(): void {
        const now = Date.now();
        const deltaTime = now - this.lastTime;
        this.lastTime = now;

        this.frameCount++;
        this.frameTime.push(deltaTime);

        // 保持最近 60 帧的数据
        if (this.frameTime.length > this.maxFrameHistory) {
            this.frameTime.shift();
        }

        // 每秒更新一次 FPS
        if (this.frameCount % 60 === 0) {
            this.fps = 60000 / (this.frameTime.reduce((a, b) => a + b, 0) / this.frameTime.length);
        }
    }

    // 获取 FPS
    getFPS(): number {
        return Math.round(this.fps);
    }

    // 获取平均帧时间（毫秒）
    getAverageFrameTime(): number {
        if (this.frameTime.length === 0) return 0;
        return this.frameTime.reduce((a, b) => a + b, 0) / this.frameTime.length;
    }

    // 获取最大帧时间
    getMaxFrameTime(): number {
        return Math.max(...this.frameTime);
    }

    // 获取最小帧时间
    getMinFrameTime(): number {
        return Math.min(...this.frameTime);
    }

    // 获取性能报告
    getReport(): any {
        return {
            fps: this.getFPS(),
            averageFrameTime: this.getAverageFrameTime().toFixed(2),
            maxFrameTime: this.getMaxFrameTime().toFixed(2),
            minFrameTime: this.getMinFrameTime().toFixed(2),
            frameCount: this.frameCount
        };
    }
}

// ========== 性能优化管理器 ==========
export class PerformanceManager {
    private memoryManager: MemoryManager;
    private renderOptimizer: RenderOptimizer;
    private performanceMonitor: PerformanceMonitor;

    constructor() {
        this.memoryManager = new MemoryManager();
        this.renderOptimizer = new RenderOptimizer();
        this.performanceMonitor = new PerformanceMonitor();
    }

    // 更新
    update(dt: number, objects: any[]): void {
        this.memoryManager.update(dt);
        this.renderOptimizer.updateVisibility(objects);
        this.performanceMonitor.update();
    }

    // 获取各个管理器
    getMemoryManager(): MemoryManager {
        return this.memoryManager;
    }

    getRenderOptimizer(): RenderOptimizer {
        return this.renderOptimizer;
    }

    getPerformanceMonitor(): PerformanceMonitor {
        return this.performanceMonitor;
    }

    // 获取完整的性能报告
    getFullReport(): any {
        return {
            performance: this.performanceMonitor.getReport(),
            memory: this.memoryManager.getMemoryStats(),
            rendering: this.renderOptimizer.getStats()
        };
    }

    // 打印性能报告
    printReport(): void {
        const report = this.getFullReport();
        console.log('=== 性能报告 ===');
        console.log('FPS:', report.performance.fps);
        console.log('平均帧时间:', report.performance.averageFrameTime, 'ms');
        console.log('弹幕池:', report.memory.bullets);
        console.log('道具池:', report.memory.items);
        console.log('可见对象:', report.rendering.visible);
        console.log('被剔除对象:', report.rendering.culled);
    }
}

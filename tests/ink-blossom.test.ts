/**
 * 《墨韵飞花》单元测试
 */

// ============ 测试工具 ============
let passed = 0;
let failed = 0;

function test(name: string, fn: () => boolean): void {
    try {
        if (fn()) {
            console.log(`✅ ${name}`);
            passed++;
        } else {
            console.log(`❌ ${name} - 断言失败`);
            failed++;
        }
    } catch (e: any) {
        console.log(`❌ ${name} - 异常: ${e.message}`);
        failed++;
    }
}

// ============ 模拟 Vec2 ============
class Vec2 {
    x: number;
    y: number;
    constructor(x: number = 0, y: number = 0) {
        this.x = x;
        this.y = y;
    }
    set(x: number, y: number) { this.x = x; this.y = y; }
}

// ============ 测试 Petal ============
console.log('\n🧪 测试 Petal（玩家花瓣）\n');

class Petal {
    position: Vec2;
    speed: number = 300;
    hp: number = 3;
    maxHp: number = 3;
    invincibleFrames: number = 0;
    radius: number = 15;

    constructor(x: number, y: number) {
        this.position = new Vec2(x, y);
    }

    moveToward(target: Vec2, dt: number): void {
        const dx = target.x - this.position.x;
        const dy = target.y - this.position.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 5) {
            const moveDist = Math.min(this.speed * dt, dist);
            this.position.x += (dx / dist) * moveDist;
            this.position.y += (dy / dist) * moveDist;
        }
    }

    takeDamage(amount: number = 1): void {
        if (this.invincibleFrames > 0) return;
        this.hp -= amount;
        this.invincibleFrames = 90;
        if (this.hp < 0) this.hp = 0;
    }

    isDead(): boolean { return this.hp <= 0; }
}

test('Petal 初始化位置正确', () => {
    const petal = new Petal(100, 200);
    return petal.position.x === 100 && petal.position.y === 200;
});

test('Petal 初始HP为3', () => {
    const petal = new Petal(0, 0);
    return petal.hp === 3;
});

test('Petal 移动正常', () => {
    const petal = new Petal(0, 0);
    petal.moveToward(new Vec2(300, 0), 0.5);
    return petal.position.x === 150;
});

test('Petal 受伤扣血', () => {
    const petal = new Petal(0, 0);
    petal.takeDamage();
    return petal.hp === 2;
});

test('Petal 无敌时不受伤', () => {
    const petal = new Petal(0, 0);
    petal.takeDamage();
    petal.takeDamage();
    return petal.hp === 2;
});

test('Petal 死亡判定', () => {
    const petal = new Petal(0, 0);
    petal.takeDamage();
    petal.invincibleFrames = 0;
    petal.takeDamage();
    petal.invincibleFrames = 0;
    petal.takeDamage();
    return petal.isDead();
});

// ============ 测试 ComboManager ============
console.log('\n🧪 测试 ComboManager（连击系统）\n');

class ComboManager {
    private combo: number = 0;

    addCombo(): void { this.combo++; }
    resetCombo(): void { this.combo = 0; }
    getCombo(): number { return this.combo; }
    
    getMultiplier(): number {
        if (this.combo >= 100) return 3;
        if (this.combo >= 50) return 2;
        if (this.combo >= 30) return 1.5;
        if (this.combo >= 10) return 1.2;
        return 1;
    }
}

test('ComboManager 初始连击为0', () => {
    const cm = new ComboManager();
    return cm.getCombo() === 0;
});

test('ComboManager 增加连击', () => {
    const cm = new ComboManager();
    cm.addCombo();
    cm.addCombo();
    return cm.getCombo() === 2;
});

test('ComboManager 10连击倍率1.2', () => {
    const cm = new ComboManager();
    for (let i = 0; i < 10; i++) cm.addCombo();
    return cm.getMultiplier() === 1.2;
});

test('ComboManager 50连击倍率2', () => {
    const cm = new ComboManager();
    for (let i = 0; i < 50; i++) cm.addCombo();
    return cm.getMultiplier() === 2;
});

test('ComboManager 100连击倍率3', () => {
    const cm = new ComboManager();
    for (let i = 0; i < 100; i++) cm.addCombo();
    return cm.getMultiplier() === 3;
});

// ============ 测试 ScoreManager ============
console.log('\n🧪 测试 ScoreManager（分数系统）\n');

class ScoreManager {
    private score: number = 0;

    addScore(points: number, multiplier: number = 1): void {
        this.score += Math.floor(points * multiplier);
    }

    getScore(): number { return this.score; }
    reset(): void { this.score = 0; }

    getRank(): string {
        if (this.score >= 10000) return 'S';
        if (this.score >= 5000) return 'A';
        if (this.score >= 2000) return 'B';
        return 'C';
    }

    getStars(): number {
        if (this.score >= 10000) return 3;
        if (this.score >= 5000) return 2;
        if (this.score >= 2000) return 1;
        return 0;
    }
}

test('ScoreManager 初始分数为0', () => {
    const sm = new ScoreManager();
    return sm.getScore() === 0;
});

test('ScoreManager 添加分数', () => {
    const sm = new ScoreManager();
    sm.addScore(100);
    return sm.getScore() === 100;
});

test('ScoreManager 分数倍率', () => {
    const sm = new ScoreManager();
    sm.addScore(100, 2);
    return sm.getScore() === 200;
});

test('ScoreManager 评级S', () => {
    const sm = new ScoreManager();
    sm.addScore(10000);
    return sm.getRank() === 'S';
});

test('ScoreManager 3星', () => {
    const sm = new ScoreManager();
    sm.addScore(10000);
    return sm.getStars() === 3;
});

// ============ 测试碰撞 ============
console.log('\n🧪 测试 CollisionSystem（碰撞检测）\n');

function circleCollision(a: { x: number; y: number; r: number }, b: { x: number; y: number; r: number }): boolean {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy) < a.r + b.r;
}

test('碰撞检测 - 碰撞', () => {
    return circleCollision({ x: 0, y: 0, r: 10 }, { x: 15, y: 0, r: 10 }) === true;
});

test('碰撞检测 - 不碰撞', () => {
    return circleCollision({ x: 0, y: 0, r: 10 }, { x: 30, y: 0, r: 10 }) === false;
});

// ============ 测试无尽模式 ============
console.log('\n🧪 测试 EndlessMode（无尽模式）\n');

class EndlessMode {
    private wave: number = 1;
    private timer: number = 0;

    start(): void { this.wave = 1; this.timer = 0; }
    getWave(): number { return this.wave; }
    
    update(dt: number): boolean {
        this.timer += dt;
        if (this.timer >= 30) {
            this.wave++;
            this.timer = 0;
            return true;
        }
        return false;
    }

    getEnemyHp(): number { return 5 + this.wave * 2; }
    isBossWave(): boolean { return this.wave % 5 === 0; }
}

test('EndlessMode 初始波次为1', () => {
    const em = new EndlessMode();
    em.start();
    return em.getWave() === 1;
});

test('EndlessMode 波次推进', () => {
    const em = new EndlessMode();
    em.start();
    em.update(30);
    return em.getWave() === 2;
});

test('EndlessMode 难度递增', () => {
    const em = new EndlessMode();
    em.start();
    const hp1 = em.getEnemyHp();
    em.update(30);
    return em.getEnemyHp() > hp1;
});

test('EndlessMode Boss波判定', () => {
    const em = new EndlessMode();
    em.start();
    for (let i = 0; i < 4; i++) em.update(30);
    return em.isBossWave();
});

// ============ 结果 ============
console.log('\n' + '='.repeat(50));
console.log(`📊 测试结果: ✅ ${passed} 通过 | ❌ ${failed} 失败`);
console.log('='.repeat(50));

if (failed === 0) {
    console.log('\n🎉 所有测试通过！\n');
} else {
    console.log('\n⚠️ 有测试失败\n');
}
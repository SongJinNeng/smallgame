// 《墨韵飞花》单元测试
let p=0,f=0;
function t(n,fn){try{if(fn()){console.log('✅ '+n);p++;}else{console.log('❌ '+n);f++;}}catch(e){console.log('❌ '+n);f++;}}

// Petal
console.log('\n🧪 Petal\n');
class Vec2{constructor(x=0,y=0){this.x=x;this.y=y;}}
class Petal{constructor(x,y){this.pos=new Vec2(x,y);this.hp=3;this.inv=0;}move(t,dt){const d=Math.hypot(t.x-this.pos.x,t.y-this.pos.y);if(d>5)this.pos.x+=((t.x-this.pos.x)/d)*Math.min(300*dt,d);}hit(){if(this.inv>0)return;this.hp--;this.inv=90;}dead(){return this.hp<=0;}}

t('初始化',()=>new Petal(100,200).pos.x===100);
t('HP=3',()=>new Petal(0,0).hp===3);
t('移动',()=>{let p=new Petal(0,0);p.move(new Vec2(300,0),0.5);return p.pos.x===150;});
t('受伤',()=>{let p=new Petal(0,0);p.hit();return p.hp===2;});
t('无敌',()=>{let p=new Petal(0,0);p.hit();p.hit();return p.hp===2;});
t('死亡',()=>{let p=new Petal(0,0);p.hit();p.inv=0;p.hit();p.inv=0;p.hit();return p.dead();});

// Combo
console.log('\n🧪 Combo\n');
class Combo{constructor(){this.c=0;}add(){this.c++;}get(){return this.c;}mult(){if(this.c>=100)return 3;if(this.c>=50)return 2;if(this.c>=30)return 1.5;if(this.c>=10)return 1.2;return 1;}}

t('初始0',()=>new Combo().get()===0);
t('增加',()=>{let c=new Combo();c.add();c.add();return c.get()===2;});
t('10连1.2x',()=>{let c=new Combo();for(let i=0;i<10;i++)c.add();return c.mult()===1.2;});
t('50连2x',()=>{let c=new Combo();for(let i=0;i<50;i++)c.add();return c.mult()===2;});
t('100连3x',()=>{let c=new Combo();for(let i=0;i<100;i++)c.add();return c.mult()===3;});

// Score
console.log('\n🧪 Score\n');
class Score{constructor(){this.s=0;}add(v,m=1){this.s+=Math.floor(v*m);}get(){return this.s;}rank(){if(this.s>=10000)return'S';if(this.s>=5000)return'A';if(this.s>=2000)return'B';return'C';}stars(){if(this.s>=10000)return 3;if(this.s>=5000)return 2;if(this.s>=2000)return 1;return 0;}}

t('初始0',()=>new Score().get()===0);
t('加分',()=>{let s=new Score();s.add(100);return s.get()===100;});
t('倍率',()=>{let s=new Score();s.add(100,2);return s.get()===200;});
t('S级',()=>{let s=new Score();s.add(10000);return s.rank()==='S';});
t('3星',()=>{let s=new Score();s.add(10000);return s.stars()===3;});

// Collision
console.log('\n🧪 Collision\n');
const hit=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<a.r+b.r;
t('碰撞-是',()=>hit({x:0,y:0,r:10},{x:15,y:0,r:10}));
t('碰撞-否',()=>!hit({x:0,y:0,r:10},{x:30,y:0,r:10}));

// Endless
console.log('\n🧪 Endless\n');
class Endless{constructor(){this.w=1;this.t=0;}start(){this.w=1;this.t=0;}get(){return this.w;}upd(dt){this.t+=dt;if(this.t>=30){this.w++;this.t=0;return true;}return false;}hp(){return 5+this.w*2;}boss(){return this.w%5===0;}}

t('初始波1',()=>{let e=new Endless();e.start();return e.get()===1;});
t('波次推进',()=>{let e=new Endless();e.start();e.upd(30);return e.get()===2;});
t('难度递增',()=>{let e=new Endless();e.start();let h=e.hp();e.upd(30);return e.hp()>h;});
t('Boss波',()=>{let e=new Endless();e.start();for(let i=0;i<4;i++)e.upd(30);return e.boss();});

// 结果
console.log('\n'+'='.repeat(40));
console.log('📊 测试结果: ✅ '+p+' 通过 | ❌ '+f+' 失败');
console.log('='.repeat(40));
if(f===0){console.log('\n🎉 所有测试通过！\n');}else{console.log('\n⚠️ 有测试失败\n');}
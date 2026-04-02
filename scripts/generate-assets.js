/**
 * 游戏美术资源自动生成脚本
 * 使用硅基流动 API 生成游戏所需的所有美术资源
 */

const https = require('https');
const fs = require('fs');
const path = require('path');

const API_KEY = 'sk-ormecjbuxyotpevdzfzsgilklhtzxbnhugltsizilmsorobx';
const MODEL = 'Kwai-Kolors/Kolors';
const OUTPUT_DIR = 'D:\\work\\Open\\AIGame\\assets\\generated-images';

// 确保输出目录存在
if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// 美术资源清单
const artAssets = [
    {
        name: 'main-menu-bg',
        prompt: '国风水墨风格，游戏主菜单背景，蓝紫色渐变，飘落的花瓣，月亮，山水意境，高质量，细节丰富'
    },
    {
        name: 'level-1-bg',
        prompt: '国风水墨风格，游戏关卡背景，春天樱花树，粉色花瓣飘落，清晨阳光，宁静致远'
    },
    {
        name: 'level-2-bg',
        prompt: '国风水墨风格，游戏关卡背景，夏日荷塘，荷花盛开，蜻蜓飞舞，绿色意境'
    },
    {
        name: 'level-3-bg',
        prompt: '国风水墨风格，游戏关卡背景，秋日枫叶，红叶飘零，月明星稀，深邃意境'
    },
    {
        name: 'level-4-bg',
        prompt: '国风水墨风格，游戏关卡背景，冬日雪景，白雪皑皑，梅花绽放，清冷意境'
    },
    {
        name: 'boss-kirin',
        prompt: '国风水墨风格，游戏 Boss 麒麟，金色光芒，威严神圣，四不像，传说生物，高质量'
    },
    {
        name: 'boss-phoenix',
        prompt: '国风水墨风格，游戏 Boss 凤凰，火焰环绕，涅槃重生，华丽羽毛，传说生物，高质量'
    },
    {
        name: 'boss-dragon',
        prompt: '国风水墨风格，游戏 Boss 龙，墨色龙身，云雾缠绕，威严霸气，传说生物，高质量'
    },
    {
        name: 'item-heal',
        prompt: '游戏道具图标，回血药瓶，绿色光芒，治愈效果，简洁设计，高质量'
    },
    {
        name: 'item-shield',
        prompt: '游戏道具图标，护盾，蓝色光芒，防御效果，简洁设计，高质量'
    },
    {
        name: 'item-clear',
        prompt: '游戏道具图标，清屏炸弹，黄色光芒，爆炸效果，简洁设计，高质量'
    },
    {
        name: 'item-score',
        prompt: '游戏道具图标，分数加成，紫色光芒，增益效果，简洁设计，高质量'
    },
    {
        name: 'item-speed',
        prompt: '游戏道具图标，加速靴，红色光芒，速度效果，简洁设计，高质量'
    }
];

// 生成单张图片
async function generateImage(asset) {
    return new Promise((resolve, reject) => {
        const postData = JSON.stringify({
            model: MODEL,
            prompt: asset.prompt,
            image_size: "1024x1024",
            batch_size: 1,
            num_inference_steps: 20,
            guidance_scale: 7.5
        });

        const options = {
            hostname: 'api.siliconflow.cn',
            path: '/v1/images/generations',
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${API_KEY}`,
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(postData)
            }
        };

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', c => data += c);
            res.on('end', () => {
                try {
                    const r = JSON.parse(data);
                    if (r.data && r.data[0] && r.data[0].url) {
                        resolve(r.data[0].url);
                    } else {
                        reject(new Error(r.message || '生图失败'));
                    }
                } catch (e) {
                    reject(e);
                }
            });
        });

        req.on('error', reject);
        req.write(postData);
        req.end();
    });
}

// 下载图片
async function downloadImage(url, filename) {
    return new Promise((resolve, reject) => {
        https.get(url, (res) => {
            const chunks = [];
            res.on('data', chunk => chunks.push(chunk));
            res.on('end', () => {
                const buffer = Buffer.concat(chunks);
                const filepath = path.join(OUTPUT_DIR, `${filename}.png`);
                fs.writeFileSync(filepath, buffer);
                resolve(filepath);
            });
        }).on('error', reject);
    });
}

// 主流程
async function main() {
    console.log('🎨 开始生成游戏美术资源...\n');
    
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < artAssets.length; i++) {
        const asset = artAssets[i];
        console.log(`[${i + 1}/${artAssets.length}] 生成: ${asset.name}`);
        
        try {
            console.log('  📤 调用硅基流动 API...');
            const imageUrl = await generateImage(asset);
            
            console.log('  📥 下载图片...');
            const filepath = await downloadImage(imageUrl, asset.name);
            
            console.log(`  ✅ 完成: ${filepath}\n`);
            successCount++;
            
            // 避免 API 限流，每个请求间隔 2 秒
            await new Promise(resolve => setTimeout(resolve, 2000));
            
        } catch (error) {
            console.error(`  ❌ 失败: ${error.message}\n`);
            failCount++;
        }
    }

    console.log('\n🎉 ========== 生成完成 ==========');
    console.log(`✅ 成功: ${successCount} 张`);
    console.log(`❌ 失败: ${failCount} 张`);
    console.log(`📁 输出目录: ${OUTPUT_DIR}`);
    console.log('================================\n');
}

main().catch(console.error);
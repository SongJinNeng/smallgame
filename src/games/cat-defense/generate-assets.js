/**
 * 猫咪大作战美术资源生成脚本
 * 使用硅基流动 API 生成游戏美术资源
 *
 * 运行方式: node generate-assets.js
 */

const https = require('https');

const API_KEY = 'sk-ormecjbuxyotpevdzfzsgilklhtzxbnhugltsizilmsorobx';
const API_URL = 'https://api.siliconflow.cn/v1/images/generations';

// 需要生成的资源定义
const ASSETS = {
  cats: {
    warrior: {
      prompt: 'cute cartoon warrior cat game icon, pink fur, holding shield and sword, kawaii style, chibi, flat design, simple, white background, 2D game asset',
      color: '#FF8A80'
    },
    archer: {
      prompt: 'cute cartoon archer cat game icon, cyan fur, holding bow and arrow, kawaii style, chibi, flat design, simple, white background, 2D game asset',
      color: '#80DEEA'
    },
    mage: {
      prompt: 'cute cartoon mage cat game icon, purple fur, holding magic staff with crystal ball, kawaii style, chibi, flat design, simple, white background, 2D game asset',
      color: '#CE93D8'
    },
    support: {
      prompt: 'cute cartoon healer cat game icon, yellow fur, holding heart staff, kawaii style, chibi, flat design, simple, white background, 2D game asset',
      color: '#FFF59D'
    }
  },
  enemies: {
    normal: {
      prompt: 'cute cartoon mouse enemy game icon, brown grey fur, small round body, big ears, kawaii style, chibi, flat design, simple, white background, 2D game asset',
      color: '#B8A090'
    },
    fast: {
      prompt: 'cute cartoon fast mouse enemy game icon, green grey fur, streamlined body, running pose, kawaii style, chibi, flat design, simple, white background, 2D game asset',
      color: '#A0C4B8'
    },
    tank: {
      prompt: 'cute cartoon armored mouse enemy game icon, dark grey fur, wearing armor, strong body, kawaii style, chibi, flat design, simple, white background, 2D game asset',
      color: '#8B8B9B'
    },
    boss: {
      prompt: 'cute cartoon boss mouse king enemy game icon, purple grey fur, wearing crown, large body, kawaii style, chibi, flat design, simple, white background, 2D game asset',
      color: '#9B6B6B'
    }
  },
  backgrounds: {
    battle: {
      prompt: 'cute cartoon game battle background, grassland with flowers, blue sky with clouds, pastel colors, kawaii style, simple flat design, no characters, 2D game background',
      size: '1024x768'
    }
  }
};

// 调用API生成图片
function generateImage(prompt, size = '512x512') {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      model: 'Kwai-Kolors/Kolors',
      prompt: prompt,
      size: size,
      n: 1
    });

    const options = {
      hostname: 'api.siliconflow.cn',
      path: '/v1/images/generations',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Length': Buffer.byteLength(data)
      }
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          const result = JSON.parse(body);
          if (result.data && result.data[0] && result.data[0].url) {
            resolve(result.data[0].url);
          } else {
            reject(new Error('No image URL in response: ' + body));
          }
        } catch (e) {
          reject(e);
        }
      });
    });

    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

// 下载图片
function downloadImage(url, filepath) {
  return new Promise((resolve, reject) => {
    const fs = require('fs');
    const file = fs.createWriteStream(filepath);
    https.get(url, (response) => {
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        resolve(filepath);
      });
    }).on('error', (err) => {
      fs.unlink(filepath, () => {});
      reject(err);
    });
  });
}

// 主函数
async function main() {
  console.log('🐱 开始生成猫咪大作战美术资源...\n');

  const results = {
    cats: {},
    enemies: {},
    backgrounds: {}
  };

  // 生成猫咪图片
  console.log('生成猫咪图片...');
  for (const [type, config] of Object.entries(ASSETS.cats)) {
    try {
      console.log(`  生成 ${type} 猫咪...`);
      const url = await generateImage(config.prompt);
      results.cats[type] = url;
      console.log(`  ✓ ${type}: ${url}`);
    } catch (e) {
      console.error(`  ✗ ${type} 失败:`, e.message);
    }
  }

  // 生成敌人图片
  console.log('\n生成敌人图片...');
  for (const [type, config] of Object.entries(ASSETS.enemies)) {
    try {
      console.log(`  生成 ${type} 敌人...`);
      const url = await generateImage(config.prompt);
      results.enemies[type] = url;
      console.log(`  ✓ ${type}: ${url}`);
    } catch (e) {
      console.error(`  ✗ ${type} 失败:`, e.message);
    }
  }

  // 生成背景图片
  console.log('\n生成背景图片...');
  for (const [type, config] of Object.entries(ASSETS.backgrounds)) {
    try {
      console.log(`  生成 ${type} 背景...`);
      const url = await generateImage(config.prompt, config.size || '512x512');
      results.backgrounds[type] = url;
      console.log(`  ✓ ${type}: ${url}`);
    } catch (e) {
      console.error(`  ✗ ${type} 失败:`, e.message);
    }
  }

  // 保存结果
  const fs = require('fs');
  const outputPath = './assets/image-urls.json';
  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
  console.log(`\n✓ 资源URL已保存到 ${outputPath}`);

  return results;
}

main().catch(console.error);
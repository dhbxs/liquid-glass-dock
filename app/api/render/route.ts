import { NextRequest, NextResponse } from 'next/server';
import { chromium } from 'playwright';
import { writeFile, unlink } from 'fs/promises';
import { join } from 'path';
import os from 'os';

// 渲染页面的 HTML
function getRenderHTML(imageUrl: string, options: {
  width: number;
  height: number;
  dockHeight: number;
  borderRadius: number;
  bottomMargin: number;
  dockWidth: number;
}) {
  return `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Render</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        
        body {
            background: #000;
        }
        
        .container {
            position: relative;
            width: ${options.width}px;
            height: ${options.height}px;
            overflow: hidden;
        }
        
        .wallpaper {
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
        }
        
        .dock-container {
            position: absolute;
            bottom: ${options.bottomMargin}px;
            left: 50%;
            right: 0;
            height: ${options.dockHeight}px;
            width: ${options.dockWidth}px;
            transform: translateX(-50%);
            z-index: 10;
        }
        
        .liquid_glass-wrapper {
            position: relative;
            display: flex;
            overflow: hidden;
            border-radius: ${options.borderRadius}px;
            height: 100%;
            width: 100%;
        }
        
        .liquid_glass-outer {
            backdrop-filter: url(#liquid_glass_filter);
            position: absolute;
            inset: 0;
            z-index: 0;
            border-radius: ${options.borderRadius}px;
            mask-image: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><rect x="0" y="0" width="100%" height="100%" rx="0" ry="0" fill="white"/></svg>'), url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><rect x="5" y="5" width="calc(100% - 10px)" height="calc(100% - 10px)" rx="21" ry="21" fill="white"/></svg>');
            mask-composite: exclude;
        }
        
        .liquid_glass-cover {
            backdrop-filter: blur(2px);
            position: absolute;
            inset: 0;
            z-index: 2;
            border-radius: ${options.borderRadius}px;
            background: rgba(0, 0, 0, 0.12);
        }
        
        .liquid_glass-sharp {
            position: absolute;
            inset: 0;
            z-index: 3;
            box-shadow: inset 1px 1px 0px 0px rgba(255, 255, 255, 0.5), inset -1px -1px 0px 0px rgba(255, 255, 255, 0.6);
            border-radius: ${options.borderRadius}px;
        }
        
        .liquid_glass-reflect {
            position: absolute;
            inset: 1px;
            z-index: 2;
            box-shadow: inset 2px 2px 6px 2px rgba(255, 255, 255, 0.2), inset -2px -2px 4px -1px rgba(255, 255, 255, 0.2);
            border-radius: ${options.borderRadius}px;
        }
    </style>
</head>
<body>
    <svg style="position: absolute; width: 0; height: 0; overflow: hidden;">
        <defs>
            <filter id="liquid_glass_filter" x="0%" y="0%" width="100%" height="100%" filterUnits="objectBoundingBox">
                <feDisplacementMap scale="30" in="SourceGraphic" />
            </filter>
        </defs>
    </svg>
    
    <div class="container">
        <img class="wallpaper" src="${imageUrl}" alt="wallpaper">
        
        <div class="dock-container">
            <div class="liquid_glass-wrapper">
                <div class="liquid_glass-outer"></div>
                <div class="liquid_glass-cover"></div>
                <div class="liquid_glass-sharp"></div>
                <div class="liquid_glass-reflect"></div>
            </div>
        </div>
    </div>
</body>
</html>`;
}

// Playwright browser instance
let browser: any = null;

// 获取临时目录
function getTempDir(): string {
  const tempDir = os.tmpdir();
  return tempDir.replace(/\\/g, '/');
}

async function getBrowser() {
  if (!browser) {
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
    });
  }
  return browser;
}

export async function POST(request: NextRequest) {
  const tempFiles: string[] = [];
  
  try {
    const formData = await request.formData();
    const imageFile = formData.get('image') as File;
    
    if (!imageFile) {
      return NextResponse.json({ error: '请上传图片文件' }, { status: 400 });
    }

    const options = {
      width: parseInt(formData.get('width') as string) || 430,
      height: parseInt(formData.get('height') as string) || 932,
      dockHeight: parseInt(formData.get('dockHeight') as string) || 60,
      borderRadius: parseInt(formData.get('borderRadius') as string) || 26,
      bottomMargin: parseInt(formData.get('bottomMargin') as string) || 20,
      dockWidth: parseInt(formData.get('dockWidth') as string) || 0,
    };

    // 保存上传的图片到临时文件
    const buffer = Buffer.from(await imageFile.arrayBuffer());
    const tempDir = getTempDir();
    const tempImagePath = join(tempDir, `wallpaper-${Date.now()}.png`);
    await writeFile(tempImagePath, buffer);
    tempFiles.push(tempImagePath);

    const imageUrl = 'file://' + tempImagePath;
    const html = getRenderHTML(imageUrl, options);
    
    const tempHtmlPath = join(tempDir, `render-${Date.now()}.html`);
    await writeFile(tempHtmlPath, html, 'utf8');
    tempFiles.push(tempHtmlPath);

    // 使用 Playwright 渲染
    const browserInstance = await getBrowser();
    const page = await browserInstance.newPage({
      viewport: { width: options.width, height: options.height }
    });

    await page.goto('file://' + tempHtmlPath, { waitUntil: 'networkidle' });
    await page.waitForSelector('.wallpaper');
    await page.waitForTimeout(500);

    const screenshotBuffer = await page.screenshot({
      type: 'png',
      fullPage: false
    });

    await page.close();

    return new NextResponse(screenshotBuffer, {
      headers: {
        'Content-Type': 'image/png',
        'Content-Disposition': 'attachment; filename="liquid-glass-dock-wallpaper.png"',
      },
    });

  } catch (error: any) {
    console.error('Render error:', error);
    return NextResponse.json({ error: '渲染失败: ' + error.message }, { status: 500 });
  } finally {
    for (const file of tempFiles) {
      try {
        await unlink(file);
      } catch {}
    }
  }
}

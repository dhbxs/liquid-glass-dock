# 🫧 液态玻璃 Dock 生成器

使用 Next.js + Playwright 实现的逼真 iOS 液态玻璃 Dock 壁纸生成器。

## 🚀 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 启动开发服务器

```bash
npm run dev
```

### 3. 打开浏览器

访问 http://localhost:3000

---

## 📦 技术架构

| 层级 | 技术 |
|------|------|
| 框架 | Next.js 14 (App Router) |
| 前端 | React + Tailwind CSS |
| 后端 | Next.js API Routes |
| 渲染 | Playwright (Chromium) |

## 📁 项目结构

```
liquid-glass-dock/
├── app/
│   ├── api/
│   │   └── render/
│   │       └── route.ts    # 渲染 API
│   ├── globals.css         # 全局样式
│   ├── layout.tsx          # 布局
│   └── page.tsx            # 主页面
├── package.json
├── next.config.js
├── tailwind.config.ts
└── tsconfig.json
```

## ⚠️ 注意事项

1. **首次启动会下载 Playwright 浏览器**（约 100MB），需要等待一下
2. 如果遇到 Playwright 错误，运行：
   ```bash
   npx playwright install chromium
   ```

## 🔧 生产部署

```bash
# 构建
npm run build

# 启动生产服务器
npm start
```

支持部署到 Vercel、Railway、Render 等平台。

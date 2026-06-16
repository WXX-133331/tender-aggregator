# 江浙沪皖 生物医药 / 辅助生殖 招标聚合平台

每天从 3 个数据源自动抓取江浙沪皖（江苏、浙江、上海、安徽）四地的招标公告，聚焦「**显微、培养箱、融合仪、程序化冷冻**」四大核心关键词，去重、过滤、聚合。

## 数据源

| 数据源 | 覆盖 | 类型 |
|--------|------|------|
| **比比招标网** | m.bibenet.com | 综合招标 |
| **采招网** | bidcenter.com.cn | 综合招标 |
| **医疗器械招标网** | ylqxzb.com | 医疗专业 |

## 架构（纯静态 + GitHub Actions）

```
┌────────────────────────────────────────────────────┐
│  GitHub Actions (每天 08:00 Asia/Shanghai)         │
│  └─ 跑 scripts/fetch.ts → 抓取 → 写 JSON          │
│  └─ 自动 commit & push 到 main 分支                │
└────────────────────────────────────────────────────┘
                      ↓
            client/public/data/tenders.json
                      ↓
┌────────────────────────────────────────────────────┐
│  Vercel (自动部署)                                 │
│  └─ Vite 构建 → client/dist                        │
│  └─ 静态站点（纯前端，读取预生成 JSON）            │
└────────────────────────────────────────────────────┘
                      ↓
              用户浏览器直接访问
```

## 本地开发

```bash
# 安装依赖
npm install

# 启动前端开发服务器
npm run dev:client
# 访问 http://127.0.0.1:5173

# 手动抓取一次（用于调试）
npm run fetch

# 构建生产版本
npm run build:client
```

## 部署到 Vercel

### 1. 推送代码到 GitHub

```bash
git init
git add .
git commit -m "init"
git branch -M main
git remote add origin https://github.com/你的用户名/招标.git
git push -u origin main
```

### 2. 在 Vercel 部署

1. 打开 [vercel.com](https://vercel.com)，用 GitHub 登录
2. 点 **Add New → Project**
3. 选你的仓库，点 **Import**
4. 保持默认配置（Vercel 会自动识别为 Vite 项目）
5. 点 **Deploy**
6. 等待 1-2 分钟，部署完成会自动给一个 `*.vercel.app` 域名

### 3. 启用 GitHub Actions

GitHub Actions 第一次 push 后会自动启用。检查方式：

- 打开 GitHub 仓库 → **Actions** 标签
- 看到 **Fetch and Commit Data** workflow
- 可以手动点 **Run workflow** 测试

## 修改关键词

编辑 [shared/types.ts](./shared/types.ts) 中的 `CORE_KEYWORDS` 数组：

```typescript
export const CORE_KEYWORDS = [
  '显微',
  '培养箱',
  '融合仪',
  '程序化冷冻',
] as const;
```

提交后 GitHub Actions 会自动重新抓取数据。

## 目录结构

```
招标/
├── client/                    # React 前端
│   ├── public/
│   │   └── data/
│   │       └── tenders.json   # 抓取脚本生成的数据
│   ├── src/
│   │   ├── pages/             # 页面组件
│   │   ├── components/        # 通用组件
│   │   ├── api/client.ts      # 静态数据读取
│   │   └── store/             # 状态管理
│   └── dist/                  # Vite 构建产物
├── server/
│   └── src/
│       └── scrapers/          # 抓取器
│           ├── index.ts       # 比比招标网
│           ├── bidcenter.ts   # 采招网
│           └── ylqxzb.ts      # 医疗器械招标网
├── scripts/
│   └── fetch.ts               # 抓取入口（GitHub Actions 调用）
├── shared/
│   └── types.ts               # 共享类型 + 核心关键词
├── .github/
│   └── workflows/
│       └── fetch.yml          # 每天 08:00 自动抓取
└── vercel.json                # Vercel 配置
```

## License

仅供个人学习与研究使用，请勿用于商业用途。

# 江浙沪皖生物医药招标聚合平台 — 技术架构

## 1. 架构设计

```mermaid
flowchart LR
    subgraph Frontend[前端 - React + Vite]
        UI[页面与组件]
        Store[Zustand 状态]
        API[API Client]
    end

    subgraph Backend[后端 - Express + TypeScript]
        Route[路由层 /api/*]
        Service[业务服务层]
        Scraper[Scraper 抽象]
        Cron[Node-Cron 调度]
        Repo[Repository]
    end

    subgraph Data[数据层]
        DB[(SQLite)]
        Cache[(内存缓存)]
    end

    subgraph External[外部数据源]
        JS[江苏政府采购]
        ZJ[浙江公共资源]
        SH[上海政府采购]
        AH[安徽公共资源]
    end

    UI --> Store
    UI --> API
    API -->|HTTP/JSON| Route
    Route --> Service
    Service --> Repo
    Service --> Scraper
    Cron --> Scraper
    Scraper --> External
    Scraper -->|关键词过滤| Service
    Repo --> DB
    Service --> Cache
    Repo --> Cache
```

## 2. 技术描述

- **前端**：React@18 + TypeScript@5 + Vite@5 + TailwindCSS@3 + Zustand@4 + react-router-dom@6 + lucide-react
- **初始化工具**：vite-init
- **后端**：Express@4 + TypeScript@5（ESM）
- **数据库**：SQLite（better-sqlite3）+ 内存缓存层（启动时载入、避免每次查询 IO）
- **抓取**：axios + cheerio；可插拔 Scraper 接口（每个地区一个实现类）
- **调度**：node-cron
- **模板**：react-express-ts（前后端一体化）

> 注：因政府类招标站大多无 CORS、且页面结构经常变化，Scraper 默认实现为「官方 RSS / 公开搜索接口 + 关键词匹配」并附带可降级到本地 Mock 数据源；后续用户可替换为真实抓取器而不影响其它层。

## 3. 路由定义

### 前端
| 路径 | 用途 |
|------|------|
| `/` | 首页 Dashboard |
| `/tenders` | 招标列表 |
| `/tenders/:id` | 招标详情 |
| `/sync` | 同步中心 |
| `/keywords` | 关键词管理 |

### 后端 API
| 路径 | 方法 | 用途 |
|------|------|------|
| `/api/tenders` | GET | 招标列表（支持 region/keyword/from/to/search 查询） |
| `/api/tenders/:id` | GET | 招标详情 |
| `/api/stats` | GET | 首页数据卡统计 |
| `/api/sync` | POST | 手动触发一次同步 |
| `/api/sync/status` | GET | 各地区抓取源状态 |
| `/api/keywords` | GET / POST / DELETE | 关键词管理 |

## 4. API 定义

```ts
// 共享类型
export type Region = 'JS' | 'ZJ' | 'SH' | 'AH';
export type Keyword =
  | '辅助生殖'
  | '细胞培养'
  | '显微操作'
  | '细胞融合'
  | '程序化冷冻';

export interface Tender {
  id: string;             // hash(title + source + date)
  title: string;
  url: string;
  region: Region;
  source: string;         // 来源站名
  publishDate: string;    // ISO
  amount?: string;        // 金额（若有）
  buyer?: string;         // 采购方
  summary: string;
  matchedKeywords: Keyword[];
  fetchedAt: string;
}

export interface Stats {
  todayCount: number;
  weekCount: number;
  totalCount: number;
  regionCounts: Record<Region, number>;
  keywordCounts: Record<Keyword, number>;
  lastSyncAt: string;
}

export interface SyncStatus {
  region: Region;
  ok: boolean;
  lastRunAt: string;
  lastError?: string;
  fetchedCount: number;
}
```

请求 / 响应：
- `GET /api/tenders?region=JS,SH&keyword=辅助生殖&from=2026-06-01&to=2026-06-16&search=xxx`
  响应：`{ items: Tender[]; total: number }`
- `POST /api/sync` 响应：`{ ok: boolean; results: SyncStatus[] }`

## 5. 服务器架构

```mermaid
flowchart TD
    Route[Express Router] --> Controller
    Controller[TenderController] --> Service[TenderService]
    Service --> Repo[TenderRepository]
    Service --> Scraper[ScraperManager]
    Scraper --> JsImpl[JiangsuScraper]
    Scraper --> ZjImpl[ZhejiangScraper]
    Scraper --> ShImpl[ShanghaiScraper]
    Scraper --> AhImpl[AnhuiScraper]
    Scraper --> Fallback[MockFallback]
    JsImpl --> Repo
    ZjImpl --> Repo
    ShImpl --> Repo
    AhImpl --> Repo
    Fallback --> Repo
    Repo --> DB[(SQLite)]
    Cron[Node-Cron] --> Scraper
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    TENDER ||--o{ TENDER_KEYWORD : has
    KEYWORD ||--o{ TENDER_KEYWORD : tagged

    TENDER {
      string id PK
      string title
      string url
      string region
      string source
      string publish_date
      string amount
      string buyer
      string summary
      string fetched_at
    }

    KEYWORD {
      string name PK
      int    enabled
    }

    TENDER_KEYWORD {
      string tender_id FK
      string keyword   FK
    }
```

### 6.2 数据定义语言

```sql
-- tenders 表
CREATE TABLE IF NOT EXISTS tenders (
  id           TEXT PRIMARY KEY,
  title        TEXT NOT NULL,
  url          TEXT NOT NULL,
  region       TEXT NOT NULL,
  source       TEXT NOT NULL,
  publish_date TEXT NOT NULL,
  amount       TEXT,
  buyer        TEXT,
  summary      TEXT,
  fetched_at   TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tenders_region ON tenders(region);
CREATE INDEX IF NOT EXISTS idx_tenders_publish_date ON tenders(publish_date DESC);

-- keywords 表
CREATE TABLE IF NOT EXISTS keywords (
  name    TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL DEFAULT 1
);

-- tender_keywords 关联表
CREATE TABLE IF NOT EXISTS tender_keywords (
  tender_id TEXT NOT NULL,
  keyword   TEXT NOT NULL,
  PRIMARY KEY (tender_id, keyword),
  FOREIGN KEY (tender_id) REFERENCES tenders(id) ON DELETE CASCADE,
  FOREIGN KEY (keyword)   REFERENCES keywords(name) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_tk_keyword ON tender_keywords(keyword);

-- 初始关键词种子
INSERT OR IGNORE INTO keywords(name, enabled) VALUES
  ('辅助生殖', 1),
  ('细胞培养', 1),
  ('显微操作', 1),
  ('细胞融合', 1),
  ('程序化冷冻', 1);
```

## 7. 部署与运行

- 启动：根目录 `npm install` 后 `npm run dev`（前后端并发）
- 后端默认端口 4000，前端默认 5173，Vite 已配置 `/api` 代理
- 每日 08:00（Asia/Shanghai）执行定时同步；启动时立即执行一次
- 数据落盘到 `./data/tenders.db`

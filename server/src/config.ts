// 集中式配置文件

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Region } from '../shared/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

export const SERVER_PORT = Number(process.env.PORT ?? 4000);
export const DB_PATH = path.join(PROJECT_ROOT, 'data', 'tenders.json');
export const CRON_DAILY = '0 8 * * *';

// 各地区政府采购 / 公共资源搜索入口
export const REGION_ENDPOINTS: Record<
  Region,
  { name: string; baseUrl: string; searchPath: string; }
> = {
  JS: {
    name: '江苏政府采购',
    baseUrl: 'http://www.ccgp-jiangsu.gov.cn',
    searchPath: '/web/search/procsearch.html',
  },
  ZJ: {
    name: '浙江公共资源',
    baseUrl: 'https://www.ggzy.zj.gov.cn',
    searchPath: '/jylc/zbgg/index.html',
  },
  SH: {
    name: '上海政府采购',
    baseUrl: 'http://www.ccgp-shanghai.gov.cn',
    searchPath: '/front/search/category',
  },
  AH: {
    name: '安徽公共资源',
    baseUrl: 'https://www.ahggzy.gov.cn',
    searchPath: '/zbgg/index.html',
  },
};

export const ENABLE_LIVE_FETCH = true;
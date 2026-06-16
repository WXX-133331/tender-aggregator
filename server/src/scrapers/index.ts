// 真实数据抓取器
// 数据源：
//   1. 比比招标网移动版（https://m.bibenet.com）
//   2. 采招网（bidcenter.com.cn）江浙沪皖四省
//
// 核心关键词：显微、培养、融合、程序化冷冻

import axios from 'axios';
import * as cheerio from 'cheerio';
import dayjs from 'dayjs';
import type { Region, Tender } from '../../../shared/types.js';
import { ENABLE_LIVE_FETCH } from '../config.js';
import { scrapeBidcenterRegion, scrapeBidcenterAllRegions } from './bidcenter.js';
import { scrapeYlqxzbRegion, scrapeYlqxzbAllRegions } from './ylqxzb.js';

const TIMEOUT_MS = 20000;
const UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';

export interface ScraperResult {
  region: Region;
  ok: boolean;
  tenders: Tender[];
  error?: string;
  rawFetched?: number;
  broadMatched?: number;
}

// 核心关键词：用户指定的 4 个目标关键词
export const CORE_KEYWORDS = ['显微', '培养箱', '融合仪', '程序化冷冻'];

// 广义关键词：用于医疗/实验室/仪器等领域相关公告的初筛
const BROAD_KEYWORDS = [
  '医院', '医疗', '医疗器械', '药品', '医药', '试剂', '生物', '细胞',
  '实验室', '仪器', '设备', '器械', '检测', '检验', '诊断', '疫苗',
  '分子', '基因', '胚胎', '冷冻', '培养', '显微', '融合', '精子', '卵子',
  '显微镜', '培养箱', '离心机', 'PCR', '耗材', '招标', '采购', '中标', '成交',
  '程序化冷冻',
];

const REGION_AREA: Record<Region, string> = {
  JS: '320000',
  ZJ: '330000',
  SH: '310000',
  AH: '340000',
};

const REGION_FULL: Record<Region, string> = {
  JS: '江苏',
  ZJ: '浙江',
  SH: '上海',
  AH: '安徽',
};

// 类别：zbgg=招标公告，zbgs=中标公告，bggg=变更公告，zbyg=招标预告
const CATEGORIES = [
  { code: '1001', name: '招标公告', prefix: 'zbgg' },
  { code: '1002', name: '中标公告', prefix: 'zbgs' },
  { code: '1003', name: '变更公告', prefix: 'bggg' },
  { code: '1007', name: '招标预告', prefix: 'zbyg' },
];

const PAGES_PER_CATEGORY = 10;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface RawItem {
  title: string;
  url: string;
  date: string;
  category: string;
  prefix: string;
}

async function fetchCategoryPage(
  areaCode: string,
  categoryCode: string,
  page: number
): Promise<RawItem[]> {
  const cat = CATEGORIES.find((c) => c.code === categoryCode)!;
  const url = `https://m.bibenet.com/zhaobiaou${areaCode}u${categoryCode}u${page}.html`;

  const res = await axios.get(url, {
    headers: {
      'User-Agent': UA,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'zh-CN,zh;q=0.9',
      Referer: 'https://m.bibenet.com/',
    },
    timeout: TIMEOUT_MS,
    responseType: 'arraybuffer',
    transformResponse: [(data) => data],
  });

  let html: string;
  try {
    html = Buffer.from(res.data).toString('utf-8');
    if (html.includes('Ã') || html.includes('Ã¥')) {
      const iconv = await import('iconv-lite');
      html = iconv.default.decode(Buffer.from(res.data), 'gbk');
    }
  } catch {
    const iconv = await import('iconv-lite');
    html = iconv.default.decode(Buffer.from(res.data), 'gbk');
  }

  const $ = cheerio.load(html);
  const items: RawItem[] = [];

  // 比比招标网移动版列表结构：
  // <li>
  //   <img ...>
  //   <div class="bid_list_content">
  //     <a class="title">
  //       <span class="title_text">招标公告</span>   ← 固定前缀，要跳过
  //       <span>实际标题在这里</span>                  ← 真实标题
  //     </a>
  //     <div class="info">
  //       <div class="fl timetext">2026-06-16</div>   ← 日期
  //     </div>
  //   </div>
  // </li>
  $('li').each((_, el) => {
    const $li = $(el);
    const $a = $li.find('a.title');
    if (!$a.length) return;

    const href = $a.attr('href') || '';
    const m = href.match(/\/(zbgg|zbgs|bggg|zbyg)(\d+)\.html$/);
    if (!m) return;

    const prefix = m[1];
    const id = m[2];

    // 提取真实标题：a 内部的第二个 span（跳过"招标公告"等前缀）
    const spans = $a.find('span').toArray();
    const realTitle = spans.length >= 2
      ? $(spans[1]).text().trim()
      : $a.clone().children().remove().end().text().trim();

    if (!realTitle || realTitle.length < 6) return;

    // 提取日期：从 .timetext 元素
    let date = dayjs().format('YYYY-MM-DD');
    const $timetext = $li.find('.timetext');
    if ($timetext.length) {
      const raw = $timetext.text().trim();
      const dm = raw.match(/(\d{4})[-年.](\d{1,2})[-月.](\d{1,2})/);
      if (dm) {
        date = `${dm[1]}-${dm[2].padStart(2, '0')}-${dm[3].padStart(2, '0')}`;
      }
    }

    items.push({
      title: realTitle,
      url: `https://m.bibenet.com/${prefix}${id}.html`,
      date,
      category: cat.name,
      prefix,
    });
  });

  return items;
}

function matchCore(text: string): string[] {
  return CORE_KEYWORDS.filter((k) => text.includes(k));
}

function matchBroad(text: string): string[] {
  return BROAD_KEYWORDS.filter((k) => text.includes(k));
}

export async function scrapeRegion(region: Region): Promise<ScraperResult> {
  const warnings: string[] = [];
  const items: Tender[] = [];
  const seen = new Set<string>();
  const areaCode = REGION_AREA[region];

  let totalFetched = 0;
  let totalBroad = 0;

  if (ENABLE_LIVE_FETCH) {
    for (const cat of CATEGORIES) {
      for (let page = 0; page < PAGES_PER_CATEGORY; page++) {
        try {
          const raw = await fetchCategoryPage(areaCode, cat.code, page);
          totalFetched += raw.length;

          for (const r of raw) {
            if (seen.has(r.url)) continue;
            seen.add(r.url);

            // 第 1 步：核心关键词匹配（优先级最高）
            const core = matchCore(r.title);
            // 第 2 步：广义关键词匹配（医疗/实验室/设备相关）
            const broad = matchBroad(r.title);

            // 只要命中核心关键词或广义关键词都保留
            if (core.length === 0 && broad.length === 0) continue;
            totalBroad++;

            const id = `${region}-${r.prefix}${r.url.match(/(\d+)\.html$/)?.[1] ?? r.url.slice(-12)}`;

            items.push({
              id,
              title: r.title,
              url: r.url,
              region,
              source: '比比招标网',
              publishDate: r.date,
              summary: `来源：比比招标网 · 地区：${REGION_FULL[region]} · 类别：${cat.name}${core.length ? ' · 核心关键词：' + core.join('、') : ''}${broad.length && !core.length ? ' · 领域：医疗/实验室/设备相关' : ''}`,
              matchedKeywords: core.length ? core : broad.slice(0, 5),
              isCoreMatch: core.length > 0,
              buyer: undefined,
              fetchedAt: dayjs().toISOString(),
            });
          }

          await sleep(300);
        } catch (e) {
          warnings.push(
            `[bib] ${region} ${cat.name} p${page} failed: ${(e as Error).message}`
          );
        }
      }
    }
  }

  console.log(
    `[scrape] ${region}: raw=${totalFetched}, broad/core matched=${totalBroad}, unique=${items.length}`
  );

  return {
    region,
    ok: true,
    tenders: items,
    error: warnings.length ? warnings.join('; ') : undefined,
    rawFetched: totalFetched,
    broadMatched: totalBroad,
  };
}

export async function scrapeAllRegions(): Promise<ScraperResult[]> {
  const regions: Region[] = ['JS', 'ZJ', 'SH', 'AH'];

  // 并行：比比招标网 + 采招网 + 医疗器械招标网
  const [bibenetResults, bcTenders, ylTenders] = await Promise.all([
    Promise.all(regions.map((r) => scrapeRegion(r))),
    scrapeBidcenterAllRegions(),
    scrapeYlqxzbAllRegions(),
  ]);

  // 把采招网和医疗器械招标网数据追加到各地区结果中
  const extraByRegion: Record<Region, Tender[]> = { JS: [], ZJ: [], SH: [], AH: [] };
  for (const t of [...bcTenders, ...ylTenders]) {
    extraByRegion[t.region].push(t);
  }

  const results: ScraperResult[] = [];
  for (let i = 0; i < regions.length; i++) {
    const r = bibenetResults[i];
    const extra = extraByRegion[regions[i]];

    // 合并去重
    const seen = new Set(r.tenders.map((t) => t.id));
    const merged = [...r.tenders];
    for (const t of extra) {
      if (!seen.has(t.id)) merged.push(t);
    }

    results.push({ ...r, tenders: merged });
  }

  return results;
}

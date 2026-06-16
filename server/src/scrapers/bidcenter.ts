// 采招网（bidcenter.com.cn）数据源
// 覆盖江苏、浙江、上海、安徽四省
// 子域名格式：{js|zj|sh|ah}.bidcenter.com.cn
// 列表页格式：/{sub}/zhaobiao/zbkeyw-{cat}-{city}-{type}-{page}.html
//
// 医院/医疗设备类目（category code）：
//   14827  光学仪器/显微镜（体视显微镜、倒置显微镜等，含胚胎操作相关）
//   20945  细胞培养/培养基
//   24635  诊断试剂/体外诊断
//   30691  实验室仪器（生物安全柜、离心机等）
//   15376  医疗器械（医用设备、手术器械等）
//
// type code：0 = 全部，1 = 招标公告，2 = 中标公告

import axios from 'axios';
import * as cheerio from 'cheerio';
import dayjs from 'dayjs';
import { CORE_KEYWORDS } from '../../../shared/types.js';
import type { Region, Tender } from '../../../shared/types.js';

const TIMEOUT_MS = 20000;
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

const PROVINCE_SUBDOMAIN: Record<Region, string> = {
  JS: 'js',
  ZJ: 'zj',
  SH: 'sh',
  AH: 'ah',
};

const REGION_NAME: Record<Region, string> = {
  JS: '江苏',
  ZJ: '浙江',
  SH: '上海',
  AH: '安徽',
};

// category codes that are relevant to our domain
const CATEGORIES = [
  { code: '14827', name: '光学仪器/显微镜' },
  { code: '20945', name: '细胞培养/培养基' },
  { code: '24635', name: '诊断试剂/体外诊断' },
  { code: '30691', name: '实验室仪器' },
  { code: '15376', name: '医疗器械' },
];

const PAGES_PER_CATEGORY = 5; // 每类别抓5页

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function matchCore(text: string): string[] {
  return CORE_KEYWORDS.filter((k) => text.includes(k));
}

interface RawBidcenterItem {
  title: string;
  url: string;
  date: string;
  category: string;
  region: Region;
}

/**
 * 抓取某个省份 + 某个类目的列表页
 */
async function fetchBidcenterPage(
  region: Region,
  categoryCode: string,
  categoryName: string,
  page: number
): Promise<RawBidcenterItem[]> {
  const sub = PROVINCE_SUBDOMAIN[region];
  const url = `https://${sub}.bidcenter.com.cn/zhaobiao/zbkeyw-${categoryCode}-0-0-${page}.html`;

  let html: string;
  try {
    const res = await axios.get(url, {
      headers: {
        'User-Agent': UA,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'zh-CN,zh;q=0.9',
        Referer: `https://${sub}.bidcenter.com.cn/`,
      },
      timeout: TIMEOUT_MS,
    });
    html = res.data as string;
  } catch (e) {
    console.warn(`[bidcenter] failed ${region} cat=${categoryCode} page=${page}: ${(e as Error).message}`);
    return [];
  }

  const $ = cheerio.load(html);
  const items: RawBidcenterItem[] = [];

  // bidcenter list page structure:
  // <table> with rows containing tender info
  // Format: <a href="...">标题</a> | 类型 | 地区 | 日期
  $('table tr, table > tbody > tr').each((_, tr) => {
    const $tr = $(tr);
    const $a = $tr.find('a[href*="diqucontent"]');
    if (!$a.length) return;

    const href = $a.attr('href') || '';
    let detailUrl = href;
    // 统一为 www 域名的绝对 URL
    if (detailUrl.startsWith('/')) {
      detailUrl = `https://www.bidcenter.com.cn${detailUrl}`;
    }

    const title = $a.text().trim();
    if (!title || title.length < 6) return;

    // 日期：通常在行末，或在 <td> 的最后几个中
    const allText = $tr.text();
    const dateM = allText.match(/(\d{4})[/\-年](\d{1,2})[/\-月](\d{1,2})/);
    let date = dayjs().format('YYYY-MM-DD');
    if (dateM) {
      date = `${dateM[1]}-${dateM[2].padStart(2, '0')}-${dateM[3].padStart(2, '0')}`;
    }

    // 从 URL 中提取内容 ID
    const idMatch = href.match(/diqucontent[_-](\d+)/);
    const contentId = idMatch ? idMatch[1] : '';

    items.push({
      title,
      url: detailUrl,
      date,
      category: categoryName,
      region,
    });
  });

  return items;
}

/**
 * 抓取某个省份的全部相关类别
 */
export async function scrapeBidcenterRegion(region: Region): Promise<Tender[]> {
  const tenders: Tender[] = [];
  const seen = new Set<string>();

  for (const cat of CATEGORIES) {
    for (let page = 1; page <= PAGES_PER_CATEGORY; page++) {
      const items = await fetchBidcenterPage(region, cat.code, cat.name, page);

      for (const item of items) {
        if (seen.has(item.url)) continue;
        seen.add(item.url);

        const core = matchCore(item.title);
        // bidcenter 的分类本身就是相关领域，跳过无关键词的情况
        if (core.length === 0) continue;

        const id = `BC-${region}-${item.url.match(/(\d+)\.html?$/)?.[1] ?? item.url.slice(-12)}`;

        tenders.push({
          id,
          title: item.title,
          url: item.url,
          region: item.region,
          source: '采招网',
          publishDate: item.date,
          summary: `来源：采招网 · 地区：${REGION_NAME[region]} · 类别：${item.category} · 核心关键词：${core.join('、')}`,
          matchedKeywords: core,
          isCoreMatch: true,
          fetchedAt: dayjs().toISOString(),
        });
      }

      await sleep(400);
    }
  }

  return tenders;
}

/**
 * 抓取采招网全部四省
 */
export async function scrapeBidcenterAllRegions(): Promise<Tender[]> {
  const regions: Region[] = ['JS', 'ZJ', 'SH', 'AH'];
  const results = await Promise.all(regions.map((r) => scrapeBidcenterRegion(r)));
  return results.flat();
}

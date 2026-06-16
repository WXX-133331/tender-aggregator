// 医疗器械招标网（ylqxzb.com）数据源
// 专注于医疗器械/耗材/试剂类招标
// URL格式：zbProjectFit/Index51_q1_z0_u-1_v-1_t-1_e3_s-1_n{page}_{provinceCode}.html
// 省份代码：320000=江苏, 330000=浙江, 310000=上海, 340000=安徽

import axios from 'axios';
import * as cheerio from 'cheerio';
import dayjs from 'dayjs';
import { CORE_KEYWORDS } from '../../../shared/types.js';
import type { Region, Tender } from '../../../shared/types.js';

const TIMEOUT_MS = 15000;
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

const PROVINCE_CODE: Record<Region, string> = {
  JS: '320000',
  ZJ: '330000',
  SH: '310000',
  AH: '340000',
};

const REGION_NAME: Record<Region, string> = {
  JS: '江苏',
  ZJ: '浙江',
  SH: '上海',
  AH: '安徽',
};

const PAGES_PER_REGION = 3; // 每省抓3页

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function matchCore(text: string): string[] {
  return CORE_KEYWORDS.filter((k) => text.includes(k));
}

async function fetchYlqxzbPage(region: Region, page: number): Promise<Tender[]> {
  const provinceCode = PROVINCE_CODE[region];
  const url = `https://www.ylqxzb.com/zbProjectFit/Index51_q1_z0_u-1_v-1_t-1_e3_s-1_n${page}_${provinceCode}.html`;

  let html: string;
  try {
    const res = await axios.get(url, {
      headers: {
        'User-Agent': UA,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'zh-CN,zh;q=0.9',
        Referer: 'https://www.ylqxzb.com/',
      },
      timeout: TIMEOUT_MS,
    });
    html = res.data as string;
  } catch (e) {
    console.warn(`[ylqxzb] failed ${region} page=${page}: ${(e as Error).message}`);
    return [];
  }

  const $ = cheerio.load(html);
  const tenders: Tender[] = [];

  // 表格结构：序号 | 类别 | 区域 | 类型 | 项目(链接) | 上传时间
  $('table tr').each((_, tr) => {
    const $tr = $(tr);
    const $a = $tr.find('a[href*="Steering_"]');
    if (!$a.length) return;

    const title = $a.text().trim();
    if (!title || title.length < 6) return;

    // 核心关键词匹配
    const core = matchCore(title);
    if (core.length === 0) return;

    const href = $a.attr('href') || '';
    const detailUrl = href.startsWith('http') ? href : `https://www.ylqxzb.com${href}`;

    // 日期：最后一列
    const allText = $tr.text();
    const dateM = allText.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    let date = dayjs().format('YYYY-MM-DD');
    if (dateM) {
      date = `${dateM[1]}-${dateM[2].padStart(2, '0')}-${dateM[3].padStart(2, '0')}`;
    }

    // 类别：第二列
    const tds = $tr.find('td').toArray();
    const category = tds.length >= 2 ? $(tds[1]).text().trim() : '招标';

    const idMatch = href.match(/Steering_p([a-f0-9]+)/);
    const contentId = idMatch ? idMatch[1] : href.slice(-12);

    tenders.push({
      id: `YL-${region}-${contentId}`,
      title,
      url: detailUrl,
      region,
      source: '医疗器械招标网',
      publishDate: date,
      summary: `来源：医疗器械招标网 · 地区：${REGION_NAME[region]} · 类别：${category} · 核心关键词：${core.join('、')}`,
      matchedKeywords: core,
      isCoreMatch: true,
      fetchedAt: dayjs().toISOString(),
    });
  });

  return tenders;
}

export async function scrapeYlqxzbRegion(region: Region): Promise<Tender[]> {
  const tenders: Tender[] = [];
  for (let page = 1; page <= PAGES_PER_REGION; page++) {
    const items = await fetchYlqxzbPage(region, page);
    tenders.push(...items);
    await sleep(300);
  }
  console.log(`[ylqxzb] ${region}: ${tenders.length} core matched`);
  return tenders;
}

export async function scrapeYlqxzbAllRegions(): Promise<Tender[]> {
  const regions: Region[] = ['JS', 'ZJ', 'SH', 'AH'];
  const results = await Promise.all(regions.map((r) => scrapeYlqxzbRegion(r)));
  return results.flat();
}
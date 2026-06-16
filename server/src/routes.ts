import { Router } from 'express';
import axios from 'axios';
import {
  listTenders,
  getTender,
  getStats,
  getSyncStatus,
  listKeywords,
  addKeyword,
  toggleKeyword,
  deleteKeyword,
  syncAll,
} from './services.js';
import { ALL_REGIONS, type Region } from '../../shared/types.js';

export const apiRouter = Router();

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

// 招标列表
apiRouter.get('/tenders', (req, res) => {
  const { region, keyword, from, to, search, page, pageSize, coreOnly } = req.query as Record<string, string | undefined>;

  const regions = region?.split(',').filter(Boolean) as Region[] | undefined;
  const keywords = keyword?.split(',').filter(Boolean);
  const validRegions = regions?.filter((r): r is Region => ALL_REGIONS.includes(r));

  const result = listTenders({
    regions: validRegions && validRegions.length ? validRegions : undefined,
    keywords: keywords && keywords.length ? keywords : undefined,
    from,
    to,
    search,
    page: page ? Number(page) : 1,
    pageSize: pageSize ? Number(pageSize) : 20,
    coreOnly: coreOnly !== 'false',
  });
  res.json(result);
});

// 招标详情
apiRouter.get('/tenders/:id', (req, res) => {
  const t = getTender(req.params.id);
  if (!t) {
    return res.status(404).json({ error: 'not_found' });
  }
  res.json(t);
});

// 首页统计
apiRouter.get('/stats', (_req, res) => {
  res.json(getStats());
});

// 各地区同步状态
apiRouter.get('/sync/status', (_req, res) => {
  res.json({ items: getSyncStatus() });
});

// 手动触发一次同步
apiRouter.post('/sync', async (_req, res) => {
  const r = await syncAll();
  res.json({ ok: r.ok, results: r.results });
});

// 关键词管理
apiRouter.get('/keywords', (_req, res) => {
  res.json({ items: listKeywords() });
});

apiRouter.post('/keywords', (req, res) => {
  const name = String(req.body?.name ?? '').trim();
  if (!name) return res.status(400).json({ error: 'name_required' });
  if (name.length > 20) return res.status(400).json({ error: 'name_too_long' });
  res.json(addKeyword(name));
});

apiRouter.patch('/keywords/:name', (req, res) => {
  const name = req.params.name;
  const enabled = !!req.body?.enabled;
  toggleKeyword(name, enabled);
  res.json({ ok: true });
});

apiRouter.delete('/keywords/:name', (req, res) => {
  deleteKeyword(req.params.name);
  res.json({ ok: true });
});

// 原文代理：前端通过后端代理访问政府网站原文，避免被直接拒绝
apiRouter.get('/proxy', async (req, res) => {
  let url = req.query.url as string;
  if (!url || !/^https?:\/\//i.test(url)) {
    return res.status(400).send('Invalid URL');
  }

  try {
    const response = await axios.get(decodeURIComponent(url), {
      timeout: 15000,
      maxRedirects: 5,
      headers: {
        'User-Agent': UA,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
        'Accept-Encoding': 'gzip',
        Connection: 'keep-alive',
        Referer: decodeURIComponent(url),
        Origin: new URL(decodeURIComponent(url)).origin,
      },
      responseType: 'stream',
      validateStatus: (status) => status >= 200 && status < 400,
    });

    const contentType = response.headers['content-type'] || 'text/html';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Access-Control-Allow-Origin', '*');
    response.data.pipe(res);
  } catch (e) {
    const err = e as any;
    const status = err.response?.status ?? 500;
    const msg = err.response?.statusText ?? err.message;
    console.error('[proxy] failed:', url, status, msg);
    res.status(500).send(`无法访问原文：HTTP ${status} · ${msg}`);
  }
});

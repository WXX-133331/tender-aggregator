import express from 'express';
import cors from 'cors';
import cron from 'node-cron';
import { SERVER_PORT, CRON_DAILY } from './config.js';
import { apiRouter } from './routes.js';
import { syncAll } from './services.js';

async function bootstrap() {
  // 触发模块加载以初始化持久化存储
  await import('./db.js');

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true, ts: Date.now() }));
  app.use('/api', apiRouter);

  app.use((err: any, _req: any, res: any, _next: any) => {
    console.error('[server error]', err);
    res.status(500).json({ error: 'internal_error', message: err?.message });
  });

  app.listen(SERVER_PORT, () => {
    console.log(`[server] listening on http://127.0.0.1:${SERVER_PORT}`);
  });

  // 启动时立即抓取一次（异步，不阻塞 listen）
  syncAll()
    .then((r) => {
      const ok = r.results.filter((x) => x.ok).length;
      console.log(`[sync] startup done: ${ok}/${r.results.length} regions ok`);
    })
    .catch((e) => console.error('[sync] startup failed', e));

  // 每日定时
  cron.schedule(
    CRON_DAILY,
    () => {
      console.log('[cron] daily sync start');
      syncAll()
        .then((r) => console.log(`[cron] daily sync done: ${r.results.length} regions`))
        .catch((e) => console.error('[cron] daily sync failed', e));
    },
    { timezone: 'Asia/Shanghai' }
  );
}

bootstrap();

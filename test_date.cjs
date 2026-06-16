// 验证改进后的解析逻辑 + 多页日期分布
const path = require('path');
const ROOT = path.join('c:\\Users\\wys\\Desktop', '招标');
const axios = require(path.join(ROOT, 'node_modules', 'axios'));
const iconv = require(path.join(ROOT, 'node_modules', 'iconv-lite'));
const cheerio = require(path.join(ROOT, 'node_modules', 'cheerio'));

const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';

async function fetchPage(area, cat, page) {
  const url = `https://m.bibenet.com/zhaobiaou${area}u${cat}u${page}.html`;
  const res = await axios.get(url, {
    headers: { 'User-Agent': UA, Accept: 'text/html,*/*', Referer: 'https://m.bibenet.com/' },
    timeout: 15000, responseType: 'arraybuffer',
  });
  let html = Buffer.from(res.data).toString('utf-8');
  if (html.includes('Ã')) html = iconv.decode(Buffer.from(res.data), 'gbk');
  const $ = cheerio.load(html);
  const items = [];
  $('li').each((_, el) => {
    const $li = $(el);
    const $a = $li.find('a.title');
    if (!$a.length) return;
    const href = $a.attr('href') || '';
    const m = href.match(/\/(zbgg|zbgs|bggg|zbyg)(\d+)\.html$/);
    if (!m) return;
    const spans = $a.find('span').toArray();
    const realTitle = spans.length >= 2 ? $(spans[1]).text().trim() : '';
    let date = '';
    const $timetext = $li.find('.timetext');
    if ($timetext.length) {
      const raw = $timetext.text().trim();
      const dm = raw.match(/(\d{4})[-年.](\d{1,2})[-月.](\d{1,2})/);
      if (dm) date = dm[1] + '-' + dm[2].padStart(2,'0') + '-' + dm[3].padStart(2,'0');
    }
    items.push({ title: realTitle, date, url: href });
  });
  return items;
}

async function test() {
  const allDates = {};
  for (let page = 0; page < 10; page++) {
    const items = await fetchPage('320000', '1001', page);
    console.log('p' + page + ': ' + items.length + ' 条');
    items.forEach(it => {
      if (!allDates[it.date]) allDates[it.date] = { count: 0, pages: [] };
      allDates[it.date].count++;
      if (!allDates[it.date].pages.includes(page)) allDates[it.date].pages.push(page);
    });
  }
  console.log('\n日期分布:');
  Object.keys(allDates).sort().reverse().forEach(d => {
    console.log('  ' + d + ': ' + allDates[d].count + ' 条 (p' + allDates[d].pages.join(',p') + ')');
  });
}

test().catch(e => console.error(e));

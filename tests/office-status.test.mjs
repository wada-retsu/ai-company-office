
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const legacyHarness = process.env.OFFICE_HARNESS || path.resolve(root, '../_office-616-repo');
const out = process.env.OFFICE_SCREENSHOTS || path.resolve(root, '../ai-company-office/dispatcher');
const require = createRequire(path.join(legacyHarness, 'package.json'));
const puppeteer = require('puppeteer-core');
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png'};
const server = http.createServer(async (req, res) => {
  try {
    const relative = new URL(req.url, 'http://localhost').pathname;
    const file = path.join(root, relative === '/' ? 'index.html' : relative);
    const bytes = await fs.readFile(file);
    res.writeHead(200, {'content-type':mime[path.extname(file)] || 'application/octet-stream'});
    res.end(bytes);
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
const url = 'http://127.0.0.1:' + server.address().port + '/';
const browser = await puppeteer.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true, pipe:true, dumpio:false, timeout:10000, args:['--disable-gpu','--no-sandbox']});
const fixture = (id, employee_id, kind, text, hh, parent_id, date = '11') =>
  ({id, employee_id, kind, text, created_at:'2026-12-' + date + 'T' + hh + ':00+09:00', parent_id});
const events = [
  fixture(610,'retsu','message','オフィス改善｜統合UIの確認\n検収用サンプル。共有案件と予定への導線を確認してください。','14:00'),
  fixture(611,'nagi','blocked','オフィス改善｜検収用の確認待ち','14:30',610),
  fixture(612,'urara','message','【判断待ち】公開前に画面構成をご確認ください\n検収用サンプルです。','13:45'),
  fixture(615,'retsu','message','【PJ:office】オフィス改善｜受け入れ確認\nPCとスマホの表示を確認します。','12:20'),
  fixture(616,'nagi','progress','予定と議事録の表示を確認中です。','12:40',615),
  fixture(620,'minori','message','【朝会】朝会の議事録（検収用）\n各担当の次の作業を確認。','09:00'),
  fixture(621,'urara','message','共有資料を整理します。','09:05',620),
  fixture(622,'nagi','start','共有の作業を開始しました。','09:35'),
  fixture(623,'nagi','done','共有の作業を完了しました。','10:35',622),
  fixture(625,'ritsu','message','【成果物】MBTI｜素材確認\n📎 http://127.0.0.1/fixture.txt','11:35'),
  fixture(630,'retsu','message','【相談:yui】PRIVATE-CONSULT','11:00'),
  fixture(631,'yui','start','【判断待ち】PRIVATE-CONSULT CHILD','11:01',630),
  fixture(632,'retsu','message','【DM:takumi】PRIVATE-DM','11:02'),
  fixture(633,'takumi','done','PRIVATE-DM CHILD','11:03',632),
  fixture(634,'takumi','start','PRIVATE-ORPHAN','11:04',900),
  fixture(635,'takumi','start','【PJ:office】PRIVATE-NESTED','11:05',632),
  fixture(640,'minori','message','【週次会議】週次会議の記録（検収用）','09:30',null,'14'),
  fixture(641,'nagi','start','オフィス改善｜検収用の作業を開始','10:30',null,'14'),
  fixture(650,'nagi','message','作業予定の共有\n[record]','08:30'),
  fixture(651,'nagi','message','完了検証の元案件','08:40'),
  fixture(652,'nagi','done','完了の関連記録 [ref:651]','08:50'),
  fixture(680,'urara','message','【依頼】sns-plan.md\nSNS・note副業の販売メソッドを確認','18:00'),
  fixture(681,'nagi','task_start','販売メソッドの確認を開始 [ref:680]','18:05'),
  fixture(682,'nagi','task_completed','一次検証を完了 [task:681]','19:10'),
  fixture(683,'urara','blocked','【待ち】【事務連絡】社長、判断をお願いします（依頼コード SNS381-1）。','20:51',680),
  fixture(684,'urara','message','履歴の参照先を更新','21:55',680),
  fixture(685,'nagi','wait','配信準備の素材確認待ち','18:45'),
  fixture(686,'nagi','task_start','配信準備を開始 [ref:685]','20:10'),
  fixture(687,'nagi','message','資料の補足','21:59',685),
  fixture(688,'nagi','start','配信準備を開始','19:15'),
  fixture(689,'nagi','message','他案件を本文で言及するだけ task 681','20:20'),
  fixture(690,'nagi','start','別の作業を開始','21:00'),
  fixture(691,'nagi','done','作業を完了','21:05',690),
  fixture(692,'nagi','task_start','同じ要件を再開','21:15',690),
];
const errors = [];
const checks = [];
const failedImages = new Set();
const future = fixture(670,'nagi','progress','後続の進捗を受信しました [ref:611]','17:00');
const approved = fixture(671,'retsu','message','画面構成を確認しました。','17:01',612);
async function open(width,height,initialEvents = events) {
  const page = await browser.newPage();
  await page.setViewport({width,height,isMobile:width===390,hasTouch:width===390,deviceScaleFactor:1});
  await page.emulateTimezone('Asia/Tokyo');
  await page.emulateMediaFeatures([{name:'prefers-color-scheme',value:width === 390 ? 'dark' : 'light'},{name:'prefers-reduced-motion',value:'reduce'}]);
  page.on('console',m => {if (m.type()==='error') errors.push(m.text());});
  page.on('pageerror',e => errors.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', async (req) => {
    const uri = req.url();
    if (uri.startsWith(url) || uri.startsWith('data:')) return req.continue();
    if (uri.includes('supabase-js')) return req.respond({status:200, contentType:'text/javascript',body:''});
    if (uri.includes('/avatars/')) {
      const name = new URL(uri).pathname.split('/').at(-1);
      try { return req.respond({status:200, contentType:mime[path.extname(name)],body:await fs.readFile(path.join(legacyHarness, /^(00-|engine-)/.test(name) ? 'portraits' : 'portraits-627', name))}); }
      catch { failedImages.add(name); }
    }
    return req.respond({status:200, contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aocioAAAAAElFTkSuQmCC','base64')});
  });
  await page.evaluateOnNewDocument((events) => {
    const RealDate = Date;
    const start = new RealDate('2026-12-11T22:00:00+09:00').getTime();
    let elapsed = 0;
    Object.defineProperty(performance, 'now', {value: () => elapsed});
    window.Date = class extends RealDate {
      constructor(...args) { super(...(args.length ? args : [start + elapsed])); }
      static now() { return start + elapsed; }
    };
    const session = {user:{id:'local-preview'}};
    const callbacks = {};
    const rows = {company_events:events,company_employees:[
      {id:'nagi',slug:'nagi',name:'マリナ',status:'working',role:'旧エンジニア表記',current_task:'オフィス改善の表示検証 [gate:real-screen]'},
      {id:'yui',slug:'yui',name:'結',status:'waiting',waiting_on:'urara'},
      {id:'takumi',slug:'takumi',name:'匠',status:'working',current_task:'予定の表示確認'},
    ]};
    let paused = null;
    let release = null;
    const queries = {company_events:0, company_employees:0};
    const failures = new Set();
    window.previewRefresh = {
      rows, queries, failures,
      advance(ms) { elapsed += ms; },
      visibility(value) {
        Object.defineProperty(document, 'visibilityState', {configurable:true, value});
        document.dispatchEvent(new Event('visibilitychange'));
      },
      pause() { paused = new Promise(resolve => { release = resolve; }); },
      release() { paused = null; release(); },
      realtime(status) { callbacks.channel(status); },
      heartbeat(status) { callbacks.heartbeat(status); },
    };
    window.previewEvent = (row) => callbacks.company_events({eventType:'INSERT',new:row});
    window.supabase = {createClient(_, __, options) {
      callbacks.heartbeat = options.realtime?.heartbeatCallback;
      return {
      auth:{
        getSession:async()=>({data:{session}}),
        onAuthStateChange(cb){callbacks.auth=cb; setTimeout(()=>cb('SIGNED_IN',session));},
        async signOut(){callbacks.auth('SIGNED_OUT',null);},
      },
      from(table){
        const query = {
          select(){return query;}, order(){return query;}, limit(){return query;},
          then(resolve){
            if (!(table in queries)) return Promise.resolve({data:[],error:null}).then(resolve);
            queries[table]++;
            const data = structuredClone(rows[table]);
            const error = failures.has(table) ? {message:'fixture failure'} : null;
            return Promise.resolve(paused).then(() => resolve({data,error}));
          }
        };
        return query;
      },
      channel(){
        const channel = {
          on(_,filter,cb){callbacks[filter.table]=cb;return channel;},
          subscribe(cb){callbacks.channel=cb; cb('SUBSCRIBED');return channel;},
        };
        return channel;
      },
      removeChannel(){}
      };
    }};
  },initialEvents);
  await page.goto(url,{waitUntil:'load',timeout:10000});
  await page.waitForSelector('#timeline .thread-summary',{timeout:5000});
  assert.ok(await page.evaluate(() => document.querySelector('#aux-org').getClientRects().length > 0));
  if (width === 390 && height === 844) {
    await page.evaluate(() => Promise.all([...document.querySelectorAll('#aux-org img')].filter(img => img.getBoundingClientRect().top < innerHeight && img.src).map(img => img.decode().catch(() => {}))));
    for (const [slug, team] of Object.entries({mei:'production', rena:'production', amal:'production', noah:'planning'})) {
      assert.deepEqual(await page.$$eval('#org-members [data-slug="' + slug + '"]',
        tiles => tiles.map(tile => tile.closest('.org-group').classList[1])), [team], slug);
    }
    for (const team of ['planning', 'production', 'development']) {
      const columns = await page.$eval('.org-group.' + team + ' .org-group-grid',
        grid => getComputedStyle(grid).gridTemplateColumns.split(' '));
      assert.equal(columns.length, 2, team);
      assert.equal(columns[0], columns[1], team);
    }
    await shot(page,'org');
    await page.click('[data-dest=metrics]');
    await page.waitForSelector('.channel',{timeout:3000});
    assert.equal(await page.$$eval('.channel', cards => cards.length), 4);
    await shot(page,'metrics');
    const channels = JSON.parse(await fs.readFile(path.join(root, 'channels.json'), 'utf8')).channels;
    // 2026-12-26 匠: 運用中を上・休止中を畳んだ枠に分け、伸び（1時間・1日）と高評価を出す形に合わせた
    const active = channels.filter(c => !c.paused), pausedList = channels.filter(c => c.paused);
    assert.ok(active.length && pausedList.length, 'paused flag in channels.json');
    const known = active.map(c => c.subscribers).filter(Number.isInteger);
    const sum = a => a.filter(Number.isInteger).length ? a.filter(Number.isInteger).reduce((x,y) => x+y,0).toLocaleString('ja-JP') : '未取得';
    assert.deepEqual(await page.$$eval('.channel-summary strong', els => els.map(el => el.textContent)),
      [sum(active.flatMap(c => [...c.shorts,...c.videos])), sum(active.flatMap(c => c.likes || [])), sum(known)]);
    assert.equal(await page.$$eval('.channel-grid > .channel', els => els.length), channels.length);
    assert.equal(await page.$$eval('.paused-channels .channel', els => els.length), pausedList.length);
    assert.equal(await page.$$eval('.growth-overview .growth-bars', els => els.length), 2);
    assert.equal(await page.$$eval('.rank-row', rows => rows.length), channels.reduce((n,c) => n+c.items.length,0));
    await page.click('.channel .video-row > summary');
    assert.equal(await page.$$eval('.video-row[open] .video-growth .growth-bars', els => els.length), 2);
    await page.click('.paused-channels > summary');
    assert.ok(await page.$('.paused-channels[open] .channel'));
    await page.click('.channel .ranking-sort button:nth-child(2)');
    await page.click('#metrics-refresh');
    await page.waitForFunction(() => !document.querySelector('#metrics-refresh').disabled, {timeout:5000});
    await check(page, '公開値を再読込しても開いた行・休止中の枠・並べ替えを保つ', () =>
      document.querySelectorAll('.video-row[open]').length === 1 && document.querySelector('.paused-channels').open
      && document.querySelector('.channel .ranking-sort button:nth-child(2)').getAttribute('aria-pressed') === 'true');
    await page.click('.channel .ranking-sort button:nth-child(1)');
    await shot(page,'breakdown');
    await page.click('[data-dest=projects]');
    assert.equal(await page.$$eval('.project-card', a=>a.length),6);
    await shot(page,'projects');
    await page.click('[data-dest=credits]');
    await shot(page,'credits');
    await page.click('[data-dest=org]');
  }
  await page.click('#aux-back');
  await page.click(width >= 900 ? '[data-office-panel=org]' : '[data-dest=org]');
  await check(page, '共有案件から組織図へ全幅で遷移', () =>
    document.querySelector('.office-content').hidden &&
    document.querySelector('#aux-back').textContent === '共有案件へ' &&
    document.querySelector('#office-aux').offsetWidth === document.querySelector('.office-layout').clientWidth);
  if (width === 390 && height === 844) await shot(page,'board-to-org');
  await page.click('#aux-back');
  await check(page, '共有案件へ復帰', () => document.querySelector('#view-home').getClientRects().length > 0);
  return page;
}
async function check(page, name, fn, ...args) {
  assert.ok(await page.evaluate(fn,...args),name);
  checks.push(name);
}
async function shot(page, name, fullPage=false) {
  await check(page,name+' 横溢れなし',() => document.documentElement.scrollWidth === document.documentElement.clientWidth);
  await check(page,name+' no consult/DM controls',() => !document.querySelector('#view-chat, [data-tab=chat], [data-office-page=chat], a[href*=takumi-dm]') && !Array.from(document.querySelectorAll('a,button,[role=button]')).some(el => el.getClientRects().length && /\u7d50\u3078\u306e\u76f8\u8ac7|\u5320\s*DM|\u5320\u3078\u306eDM/.test([el.textContent,el.getAttribute('aria-label'),el.getAttribute('title')].join(' '))));
  await page.screenshot({path:path.join(out,'shot-647-'+name+'.png'),fullPage});
}
async function mobileMenu(page, selector) {
  await page.click('#nav-toggle');
  await page.waitForSelector('#side-nav:not([inert])',{visible:true});
  if (selector) await page.click(selector);
}
async function checkLayout(page, name) {
  await check(page, name + ' 横溢れ0・入力と検索の撤去', () => {
    const root = document.documentElement;
    const inputs = [...document.querySelectorAll('input')].map((input) => input.id);
    return root.scrollWidth === root.clientWidth && inputs.join(',') === 'login-email,login-password'
      && !document.querySelector('textarea,[contenteditable],#office-search,#search-dialog,.tl-reply-btn');
  });
  await check(page, name + ' アイコンボタン中心と表示範囲', () => {
    const buttons = [...document.querySelectorAll('button.icon-btn')].filter((b) => b.getClientRects().length && !b.closest('[inert]'));
    return buttons.length > 0 && buttons.every((button) => {
      const rect = button.getBoundingClientRect();
      const icon = button.querySelector('svg').getBoundingClientRect();
      return rect.left >= 0 && rect.right <= document.documentElement.clientWidth
        && Math.abs((rect.left + rect.right) - (icon.left + icon.right)) <= 1
        && Math.abs((rect.top + rect.bottom) - (icon.top + icon.bottom)) <= 1
        && button.title && button.getAttribute('aria-label');
    });
  });
}

try {
  const pc = await open(1440,1000);
  await checkLayout(pc, 'PCホーム');
  await check(pc, '完了後の自動判断依頼が判断待ち', () => document.querySelector('[data-thread="680"] .status-pill').textContent === '判断待ち');
  await check(pc, '待ちの後に別スレッドで開始・完了後の再開は作業中', () => ['685','690'].every((key) => document.querySelector('[data-thread="' + key + '"] .status-pill').textContent === '作業中'));
  await check(pc, '最新ライフサイクル時刻順。通常メッセージは並びに影響しない', () => {
    const keys = [...document.querySelectorAll('#timeline > li')].map((card) => card.dataset.thread);
    return keys.indexOf('690') < keys.indexOf('680') && keys.indexOf('680') < keys.indexOf('685');
  });
  await check(pc, 'parent_id・task・refで束ね、類似文と自由記述と非共有を除外', () => {
    const cases = buildCases(buildSnsThreads());
    const members = cases.find((t) => t.key === '680').members.map(eventKey);
    return members.join(',') === '680,681,682,683,684' && cases.some((t) => t.key === '688')
      && cases.some((t) => t.key === '689') && !cases.some((t) => t.members.some((e) => parseEvent(e).body.includes('PRIVATE')));
  });
  await check(pc, '要確認件数とバッジの同期、ファイル名だけの題名を除外', () => {
    return document.querySelector('#pending-badge').textContent === '3' && document.querySelector('#pending-count').textContent === '3件'
      && document.querySelector('[data-thread="680"] .thread-summary-link').textContent.startsWith('SNS・note副業');
  });
  await shot(pc,'pc-home');
  const themeTitle = await pc.$eval('#theme-toggle', (el) => el.title);
  await pc.click('#theme-toggle');
  await check(pc, 'テーマ切り替えと操作名更新', (initial) => document.documentElement.dataset.theme === 'light' && document.querySelector('#theme-toggle').title !== initial, themeTitle);
  await pc.click('#theme-toggle');
  await pc.click('#theme-toggle');
  await pc.click('#tl-filters [data-filter=attach]');
  await check(pc, '添付ありフィルター', () => document.querySelectorAll('#timeline > li').length === 1 && document.querySelector('#timeline').textContent.includes('MBTI'));
  await pc.click('#office-calendar');
  await check(pc,'カレンダーに非共有・親未取得なし',() => !document.querySelector('#cal-rec-list').textContent.includes('PRIVATE') && document.querySelector('#cal-rec-list').textContent.includes('共有の作業'));
  await check(pc,'会議の親子はデータに残し、通常投稿だけを表示',() => {
    const ids = buildSnsThreads().flatMap(t => t.members.map(eventKey));
    return ['620','621','640'].every(id => state.events.some(e => eventKey(e) === id) && !ids.includes(id))
      && ids.includes('616') && !document.querySelector('#view-meetings,[data-office-page=meetings],[data-filter=meeting],[data-kind=meeting],.cal-r-meeting')
      && !calPlannedFor('2026-12-14').some(x => x.kind === 'meeting') && CAL_KINDS.slot.label === '枠';
  });
  await pc.click('#cal-view-switch [data-view=week]');
  await check(pc,'月から週へ',() => document.querySelector('#cal-view-switch [data-view=week]').getAttribute('aria-pressed')==='true');
  await pc.click('#cal-view-switch [data-view=month]');
  await check(pc,'週から月へ',() => document.querySelector('#cal-view-switch [data-view=month]').getAttribute('aria-pressed')==='true');
  await pc.click('.cal-cell[data-date="2026-12-14"]');
  await check(pc,'月表示の日付選択',() => state.cal.selected==='2026-12-14' && document.querySelector('#cal-day-title').textContent.includes('14日'));
  await pc.click('.cal-cell[data-date="2026-12-11"]');
  await pc.click('#cal-rec-list .cal-r-start button');
  await check(pc, '予定の開始記録から案件詳細', () => document.querySelector('#thread-dialog').open && !!document.querySelector('#thread-detail .case-start time'));
  await pc.keyboard.press('Escape');
  await pc.click('#project-nav [data-project=office]');
  await check(pc,'6件のツリーとプロジェクト詳細',() => document.querySelectorAll('#project-nav button').length===6 && document.querySelectorAll('#project-list > article').length===1 && document.querySelector('#project-list').textContent.includes('受け入れ確認'));
  await pc.click('[data-office-page=home]');
  await check(pc,'ホームへの復帰後もフィルタを保持',() => document.querySelector('#tl-filters [data-filter=attach]').classList.contains('active'));
  await pc.click('#tl-filters [data-filter=all]');
  await pc.click('[data-office-panel=org]');
  await check(pc, 'PC組織図は全幅', () => document.querySelector('#office-aux').offsetWidth === document.querySelector('.office-layout').clientWidth);
  await pc.click('.org-leader .profile-trigger');
  await check(pc,'プロフィールが開く',() => !document.querySelector('#detail-overlay').hidden && document.querySelector('#detail-name').textContent.includes('うらら'));
  await pc.click('#detail-close');
  await check(pc,'プロフィールを閉じて顔へ復帰',() => document.querySelector('#detail-overlay').hidden && document.activeElement.matches('.profile-trigger'));
  await pc.click('[data-office-panel=credits]');
  await check(pc,'クレジット補助欄切替',() => !document.querySelector('#aux-credits').hidden && document.querySelector('#aux-org').hidden);
  await pc.click('#aux-back');
  await check(pc, '旧DB roleより現在のマリナ役割を表示', () => buildEmployees().find((p) => p.slug === 'nagi').role === 'メインプログラマ');
  await check(pc, '社員の作業名に含まれるゲートマーカーを表示しない', () =>
    buildEmployees().find((p) => p.slug === 'nagi').doing === 'オフィス改善の表示検証');
  await pc.evaluate((row) => previewEvent(row), future);
  await check(pc, 'リアルタイム進捗で要確認を解消', () => document.querySelector('#pending-count').textContent === '2件');
  await pc.evaluate((row) => previewEvent(row), approved);
  await check(pc, '従来の判断マーカーへの社長返信で件数を更新', () => document.querySelector('#pending-count').textContent === '1件' && document.querySelector('#pending-badge').textContent === '1');
  await check(pc, '別スレッドのref完了と記録ラベル', () => {
    const cases = buildCases(buildSnsThreads());
    return cases.some(t => t.key === '651' && t.status.label === '完了') && cases.some(t => t.key === '650' && t.status.label === '記録');
  });

  const mobile = await open(390,844);
  await checkLayout(mobile, 'スマホホーム');
  await shot(mobile,'mobile-home');
  await mobile.click('#pending-list button::-p-text(SNS・note副業)');
  await check(mobile, '要確認から同じカードをインライン展開し開始時刻と全履歴を表示', () => {
    const card = document.querySelector('[data-thread="680"]');
    return card.querySelector('button').getAttribute('aria-expanded') === 'true'
      && card.querySelector('.case-start time').textContent === '18:05'
      && card.querySelector('ol').children.length === 5 && card.querySelector('ol').textContent.includes('判断依頼');
  });
  await checkLayout(mobile, 'スマホ履歴展開');
  await shot(mobile,'mobile-cases');
  await mobile.keyboard.press('Enter');
  await check(mobile, 'Enter で閉じる', () => document.querySelector('[data-thread="680"] button').getAttribute('aria-expanded') === 'false');
  await mobile.keyboard.press('Space');
  await check(mobile, 'Space で再展開', () => document.querySelector('[data-thread="680"] button').getAttribute('aria-expanded') === 'true');
  await mobileMenu(mobile);
  await checkLayout(mobile, 'スマホドロワー');
  await shot(mobile,'mobile-drawer');
  await mobile.click('#nav-close');
  await check(mobile, 'ドロワー閉鎖とフォーカス復帰', () => document.querySelector('#side-nav').inert && document.activeElement.id === 'nav-toggle');
  await mobileMenu(mobile,'[data-office-panel=org]');
  await check(mobile, '組織図全幅と選択でドロワー閉鎖', () => document.querySelector('#side-nav').inert && !document.querySelector('#aux-org').hidden);
  await mobile.click('#aux-back');
  await mobile.click('#office-calendar');
  await checkLayout(mobile, 'スマホ月表示');
  await check(mobile, '投稿枠の凡例と日付セルでマークが一致', () => {
    const swatches = ['#cal-legend .cal-k-slot .cal-swatch', '.cal-month .cal-k-slot .cal-swatch'].map((selector) => getComputedStyle(document.querySelector(selector)));
    return ['borderColor','borderStyle','borderRadius','width','height','backgroundColor'].every((key) => swatches[0][key] === swatches[1][key])
      && swatches[1].display !== 'none' && swatches[1].borderStyle === 'solid';
  });
  await shot(mobile,'mobile-calendar',true);
  await mobile.click('#cal-view-switch [data-view=week]');
  await checkLayout(mobile, 'スマホ週表示');
  await check(mobile, '週表示が開く', () => !!document.querySelector('.cal-week'));
  await mobile.click('#logout-btn');
  await mobile.waitForSelector('#login-view:not([hidden])');
  await check(mobile, 'ログアウトでログイン入力を表示', () => document.querySelector('#office-view').hidden && document.querySelector('#login-password').getClientRects().length > 0);
  const incident = await open(1440,1230,[
    fixture(616,'nagi','start','オフィスUIタブ統合（タブ0個・単一オフィス）の実装と目視確認用スクショ作成','19:01'),
    fixture(619,'nagi','done','タスク616の実装をコミットしました [task:616]','19:19'),
    fixture(627,'nagi','start','オフィスUI単一画面統合の本番反映 [ref:616]','20:17'),
    fixture(629,'urara','done','タスク627の完了を反映しました [task:627]','20:22'),
    fixture(647,'nagi','start','オフィス状況確認化と案件ステータス表示の改修 [ref:616]','21:55'),
    fixture(653,'urara','done','成果物を検知し完了を反映しました [task:647] [dedupe:done:647:nagi]','22:10'),
    fixture(659,'nagi','blocked','【待ち】反映済み・実画面未確認（れつの再読み込み確認待ち） [task:647]','22:46'),
    fixture(641,'nagi','start','匠メンション受付返信実装の差分保全','21:30'),
    fixture(700,'nagi','start','ゲート付きの動作検証 [gate:real-screen]','03:24',null,'12'),
    fixture(701,'urara','progress','成果物完成・検収待ち [task:700]','03:25',null,'12'),
    fixture(702,'urara','blocked','【待ち】実画面確認待ち [task:700]','03:26',null,'12'),
    fixture(703,'urara','done','実画面確認済み [task:700]','03:27',null,'12'),
  ]);
  async function checkIncident(name, expected, pending, mentionsConfirmation = false) {
    await check(incident,name,(expected,pending,mentionsConfirmation) => {
      const card = document.querySelector('#timeline [data-thread="616"]');
      const waiting = [...document.querySelectorAll('#pending-list button')];
      return card.querySelector('.thread-summary-link').textContent.endsWith(expected)
        && waiting.some(button => button.textContent.includes('オフィスUIタブ統合')) === pending
        && document.querySelector('#pending-count').textContent === (pending ? '1件' : '0件')
        && card.querySelector('.case-history').textContent.includes('オフィス状況確認化')
        && card.querySelector('.case-history').textContent.includes('02:52') === mentionsConfirmation
        && document.querySelector('#timeline [data-thread="641"] .thread-summary-link').textContent.endsWith('作業中');
    },expected,pending,mentionsConfirmation);
  }
  await incident.click('#timeline [data-thread="700"] .thread-summary-link');
  await check(incident,'開始→進捗→待ち→完了は完了。履歴にゲートマーカーを表示しない',() => {
    const card = document.querySelector('#timeline [data-thread="700"]');
    return card.querySelector('.thread-summary-link').textContent.endsWith('完了')
      && card.querySelector('.case-history ol').children.length === 4
      && !card.textContent.includes('[gate:');
  });
  await incident.click('#timeline [data-thread="700"] .thread-summary-link');
  await incident.click('#timeline [data-thread="616"] .thread-summary-link');
  await checkIncident('開始→完了→待ちは要確認','要確認',true);
  await incident.evaluate(row => window.previewEvent(row),
    fixture(663,'urara','message','実画面確認済み（02:52、れつ確認）。タスク647は閉じました。','02:53',659,'12'));
  await checkIncident('確認messageだけでは616起点カードの待ちが残る','要確認',true,true);
  await incident.screenshot({path:path.join(out,'shot-669-fixture-wait.png'),fullPage:true});
  await incident.evaluate(row => window.previewEvent(row),
    fixture(666,'urara','done','実画面確認済み。完了 [task:647] [dedupe:done:647:confirmed]','03:22',null,'12'));
  await checkIncident('最終doneで616起点カードが完了、要確認から外れ、641は作業中','完了',false,true);
  await incident.screenshot({path:path.join(out,'shot-669-fixture-done.png'),fullPage:true});

  const refresh = await open(1440,1000);
  const queryCount = (count) => refresh.evaluate(count => Object.values(previewRefresh.queries).every(n => n === count), count);
  const idle = () => refresh.waitForSelector('#refresh-btn[aria-busy="false"]');
  const metricsUpdated = JSON.parse(await fs.readFile(path.join(root, 'channels.json'), 'utf8')).updated;
  const headerText = '公開値 ' + metricsUpdated.slice(5, 10).replace('-', '/') + ' ' + metricsUpdated.slice(11, 13) + ':00取得';
  await refresh.waitForFunction(text => document.querySelector('#last-fetched').textContent === text, {timeout:5000}, headerText);
  await check(refresh,'ヘッダーは画面の読込時刻でなく公開値の取得日時を表示',(text) => {
    const time = document.querySelector('#last-fetched');
    return time.textContent === text && !time.classList.contains('stale') && time.title.includes('画面の読込: 2026/12/11 22:00');
  }, headerText);
  assert.ok(await queryCount(1));
  await refresh.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}]);
  await refresh.evaluate(() => {
    previewRefresh.advance(500);
    previewRefresh.pause();
    previewRefresh.rows.company_employees[0].current_task = '再取得で反映した作業';
    previewRefresh.rows.company_events.unshift({
      id:999, employee_id:'nagi', kind:'start', text:'再取得で反映した案件', created_at:'2026-12-11T22:00:00+09:00',
    });
  });
  await refresh.click('#refresh-btn');
  await check(refresh,'更新ボタンが30秒以内でも両テーブルを取得し、処理中は回転と二重押し防止',() => {
    const button = document.querySelector('#refresh-btn');
    button.click();
    return button.disabled && button.getAttribute('aria-busy') === 'true'
      && getComputedStyle(button.querySelector('svg')).animationName === 'office-refresh-spin'
      && Object.values(previewRefresh.queries).every(n => n === 2);
  });
  await refresh.evaluate(row => {
    previewEvent(row);
    previewRefresh.advance(59_500);
    previewRefresh.release();
  }, fixture(998,'nagi','start','取得中に届いた案件','22:01'));
  await idle();
  await check(refresh,'再取得した社員と案件、取得中のRealtime差分、完了時刻を画面に反映',() => {
    const card = document.querySelector('[aria-label="マリナのプロフィールを開く"]').closest('.org-member');
    const button = document.querySelector('#refresh-btn');
    return card?.textContent.includes('再取得で反映した作業')
      && document.querySelector('#timeline').textContent.includes('再取得で反映した案件')
      && document.querySelector('#timeline').textContent.includes('取得中に届いた案件')
      && document.querySelector('#last-fetched').title.includes('画面の読込: 2026/12/11 22:01')
      && !button.disabled && getComputedStyle(button.querySelector('svg')).animationName === 'none';
  });
  await refresh.evaluate(() => {
    previewRefresh.advance(29_999);
    previewRefresh.visibility('hidden');
    previewRefresh.visibility('visible');
    window.dispatchEvent(new Event('focus'));
  });
  assert.ok(await queryCount(2));
  await refresh.evaluate(() => {
    previewRefresh.advance(1);
    previewRefresh.visibility('hidden');
    window.dispatchEvent(new Event('focus'));
  });
  assert.ok(await queryCount(2));
  await refresh.evaluate(() => {
    previewRefresh.visibility('visible');
    window.dispatchEvent(new Event('focus'));
  });
  await idle();
  assert.ok(await queryCount(3));
  checks.push('非表示では取得せず、29.999秒の復帰は間引き、30秒でvisibility復帰し直後のfocusを重複取得しない');
  await refresh.evaluate(() => {
    previewRefresh.advance(30_000);
    previewRefresh.failures.add('company_employees');
    window.dispatchEvent(new Event('focus'));
  });
  await idle();
  await check(refresh,'focus単独の復帰で再取得。部分失敗時はエラーを出し成功時刻を維持',() =>
    Object.values(previewRefresh.queries).every(n => n === 4)
    && !document.querySelector('#data-error').hidden
    && document.querySelector('#last-fetched').title.includes('画面の読込: 2026/12/11 22:01:30'));
  await refresh.evaluate(() => previewRefresh.heartbeat('timeout'));
  await check(refresh,'ハートビートタイムアウトで再接続待ち',() => document.querySelector('#rt-status').title === '再接続待ち');
  await refresh.evaluate(() => {
    previewRefresh.realtime('CLOSED');
  });
  await check(refresh,'購読終了で未接続',() => document.querySelector('#rt-status').dataset.state === 'off');
  await refresh.evaluate(() => {
    previewRefresh.realtime('CHANNEL_ERROR');
  });
  await check(refresh,'購読エラーで再接続待ち',() => document.querySelector('#rt-status').dataset.state === 'error');
  await refresh.evaluate(() => {
    previewRefresh.failures.clear();
    previewRefresh.realtime('SUBSCRIBED');
  });
  await idle();
  await check(refresh,'再購読でリアルタイム表示に戻り、間引きを越えて取得',() =>
    Object.values(previewRefresh.queries).every(n => n === 5)
    && document.querySelector('#rt-status').dataset.state === 'live'
    && document.querySelector('#last-fetched').title.includes('画面の読込: 2026/12/11 22:02'));
  await refresh.evaluate(() => window.dispatchEvent(new Event('offline')));
  await check(refresh,'オフライン通知でリアルタイム表示を解除',() => document.querySelector('#rt-status').dataset.state === 'error');
  // 公開値の取得から90分を超えたら「古い」と分かる表示にする
  const staleAt = Date.parse(metricsUpdated.replace(' ', 'T').replace(' JST', ':00+09:00')) + 152 * 60_000;
  await refresh.evaluate(ms => { previewRefresh.advance(ms - Date.now()); window.dispatchEvent(new Event('focus')); }, staleAt);
  await refresh.waitForFunction(() => document.querySelector('#last-fetched').classList.contains('stale'), {timeout:5000});
  await check(refresh,'取得から90分超の公開値はヘッダーと運用状況で古いと表示',(text) => {
    const time = document.querySelector('#last-fetched');
    return time.textContent === text && getComputedStyle(time).fontWeight === '700';
  }, '⚠ 2時間前の公開値（' + metricsUpdated.slice(11, 13) + ':00取得）');
  await refresh.screenshot({path:path.join(out,'shot-stale-header.png')});

  for (const [width,height,name] of [[1440,1000,'pc'],[390,844,'mobile']]) {
    const preview = await open(width,height);
    await checkLayout(preview, name + ' 679');
    await check(preview, name + ' 更新時刻・更新ボタン・右端が画面内',() => {
      return ['#last-fetched','#refresh-btn','#logout-btn'].every(selector => {
        const rect = document.querySelector(selector).getBoundingClientRect();
        return rect.width > 0 && rect.left >= 0 && rect.right <= document.documentElement.clientWidth;
      }) && document.querySelector('#last-fetched').textContent.startsWith('公開値 ')
        && document.querySelector('.brand h1').scrollWidth === document.querySelector('.brand h1').clientWidth;
    });
    await preview.screenshot({path:path.join(out,'shot-679-'+name+'.png')});
  }
  assert.deepEqual(errors, []);
  assert.deepEqual([...failedImages], []);
} finally {
  console.log(JSON.stringify({checks,errors,failedImages:[...failedImages]},null,2));
  await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

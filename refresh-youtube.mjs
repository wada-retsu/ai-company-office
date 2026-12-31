import fs from 'node:fs';
// 2026-12-25 匠: 登録済み動画の再生数だけでなく、チャンネルの Shorts／動画／ライブ タブから
// 新しい公開動画を見つけて追加する（以前は一覧が固定で、新規公開が反映されなかった）。
// 2026-12-26 匠: 高評価（likes）・休止中の印（paused）・毎時の記録 growth.json を追加。
// 取得時刻は「開始時刻」で記録する（タスクは毎時00分起動 → updated は HH:00、画面は「HH:00 時点」）。
// 2026-12-31 マリナ: コメント数（comments）を追加。1本でも読めないと回ごと落ちて、その時間の枠が丸ごと
// 欠けていた（12/28 07:00〜12/31 14:00 の72枠で8枠欠け。24時間前の枠が無いと「24時間 未取得」）。
// 読めなかった動画だけ間を空けて2回まで読み直し、落ちた理由を job.log に残す。リクエストの間も少し空ける。
const STARTED = new Date(Date.now()+9*3600000).toISOString().slice(0,16).replace('T',' ')+' JST';
const data = JSON.parse(fs.readFileSync('channels.json'));
const growth = fs.existsSync('growth.json') ? JSON.parse(fs.readFileSync('growth.json')) : {version:1, hours:[], days:[]};
if (!Array.isArray(growth.hours) || !Array.isArray(growth.days)) throw Error('bad growth.json');
const ids = ['UCuLrZUfoXb6ZILgeSLQJv_A','UCRswOyzraYbZwXElJK7WG9w','UCZklpt9Z2v3meKhoq4RY5yg','UCHQOzurZ66Zj7J6OmNOT6Cg'];
const MAX_NEW_PER_CHANNEL = 30;
// 休止中（2026-12-26 時点：MBTI・カップひろし）。channels.json に印が無い時だけ既定値を入れる
const PAUSED_DEFAULT = [false, true, false, true];
data.channels.forEach((c, i) => { if (typeof c.paused !== 'boolean') c.paused = PAUSED_DEFAULT[i]; });
const log = line => { console.log(line); fs.appendFileSync('job.log', new Date(Date.now()+9*3600000).toISOString().slice(0,19) + ' ' + line + '\n'); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const headers = {'Accept-Language':'en'};
// 止める合図。fetch は google.com/sorry への転送をたどり、そこで 429 が返る
let blocked = '';
class Blocked extends Error {}
function checkBlocked(response) {
  if (response.status === 429 || /google\.[a-z.]+\/sorry\//.test(response.url)) {
    blocked ||= response.status + ' ' + response.url.replace(/\?.*/, '');
    throw new Blocked('blocked ' + blocked);
  }
}

async function get(url) {
  for (let attempt=0; attempt<3; attempt++) {
    try {
      if (blocked) throw new Blocked('blocked');
      const response = await fetch(url, {headers, signal:AbortSignal.timeout(15000)});
      checkBlocked(response);
      if (!response.ok) throw Error(String(response.status));
      return await response.text();
    } catch(e) {
      if (attempt===2 || e instanceof Blocked) throw e;
      await sleep(1500);
    }
  }
}
function walk(o, key, out = []) {
  if (Array.isArray(o)) { for (const x of o) walk(x, key, out); return out; }
  if (!o || typeof o !== 'object') return out;
  for (const [k,v] of Object.entries(o)) {
    if (k === key && v && typeof v === 'object') out.push(v);
    walk(v, key, out);
  }
  return out;
}
// チャンネルのタブに並ぶ公開動画（IDとサムネ）。タブが無い・読めない時は null。
async function tabVideos(channelId, tab) {
  const html = await get(`https://www.youtube.com/channel/${channelId}/${tab}?hl=en`);
  const json = html.match(/var ytInitialData = (.+?);<\/script>/)?.[1];
  if (!json) throw Error('no ytInitialData');
  const d = JSON.parse(json);
  if (d.metadata?.channelMetadataRenderer?.externalId !== channelId) throw Error('channel mismatch');
  const sel = d.contents?.twoColumnBrowseResultsRenderer?.tabs?.find(t => t.tabRenderer?.selected)?.tabRenderer;
  if (!sel || !sel.endpoint?.commandMetadata?.webCommandMetadata?.url?.endsWith('/' + tab)) return null;
  return walk(sel.content, 'richItemRenderer').map(it => {
    const c = it.content || {};
    const s = c.shortsLockupViewModel, l = c.lockupViewModel, v = c.videoRenderer;
    const id = s?.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId
      || (l?.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO' && l.contentId) || v?.videoId;
    const thumbnail = (s?.thumbnail?.sources || l?.contentImage?.thumbnailViewModel?.image?.sources || v?.thumbnail?.thumbnails || [])[0]?.url;
    return {id, thumbnail};
  }).filter(x => /^[\w-]{11}$/.test(x.id || ''));
}
// 動画ページで「このチャンネルの公開済み・再生数あり」を確かめる。
async function verifyNew(id, channelId) {
  const html = await get('https://www.youtube.com/watch?v='+id+'&hl=en');
  const player = JSON.parse(html.match(/var ytInitialPlayerResponse = (.+?);<\/script>/)?.[1]);
  const v = player.videoDetails, m = player.microformat?.playerMicroformatRenderer;
  if (v?.videoId !== id || v.channelId !== channelId) throw Error('owner mismatch');
  if (v.isUpcoming || player.playabilityStatus?.status !== 'OK') throw Error('not playable yet');
  if (m?.isUnlisted) throw Error('unlisted');
  if (!/^\d+$/.test(v.viewCount)) throw Error('no viewCount');
  return {title:v.title, publishedAt:m?.publishDate || m?.uploadDate || null};
}

// コメント数：動画ページのコメント欄の見出し（engagement-panel-comments-section）の数字。
// 見出しはあるが数字が無い＝0件。見出しが無い（コメントオフ・読めない）は null。
function commentCount(html) {
  try {
    const d = JSON.parse(html.match(/var ytInitialData = (.+?);<\/script>/)?.[1]);
    const panel = (d.engagementPanels || []).map(p => p.engagementPanelSectionListRenderer)
      .find(p => p?.panelIdentifier === 'engagement-panel-comments-section' || p?.targetId === 'engagement-panel-comments-section');
    const head = panel?.header?.engagementPanelTitleHeaderRenderer;
    if (!head) return null;
    const text = (head.contextualInfo?.runs || []).map(r => r.text).join('').trim().replaceAll(',', '');
    if (!text) return 0;
    const m = text.match(/^([\d.]+)([KM]?)$/);
    return m ? Math.round(Number(m[1]) * ({'':1, K:1e3, M:1e6})[m[2]]) : null;
  } catch { return null; }
}

// 1) 新規公開動画の発見
for (const [i,c] of data.channels.entries()) {
  if (c.items.length !== c.shorts.length + c.videos.length) throw Error(c.name);
  const known = new Set(c.items.map(x => x.id));
  const found = [];
  for (const [tab, type] of [['shorts','short'],['videos','video'],['streams','video']]) {
    try {
      const list = await tabVideos(ids[i], tab);
      for (const x of list || []) if (!known.has(x.id) && !found.some(f => f.id === x.id)) found.push({...x, type});
    } catch(e) {
      log(`warn ${c.name} ${tab}タブ読めず: ${String(e.message).slice(0,80)}`);
    }
  }
  const shortItems = c.items.slice(0, c.shorts.length).map((item, j) => ({item, views:c.shorts[j]}));
  const videoItems = c.items.slice(c.shorts.length).map((item, j) => ({item, views:c.videos[j]}));
  let added = 0;
  for (const f of found) {
    if (added >= MAX_NEW_PER_CHANNEL) { log(`warn ${c.name} 新規が上限${MAX_NEW_PER_CHANNEL}本を超過`); break; }
    try {
      const meta = await verifyNew(f.id, ids[i]);
      const item = {id:f.id, title:meta.title, thumbnail:f.thumbnail?.startsWith('https://i.ytimg.com/') ? f.thumbnail : `https://i.ytimg.com/vi/${f.id}/hqdefault.jpg`, publishedAt:meta.publishedAt};
      (f.type === 'short' ? shortItems : videoItems).push({item, views:null});
      added++;
      log(`added ${c.name} ${f.type === 'short' ? 'Shorts' : '通常動画'} ${f.id} ${meta.publishedAt} ${meta.title}`);
    } catch(e) {
      log(`skip ${c.name} ${f.id}: ${String(e.message).slice(0,60)}`);
    }
  }
  if (added) {
    const byNewest = (a,b) => (Date.parse(b.item.publishedAt) || 0) - (Date.parse(a.item.publishedAt) || 0);
    shortItems.sort(byNewest);
    videoItems.sort(byNewest);
    c.items = [...shortItems, ...videoItems].map(x => x.item);
    c.shorts = shortItems.map(x => x.views);
    c.videos = videoItems.map(x => x.views);
  }
}

if (blocked) { log('fail アクセス確認ページ（' + blocked + '）で中断'); process.exit(2); }

// 2) 全登録動画の再生数・登録者数
const queue = [];
for (const [i,c] of data.channels.entries()) {
  c.subscribers = null;
  c.likes = c.items.map(() => null);
  c.comments = c.items.map(() => null);
  c.items.forEach(({id}, j) => queue.push(async () => {
    for (let attempt=0; attempt<3; attempt++) {
      try {
        if (blocked) throw new Blocked('blocked');
        const response = await fetch('https://www.youtube.com/watch?v='+id+'&hl=en', {headers, signal:AbortSignal.timeout(15000)});
        checkBlocked(response);
        if (!response.ok) throw Error(String(response.status));
        const html = await response.text();
        const raw = html.match(/var ytInitialPlayerResponse = (.+?);<\/script>/)?.[1];
        if (!raw) throw Error(/consent\.youtube|confirm you.re not a bot/i.test(html) ? 'bot-check page' : 'no player data');
        const player = JSON.parse(raw);
        const v = player.videoDetails;
        if (v?.videoId !== id || v.channelId !== ids[i] || !/^\d+$/.test(v.viewCount)) throw Error('Unverified video');
        if (j<c.shorts.length) c.shorts[j]=Number(v.viewCount);
        else c.videos[j-c.shorts.length]=Number(v.viewCount);
        // 高評価：公開ページの microformat.likeCount（非表示設定なら無い → null）
        const likes = player.microformat?.playerMicroformatRenderer?.likeCount;
        c.likes[j] = /^\d+$/.test(likes || '') ? Number(likes) : null;
        c.comments[j] = commentCount(html);
        const owner = html.split('"videoOwnerRenderer":{')[1]?.split('"subscribeButton":')[0]?.slice(0,12000);
        const sub = owner?.match(/"subscriberCountText":\{[^]{0,200}?"simpleText":"([\d,]+) subscribers?"/);
        if (sub && owner.includes(ids[i])) c.subscribers = Number(sub[1].replaceAll(',',''));
        return;
      } catch(e) {
        if (attempt===2 || e instanceof Blocked) throw Error(id+' '+e.message.slice(0,80));
        await sleep(1500);
      }
    }
  }));
}
const errors = [];
async function worker() {
  while (queue.length && !blocked) {
    const task = queue.shift();
    try { await task(); } catch(e) { errors.push({task, message:e.message}); }
    await sleep(400);
  }
}
await Promise.all(Array.from({length:3},worker));
if (blocked) { log('fail アクセス確認ページ（' + blocked + '）で中断（再生数の段階）'); process.exit(2); }
// 読めなかった動画だけ、間を空けて読み直す（1回目 30秒後・2回目 90秒後）
for (const wait of [30000, 90000]) {
  if (!errors.length) break;
  log('retry ' + errors.length + '本 ' + wait/1000 + '秒後: ' + errors.map(e => e.message).join(' / ').slice(0, 300));
  await sleep(wait);
  for (const {task} of errors.splice(0)) {
    if (blocked) break;
    try { await task(); } catch(e) { errors.push({task, message:e.message}); }
    await sleep(1500);
  }
}
if (blocked) { log('fail 読み直し中にアクセス確認ページ（' + blocked + '）'); process.exit(2); }
if (errors.length) { log('fail 読めない動画 ' + errors.length + '本: ' + errors.map(e => e.message).join(' / ').slice(0, 300)); process.exit(1); }
data.updated = STARTED;
const date = data.updated.slice(0,10);
for (const c of data.channels) {
  if (![...c.shorts,...c.videos].every(Number.isSafeInteger)) throw Error('missing views ' + c.name);
  const views = [...c.shorts,...c.videos].reduce((a,b)=>a+b,0);
  c.history = [...c.history.filter(p=>p.date!==date), {date, views}];
  console.log(date,c.name,c.items.length+'本',views,c.subscribers);
}
// 3) growth.json：この回の値を1枠（HH:00）として追記。直近72時間＋各日の最終取得を直近90日
const snap = {t:data.updated.slice(0,13)+':00', at:data.updated, v:{}};
for (const c of data.channels) [...c.shorts,...c.videos].forEach((n, i) => snap.v[c.items[i].id] = [n, c.likes[i], c.comments[i]]);
growth.version = 1;
growth.hours = [...growth.hours.filter(h => h.t < snap.t), snap].slice(-72);
growth.days = [...growth.days.filter(d => d.t.slice(0,10) < snap.t.slice(0,10)), snap].slice(-90);
const likesGot = data.channels.reduce((a, c) => a + c.likes.filter(Number.isSafeInteger).length, 0);
const commentsGot = data.channels.reduce((a, c) => a + c.comments.filter(Number.isSafeInteger).length, 0);
console.log('likes', likesGot, 'comments', commentsGot, 'growth hours', growth.hours.length, 'days', growth.days.length, 'slot', snap.t);
fs.writeFileSync('growth.json',JSON.stringify(growth)+'\n');
fs.writeFileSync('channels.json',JSON.stringify(data,null,2)+'\n');

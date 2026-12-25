import fs from 'node:fs';
// 2026-12-25 匠: 登録済み動画の再生数だけでなく、チャンネルの Shorts／動画／ライブ タブから
// 新しい公開動画を見つけて追加する（以前は一覧が固定で、新規公開が反映されなかった）。
const data = JSON.parse(fs.readFileSync('channels.json'));
const ids = ['UCuLrZUfoXb6ZILgeSLQJv_A','UCRswOyzraYbZwXElJK7WG9w','UCZklpt9Z2v3meKhoq4RY5yg','UCHQOzurZ66Zj7J6OmNOT6Cg'];
const MAX_NEW_PER_CHANNEL = 30;
const log = line => { console.log(line); fs.appendFileSync('job.log', new Date(Date.now()+9*3600000).toISOString().slice(0,19) + ' ' + line + '\n'); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const headers = {'Accept-Language':'en'};

async function get(url) {
  for (let attempt=0; attempt<3; attempt++) {
    try {
      const response = await fetch(url, {headers, signal:AbortSignal.timeout(15000)});
      if (!response.ok) throw Error(String(response.status));
      return await response.text();
    } catch(e) {
      if (attempt===2) throw e;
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

// 2) 全登録動画の再生数・登録者数
const queue = [];
for (const [i,c] of data.channels.entries()) {
  c.subscribers = null;
  c.items.forEach(({id}, j) => queue.push(async () => {
    for (let attempt=0; attempt<3; attempt++) {
      try {
        const response = await fetch('https://www.youtube.com/watch?v='+id+'&hl=en', {signal:AbortSignal.timeout(15000)});
        if (!response.ok) throw Error(String(response.status));
        const html = await response.text();
        const player = JSON.parse(html.match(/var ytInitialPlayerResponse = (.+?);<\/script>/)?.[1]);
        const v = player.videoDetails;
        if (v?.videoId !== id || v.channelId !== ids[i] || !/^\d+$/.test(v.viewCount)) throw Error('Unverified video');
        if (j<c.shorts.length) c.shorts[j]=Number(v.viewCount);
        else c.videos[j-c.shorts.length]=Number(v.viewCount);
        const owner = html.split('"videoOwnerRenderer":{')[1]?.split('"subscribeButton":')[0]?.slice(0,12000);
        const sub = owner?.match(/"subscriberCountText":\{[^]{0,200}?"simpleText":"([\d,]+) subscribers?"/);
        if (sub && owner.includes(ids[i])) c.subscribers = Number(sub[1].replaceAll(',',''));
        return;
      } catch(e) {
        if (attempt===2) throw Error(id+' '+e.message.slice(0,80));
        await sleep(1500);
      }
    }
  }));
}
async function worker() { while(queue.length) await queue.shift()(); }
await Promise.all(Array.from({length:4},worker));
data.updated = new Date(Date.now()+9*3600000).toISOString().slice(0,16).replace('T',' ')+' JST';
const date = data.updated.slice(0,10);
for (const c of data.channels) {
  if (![...c.shorts,...c.videos].every(Number.isSafeInteger)) throw Error('missing views ' + c.name);
  const views = [...c.shorts,...c.videos].reduce((a,b)=>a+b,0);
  c.history = [...c.history.filter(p=>p.date!==date), {date, views}];
  console.log(date,c.name,c.items.length+'本',views,c.subscribers);
}
fs.writeFileSync('channels.json',JSON.stringify(data,null,2)+'\n');

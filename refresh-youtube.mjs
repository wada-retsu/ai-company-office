import fs from 'node:fs';
const data = JSON.parse(fs.readFileSync('channels.json'));
const ids = ['UCuLrZUfoXb6ZILgeSLQJv_A','UCRswOyzraYbZwXElJK7WG9w','UCZklpt9Z2v3meKhoq4RY5yg','UCHQOzurZ66Zj7J6OmNOT6Cg'];
const queue = [];
for (const [i,c] of data.channels.entries()) {
  if (c.items.length !== c.shorts.length + c.videos.length) throw Error(c.name);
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
        await new Promise(resolve=>setTimeout(resolve,1500));
      }
    }
  }));
}
async function worker() { while(queue.length) await queue.shift()(); }
await Promise.all(Array.from({length:4},worker));
data.updated = new Date(Date.now()+9*3600000).toISOString().slice(0,16).replace('T',' ')+' JST';
const date = data.updated.slice(0,10);
for (const c of data.channels) {
  const views = [...c.shorts,...c.videos].reduce((a,b)=>a+b,0);
  c.history = [...c.history.filter(p=>p.date!==date), {date, views}];
  console.log(date,c.name,views,c.subscribers);
}
fs.writeFileSync('channels.json',JSON.stringify(data,null,2)+'\n');

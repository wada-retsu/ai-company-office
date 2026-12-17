(() => {
'use strict';
const canvas=document.getElementById('virtual-office'),c=canvas.getContext('2d'),art={};
const panel=document.getElementById('aux-org');
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>(x=clamp(x),x*x*(3-2*x)),mix=(a,b,t)=>a+(b-a)*t;
const floor=(u,v)=>[540+49*(u-v),330+32.5*(u+v)];
const grid=(x,y)=>[(y-330)/65+(x-540)/98,(y-330)/65-(x-540)/98];
const scale=y=>1+(y-680)*.00065;
const people=[
 {name:'urara',offset:0,seat:[570,578],path:[[340,791],[351,684],[372,626],[488,555],[514,570],[517,609],[570,607]]},
 {name:'mei',offset:8,seat:[453,627],path:[[206,762],[276,710],[354,661],[387,632],[393,674],[453,670]]},
 {name:'ritsu',offset:16,seat:[779,680],path:[[795,626],[766,634],[846,675],[878,718],[853,784],[817,782],[779,738]]}
];

// Desk hand position, standing destination, lounge position, facing left.
const places=[
 ['nagi',551,452,552,510,530,518,true],
 ['hazuki',548,728,555,775,379,636,false],
 ['fumi',465,789,465,835,420,859,false],
 ['aya',651,637,651,695,678,573,true],
 ['minori',685,797,685,852,746,818,true],
 ['takumi',589,850,589,915,564,931,true],
 ['yui',240,590,240,641,234,614,false],
 ['minju',280,700,280,755,275,728,false],
 ['diego',885,687,885,742,898,745,true],
 ['rena',375,498,375,553,411,505,false],
 ['noah',353,751,353,808,490,892,false],
 ['amal',156,604,156,659,123,667,false]
];
for(const [name,x,y,dx,dy,hx,hy,left] of places){
 people.push({name,seat:[x,y],path:[[hx,hy],[dx,dy]],left,offset:people.length*3});
}
for(const p of people){
 p.route=p.path.map(pt=>grid(...pt));
 p.dist=[0];
 p.route.slice(1).forEach(([u,v],i)=>p.dist.push(p.dist[i]+Math.hypot(u-p.route[i][0],v-p.route[i][1])));
}
function pose(p,t){

 const phase=p.phase, local=p.working?0:24;
 const d=p.dist.at(-1)*clamp(phase/3.35);
 let i=0;while(i<p.dist.length-2 && d>p.dist[i+1])i++;
 const k=(d-p.dist[i])/(p.dist[i+1]-p.dist[i]);
 const [x,y]=floor(...p.route[i].map((a,j)=>mix(a,p.route[i+1][j],k)));
 const sit=ease((phase-3.35)/.65);

 const flip=(p.left||p.name==='ritsu')!==(local>12 && phase<3.27);
 if(phase<.65){
   const a=t*.62+p.offset,walk=Math.cos(a);
   return {...p,x:x+17*Math.sin(a)*(1-phase/.65),y:y+6*Math.sin(a)*(1-phase/.65),sit,flip:walk<0,step:t*6+p.offset,phase};
 }
 return {...p,x,y,sit,flip,step:Math.PI*12*clamp(phase/3.35),phase};
}
function polygon(points,color){
 c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.closePath();
 if(color){c.fillStyle=color;c.fill()}else c.clip()
}
function restore(points){c.save();polygon(points);c.drawImage(art['room-bg'],0,0,1080,1080);c.restore()}
function shadow(x,y,w,h,a){
 c.save();c.translate(x,y);c.scale(w,h);let g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,'rgba(62,36,19,'+a+')');g.addColorStop(1,'rgba(62,36,19,0)');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function sprite(key,x,y,h,flip=false,angle=0,stride=0){
 let im=art[key],w=h*im.width/im.height;
 c.save();c.translate(x,y);c.rotate(angle);c.scale(flip?-1:1,1);
 // Keep the hips fixed while the two shoes alternate contact.
 const split=-h*.245;
 c.save();c.beginPath();c.rect(-w,-h-1,2*w,h+split+1);c.clip();
 c.drawImage(im,-w/2,-h,w,h);c.restore();
 for(const side of [-1,1]){
  c.save();c.beginPath();c.rect(side<0?-w:0,split,w,-split+2);c.clip();
  const lift=Math.max(0,side*stride)*5;
  c.translate(0,split);c.transform(1,0,side*stride*.13,1+lift/split,0,0);
  c.drawImage(im,-w/2,-h-split,w,h);c.restore()
 }
 c.restore()
}
const middle=[381,666,596,545,646,520,692,571,454,713,381,676];
const front=[430,810,719,637,802,686,802,696,799,699,799,775,790,779,790,705,510,861,430,820];
// Head spans in source pixels, measured over the upper 46% at alpha > 128.
const heads={"amal":[180,173],"aya":[186,193],"diego":[181,180],"fumi":[200,202],"hazuki":[191,188],"mei":[199,199],"minju":[200,194],"minori":[187,183],"nagi":[199,179],"noah":[175,182],"rena":[185,185],"ritsu":[205,200],"takumi":[189,190],"urara":[235,251],"yui":[193,192]};
function standingHeight(name,y){
 const [a,b]=heads[name];
 return 166*scale(y)*a/art[name+'-sit'].height*art[name+'-stand'].height/b;
}
// Screen-space silhouettes and floor contact depths. Leave the occupant in front of their own backrest.
const furniture=[
 [530,[518,444,526,441,551,432,564,419,599,406,604,409,601,466,582,480,562,485,561,495,600,496,600,507,592,501,566,501,588,523,582,526,560,505,537,530,531,525,553,501,523,501,520,510,517,499,553,494,553,483,517,465]],
 [x=>Math.min(564,804-.59*x),[331,438,521,328,605,370,604,453,596,453,596,385,420,488,418,561,408,565,333,524,334,516,409,555,409,488,331,446]],
 [576,[320,572,311,529,328,517,328,499,299,484,297,448,308,432,301,413,316,400,339,404,343,422,361,418,368,493,337,500,337,514,357,525,356,568,343,576]],
 [604,[535,578,534,536,537,524,549,516,570,510,579,513,586,534,589,554,608,565,606,586,549,605],'urara'],
 [665,[408,570,411,560,443,546,451,547,458,560,463,606,477,610,480,592,469,585,475,580,496,591,491,597,485,595,481,619,423,656,410,633],'mei'],
 [x=>Math.min(694,793-.59*x),[101,597,119,566,243,492,257,490,267,497,269,508,296,517,298,527,329,544,332,593,326,602,318,605,317,615,311,616,307,610,181,685,178,696,172,696,170,686,108,661]],
 [716,[73,648,81,637,91,633,72,584,84,568,101,586,122,572,129,597,104,617,107,630,138,646,137,661,131,666,136,699,130,699,124,666,110,670,110,716,104,716,103,670,83,665,79,700,74,700,78,661]],
 [x=>Math.min(674,140+.57*x),[659,436,675,426,679,248,698,212,941,337,941,551,986,576,985,674,938,671,661,516]],
 [719,[916,667,929,659,954,664,967,645,962,615,982,624,1003,613,1006,696,987,705,964,695,958,713,926,719]],
 [708,[607,633,615,628,642,621,652,611,685,595,691,599,688,647,682,663,655,678,647,706,625,705,632,678,610,665,613,641]],
 [763,[757,655,780,643,786,648,776,656,780,672,792,668,794,634,801,614,809,610,837,625,844,637,839,681,839,700,824,713,817,717,810,720,809,727,840,730,839,741,832,737,811,734,831,756,827,762,804,739,791,762,785,759,795,738,765,745,760,738,797,727,797,718,774,707,769,659],'ritsu'],
 [747,[525,697,532,689,529,681,536,677,546,682,565,671,574,658,604,641,610,644,607,702,592,714,545,746]],
 [793,[525,707,528,696,556,681,567,681,573,689,581,715,593,734,539,793]],
 [877,[443,751,447,739,480,723,490,727,499,763,510,761,515,772,490,817,480,876,473,876,476,844,443,858,444,850,470,837]],
 [880,[641,801,679,780,692,766,724,755,728,759,722,818,690,838,720,862,716,872,688,853,680,880,671,879,677,851,644,863]],
 [935,[546,855,552,841,571,848,599,824,631,808,635,813,632,873,596,891,625,919,619,927,590,902,578,935,570,934,581,901,547,915]],
 [x=>Math.min(717,947-.59*x),[381,666,650,511,696,568,696,579,455,717,381,676]],
 [789,[383,677,393,682,393,741,450,774,450,713,461,710,460,789,383,746]],
 [688,[683,583,693,577,692,650,625,689,619,682,683,645]],
 [x=>Math.min(862,1164-.59*Math.min(x,685)),[430,810,719,637,802,686,802,696,510,862,430,820]],
 [780,[710,735,719,730,790,769,790,703,801,697,801,776,793,780]],
 [939,[432,820,442,825,442,887,506,926,506,858,516,855,516,935,506,939,432,893]],
 [704,[699,645,705,645,744,664,754,701,751,704,708,682]],
 [648,[501,644,509,611,555,585,549,622,502,648]],
 [597,[564,577,600,558,642,540,637,574,596,597]]
];
function occlude({x,y,name,phase}){
 for(const [depth,points,owner] of furniture){
  const contact=typeof depth==="function"?depth(x):depth;
  if(y>=contact || (name===owner && phase>=2.92))continue;
  c.beginPath();c.rect(0,0,1080,1080);
  c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.closePath();c.clip('evenodd');
 }
}
function laptop(t){
 shadow(609,582,38,12,.28);
 polygon([564,577,603,556,636,574,596,597,564,580],'#998777');
 polygon([564,576,603,555,636,573,596,595],'#ded6cc');
 c.save();c.transform(.86,-.48,.82,.46,570,576);
 c.fillStyle='#514d47';for(let j=0;j<4;j++)for(let i=0;i<10;i++)c.fillRect(i*3.8,j*3.7,3,3);
 c.restore();
 let g=c.createLinearGradient(596,560,629,590);g.addColorStop(0,'#e9ded0');g.addColorStop(1,'#b39c86');
 polygon([595,595,600,563,641,541,637,574],'#938271');
 polygon([596,593,601,562,642,540,637,572],g);
 c.fillStyle='#fff7e2';c.beginPath();c.ellipse(619,568,1.9,2.8,.5,0,7);c.fill();
 glow(602,560,t)
}
function glow(x,y,t){
 c.save();c.globalAlpha=.36+.21*Math.sin(t*7);let g=c.createRadialGradient(x,y,0,x,y,24);g.addColorStop(0,'#b9faff');g.addColorStop(1,'rgba(185,250,255,0)');c.fillStyle=g;c.fillRect(x-24,y-24,48,48);c.restore()
}
// Remap the arm band continuously so sleeves stay connected during keystrokes.
 function keyboard(name){c.save();c.translate(name==='mei'?491:750,name==='mei'?634:691);c.scale(name==='mei'?1:-1,1);polygon([-41,-4,-9,-22,17,-7,-16,11],'#cdc3b6');c.transform(.83,-.46,.76,.43,-36,-4);c.fillStyle='#544c43';for(let j=0;j<4;j++)for(let i=0;i<10;i++)c.fillRect(i*3.7,j*4,3,3);c.restore()}
 function worker(name,x,y,h,t,flip,mask,settle=1){
 const im=art[name+'-sit'],w=h*im.width/im.height;
 const beat=Math.sin(t*14),bob=.85*Math.sin(t*5)+.35*beat;
 const hand={mei:.64,ritsu:.64,urara:.63}[name]??.64;
 const top=y-hand*h+bob,dir=flip?-1:1;
 shadow(x,y+14,39,13,.26);
 c.save();c.translate(x,top);c.scale(dir,1);
 c.drawImage(im,-w/2,0,w,h);c.restore();
 c.save();c.beginPath();c.rect(x-w/2-2,top,w+4,h+3);c.clip();if(mask)restore(mask);c.restore();
 if(name==='urara'){
 laptop(t);
 c.save();c.beginPath();c.rect(x-w/2,top,w,hand*h-2);c.clip();
 c.drawImage(im,x-w/2,top,w,h);c.restore()
 }
 if(name==='mei'||name==='ritsu')keyboard(name);
 if(!['mei','ritsu','urara'].includes(name)){
   c.save();c.translate(x,y);c.scale(dir,1);
   if(!mask && !['aya','minori','takumi','nagi','yui','amal'].includes(name)){
    polygon([-47,4,-47,55,-41,58,-41,8,64,8,64,38,70,34,70,0],'#a37c59');
    polygon([-50,2,32,-36,84,-8,3,30],'#dfbd97');
   }
   c.translate(8,3);c.scale(.83,.83);c.translate(-570,-578);laptop(t);c.restore();
 }
// Sleeve and hand cutouts above desk
 const shapes={
 mei:[[39,169,61,161,79,181,100,186,104,202,65,207,40,205],[112,171,128,163,140,184,139,204,110,205]],
 ritsu:[[32,157,55,151,92,171,94,196,47,205,30,192],[103,157,126,154,144,175,142,196,106,195]],
 urara:[[43,141,76,146,102,149,103,165,61,171,43,161],[109,145,136,142,141,161,126,168,106,163]]
 };
 (shapes[name]??shapes.mei).forEach((p,i)=>{
 c.save();c.translate(x,top);c.scale(dir*w/160,w/160);
 const dy=settle*(i?1:-1)*beat*2.7;
 c.transform(1,0,0,1+dy/40,0,-dy*3.7);
 c.translate(-80,0);polygon(p);c.drawImage(im,0,0,160,160*h/w);c.restore()
 })
}
function frame(t){
 c.drawImage(art['room-bg'],0,0,1080,1080);
 const poses=people.map(p=>pose(p,t));
 for(const p of poses.sort((a,b)=>a.y-b.y)){
  const {name,x,y,sit,step,flip,seat,phase}=p;
  const right=p.left||name==='ritsu';
  const mask=['ritsu','hazuki','fumi'].includes(name)?front:
    ['mei','urara'].includes(name)?middle:null;
  const clock=t+p.offset/20;
  if(sit<.5){
   const stride=Math.sin(step),hop=Math.abs(stride)*3;
   const h=standingHeight(name,y);
   const seatedTop=seat[1]-(name==='urara'?.63:.64)*166*scale(y);
   const top=mix(y+3-hop-h,seatedTop,sit);
   c.save();if(phase>0||!['yui','amal','nagi','rena'].includes(name))occlude(p);
   shadow(x,y,40-hop,12,.36);
   sprite(name+'-stand',x,top+h,h,flip,.031*stride,stride);
   c.restore();
   if(name==='urara')laptop(t);else if(name==='mei'||name==='ritsu')keyboard(name);
  }else{
   worker(name,seat[0],seat[1]+(1-sit)*(y+3-standingHeight(name,y)-seat[1]+(right||name==='mei'?.64:.63)*166*scale(y)),166*scale(y),clock,right,mask,sit)
  }
  if(name==='mei'){
   restore([501,644,509,611,555,585,549,622,502,648]);
   restore([448,638,455,632,470,632,476,640,474,658,456,661,448,651]);
   glow(505,610,clock)
  }else if(name==='ritsu'){
   restore([699,645,705,645,744,664,754,701,751,704,708,682]);glow(748,666,clock)
  }
 }

}
let visible=false,ready=false,last=0,time=0,request=0,paused=false;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
function schedule(){
 if(visible && ready && !request && !document.hidden)request=requestAnimationFrame(tick);
}
function tick(now){
 request=0;
 if(!visible||document.hidden||paused)return;
 if(now-last>=1000/30||reduce.matches){
  const dt=Math.min(.08,(now-last)/1000);
  last=now;
  if(!paused&&!reduce.matches)time+=dt;
  for(const p of people){
   const target=p.working?4:0;
   p.phase=reduce.matches?target:p.phase+Math.sign(target-p.phase)*Math.min(dt,Math.abs(target-p.phase));
  }
  frame(time);
 }
 if(!paused&&!reduce.matches)schedule();
}
window.updateVirtualOffice=rows=>{
 const active=[];
 for(const p of people){
  const row=rows.find(r=>r.hasRow!==false && (String(r.slug).toLowerCase()===p.name ||
    ({noah:'ノア',amal:'アマル'})[p.name]===r.name && r.name));
  p.working=row?.status==='working';
  p.phase??=0;
  if(p.working)active.push(row.name);
 }
 canvas.setAttribute('aria-label','仮想オフィス　作業中 '+(active.join('、')||'なし')+'。押すと一時停止・再開');
 schedule();
};
canvas.setAttribute('role','button');
canvas.tabIndex=0;
canvas.onclick=()=>{paused=!paused;canvas.setAttribute("aria-pressed",String(paused));if(!paused)schedule()};
canvas.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();canvas.click()}};
document.addEventListener('visibilitychange',schedule);
reduce.addEventListener('change',schedule);
const observer=new IntersectionObserver(([entry])=>{
 visible=entry.isIntersecting;
 if(!visible)return;
 if(!art['room-bg']){
  Promise.all(['room-bg',...people.flatMap(p=>[p.name+'-stand',p.name+'-sit'])].map(key=>{
   const im=art[key]=new Image();
   im.src='./assets/office/'+key+'.webp?v=5-1218';
   return im.decode();
  })).then(()=>{ready=true;canvas.hidden=false;canvas.style.display='block';observer.disconnect();observer.observe(canvas);schedule()})
    .catch(error=>console.error('仮想オフィスの読み込み失敗',error));
 }
 schedule();
});
observer.observe(panel);
})();

(function(){
'use strict';
/* ================= 工具 ================= */
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
const fmt=n=>Math.round(n).toLocaleString('en-US');
const pad2=n=>String(n).padStart(2,'0');
const rnd=(a,b)=>a+Math.random()*(b-a);
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const easeInOut=p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
const easeOut=p=>1-Math.pow(1-p,3);
const REDUCED=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function hex2rgb(h){h=h.replace('#','');return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];}
function mixHex(a,b,t){const A=hex2rgb(a),B=hex2rgb(b);return 'rgb('+A.map((v,i)=>Math.round(lerp(v,B[i],t))).join(',')+')';}
function keyColor(keys,h){for(let i=0;i<keys.length-1;i++){const [h0,c0]=keys[i],[h1,c1]=keys[i+1];if(h>=h0&&h<=h1)return mixHex(c0,c1,(h-h0)/(h1-h0));}return keys[keys.length-1][1];}

/* ================= 数据 ================= */
const PUB=[534,353,340,296,169,150,161,222,238,311,325,128,0,0,0,0,0,0,0,0,0,0,0,114];
const HL_BINS=[[0,2,9],[2,4,29],[4,6,50],[6,8,101],[8,12,225],[12,16,133],[16,24,132],[24,36,81],[36,48,34],[48,72,77],[72,96,31],[96,168,27]];
const T02={8:{view:28.0,danmaku:22.5,like:30.6,favorite:22.2},24:{view:73.6,danmaku:75.0,like:64.3,favorite:52.4},48:{view:83.9,danmaku:85.9,like:77.8,favorite:67.0},96:{view:93.7,danmaku:96.5,like:90.0,favorite:85.1}};
const TIERS=[{k:'前 10%',sub:'90–100 分位',v:93.0,c:'#F27144'},{k:'75–90',sub:'分位',v:4.6,c:'#7EB6D5'},{k:'50–75',sub:'分位',v:2.2,c:'#BDE2ED'},{k:'后 50%',sub:'0–50 分位',v:0.1,c:'#DCE9EF'}];

/* 九站：时钟 = 12 月 6 日 08:00 + 已过小时数（abs = 8 + t） */
const STAGES=[
 {t:0,abs:8,clock:'08:00',date:'12 月 6 日',phaseW:'上午',
  kicker:'第 0 小时 · 上线',short:'上线',panelTitle:'新视频上线',
  title:'23 点到上午 11 点，都有人在发布',
  copy:'12 月 6 日早上 8 点，这条视频上线。0 小时，是所有计时的起点。',
  note:'同一批 3,341 条视频的发布时间（小时）；0–2 点最多，共 1,227 条。',
  chart:'pub',next:'+1 小时',
  c:{view:1,dm:0,like:4,reply:2,coin:0,fav:0,share:0},
  quotes:[], dmTotal:0},
 {t:1,abs:9,clock:'09:00',date:'12 月 6 日',phaseW:'上午',
  kicker:'第 1 小时 · 还没被看见',short:'还没被看见',panelTitle:'每 100 条里，65 条还是零播放',
  title:'每 100 条里，65 条还是零播放',
  copy:'上线 1 小时，64.8% 的视频播放仍是 0；中位视频只走完 7 天播放量的 2.1%。',
  note:'3,341 条视频第 1 小时的零播放占比与中位累计（每格 = 1%）。',
  chart:'waffle',next:'+3 小时',
  c:{view:2672,dm:2,like:189,reply:55,coin:27,fav:18,share:5},
  quotes:[{t:'纸片做的？！也太真了',hot:true,at:'00:03'},{t:'前排围观'}], dmTotal:2},
 {t:4,abs:12,clock:'12:00',date:'12 月 6 日',phaseW:'中午',
  kicker:'第 4 小时 · 开始分层',short:'开始分层',panelTitle:'中位走到 9.3%，四分之一已过 21.7%',
  title:'中位走到 9.3%，四分之一已过 21.7%',
  copy:'第 4 小时，中位累计 9.3%，四分位区间 2.3% 到 21.7%。播放开始分层。',
  note:'播放累计占比的第 25、50、75 百分位，n = 942。',
  chart:'range',next:'+4 小时',
  c:{view:4414,dm:3,like:281,reply:64,coin:29,fav:31,share:9},
  quotes:[{t:'这转场丝滑',hot:true,at:'00:06'},{t:'好可爱'}], dmTotal:3},
 {t:8,abs:16,clock:'16:00',date:'12 月 6 日',phaseW:'下午',
  kicker:'第 8 小时 · 分水岭',short:'分水岭',panelTitle:'2.2% 的视频越过 1,000 次播放',
  title:'2.2% 的视频越过 1,000 次播放',
  copy:'第 8 小时，2.2% 的视频越过 1,000 次播放；中位累计 28.0%，点赞已经走到 30.6%。',
  note:'中位视频各指标累计走到 7 天总量的比例（%）；播放 n = 942，点赞 n = 433。',
  chart:'bars',next:'+5 小时',
  c:{view:12471,dm:9,like:646,reply:121,coin:64,fav:112,share:16},
  quotes:[{t:'Quanta 图标动了！',hot:true,at:'00:08'},{t:'BGM 是什么'}], dmTotal:9},
 {t:13,abs:21,clock:'21:00',date:'12 月 6 日',phaseW:'晚上',
  kicker:'第 13 小时 · 半衰期',short:'半衰期',panelTitle:'一半视频，13 小时内走完一半播放',
  title:'一半视频，13 小时内走完一半播放',
  copy:'929 条完整曲线里，中位半衰期 13.0 小时，四分位在 9.0 到 26.8 小时。',
  note:'929 条完整曲线的半衰期分布（小时）；橙色虚线为中位数 13.0 小时。',
  chart:'half',next:'+11 小时',
  c:{view:16990,dm:17,like:871,reply:154,coin:83,fav:154,share:22},
  quotes:[{t:'七个房间，一个窗口',hot:true,at:'00:16'},{t:'再看亿遍'}], dmTotal:17},
 {t:24,abs:32,clock:'08:00',date:'12 月 7 日',phaseW:'上午',
  kicker:'第 24 小时 · 七成热度',short:'七成热度',panelTitle:'一天过去，热度已经走完七成',
  title:'一天过去，热度已经走完七成',
  copy:'第 24 小时，中位累计播放 73.6%，弹幕 75.0%，点赞 64.3%，收藏 52.4%。',
  note:'中位视频各指标累计占比（%）；虚线为第 8 小时的高度。',
  chart:'bars',next:'+24 小时',
  c:{view:23855,dm:30,like:1181,reply:214,coin:111,fav:216,share:29},
  quotes:[{t:'最后那句太戳了',hot:true,at:'00:19'},{t:'已三连'}], dmTotal:30},
 {t:48,abs:56,clock:'08:00',date:'12 月 8 日',phaseW:'上午',
  kicker:'第 48 小时 · 弹幕先到顶',short:'弹幕先到顶',panelTitle:'弹幕跑到最前面，播放开始慢下来',
  title:'弹幕跑到最前面，播放开始慢下来',
  copy:'24 到 48 小时，中位累计播放只多 10.3 个百分点；弹幕累计 85.9%，超过播放的 83.9%。',
  note:'中位视频各指标累计占比（%）；虚线为第 24 小时的高度。',
  chart:'bars',hi:'danmaku',next:'+48 小时',
  c:{view:30695,dm:37,like:1452,reply:260,coin:133,fav:279,share:40},
  quotes:[{t:'纸艺天花板'},{t:'求出教程'}], dmTotal:37},
 {t:96,abs:104,clock:'08:00',date:'12 月 10 日',phaseW:'上午',
  kicker:'第 96 小时 · 贴着终点',short:'贴着终点',panelTitle:'离终点只剩 6.3 个百分点',
  title:'离终点只剩 6.3 个百分点',
  copy:'第 96 小时，中位累计播放 93.7%，弹幕 96.5%；从第 4 天到第 7 天，曲线几乎贴着终点走。',
  note:'中位视频各指标累计占比（%）；虚线为第 48 小时的高度。',
  chart:'bars',next:'+72 小时',
  c:{view:35926,dm:40,like:1616,reply:291,coin:144,fav:315,share:44},
  quotes:[{t:'每遍都能发现新细节'},{t:'后排围观'}], dmTotal:40},
 {t:168,abs:176,clock:'08:00',date:'12 月 13 日',phaseW:'上午',
  kicker:'第 168 小时 · 一周之后',short:'一周之后',panelTitle:'前 10% 的视频，拿走 93.0% 的播放',
  title:'前 10% 的视频，拿走 93.0% 的播放',
  copy:'一周之后，19.7% 的视频仍零播放，94.4% 仍是零弹幕；热度集中在少数视频身上。',
  note:'按 7 项互动指标的 PCA 第一主成分分四档，n = 3,341；前 10% 指 90–100 分位。',
  chart:'tier',next:'继续看人群',
  c:{view:41813,dm:40,like:1786,reply:313,coin:156,fav:344,share:51},
  quotes:[{t:'一周了还有人来'},{t:'好作品耐看'}], dmTotal:40},
 /* —— 一周之后的三个视角：同一批人怎样把热度撑起来 —— */
 {t:168,abs:177,clock:'09:00',date:'12 月 13 日',phaseW:'上午',
  kicker:'第 168 小时 · 同一批人',short:'同一批人',panelTitle:'714 条视频，97.2% 连成同一张网',
  title:'714 条视频，97.2% 连成同一张网',
  copy:'714 条弹幕完整的头部视频里，9,360 位常客跨过至少两条视频；把共享常客的视频连起来，694 条落在同一个连通分量里。',
  note:'外环 714 条头部视频（按受众重合度聚类排序），内圈 9,360 位跨 ≥2 条视频的常客，越靠圆心跨过的视频越多；连线 22,967 条，橙色为跨过最多的 3 位：145、131、112 条。数据：t26。',
  chart:'netHub',next:'看长尾',
  c:{view:41813,dm:40,like:1786,reply:313,coin:156,fav:344,share:51},
  quotes:[{t:'一周了还有人来'},{t:'好作品耐看'}], dmTotal:40},
 {t:168,abs:178,clock:'10:00',date:'12 月 13 日',phaseW:'上午',
  kicker:'第 168 小时 · 长尾的孤岛',short:'长尾的孤岛',panelTitle:'长尾里，43.5% 的视频完全孤立',
  title:'长尾里，43.5% 的视频完全孤立',
  copy:'3,940 条长尾视频里，只有 3,809 位发送者跨过至少两条视频；共享发送者的视频连起来，1,683 条连成一大片，544 条散成 143 座小岛，1,713 条一条边都没有。',
  note:'3,940 条弹幕完整的长尾视频；连线为发送者与视频的二部边（10,039 条），只画跨 ≥2 条视频的 3,809 位发送者。数据：t28。',
  chart:'netIslands',next:'看谁在说话',
  c:{view:41813,dm:40,like:1786,reply:313,coin:156,fav:344,share:51},
  quotes:[{t:'一周了还有人来'},{t:'好作品耐看'}], dmTotal:40},
 {t:168,abs:179,clock:'11:00',date:'12 月 13 日',phaseW:'上午',
  kicker:'第 168 小时 · 谁在说话',short:'谁在说话',panelTitle:'只数连线，看不到在少数视频里高频发言的人',
  title:'只数连线，看不到在少数视频里高频发言的人',
  copy:'把边权换成弹幕条数重算 PageRank，加权前 15 名里换了 5 张面孔：4 号常客只跨 5 条视频，却发了 98 条弹幕，无权第 108，加权第 4。',
  note:'头部常客二部网（714 条视频、9,360 位常客、22,967 条边），α = 0.85；左为无权 PageRank 名次（对数），右为加权名次。橙色 5 位跨过的视频不超过 8 条。数据：t29。',
  chart:'netFlow',next:'',
  c:{view:41813,dm:40,like:1786,reply:313,coin:156,fav:344,share:51},
  quotes:[{t:'一周了还有人来'},{t:'好作品耐看'}], dmTotal:40},
];
const AMBIENT=['来了来了','前排围观','纸片做的？！','这转场丝滑','Quanta！','BGM 好听','好可爱','再看亿遍','图标动了！','纸艺天花板','求出教程','这配色绝了','手绘感好棒','三连了三连了'];
const COMMENTS=[
 {name:'阿满',av:'满',cls:'a1',text:'纸片做的？！这转场也太顺了吧。',from:0,likes:12},
 {name:'小周同学',av:'周',cls:'a2',text:'Quanta 那个图标一动起来好可爱。',from:1,likes:8},
 {name:'一只猫',av:'猫',cls:'a3',text:'求 BGM！已经循环十遍了。',from:2,likes:5},
 {name:'折纸社老李',av:'李',cls:'a4',text:'“七个房间，一个窗口”，这句我记住了。',from:4,likes:9},
 {name:'路过的风',av:'风',cls:'a3',text:'看到最后那句 What will you build? 愣了一下。',from:5,likes:6},
 {name:'长尾观察员',av:'尾',cls:'a1',text:'每次重播都能发现新细节，纸艺太耐看了。',from:7,likes:3},
];
const SUBS=['二十秒，纸片搭出一个夜晚','她在纸上写下：Quanta，你能做什么？','纸飞机飞进 Quanta 手里','七个房间，一个窗口','What will you build?'];

/* ================= 状态 ================= */
const S={stage:0,screen:'lock',musicOn:true,audioUnlocked:false,filmHeard:false,filmSound:false,
  playing:true,vt:0,dmOn:true,dmColor:'w',
  liked:false,coined:false,faved:false,shared:0,userDms:0,catches:0,userComments:[],
  cmtLiked:{},cmtReplies:{},replyOpen:null,
  busy:false,subIdx:0,subLockUntil:0,dmTimer:null,chirpAt:0,
  wp:0,editing:false,scrubbing:false,fast:false,duck:false,lampOff:false,scene:null};
const FILM_DUR=20; // 纸艺短片 20 秒
let lastStart=-99;
function freshStart(){ let s=Math.random()*FILM_DUR; if(Math.abs(s-lastStart)<3.5) s=(s+7.5)%FILM_DUR; lastStart=s; return s; }
function setPlaying(on){ S.playing=!!on; $('#video').classList.toggle('paused',!S.playing); }
// 第一次进视频页：自动播放，短片用灵感自带原声；之后再进来：静音，停在进度条的随机位置，等点击再播
function enterFilm(){
  const first=!S.filmHeard;
  if(first){ S.filmHeard=true; S.filmSound=true; } else { S.filmSound=false; }
  setPlaying(first);
  S.vt=freshStart(); lastDrawn=-1;
}

/* ================= 天空模型 ================= */
const SKY_KEYS=[[0,'#1B2740'],[4.7,'#1B2740'],[5.5,'#6E678F'],[6.2,'#F2B48F'],[7.2,'#BFE3F1'],[9,'#CFEBF5'],[15.6,'#CFEBF5'],[17.1,'#F7C08F'],[18.1,'#E0785E'],[19.1,'#3A4468'],[20.2,'#1B2740'],[24,'#1B2740']];
function skyAt(h){
  const day=smooth(5.3,7.2,h)*(1-smooth(16.6,19.1,h));
  const sky=keyColor(SKY_KEYS,h);
  const hills=mixHex('#22314A','#C9E2EA',day);
  const sunT=clamp((h-5.5)/(18.6-5.5),0,1);
  const sun={x:56+286*sunT, y:268-Math.sin(sunT*Math.PI)*196, vis:smooth(5.5,6.3,h)*(1-smooth(18.0,18.9,h))};
  const mn=(h>=18? h-18 : h+6)/12;
  const moon={x:74+252*clamp(mn,0,1), y:262-Math.sin(clamp(mn,0,1)*Math.PI)*172, vis:clamp(smooth(18.3,19.3,h)+(1-smooth(5.0,6.0,h)),0,1)};
  const stars=1-smooth(4.8,6.2,h)+smooth(18.2,19.6,h);
  const birds=smooth(5.6,6.4,h)*(1-smooth(10.2,11.4,h));
  const many=smooth(6.4,7.2,h)*(1-smooth(9.3,10.0,h));
  const lamp=(h>=18.2? smooth(18.2,19.3,h):(h<6.2? 1-smooth(5.2,6.4,h):0));
  return {day,night:1-day,sky,hills,sun,moon,stars:clamp(stars,0,1),birds,many,lamp};
}
function phaseWord(h){
  if(h<5)return '深夜'; if(h<7)return '天快亮了'; if(h<11)return '上午'; if(h<13)return '中午';
  if(h<17)return '下午'; if(h<19)return '傍晚'; if(h<22)return '晚上'; return '夜里';
}
function hhmm(abs){const h=((abs%24)+24)%24;const hh=Math.floor(h),mm=Math.floor((h-hh)*60);return pad2(hh)+':'+pad2(mm);}
function dateLabel(abs){const d=Math.floor(abs/24);return '12 月 '+(6+d)+' 日';}

/* ================= 背景（锁屏 / 桌面，纯白纸底） ================= */
function starField(w,h,n,maxY,seed){let s=seed;const r=()=>{s=(s*9301+49297)%233280;return s/233280;};let out='';for(let i=0;i<n;i++){const x=(8+r()*(w-16)).toFixed(1),y=(14+r()*maxY).toFixed(1),k=r();out+= k>.86? `<path class="sc-star" d="M${x-4} ${y} h8 M${x} ${y-4} v8" stroke="#FFF4D2" stroke-width="1.6" stroke-linecap="round"/>` : `<circle class="sc-star" cx="${x}" cy="${y}" r="${(0.9+r()*1.2).toFixed(1)}" fill="#FFF4D2"/>`;}return out;}
function cloudPath(x,y,s){return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 18 C-2 6 8 0 18 4 C22-8 42-10 48 2 C60-2 72 6 68 18 Z" fill="#FFFFFF" opacity=".9" filter="url(#rough)"/></g>`;}

function scenerySvg(prefix,opts){
  const stars=starField(390,300,opts.stars||26,250,opts.seed||7);
  return `
  <rect id="${prefix}Sky" x="0" y="0" width="390" height="844" fill="#FFFFFF"/>
  <g id="${prefix}Stars">${stars}</g>
  <g id="${prefix}Moon" opacity="0">
    <circle r="34" fill="#FFF1CC" stroke="#1B2634" stroke-width="2" filter="url(#rough)"/>
    <circle cx="-10" cy="-6" r="6" fill="none" stroke="#E8D6A6" stroke-width="1.8"/>
    <circle cx="9" cy="8" r="4" fill="none" stroke="#E8D6A6" stroke-width="1.8"/>
  </g>
  <g id="${prefix}Sun" opacity="0">
    <g class="spin"><g stroke="#FCB567" stroke-width="3.2" stroke-linecap="round">
      <path d="M0 -46 V-60"/><path d="M0 46 V60"/><path d="M-46 0 H-60"/><path d="M46 0 H60"/>
      <path d="M-32 -32 L-42 -42"/><path d="M32 32 L42 42"/><path d="M32 -32 L42 -42"/><path d="M-32 32 L-42 42"/>
    </g></g>
    <circle r="36" fill="#FEEAA1" stroke="#1B2634" stroke-width="2.2" filter="url(#rough)"/>
  </g>
  <g id="${prefix}Clouds">
    <g class="sc-cloud">${cloudPath(34,120,1.05)}</g>
    <g class="sc-cloud c2">${cloudPath(246,176,.85)}</g>
    <g class="sc-cloud c3">${cloudPath(120,64,.62)}</g>
  </g>
  <path id="${prefix}Hill1" d="M-10 844 L-10 700 C 60 640 150 664 220 700 C 290 734 350 706 400 690 L400 844 Z" fill="#F4F3EE" filter="url(#rough)"/>
  <path id="${prefix}Hill2" d="M-10 844 L-10 770 C 90 724 190 760 270 780 C 330 794 380 780 400 774 L400 844 Z" fill="#ECEAE2" filter="url(#rough)"/>
  ${opts.extra||''}`;
}
/* 锁屏 / 桌面永远用白纸模式；wp=0 纸云，wp=1 远山（淡蓝） */
function paintScenery(prefix,h,mode,wp){
  const k=skyAt(h);
  const sky=$('#'+prefix+'Sky'), st=$('#'+prefix+'Stars'), mo=$('#'+prefix+'Moon'), su=$('#'+prefix+'Sun'), cl=$('#'+prefix+'Clouds');
  sky.setAttribute('fill','#FFFFFF'); st.style.opacity='0'; mo.style.opacity='0'; su.style.opacity='0';
  if(wp===1){
    cl.style.opacity='0';
    $('#'+prefix+'Hill1').setAttribute('fill','#EAF1F5');
    $('#'+prefix+'Hill2').setAttribute('fill','#DCE8F0');
  } else {
    cl.style.opacity='1'; cl.querySelectorAll('path').forEach(p=>p.setAttribute('fill','#F2F0EA'));
    $('#'+prefix+'Hill1').setAttribute('fill','#F5F4EF');
    $('#'+prefix+'Hill2').setAttribute('fill','#EDEBE4');
  }
  return k;
}

/* ================= 窗边桌前场景 SVG ================= */
function sceneSvg(){
  const stars=starField(300,240,20,190,23);
  return `
  <defs>
    <clipPath id="scWin"><path d="M56 104 Q56 92 68 92 L322 92 Q334 92 334 104 L334 386 Q334 398 322 398 L68 398 Q56 398 56 386 Z"/></clipPath>
  </defs>
  <rect x="0" y="0" width="390" height="844" fill="#F7F4EC"/>
  <g opacity=".5" stroke="#E7E1D4" stroke-width="1.4" stroke-linecap="round">
    <path d="M20 60 H70"/><path d="M30 520 H120"/><path d="M300 452 H360"/><path d="M40 720 H90"/>
  </g>
  <!-- 窗外 -->
  <g clip-path="url(#scWin)">
    <rect id="scSky" x="56" y="92" width="278" height="306" fill="#1B2740"/>
    <g id="scStars">${stars}</g>
    <g id="scMoon" opacity="0"><circle r="26" fill="#FFF1CC" stroke="#1B2634" stroke-width="2" filter="url(#rough)"/><circle cx="-8" cy="-5" r="4.6" fill="none" stroke="#E8D6A6" stroke-width="1.6"/><circle cx="7" cy="6" r="3" fill="none" stroke="#E8D6A6" stroke-width="1.6"/></g>
    <g id="scSun" opacity="0"><circle r="27" fill="#FEEAA1" stroke="#1B2634" stroke-width="2" filter="url(#rough)"/></g>
    <g id="scClouds">
      <g class="sc-cloud">${cloudPath(70,150,.9)}</g>
      <g class="sc-cloud c2">${cloudPath(210,128,.7)}</g>
      <g class="sc-cloud c3">${cloudPath(150,214,.55)}</g>
    </g>
    <g id="scBirds" class="sc-birds">
      ${[0,1,2,3,4,5].map(i=>{const x=70+i*34+(i%3)*22,y=150+((i*37)%70);return `<g transform="translate(${x} ${y})"><g class="flap"><path d="M-11 4 Q-5 -6 0 0 Q5 -6 11 4" fill="none" stroke="#1B2634" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;}).join('')}
    </g>
    <path id="scHills" d="M56 398 L56 352 C 110 326 170 344 220 352 C 270 360 310 342 334 336 L334 398 Z" fill="#22314A" filter="url(#rough)"/>
  </g>
  <!-- 窗框 -->
  <g fill="none" stroke="#1B2634" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round" filter="url(#rough)">
    <rect x="56" y="92" width="278" height="306" rx="12"/>
    <path d="M195 94 V396"/><path d="M58 243 H332"/>
  </g>
  <path d="M42 398 H348 L356 414 H34 Z" fill="#F1ECE0" stroke="#1B2634" stroke-width="2.2" stroke-linejoin="round" filter="url(#rough)"/>
  <!-- 窗台小盆栽 -->
  <g transform="translate(296 352)" filter="url(#rough)">
    <path d="M-12 0 H12 L9 26 H-9 Z" fill="#F27144" stroke="#1B2634" stroke-width="2.2"/>
    <path d="M0 0 C-4 -18 -18 -22 -22 -14 C-16 -6 -6 -4 0 0 Z" fill="#9CC9A8" stroke="#1B2634" stroke-width="2"/>
    <path d="M0 0 C4 -22 18 -26 22 -16 C16 -8 6 -4 0 0 Z" fill="#7FB48F" stroke="#1B2634" stroke-width="2"/>
    <path d="M0 0 V-28" stroke="#1B2634" stroke-width="2" stroke-linecap="round"/>
  </g>
  <!-- 墙上的日历 -->
  <g transform="translate(292 128) rotate(3)">
    <rect x="0" y="0" width="66" height="76" rx="6" fill="#FFFFFF" stroke="#1B2634" stroke-width="2.2" filter="url(#rough)"/>
    <rect x="0" y="0" width="66" height="22" rx="6" fill="#E05252" stroke="#1B2634" stroke-width="2.2"/>
    <text id="scCal" x="33" y="16" text-anchor="middle" font-size="15" font-weight="700" fill="#FFFFFF" style="font-family:Caveat,cursive">6 日</text>
    <g stroke="#B9B4AA" stroke-width="1.5"><path d="M10 38 H56"/><path d="M10 50 H56"/><path d="M10 62 H56"/></g>
    <path d="M12 40 L22 52" stroke="#E05252" stroke-width="2.2" stroke-linecap="round"/>
  </g>
  <!-- 书桌 -->
  <path d="M0 598 H390 V844 H0 Z" fill="#F1EADD"/>
  <path d="M0 598 H390" stroke="#1B2634" stroke-width="3" stroke-linecap="round" filter="url(#rough)"/>
  <g stroke="#DDD2BC" stroke-width="1.5" stroke-linecap="round" opacity=".85">
    <path d="M24 660 C 60 652 90 668 130 660"/><path d="M250 706 C 280 698 320 712 360 704"/><path d="M40 760 C 70 754 96 766 124 760"/>
  </g>
  <!-- 台灯与光 -->
  <g id="scLamp" filter="url(#rough)">
    <path id="scBeam" d="M300 494 L214 640 L350 656 Z" fill="#FEEAA1" opacity="0"/>
    <ellipse cx="318" cy="642" rx="30" ry="8" fill="#1B2634" opacity=".9"/>
    <path d="M318 640 V560 Q318 520 296 506" fill="none" stroke="#1B2634" stroke-width="4.4" stroke-linecap="round"/>
    <circle cx="318" cy="560" r="7" fill="#FCB567" stroke="#1B2634" stroke-width="2.2"/>
    <path d="M270 474 H324 L314 514 H280 Z" fill="#FEEAA1" stroke="#1B2634" stroke-width="2.6" stroke-linejoin="round"/>
  </g>
  <path class="sc-lamp-hit" d="M250 456 H350 V530 H358 V668 H274 V530 H250 Z" fill="transparent" pointer-events="all"/>
  <!-- 杯子 -->
  <g transform="translate(258 572)">
    <g class="sc-steam" opacity=".7"><path d="M8 2 C 2 -8 14 -12 8 -22" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></g>
    <g class="sc-steam" style="animation-delay:-1.6s" opacity=".7"><path d="M22 4 C 16 -6 28 -10 22 -20" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></g>
    <path d="M0 8 H34 L30 50 H4 Z" fill="#FFFFFF" stroke="#1B2634" stroke-width="2.4" stroke-linejoin="round" filter="url(#rough)"/>
    <path d="M34 18 Q50 18 48 30 Q46 40 33 38" fill="none" stroke="#1B2634" stroke-width="2.4"/>
    <path d="M8 22 H26" stroke="#7EB6D5" stroke-width="3" stroke-linecap="round"/>
  </g>
  <!-- 桌面的手机 -->
  <g id="scPhone" transform="rotate(-7 196 706)">
    <ellipse cx="196" cy="782" rx="62" ry="9" fill="#1B2634" opacity=".14"/>
    <rect x="154" y="640" width="84" height="152" rx="16" fill="#1B2634" stroke="#1B2634" stroke-width="2.4" filter="url(#rough)"/>
    <rect id="scPhoneScr" x="161" y="649" width="70" height="134" rx="10" fill="#FFFFFF"/>
    <text id="scPhoneTime" x="196" y="694" text-anchor="middle" font-size="25" font-weight="700" fill="#1B2634" style="font-family:Caveat,cursive">08:00</text>
    <circle id="scPhoneDot" cx="196" cy="716" r="7" fill="#FB7299" stroke="#FFFFFF" stroke-width="1.6"/>
    <circle class="sc-pulse" cx="196" cy="716" r="12" fill="none" stroke="#FB7299" stroke-width="2"/>
    <text x="196" y="752" text-anchor="middle" font-size="11" fill="#1B2634" opacity=".75" style="font-family:Caveat,cursive">哔哩哔哩</text>
  </g>
  <!-- 笔记本与笔 -->
  <g transform="translate(60 690) rotate(-4)" filter="url(#rough)">
    <rect x="0" y="0" width="66" height="84" rx="4" fill="#FFFFFF" stroke="#1B2634" stroke-width="2.2"/>
    <g stroke="#B9B4AA" stroke-width="1.5"><path d="M10 22 H56"/><path d="M10 36 H56"/><path d="M10 50 H44"/></g>
    <path d="M10 66 Q24 58 36 66 T58 64" fill="none" stroke="#497AB7" stroke-width="2.2" stroke-linecap="round"/>
  </g>
  <path d="M140 742 L178 728" stroke="#1B2634" stroke-width="3.6" stroke-linecap="round"/>
  <path d="M178 728 L186 724" stroke="#E05252" stroke-width="3.6" stroke-linecap="round"/>
  `;
}
function paintSceneAbs(abs){
  const h=((abs%24)+24)%24, k=skyAt(h);
  $('#scSky').setAttribute('fill',k.sky);
  $('#scStars').style.opacity=k.stars.toFixed(2);
  $('#scMoon').style.opacity=k.moon.vis.toFixed(2);
  $('#scMoon').setAttribute('transform',`translate(${(84+k.moon.x*0.82).toFixed(1)} ${(160+k.moon.y*0.72).toFixed(1)})`);
  $('#scSun').style.opacity=k.sun.vis.toFixed(2);
  $('#scSun').setAttribute('transform',`translate(${(84+k.sun.x*0.82).toFixed(1)} ${(160+k.sun.y*0.72).toFixed(1)})`);
  $('#scClouds').style.opacity=(0.3+0.7*k.day).toFixed(2);
  $('#scHills').setAttribute('fill',k.hills);
  const birds=$('#scBirds');
  birds.style.opacity=k.birds.toFixed(2);
  Array.from(birds.children).forEach((b,i)=>{ b.style.opacity=(i<4? 1 : k.many).toFixed(2); });
  const lamp=S.lampOff? 0 : k.lamp;
  $('#scBeam').setAttribute('opacity',(lamp*0.62).toFixed(2));
  const night=1-k.day;
  const scr=$('#scPhoneScr'); scr.setAttribute('fill',mixHex('#FFFFFF','#1B2740',night));
  const tm=$('#scPhoneTime'); tm.setAttribute('fill',mixHex('#1B2634','#F6F3EA',night)); tm.textContent=hhmm(abs);
  const cal=$('#scCal'); if(cal) cal.textContent=(Math.floor(abs/24)+6)+' 日';
}

/* ================= 20 秒纸艺短片：竖屏取景 ================= */
const FILM_VIEW = /*__FILM_VIEW__*/null;
let filmOK=false, filmSrc=null, filmCtx=null, lastDrawn=-1, filmColorKey=-1, filmColor='#F4F1EA', vTimeTxt='';
function filmViewAt(t){
  const keys=(FILM_VIEW&&FILM_VIEW.keys&&FILM_VIEW.keys.length)?FILM_VIEW.keys:[[0,960,1080],[FILM_DUR,960,1080]];
  if(t<=keys[0][0]) return {cx:keys[0][1], ch:keys[0][2]};
  for(let i=0;i<keys.length-1;i++){
    const a=keys[i], b=keys[i+1];
    if(t>=a[0]&&t<=b[0]){ const p=(t-a[0])/Math.max(1e-6,b[0]-a[0]); return {cx:lerp(a[1],b[1],p), ch:lerp(a[2],b[2],p)}; }
  }
  const l=keys[keys.length-1]; return {cx:l[1], ch:l[2]};
}
function bandWeightAt(t){
  if(!FILM_VIEW||!FILM_VIEW.bands||!FILM_VIEW.bands.length) return 0;
  const blend=(FILM_VIEW.bandBlend==null?0.3:FILM_VIEW.bandBlend)||0.0001;
  let w=0;
  for(const bd of FILM_VIEW.bands){
    const a=bd[0], b=bd[1];
    if(t>=a&&t<=b) return 1;
    const d=Math.min(Math.abs(t-a),Math.abs(t-b));
    if(d<blend) w=Math.max(w,1-d/blend);
  }
  return w;
}
function fitFilmCanvas(){
  const c=$('#vFilm'); if(!c) return;
  const r=c.getBoundingClientRect(); if(r.width<2||r.height<2) return;
  const dpr=Math.min(2,window.devicePixelRatio||1);
  const w=Math.max(2,Math.round(r.width*dpr)), h=Math.max(2,Math.round(r.height*dpr));
  if(c.width!==w||c.height!==h){ c.width=w; c.height=h; }
  filmCtx=c.getContext('2d');
}
function drawFilm(t){
  if(!filmOK||!filmCtx||!filmSrc) return;
  try{ window.__film.render(t); }catch(e){ return; }
  const cv=filmCtx.canvas, W=cv.width, H=cv.height;
  const v=filmViewAt(t), w=bandWeightAt(t);
  const aspect=W/H;
  // cover：从 1920×1080 里取竖直窗口
  let ch=clamp(v.ch,480,1080), cw=ch*aspect;
  if(cw>1920){ cw=1920; ch=cw/aspect; }
  const sx=clamp(v.cx-cw/2,0,1920-cw), sy=clamp(540-ch/2,0,1080-ch);
  let srx=sx, sry=sy, srw=cw, srh=ch, ddx=0, ddy=0, ddw=W, ddh=H;
  if(w>0){
    // band：整帧 16:9 缩放后居中，上下条带用画面左上角纸色延展
    const sc=Math.min(W/1920,H/1080), bw=1920*sc, bh=1080*sc, bx=(W-bw)/2, by=(H-bh)/2;
    srx=lerp(sx,0,w); sry=lerp(sy,0,w); srw=lerp(cw,1920,w); srh=lerp(ch,1080,w);
    ddx=lerp(0,bx,w); ddy=lerp(0,by,w); ddw=lerp(W,bw,w); ddh=lerp(H,bh,w);
    const key=Math.floor(t*8);
    if(key!==filmColorKey){
      filmColorKey=key;
      try{ const px=filmSrc.getContext('2d').getImageData(6,6,1,1).data; filmColor='rgb('+px[0]+','+px[1]+','+px[2]+')'; }catch(e){ filmColor='#F4F1EA'; }
    }
    filmCtx.fillStyle=filmColor; filmCtx.fillRect(0,0,W,H);
  }
  filmCtx.imageSmoothingEnabled=true; filmCtx.imageSmoothingQuality='high';
  filmCtx.drawImage(filmSrc,srx,sry,srw,srh,ddx,ddy,ddw,ddh);
}

/* ================= 图表 ================= */
function cuSpan(target,dec,from){return `<tspan class="cu" data-to="${target}" data-dec="${dec}" data-from="${from==null?0:from}">${dec? (from||0).toFixed(dec): fmt(from||0)}</tspan>`;}
function chartPub(){
  const W=340,H=200,x0=10,base=166,maxH=118,max=534;
  let b='';PUB.forEach((v,i)=>{const h=v/max*maxH;const fill=(i<=2)?'#FCB567':(i===23?'#497AB7':'#7EB6D5');
    b+=`<rect class="c-bar" data-tip="${i} 点 · ${fmt(v)} 条" style="transition-delay:${i*22}ms" x="${(x0+i*13.5+2.2).toFixed(1)}" y="${(base-h).toFixed(1)}" width="9" height="${Math.max(h,0.5).toFixed(1)}" rx="2" fill="${fill}"/>`;});
  let lab='';[0,6,12,18,23].forEach(i=>{const last=i===23;lab+=`<text class="chart-txt" x="${(last? x0+24*13.5-3 : x0+i*13.5+6.7).toFixed(1)}" y="${base+18}" font-size="14" text-anchor="${last?'end':'middle'}" fill="#6E6A62">${i} 点</text>`;});
  return `<svg viewBox="0 0 ${W} ${H}">
    <line class="c-axis" pathLength="1" x1="${x0}" y1="${base}" x2="${W-8}" y2="${base}" stroke="#1B2634" stroke-width="1.5"/>
    ${b}${lab}
    <text class="chart-txt" x="${x0+2}" y="22" font-size="16" fill="#E05252" font-weight="700">深夜 0–2 点：1,227 条</text>
    <line x1="${x0+2}" y1="28" x2="${x0+2}" y2="${base-112}" stroke="#E05252" stroke-width="1.4" stroke-dasharray="3 4" opacity=".7"/>
  </svg>`;
}
function chartWaffle(){
  const W=340,H=252,x0=8,y0=8,cell=15,gap=5,fillN=Math.round(64.8);
  let dots='';
  for(let i=0;i<100;i++){const r=Math.floor(i/10),c=i%10,x=x0+c*(cell+gap)+cell/2+1,y=y0+r*(cell+gap)+cell/2+1;
    const on=i<fillN;
    dots+=`<circle class="c-pop" style="transition-delay:${Math.round(Math.hypot(i%10-4.5,Math.floor(i/10)-4.5)*46)}ms" cx="${x}" cy="${y}" r="5.6" fill="${on?'#497AB7':'none'}" stroke="${on?'#1B2634':'#B9B4AA'}" stroke-width="${on?1.1:1.5}"/>`;}
  return `<svg viewBox="0 0 ${W} ${H}">
    ${dots}
    <rect x="212" y="14" width="124" height="96" fill="transparent" data-tip="第 1 小时零播放：64.8%（n = 3,341）"/>
    <text x="212" y="62" class="chart-num" font-size="42" fill="#497AB7">${cuSpan(64.8,1)}%</text>
    <text x="214" y="88" class="chart-txt" font-size="17" fill="#6E6A62">零播放</text>
    <rect x="212" y="104" width="124" height="76" fill="transparent" data-tip="第 1 小时中位累计播放：2.1%"/>
    <text x="212" y="140" class="chart-num" font-size="34" fill="#F27144">${cuSpan(2.1,1)}%</text>
    <text x="214" y="164" class="chart-txt" font-size="17" fill="#6E6A62">中位累计</text>
    <g class="c-fade" style="transition-delay:900ms">
      <circle cx="14" cy="232" r="5.6" fill="#497AB7" stroke="#1B2634" stroke-width="1.1"/><text x="27" y="237" class="chart-txt" font-size="14" fill="#6E6A62">零播放 65 格</text>
      <circle cx="128" cy="232" r="5.6" fill="none" stroke="#B9B4AA" stroke-width="1.5"/><text x="141" y="237" class="chart-txt" font-size="14" fill="#6E6A62">有播放 35 格</text>
    </g>
  </svg>`;
}
function chartRange(){
  const W=340,H=190,x0=24,x1=326,base=150,max=30;
  const X=v=>x0+v/max*(x1-x0);
  let ticks='';[0,10,20,30].forEach(v=>{const last=v===30;ticks+=`<line x1="${X(v)}" y1="${base}" x2="${X(v)}" y2="${base+5}" stroke="#1B2634" stroke-width="1.4"/><text class="chart-txt" x="${v===0?X(v)-8:(last?X(v)+2:X(v))}" y="${base+21}" font-size="14" text-anchor="${v===0?'start':(last?'end':'middle')}" fill="#6E6A62">${v}%</text>`;});
  const p25=2.3,p50=9.3,p75=21.7;
  return `<svg viewBox="0 0 ${W} ${H}">
    <line class="c-axis" pathLength="1" x1="${x0}" y1="${base}" x2="${x1}" y2="${base}" stroke="#1B2634" stroke-width="1.5"/>
    ${ticks}
    <rect class="c-barh" data-tip="四分位区间 2.3% – 21.7%（n = 942）" style="transition-delay:120ms" x="${X(p25)}" y="${base-52}" width="${X(p75)-X(p25)}" height="24" rx="10" fill="#7EB6D5" stroke="#1B2634" stroke-width="1.3" opacity=".92"/>
    <line class="c-fade" style="transition-delay:500ms" x1="${X(p25)}" y1="${base-52}" x2="${X(p25)}" y2="${base}" stroke="#497AB7" stroke-width="1.5" stroke-dasharray="3 4"/>
    <line class="c-fade" style="transition-delay:700ms" x1="${X(p75)}" y1="${base-52}" x2="${X(p75)}" y2="${base}" stroke="#497AB7" stroke-width="1.5" stroke-dasharray="3 4"/>
    <circle class="c-pop" data-tip="中位 9.3%（第 50 百分位）" style="transition-delay:650ms" cx="${X(p50)}" cy="${base-40}" r="9" fill="#F27144" stroke="#1B2634" stroke-width="1.5"/>
    <text class="c-fade" style="transition-delay:800ms;font-family:Caveat,HanziPenSC,cursive" x="${X(p50)}" y="${base-62}" text-anchor="middle" font-size="21" fill="#F27144" font-weight="700">中位 9.3%</text>
    <text class="c-fade" style="transition-delay:850ms;font-family:Caveat,cursive;font-weight:700" x="${X(p25)+4}" y="${base-66}" text-anchor="middle" font-size="17" fill="#497AB7">2.3%</text>
    <text class="c-fade" style="transition-delay:850ms;font-family:Caveat,cursive;font-weight:700" x="${X(p75)}" y="${base-66}" text-anchor="middle" font-size="17" fill="#497AB7">21.7%</text>
  </svg>`;
}
function chartHalf(){
  const W=340,H=208,x0=14,x1=326,base=166,maxH=112,max=225,step=(x1-x0)/12;
  let bars='',ticks='';
  HL_BINS.forEach((b,i)=>{const h=b[2]/max*maxH;const mid=(i===4||i===5);
    bars+=`<rect class="c-bar" data-tip="半衰期 ${b[0]}–${b[1]} 小时 · ${b[2]} 条" style="transition-delay:${i*45}ms" x="${(x0+i*step+3.5).toFixed(1)}" y="${(base-h).toFixed(1)}" width="${(step-7).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${mid?'#497AB7':'#7EB6D5'}"/>`;});
  [[0,'0'],[4,'8'],[5,'12'],[6,'16'],[7,'24'],[9,'48'],[11,'96']].forEach(([i,l])=>{const x=x0+i*step;ticks+=`<line x1="${x}" y1="${base}" x2="${x}" y2="${base+5}" stroke="#1B2634" stroke-width="1.4"/><text class="chart-txt" x="${x}" y="${base+20}" font-size="13" text-anchor="middle" fill="#6E6A62">${l}</text>`;});
  const mx=x0+5*step;
  return `<svg viewBox="0 0 ${W} ${H}">
    <line class="c-axis" pathLength="1" x1="${x0}" y1="${base}" x2="${x1}" y2="${base}" stroke="#1B2634" stroke-width="1.5"/>
    ${bars}${ticks}
    <line class="c-dash" style="--len:130;stroke-dashoffset:130" x1="${mx}" y1="36" x2="${mx}" y2="${base}" stroke="#F27144" stroke-width="2" stroke-dasharray="5 5"/>
    <text class="c-fade" style="transition-delay:1000ms;font-family:Caveat,HanziPenSC,cursive" x="${mx+8}" y="30" font-size="21" font-weight="700" fill="#F27144">中位 13.0 小时</text>
    <text class="chart-txt c-fade" style="transition-delay:800ms" x="${mx-8}" y="30" font-size="14" text-anchor="end" fill="#6E6A62">929 条完整曲线</text>
  </svg>`;
}
function chartBars(cur,prev,hi){
  const W=340,H=214,base=170,maxH=124,slot=76,bw=42,x0=26;
  const met=[['view','播放'],['danmaku','弹幕'],['like','点赞'],['favorite','收藏']];
  const cols={view:'#497AB7',danmaku:hi==='danmaku'?'#F27144':'#6BA3CC',like:'#8FC0DA',favorite:'#B9DDEC'};
  let out=`<line class="c-axis" pathLength="1" x1="10" y1="${base}" x2="${W-8}" y2="${base}" stroke="#1B2634" stroke-width="1.5"/>`;
  met.forEach(([k,label],i)=>{
    const v=cur[k], pv=prev?prev[k]:0, x=x0+i*slot, h=v/100*maxH, ph=pv/100*maxH, cx=x+bw/2;
    if(prev) out+=`<rect class="c-fade" style="transition-delay:${i*120+250}ms" x="${x}" y="${(base-ph).toFixed(1)}" width="${bw}" height="${ph.toFixed(1)}" rx="3" fill="none" stroke="#9A958C" stroke-width="1.4" stroke-dasharray="4 4"/>`;
    out+=`<rect class="c-bar" data-tip="${label} · 累计 ${v.toFixed(1)}%（${prev? '第 '+STAGES[S.stage].t+' 小时' : '中位视频'}）" style="transition-delay:${i*120}ms" x="${x}" y="${(base-h).toFixed(1)}" width="${bw}" height="${h.toFixed(1)}" rx="3" fill="${cols[k]}"/>`;
    out+=`<text class="chart-num" x="${cx}" y="${(base-h-8).toFixed(1)}" font-size="23" text-anchor="middle" fill="${cols[k]==='#F27144'?'#F27144':'#1B2634'}">${cuSpan(v,1,pv)}%</text>`;
    out+=`<text class="chart-txt" x="${cx}" y="${base+21}" font-size="17" text-anchor="middle" fill="#6E6A62">${label}</text>`;
  });
  out+=`<text class="chart-txt c-fade" style="transition-delay:700ms" x="10" y="22" font-size="15" fill="#6E6A62">累计走到 7 天总量的 %${prev?'（虚线 = 上一站）':''}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}">${out}</svg>`;
}
function chartTier(){
  const W=340,H=210,x0=12,x1=328,y=34,bh=46;
  const segs=[[0.1,'#DCE9EF',6,'后 50% 分位（0–50）· 占 0.1%'],[2.2,'#BDE2ED',9,'50–75 分位 · 占 2.2%'],[4.6,'#7EB6D5',18,'75–90 分位 · 占 4.6%'],[93.0,'#F27144',0,'前 10%（90–100 分位）· 占 93.0%']];
  const fixed=segs.slice(0,3).reduce((a,s)=>a+s[2],0); const bigW=(x1-x0)-fixed;
  let x=x0,bars='',del=0;
  const widths=[6,9,18,bigW];
  segs.forEach((s,i)=>{const w=widths[i];bars+=`<rect class="c-barh" data-tip="${s[3]}" style="transition-delay:${del}ms" x="${x}" y="${y}" width="${w}" height="${bh}" fill="${s[1]}" stroke="#1B2634" stroke-width="1.4"/>`;x+=w;del+=160;});
  const legend=[['前 10%（90–100）','93.0%','#F27144'],['75–90 分位','4.6%','#7EB6D5'],['50–75 分位','2.2%','#BDE2ED'],['后 50%（0–50）','0.1%','#DCE9EF']];
  let lg='';legend.forEach((l,i)=>{const lx=12+(i%2)*164, ly=118+Math.floor(i/2)*30;
    lg+=`<g class="c-fade" style="transition-delay:${800+i*90}ms"><rect x="${lx}" y="${ly-11}" width="12" height="12" rx="3" fill="${l[2]}" stroke="#1B2634" stroke-width="1"/><text class="chart-txt" x="${lx+18}" y="${ly}" font-size="14" fill="#6E6A62">${l[0]} <tspan font-weight="700" fill="#1B2634">${l[1]}</tspan></text></g>`;});
  return `<svg viewBox="0 0 ${W} ${H}">
    ${bars}
    <text class="c-fade" style="transition-delay:${del+150}ms;font-family:Caveat,HanziPenSC,cursive" x="${x0+6+9+18+10}" y="${y+30}" font-size="19" font-weight="700" fill="#fff">93.0% 的播放</text>
    <text class="c-fade" style="transition-delay:${del+100}ms;font-family:Caveat,HanziPenSC,cursive" x="${x1}" y="${y-10}" text-anchor="end" font-size="18" font-weight="700" fill="#F27144">前 10% 视频</text>
    ${lg}
    <g class="c-fade" style="transition-delay:1300ms">
      <rect x="12" y="170" width="152" height="30" rx="10" fill="#F5F4EF" stroke="#1B2634" stroke-width="1.2"/>
      <text class="chart-txt" x="88" y="190" font-size="15" text-anchor="middle" fill="#1B2634"><tspan font-weight="700">19.7%</tspan> 的视频零播放</text>
      <rect x="176" y="170" width="152" height="30" rx="10" fill="#F5F4EF" stroke="#1B2634" stroke-width="1.2"/>
      <text class="chart-txt" x="252" y="190" font-size="15" text-anchor="middle" fill="#1B2634"><tspan font-weight="700">94.4%</tspan> 的视频零弹幕</text>
    </g>
  </svg>`;
}
/* ================= 桌边的 Clawd：每次转场换一个动效 ================= */
const CLAWD_V=/*__CLAWD_VARIANTS__*/null;
const CLAWD_KEYS=['juggling','reading','groove','wizard','thinking','typing'];
// 每个动效实际画到的地方（左 上 右 下，占 220px 盒子的比例），用来裁剪可点区域，免得透明的边把台灯、杯子的点按抢走
const CLAWD_CLIP={typing:[.32,.34,.68,.92], juggling:[.30,.49,.70,.92], reading:[.30,.37,.68,.92], groove:[.19,.56,.77,.92], wizard:[.30,.44,.76,.92], thinking:[.26,.37,.68,.92], shades:[.26,.40,.74,.92]};
let clawdCur='typing';
function clawdClip(el,k){ const c=CLAWD_CLIP[k]||CLAWD_CLIP.typing; el.style.clipPath=`inset(${(c[1]*100).toFixed(1)}% ${((1-c[2])*100).toFixed(1)}% ${((1-c[3])*100).toFixed(1)}% ${(c[0]*100).toFixed(1)}%)`; }

/* ================= 人群网络（Canvas / SVG） ================= */
const NETS=/*__NET_DATA__*/null;
function netCvHtml(kind,label){ return `<div class="net-wrap"><canvas class="net-cv" id="netCv" data-kind="${kind}" width="680" height="680" role="img" aria-label="${label}"></canvas></div><div class="net-help">点一下圆点或连线，看它连到哪、多少人</div>`; }
function chartFlow(){
  const F=NETS.flow, W=340, H=402, L=70, Rr=226, y0=58, step=21, logMax=Math.log10(6380);
  const yB=y0+14*step;
  const yR=r=>y0+(r.rankW-1)*step;
  const yL=r=>y0+(Math.log10(r.rankU)/logMax)*(yB-y0);
  const rows=F.top.slice().sort((a,b)=>(a.riser===b.riser? a.rankW-b.rankW : (a.riser? -1:1)));
  const lenOf=(yl,yr)=>Math.ceil(Math.hypot(Rr-L, yr-yl)*1.06+10);
  // 左侧名次只标橙色 5 位；1,270 与 1,605 的对数位置几乎重合，错开 18px 免得叠字
  const labY={}; { let prev=-1e9;
    rows.filter(r=>r.riser).map(r=>[r.rankW,yL(r)]).sort((a,b)=>a[1]-b[1]).forEach(([k,y])=>{ const yy=Math.max(y,prev+19); labY[k]=yy; prev=yy; }); }
  let paths='', nodes='', labels='';
  rows.forEach((r,i)=>{
    const yl=yL(r), yr=yR(r), len=lenOf(yl,yr), riser=r.riser;
    const col=riser?'#F27144':'#7EB6D5', d=riser? i*70 : 360+(i-5)*40;
    const tip=`常客 · 跨 ${r.deg} 条视频 · ${r.n_dm} 条弹幕 · 无权第 ${fmt(r.rankU)} → 加权第 ${r.rankW}`;
    paths+=`<g class="flow-row" data-tip="${tip}">
      <path class="flow-hit" d="M${L} ${yl} C ${L+48} ${yl}, ${Rr-48} ${yr}, ${Rr} ${yr}" fill="none" stroke="transparent" stroke-width="15"/>
      <circle class="flow-hit" cx="${L}" cy="${yl.toFixed(1)}" r="15" fill="transparent"/>
      <circle class="flow-hit" cx="${Rr}" cy="${yr}" r="17" fill="transparent"/>
      <path class="c-dash" style="--len:${len};transition-delay:${d}ms" d="M${L} ${yl} C ${L+48} ${yl}, ${Rr-48} ${yr}, ${Rr} ${yr}" fill="none" stroke="${col}" stroke-width="${riser?2.5:1.6}" stroke-linecap="round"/>
    </g>`;
    nodes+=`<circle class="c-pop" style="transition-delay:${d+120}ms" cx="${L}" cy="${yl.toFixed(1)}" r="${riser?4.4:3.2}" fill="${riser?'#F27144':'#497AB7'}"/>`;
    nodes+=`<g class="c-pop" style="transition-delay:${d+len*1.1+60}ms"><circle cx="${Rr}" cy="${yr}" r="${riser?11:9.4}" fill="${riser?'#F27144':'#497AB7'}"/><text x="${Rr}" y="${yr+4.6}" text-anchor="middle" font-size="${riser?15:14}" font-weight="700" fill="#fff" style="font-family:Caveat,cursive">${r.rankW}</text></g>`;
    if(riser) labels+=`<text class="chart-num c-fade" style="transition-delay:${d+40}ms" x="${L-9}" y="${(labY[r.rankW]+4.6).toFixed(1)}" text-anchor="end" font-size="15" fill="#E05252">${fmt(r.rankU)}</text>`;
    labels+=`<text class="chart-txt c-fade" style="transition-delay:${d+len*1.1+80}ms" x="${Rr+16}" y="${yr+4.6}" font-size="14" fill="${riser?'#1B2634':'#6E6A62'}" font-weight="${riser?700:400}">${r.rankW} 号${riser?` · 跨 ${r.deg} 条`:''}</text>`;
  });
  const nR=F.top.filter(r=>r.riser).length, top4=F.top.find(r=>r.rankW===4)||F.top[3];
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="常客 PageRank 无权名次到加权名次的跃迁图">
    <text class="chart-txt" x="8" y="18" font-size="13" fill="#6E6A62">无权 PageRank 名次（对数）</text>
    <text class="chart-txt" x="332" y="18" font-size="13" text-anchor="end" fill="#6E6A62">加权名次</text>
    <line x1="${L}" y1="${y0-22}" x2="${L}" y2="${yB+10}" stroke="#E4E1D9" stroke-width="1" stroke-dasharray="3 5"/>
    <line x1="${Rr}" y1="${y0-10}" x2="${Rr}" y2="${yB+10}" stroke="#E4E1D9" stroke-width="1" stroke-dasharray="3 5"/>
    ${paths}<g pointer-events="none">${nodes}${labels}</g>
    <g class="c-fade" style="transition-delay:1100ms">
      <circle cx="14" cy="373" r="4.2" fill="#F27144"/><text class="chart-txt" x="24" y="378" font-size="13.5" fill="#6E6A62">橙色 ${nR} 位跨 ≤8 条视频，弹幕却很多</text>
      <text class="chart-txt" x="8" y="396" font-size="15.5" font-weight="700" fill="#E05252">4 号：${top4.n_dm} 条弹幕 · 无权第 ${fmt(top4.rankU)} → 加权第 ${top4.rankW}</text>
    </g>
  </svg><div class="net-help">点一下任意一条线或右边的名次，看这位常客的数字</div>`;
}
function startNet(cv, root){
  const ctx=cv.getContext('2d'), W=680, H=680, kind=cv.dataset.kind;
  const net={cv,root,ctx,raf:0,t0:performance.now(),hover:null,sel:null,kind};
  root.__net=net;
  const d=kind==='hub'?NETS.hub:NETS.islands;
  let cx=340, cy=326, R=284, NV=d.videos.length, NS=d.senders.length, E=d.edges, NE=E.length;
  const vx=new Float32Array(NV), vy=new Float32Array(NV), sxA=new Float32Array(NS), syA=new Float32Array(NS);
  const byV=Array.from({length:NV},()=>[]), byS=Array.from({length:NS},()=>[]);
  for(let k=0;k<NE;k++){ const s=E[k][0], v=E[k][1]; byS[s].push(v); byV[v].push(s); }
  if(kind==='islands'){ cy=364; R=250; }
  for(let i=0;i<NV;i++){ vx[i]=cx+d.videos[i][0]*R; vy[i]=cy+d.videos[i][1]*R; }
  for(let i=0;i<NS;i++){ sxA[i]=cx+d.senders[i][0]*R; syA[i]=cy+d.senders[i][1]*R; }

  if(kind==='hub'){
    const va=new Float32Array(NV), eT=new Float32Array(NE);
    for(let i=0;i<NV;i++) va[i]=(Math.atan2(d.videos[i][1],d.videos[i][0])+Math.PI)/(2*Math.PI);
    for(let k=0;k<NE;k++) eT[k]=va[E[k][1]]*0.74+((E[k][0]*2654435761>>>0)%997)/997*0.10;
    const bigS=[]; for(let i=0;i<NS;i++) if(d.senders[i][2]>=10) bigS.push(i);
    net.hit=(x,y,big)=>{   // 手机端点按：命中半径放大到约 23 / 18 个 CSS 像素
      const rv=big?46:17, rs=big?36:14;
      let best=-1, bd=rv*rv;
      for(let i=0;i<NV;i++){ const dx=vx[i]-x, dy=vy[i]-y, dd=dx*dx+dy*dy; if(dd<bd){bd=dd;best=i;} }
      if(best>=0) return {type:'v', i:best};
      bd=rs*rs;
      for(const i of bigS){ const dx=sxA[i]-x, dy=syA[i]-y, dd=dx*dx+dy*dy; if(dd<bd){bd=dd;best=i;} }
      return best>=0? {type:'s', i:best} : null;
    };
    net.tip=h=>{
      if(h.type==='v'){ const v=d.videos[h.i]; return d.regions[v[2]]+' · '+fmt(v[5])+' 条弹幕 · '+fmt(v[3])+' 位跨视频常客'; }
      const s=d.senders[h.i]; return '跨 '+s[2]+' 条视频 · '+fmt(s[3])+' 条弹幕'+(d.top.includes(h.i)?' · 加权前 3':'');
    };
    net.draw=t=>{
      ctx.fillStyle='#fff'; ctx.fillRect(0,0,W,H);
      ctx.strokeStyle='#BDE2ED'; ctx.lineWidth=1.6; ctx.beginPath(); ctx.arc(cx,cy,R,0,6.2832); ctx.stroke();
      ctx.strokeStyle='#D6E9F1'; ctx.lineWidth=1.2; ctx.setLineDash([3,8]); ctx.beginPath(); ctx.arc(cx,cy,R*0.83,0,6.2832); ctx.stroke(); ctx.setLineDash([]);
      const eA=easeOut(clamp((t-0.55)/0.6,0,1)), sweep=clamp((t-0.45)/1.55,0,1);
      ctx.lineWidth=0.7; ctx.strokeStyle='rgba(73,122,183,'+(0.075*eA).toFixed(3)+')'; ctx.beginPath();
      for(let k=0;k<NE;k++){
        const p=clamp((sweep-eT[k])/0.22,0,1); if(p<=0) continue;
        const s=E[k][0], v=E[k][1];
        ctx.moveTo(vx[v],vy[v]); ctx.lineTo(vx[v]+(sxA[s]-vx[v])*p, vy[v]+(syA[s]-vy[v])*p);
      }
      ctx.stroke();
      const sIn=clamp((t-0.25)/1.15,0,1);
      ctx.fillStyle='rgba(126,182,213,'+(0.55*clamp(t/0.5,0,1)).toFixed(3)+')'; ctx.beginPath();
      for(let i=0;i<NS;i++){ if(d.senders[i][2]>=10||i/NS>sIn) continue; ctx.moveTo(sxA[i]+1.1,syA[i]); ctx.arc(sxA[i],syA[i],1.1,0,6.2832); }
      ctx.fill();
      ctx.fillStyle='#FCB567'; ctx.beginPath();
      for(const i of bigS){ if(i/NS>sIn) continue; ctx.moveTo(sxA[i]+2.5,syA[i]); ctx.arc(sxA[i],syA[i],2.5,0,6.2832); }
      ctx.fill();
      const rIn=clamp(t/0.5,0,1);
      ctx.fillStyle='#497AB7'; ctx.beginPath();
      let any=false;
      for(let i=0;i<NV;i++){ if(i/NV>rIn||d.videos[i][3]===0) continue; ctx.moveTo(vx[i]+2.0,vy[i]); ctx.arc(vx[i],vy[i],2.0,0,6.2832); any=true; }
      if(any) ctx.fill();
      ctx.fillStyle='#BDE2ED'; ctx.beginPath();
      for(let i=0;i<NV;i++){ if(i/NV>rIn||d.videos[i][3]!==0) continue; ctx.moveTo(vx[i]+2.3,vy[i]); ctx.arc(vx[i],vy[i],2.3,0,6.2832); }
      ctx.fill();
      const hA=easeOut(clamp((t-2.05)/0.85,0,1));
      if(hA>0){
        d.top.forEach(si=>{ ctx.strokeStyle='rgba(252,181,103,'+(0.30*hA).toFixed(3)+')'; ctx.lineWidth=1.0; ctx.beginPath(); for(const vi of byS[si]){ ctx.moveTo(vx[vi],vy[vi]); ctx.lineTo(sxA[si],syA[si]); } ctx.stroke(); });
        d.top.forEach((si,k2)=>{
          const vs=byS[si], n=Math.min(vs.length,22);
          for(let j=0;j<n;j++){
            const vi=vs[(j*37+k2*11)%vs.length], ph=((t*0.24+j*0.137+k2*0.29)%1), p=1-ph;
            const x=vx[vi]+(sxA[si]-vx[vi])*p, y=vy[vi]+(syA[si]-vy[vi])*p;
            ctx.fillStyle='rgba(242,113,68,'+(Math.sin(ph*Math.PI)*hA).toFixed(3)+')';
            ctx.beginPath(); ctx.arc(x,y,1.8,0,6.2832); ctx.fill();
          }
        });
        ctx.fillStyle='#F27144'; ctx.beginPath();
        d.top.forEach(si=>{ ctx.moveTo(sxA[si]+3.4,syA[si]); ctx.arc(sxA[si],syA[si],3.4,0,6.2832); });
        ctx.fill();
      }
      const hl=net.hover||net.sel;
      if(hl){
        if(hl.type==='v'){
          const v=hl.i;
          ctx.strokeStyle='rgba(242,113,68,.68)'; ctx.lineWidth=1.25; ctx.beginPath();
          for(const si of byV[v]){ ctx.moveTo(vx[v],vy[v]); ctx.lineTo(sxA[si],syA[si]); } ctx.stroke();
          ctx.fillStyle='#F27144'; ctx.beginPath(); for(const si of byV[v]){ ctx.moveTo(sxA[si]+2.5,syA[si]); ctx.arc(sxA[si],syA[si],2.5,0,6.2832); } ctx.fill();
          ctx.beginPath(); ctx.arc(vx[v],vy[v],4.8,0,6.2832); ctx.fill();
        } else {
          const s=hl.i;
          ctx.strokeStyle='rgba(242,113,68,.72)'; ctx.lineWidth=1.3; ctx.beginPath();
          for(const vi of byS[s]){ ctx.moveTo(vx[vi],vy[vi]); ctx.lineTo(sxA[s],syA[s]); } ctx.stroke();
          ctx.fillStyle='#F27144'; ctx.beginPath(); for(const vi of byS[s]){ ctx.moveTo(vx[vi]+3.3,vy[vi]); ctx.arc(vx[vi],vy[vi],3.3,0,6.2832); } ctx.fill();
          ctx.beginPath(); ctx.arc(sxA[s],syA[s],5.2,0,6.2832); ctx.fill();
        }
      }
      const tA=clamp((t-1.6)/0.7,0,1);
      if(tA>0){
        ctx.textBaseline='middle'; ctx.font="600 24px Caveat, HanziPenSC, cursive";
        ctx.textAlign='left'; ctx.fillStyle='rgba(27,38,52,'+tA.toFixed(3)+')'; ctx.fillText('外环 714 条视频 · 内圈 9,360 位常客', 22, 654);
        ctx.textAlign='right'; ctx.fillStyle='rgba(110,106,98,'+tA.toFixed(3)+')'; ctx.fillText('连线 22,967 条', 658, 654);
        ctx.textAlign='left'; ctx.fillStyle='rgba(242,113,68,'+tA.toFixed(3)+')'; ctx.fillText('● 最活跃的 3 位：145 / 131 / 112 条', 22, 28);
        ctx.textAlign='right'; ctx.fillStyle='rgba(27,38,52,'+tA.toFixed(3)+')'; ctx.fillText('跨 ≥10 条的常客 45 位', 644, 28);
        ctx.fillStyle='rgba(252,181,103,'+tA.toFixed(3)+')'; ctx.beginPath(); ctx.arc(657,28,5,0,6.2832); ctx.fill();
      }
    };
  } else {
    // —— 长尾 B：大片 / 小岛 / 孤立 ——
    const vc=new Uint8Array(NV), vph=new Float32Array(NV), vdl=new Float32Array(NV), sph=new Float32Array(NS), sdl=new Float32Array(NS);
    for(let i=0;i<NV;i++){ const v=d.videos[i]; vc[i]=v[2]===-1?2:(v[2]===0?0:1); const r=Math.hypot(v[0],v[1]); vph[i]=(i*2.399)%6.283; vdl[i]=r*0.5+((i*97)%100)/100*0.14; }
    for(let i=0;i<NS;i++){ const s=d.senders[i]; const r=Math.hypot(s[0],s[1]); sph[i]=(i*1.618)%6.283; sdl[i]=0.42+r*0.5+((i*57)%100)/100*0.12; }
    const px=new Float32Array(NV), py=new Float32Array(NV), qx=new Float32Array(NS), qy=new Float32Array(NS);
    net.hit=(x,y,big)=>{   // 手机端点按：命中半径放大到约 20 / 15 个 CSS 像素
      const rv=big?40:12, rs=big?30:11;
      let best=-1, bd=rv*rv;
      for(let i=0;i<NV;i++){ const dx=vx[i]-x, dy=vy[i]-y, dd=dx*dx+dy*dy; if(dd<bd){bd=dd;best=i;} }
      if(best>=0) return {type:'v', i:best};
      bd=rs*rs;
      for(let i=0;i<NS;i++){ const dx=sxA[i]-x, dy=syA[i]-y, dd=dx*dx+dy*dy; if(dd<bd){bd=dd;best=i;} }
      return best>=0? {type:'s', i:best} : null;
    };
    net.tip=h=>{
      if(h.type==='v'){ const v=d.videos[h.i]; return vc[h.i]===2 ? '孤立视频 · 没有跨视频发送者' : (vc[h.i]===0?'一大片内的视频':'小岛里的视频')+' · 跨视频发送者 '+v[3]+' 位'; }
      return '跨 '+d.senders[h.i][2]+' 条视频的发送者';
    };
    net.draw=t=>{
      ctx.fillStyle='#fff'; ctx.fillRect(0,0,W,H);
      ctx.strokeStyle='#D6E9F1'; ctx.lineWidth=1.4; ctx.beginPath(); ctx.arc(cx,cy,R,0,6.2832); ctx.stroke();
      for(let i=0;i<NV;i++){
        const p=easeOut(clamp((t-vdl[i])/0.95,0,1)), a=vph[i], dr=p*1.1;
        px[i]=cx+(vx[i]-cx)*p+Math.sin(a)*16*(1-p)+Math.sin(t*0.75+vph[i])*dr;
        py[i]=cy+(vy[i]-cy)*p+Math.cos(a)*16*(1-p)+Math.cos(t*0.62+vph[i])*dr;
      }
      for(let i=0;i<NS;i++){
        const p=easeOut(clamp((t-sdl[i])/0.95,0,1)), a=sph[i], dr=p*1.1;
        qx[i]=cx+(sxA[i]-cx)*p+Math.sin(a)*16*(1-p)+Math.sin(t*0.75+sph[i])*dr;
        qy[i]=cy+(syA[i]-cy)*p+Math.cos(a)*16*(1-p)+Math.cos(t*0.62+sph[i])*dr;
      }
      const eA=clamp((t-1.0)/0.9,0,1);
      if(eA>0){
        ctx.strokeStyle='rgba(73,122,183,'+(0.16*eA).toFixed(3)+')'; ctx.lineWidth=0.8; ctx.beginPath();
        for(let k=0;k<NE;k++){ const s=E[k][0], v=E[k][1]; ctx.moveTo(qx[s],qy[s]); ctx.lineTo(px[v],py[v]); }
        ctx.stroke();
      }
      ctx.fillStyle='rgba(126,182,213,'+(0.72*clamp(t/0.5,0,1)).toFixed(3)+')'; ctx.beginPath();
      for(let i=0;i<NS;i++){ if((t-sdl[i])<=0) continue; ctx.moveTo(qx[i]+1.15,qy[i]); ctx.arc(qx[i],qy[i],1.15,0,6.2832); }
      ctx.fill();
      ctx.fillStyle='rgba(126,182,213,.6)'; ctx.beginPath();
      for(let i=0;i<NV;i++){ if(vc[i]!==2||(t-vdl[i])<=0) continue; ctx.moveTo(px[i]+1.9,py[i]); ctx.arc(px[i],py[i],1.9,0,6.2832); }
      ctx.fill();
      ctx.fillStyle='#FCB567'; ctx.beginPath();
      for(let i=0;i<NV;i++){ if(vc[i]!==1||(t-vdl[i])<=0) continue; ctx.moveTo(px[i]+2.4,py[i]); ctx.arc(px[i],py[i],2.4,0,6.2832); }
      ctx.fill();
      ctx.fillStyle='#497AB7'; ctx.beginPath();
      for(let i=0;i<NV;i++){ if(vc[i]!==0||(t-vdl[i])<=0) continue; ctx.moveTo(px[i]+2.2,py[i]); ctx.arc(px[i],py[i],2.2,0,6.2832); }
      ctx.fill();
      const hl=net.hover||net.sel;
      if(hl){
        if(hl.type==='v'){
          const v=hl.i;
          ctx.strokeStyle='rgba(242,113,68,.68)'; ctx.lineWidth=1.25; ctx.beginPath();
          for(const si of byV[v]){ ctx.moveTo(px[v],py[v]); ctx.lineTo(qx[si],qy[si]); } ctx.stroke();
          ctx.fillStyle='#F27144'; ctx.beginPath(); for(const si of byV[v]){ ctx.moveTo(qx[si]+2.2,qy[si]); ctx.arc(qx[si],qy[si],2.2,0,6.2832); } ctx.fill();
          ctx.beginPath(); ctx.arc(px[v],py[v],4.6,0,6.2832); ctx.fill();
        } else {
          const s=hl.i;
          ctx.strokeStyle='rgba(242,113,68,.72)'; ctx.lineWidth=1.3; ctx.beginPath();
          for(const vi of byS[s]){ ctx.moveTo(px[vi],py[vi]); ctx.lineTo(qx[s],qy[s]); } ctx.stroke();
          ctx.fillStyle='#F27144'; ctx.beginPath(); for(const vi of byS[s]){ ctx.moveTo(px[vi]+3,py[vi]); ctx.arc(px[vi],py[vi],3,0,6.2832); } ctx.fill();
          ctx.beginPath(); ctx.arc(qx[s],qy[s],4.6,0,6.2832); ctx.fill();
        }
      }
      const tA=clamp((t-1.7)/0.7,0,1);
      if(tA>0){
        ctx.textBaseline='middle'; ctx.textAlign='left';
        ctx.font="600 22px Caveat, HanziPenSC, cursive";
        let x=20; const y=26;
        const item=(dotCol,label)=>{ ctx.fillStyle=dotCol.replace('ALPHA',tA.toFixed(3)); ctx.beginPath(); ctx.arc(x+5,y,5.2,0,6.2832); ctx.fill(); ctx.fillStyle='rgba(27,38,52,'+tA.toFixed(3)+')'; ctx.fillText(label,x+17,y); x+=ctx.measureText(label).width+36; };
        item('rgba(73,122,183,ALPHA)','一大片 1,683 · 42.7%');
        item('rgba(252,181,103,ALPHA)','小岛 544 · 13.8%');
        item('rgba(126,182,213,ALPHA)','孤立 1,713 · 43.5%');
        ctx.font="600 21px Caveat, HanziPenSC, cursive";
        ctx.fillStyle='rgba(110,106,98,'+tA.toFixed(3)+')';
        ctx.fillText('3,940 条长尾视频 · 3,809 位跨 ≥2 条视频的发送者 · 连线 10,039 条', 20, 654);
      }
    };
  }

  function frame(now){
    if(!net.raf) return;
    if(S.screen==='app'||!net.hasDrawn){ net.hasDrawn=true; net.draw((now-net.t0)/1000); }
    net.raf=requestAnimationFrame(frame);
  }
  net.raf=requestAnimationFrame(frame);

  const toCv=e=>{ const r=cv.getBoundingClientRect(); return [(e.clientX-r.left)*W/r.width, (e.clientY-r.top)*H/r.height]; };
  const showAt=(p,h)=>{ net.hover=h; cv.style.cursor=h?'pointer':'default'; netTip(root,cv,h?net.tip(h):'',p[0],p[1]); };
  cv.addEventListener('pointermove',e=>{ if(e.pointerType==='mouse'){ const p=toCv(e); showAt(p, net.hit(p[0],p[1],false)); } });
  cv.addEventListener('pointerleave',()=>{ net.hover=null; netTip(root,cv,'',0,0); });
  cv.addEventListener('pointerdown',e=>{ if(e.pointerType!=='mouse'){ const p=toCv(e); showAt(p, net.hit(p[0],p[1],true)); } });   // 手指按下就有反馈
  cv.addEventListener('click',e=>{ const p=toCv(e), h=net.hit(p[0],p[1],true);
    if(h){ if(net.sel&&net.sel.type===h.type&&net.sel.i===h.i) net.sel=null; else net.sel=h; showAt(p,h);
      clearTimeout(tipTimer); tipTimer=setTimeout(()=>{ net.sel=null; net.hover=null; netTip(root,cv,'',0,0); },3800); } });
}
function netTip(root, cv, text, x, y){
  const tip=root.querySelector('#ccTip'); if(!tip) return;
  if(!text){ tip.classList.remove('on'); return; }
  const host=tip.offsetParent||root, box=host.getBoundingClientRect(), r=cv.getBoundingClientRect(), k=r.width/cv.width;
  tip.textContent=text;
  const half=tip.offsetWidth/2+4;
  tip.style.left=clamp(r.left-box.left+x*k, half, Math.max(half,box.width-half)).toFixed(1)+'px';
  tip.style.top=clamp(r.top-box.top+y*k-6, 30, box.height).toFixed(1)+'px';
  tip.classList.add('on');
}
function chartFor(i){
  const st=STAGES[i];
  switch(st.chart){
    case 'pub': return chartPub();
    case 'waffle': return chartWaffle();
    case 'range': return chartRange();
    case 'bars': { const prev = i===3? null : (i===5? T02[8] : (i===6? T02[24] : T02[48])); return chartBars(T02[st.t], prev, st.hi); }
    case 'half': return chartHalf();
    case 'tier': return chartTier();
    case 'netHub': return netCvHtml('hub','头部弹幕常客网络图：外环 714 条视频，内圈 9,360 位常客，22,967 条连线');
    case 'netIslands': return netCvHtml('islands','长尾弹幕发送者网络图：一大片 1,683 条，小岛 544 条，孤立 1,713 条');
    case 'netFlow': return chartFlow();
  }
  return '';
}
function animateChart(root){
  if(root.__net){ cancelAnimationFrame(root.__net.raf); root.__net.raf=0; root.__net=null; }
  const cv=root.querySelector('canvas.net-cv'); if(cv){ startNet(cv,root); return; }
  const els=root.querySelectorAll('.c-bar,.c-barh,.c-pop,.c-fade,.c-dash,.c-axis');
  requestAnimationFrame(()=>{ els.forEach((n,i)=>setTimeout(()=>n.classList.add('in'), 40+i*26)); });
  root.querySelectorAll('.cu').forEach(el=>{
    const to=parseFloat(el.dataset.to), dec=parseInt(el.dataset.dec,10), from=parseFloat(el.dataset.from||'0');
    const t0=performance.now(), dur=900;
    const tick=t=>{const p=clamp((t-t0)/dur,0,1), e=1-Math.pow(1-p,3), v=lerp(from,to,e);
      el.textContent = dec? v.toFixed(dec) : fmt(v);
      if(p<1) requestAnimationFrame(tick);};
    requestAnimationFrame(tick);
  });
}
function countUp(el,to,dec,dur){
  const from=parseFloat(el.dataset.v||'0'); const t0=performance.now(); dur=dur||700;
  function tick(t){const p=clamp((t-t0)/dur,0,1), e=1-Math.pow(1-p,3), v=lerp(from,to,e);
    el.textContent=dec? v.toFixed(dec): fmt(v);
    if(p<1) requestAnimationFrame(tick); else el.dataset.v=to;}
  requestAnimationFrame(tick);
}
let tipTimer=null;
function hideTip(){ const tip=$('#ccTip'); if(tip) tip.classList.remove('on'); }
function bindChartTips(){
  const box=$('#ccChart'), tip=$('#ccTip'); if(!box||!tip) return;
  const show=el=>{
    const t=el.getAttribute('data-tip'); if(!t) return;
    const er=el.getBoundingClientRect(), br=box.getBoundingClientRect();
    tip.textContent=t;
    const half=tip.offsetWidth/2+4;
    const x=clamp(er.left+er.width/2-br.left, half, Math.max(half,br.width-half));
    const y=Math.max(22, er.top-br.top-4);
    tip.style.left=x.toFixed(1)+'px'; tip.style.top=y.toFixed(1)+'px'; tip.classList.add('on');
  };
  box.querySelectorAll('[data-tip]').forEach(el=>{
    el.addEventListener('pointerenter',e=>{ if(e.pointerType==='mouse') show(el); });
    el.addEventListener('pointerleave',e=>{ if(e.pointerType==='mouse') hideTip(); });
    el.addEventListener('click',e=>{ e.stopPropagation(); show(el); clearTimeout(tipTimer); tipTimer=setTimeout(hideTip,2400); });
  });
}

/* ================= 界面渲染 ================= */
function buildStations(){
  $('#stations').innerHTML=STAGES.map((s,i)=>`<li data-i="${i}"><b>第 ${s.t} 小时</b><span>${s.short}</span><em>${s.clock}</em></li>`).join('');
  $$('#stations li').forEach(li=>li.addEventListener('click',()=>jumpTo(+li.dataset.i)));
}
function renderPanel(){
  const st=STAGES[S.stage];
  $('#panelKicker').textContent=st.kicker;
  $('#panelTitle').textContent=st.title;
  $('#panelCopy').textContent=st.copy;
  $$('#stations li').forEach((li,i)=>{li.classList.toggle('on',i===S.stage);li.classList.toggle('past',i<S.stage);});
}
function paintStageBackdrop(){
  const st=STAGES[S.stage], h=st.abs%24;
  paintScenery('lk',h,'paper',0); paintScenery('hm',h,'paper',S.wp);
  $$('#homeDock span').forEach((d,k)=>d.classList.toggle('on',k===S.wp));
  $('#lockTime').textContent=st.clock; $('#lockMeta').textContent=st.date+' · '+st.phaseW;
  $('#lockChip').textContent=st.kicker;
  $('#homeTime').textContent=st.clock; $('#homeDate').textContent=st.date+' · '+phaseWord(h);
  $('#appClock').textContent=st.clock;
  $$('.sb-time').forEach(e=>e.textContent=st.clock);
}
function renderComments(animate){
  const st=STAGES[S.stage];
  const list=COMMENTS.map((c,i)=>({...c,id:'c'+i})).filter(c=>c.from<=S.stage).slice().reverse().slice(0,4)
    .concat(S.userComments.map((c,i)=>({...c,id:'u'+i,me:true})).reverse().slice(0,2));
  $('#cmtN').textContent=fmt(st.c.reply+S.userComments.length);
  $('#nReply').textContent=fmt(st.c.reply+S.userComments.length);
  const wrap=$('#cmtList'); wrap.classList.toggle('noanim',!animate);
  wrap.innerHTML=list.map(c=>{
    const liked=!!S.cmtLiked[c.id], replies=S.cmtReplies[c.id]||[], open=S.replyOpen===c.id;
    return `<div class="cmt-item" data-id="${c.id}">
      <div class="cmt-av ${c.cls}">${c.av}</div>
      <div class="cmt-body">
        <div class="cmt-name">${esc(c.name)}<button type="button" class="cmt-reply-btn">回复</button></div>
        <div class="cmt-text">${esc(c.text)}</div>
        ${replies.length?`<div class="cmt-replies">${replies.map(r=>`<span><b>${esc(r.name)}</b>${esc(r.text)}</span>`).join('')}</div>`:''}
        ${open?`<div class="cmt-replybox"><input maxlength="40" placeholder="回复 ${esc(c.name)}…" autocomplete="off"><button type="button">发送</button></div>`:''}
      </div>
      <button type="button" class="cmt-like${liked?' on':''}" aria-label="给这条评论点赞"><svg viewBox="0 0 24 24"><path d="M12 20 C 4 14, 2 9, 6 6 C 9 4, 11 6, 12 8 C 13 6, 15 4, 18 6 C 22 9, 20 14, 12 20 Z"/></svg>${c.likes+(liked?1:0)}</button>
    </div>`;
  }).join('');
  $$('#cmtList .cmt-like').forEach(b=>b.addEventListener('click',()=>{
    const id=b.closest('.cmt-item').dataset.id;
    S.cmtLiked[id]=!S.cmtLiked[id]; sfx('heart'); renderComments(false);
  }));
  $$('#cmtList .cmt-reply-btn').forEach(b=>b.addEventListener('click',()=>{
    const id=b.closest('.cmt-item').dataset.id;
    S.replyOpen=(S.replyOpen===id)? null : id; renderComments(false);
    if(S.replyOpen){ const inp=$('#cmtList .cmt-replybox input'); if(inp) inp.focus(); }
  }));
  $$('#cmtList .cmt-replybox').forEach(box=>{
    const id=box.closest('.cmt-item').dataset.id, inp=box.querySelector('input'), btn=box.querySelector('button');
    const send=()=>{ const t=inp.value.trim(); if(!t){ toast('写点什么再回吧'); return; } (S.cmtReplies[id]=S.cmtReplies[id]||[]).push({name:'你',text:t}); S.replyOpen=null; sfx('send'); toast('回复已发出'); renderComments(false); renderActionCounts(false); };
    btn.addEventListener('click',send);
    inp.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); send(); } });
  });
}
function renderActionCounts(animate){
  const st=STAGES[S.stage], c=st.c;
  const vals={nLike:c.like+(S.liked?1:0), nCoin:c.coin+(S.coined?1:0), nFav:c.fav+(S.faved?1:0), nShare:c.share+S.shared};
  Object.entries(vals).forEach(([id,v])=>{const el=$('#'+id); if(animate) countUp(el,v,0,700); else {el.textContent=fmt(v); el.dataset.v=v;}});
  $('#nReply').textContent=fmt(c.reply+S.userComments.length);
  $('#actLike').classList.toggle('on',S.liked); $('#actCoin').classList.toggle('on',S.coined); $('#actFav').classList.toggle('on',S.faved);
}
function updateVideoMeta(){
  const st=STAGES[S.stage];
  $('#vCount').textContent=fmt(st.c.view)+' 次播放 · '+fmt(st.c.dm+S.userDms)+' 条弹幕';
  { const inp=$('#dmText'); if(inp) inp.placeholder=(st.dmTotal===0&&S.userDms===0)?'还没有弹幕，来发第一条…':'发个弹幕…'; }
  const c=$('#vCatch'); c.textContent=S.catches?('✦ 接住 '+S.catches):''; c.classList.toggle('on',S.catches>0);
}
function renderStage(animate){
  const st=STAGES[S.stage];
  S.replyOpen=null; S.scrubbing=false; S.fast=false; $('#video').classList.remove('fast');
  renderPanel();
  paintStageBackdrop();
  updateVideoMeta();
  renderActionCounts(animate);
  renderComments(true);
  $('#ccKicker').textContent='第 '+(S.stage+1)+' 站 / 共 '+STAGES.length+' 站 · 第 '+st.t+' 小时';
  $('#ccHour').textContent=st.date+' '+st.clock;
  $('#ccTitle').textContent=st.title;
  $('#ccCopy').textContent=st.copy;
  $('#ccNote').textContent=st.note;
  const chart=$('#ccChart'); chart.innerHTML=chartFor(S.stage)+'<div class="cc-tip" id="ccTip" role="status"></div>'; animateChart(chart); bindChartTips();
  const btn=$('#btnNext');
  if(st.next){ btn.innerHTML='让时间走一会儿 <small>'+st.next+'</small><span class="arrow">▸</span>'; }
  else { btn.innerHTML='重新看一遍 <small>168 小时走完了</small><span class="arrow">↺</span>'; }
  S.subLockUntil=0; $('#vSub').style.opacity='0'; setSub(0);
}
function setSub(i){ S.subIdx=i; $('#vSub').textContent='「'+SUBS[i]+'」'; $('#vSub').style.opacity='1'; }

/* ================= 屏幕切换 ================= */
function showScreen(name){
  S.screen=name; document.body.classList.toggle('inapp',name==='app'); document.body.classList.toggle('inscene',name==='scene');
  [['lock','#scrLock'],['home','#scrHome'],['app','#scrApp'],['scene','#scrScene']].forEach(([k,sel])=>{$(sel).classList.toggle('active',k===name);});
  if(name==='app'){ fitFilmCanvas(); lastDrawn=-1; drawFilm(S.vt); }
  if(name==='scene') fitScene();
}
function unlock(){
  if(S.screen!=='lock'||S.busy) return;
  S.busy=true; sfx('swish');
  const inner=$('#lockInner'), bot=$('#lockBottom'), lock=$('#scrLock');
  lock.classList.add('leaving');
  inner.style.transition='transform .48s cubic-bezier(.3,.9,.3,1),opacity .38s'; inner.style.transform='translateY(-118%)'; inner.style.opacity='0';
  bot.style.transition='opacity .28s'; bot.style.opacity='0';
  setTimeout(()=>{ showScreen('home'); S.busy=false;
    lock.classList.remove('leaving');
    inner.style.transition='none'; inner.style.transform='none'; inner.style.opacity='1';
    bot.style.transition='none'; bot.style.opacity='1';
  },440);
}
function notiGo(){
  if(S.screen!=='lock'||S.busy) return;
  S.busy=true; sfx('swish');
  const inner=$('#lockInner'), bot=$('#lockBottom'), lock=$('#scrLock');
  lock.classList.add('leaving');
  inner.style.transition='transform .42s cubic-bezier(.3,.9,.3,1),opacity .32s'; inner.style.transform='translateY(-118%)'; inner.style.opacity='0';
  bot.style.transition='opacity .25s'; bot.style.opacity='0';
  setTimeout(()=>{ showScreen('app'); S.busy=false;
    lock.classList.remove('leaving');
    inner.style.transition='none'; inner.style.transform='none'; inner.style.opacity='1';
    bot.style.transition='none'; bot.style.opacity='1';
    $('#appScroll').scrollTop=0; enterFilm();
    fitFilmCanvas(); drawFilm(S.vt);
    setTimeout(()=>burstDanmaku(true), 380);
  },410);
}
function openApp(){
  if(S.busy) return; S.busy=true; sfx('tap');
  const home=$('#scrHome'); home.classList.add('opening');
  setTimeout(()=>{ home.classList.remove('opening'); showScreen('app'); S.busy=false;
    const sc=$('#appScroll'); sc.scrollTop=0;
    enterFilm();
    fitFilmCanvas(); drawFilm(S.vt);
    setTimeout(()=>burstDanmaku(true), 350);
  },400);
}
function backHome(){
  if(S.busy) return; S.busy=true; showScreen('home'); S.filmSound=false; S.playing=true;
  setTimeout(()=>{S.busy=false;},380);
}
function setWp(i){
  S.wp=((i%2)+2)%2; paintStageBackdrop();
}
function closeEdit(){ S.editing=false; $('#scrHome').classList.remove('editing'); }

/* ================= 弹幕引擎 ================= */
const DM_LANES=[58,90,122,154,186,218];
const dmAnims=new Set();
function dmRoster(){
  const st=STAGES[S.stage]; let list=[];
  for(let i=0;i<=S.stage;i++) list=list.concat(STAGES[i].quotes||[]);
  const nonHot=list.filter(q=>!q.hot).length, hotN=list.filter(q=>q.hot).length;
  const cap=Math.max(hotN, st.dmTotal);
  if(list.length>cap) list=list.slice(list.length-cap);
  return list;
}
function spawnDM(text,opt){
  opt=opt||{};
  const layer=$('#vDm'); if(!layer) return;
  const col=opt.c|| (opt.me? S.dmColor : 'w');
  const el=document.createElement('div'); el.className='dm'+(opt.hot?' hot':'')+(opt.me?' me':'')+(col==='r'?' c-r':col==='b'?' c-b':'');
  el.textContent=text; el.style.visibility='hidden'; layer.appendChild(el);
  const w=el.offsetWidth, W=layer.clientWidth||360;
  const lane=DM_LANES[Math.floor(Math.random()*DM_LANES.length)]+rnd(-6,6);
  el.style.visibility='visible';
  const dur=(opt.dur|| rnd(6200,8800))*(0.75+w/420);
  const a=el.animate([{transform:`translate(${W}px,${lane}px)`},{transform:`translate(${-w-24}px,${lane}px)`}],{duration:dur,easing:'linear',fill:'forwards'});
  if(opt.pop) el.classList.add('pop');
  if(!S.playing || !S.dmOn) a.pause();
  el.addEventListener('click',ev=>{ ev.stopPropagation(); catchDM(el); });
  a.onfinish=()=>{ el.remove(); };
  dmAnims.add(a);
  a.finished.then(()=>dmAnims.delete(a)).catch(()=>dmAnims.delete(a));
}
function catchDM(el){
  if(el.dataset.caught) return; el.dataset.caught='1';
  S.catches++; sfx('star');
  const layer=$('#vDm'); const r=el.getBoundingClientRect(), lr=layer.getBoundingClientRect();
  const x=(r.left+r.width/2-lr.left).toFixed(1), y=(r.top+r.height/2-lr.top).toFixed(1);
  for(let i=0;i<3;i++){ const s=document.createElement('span'); s.className='dm-star'; s.textContent='✦'; s.style.left=x; s.style.top=y; s.style.animationDelay=(i*70)+'ms'; layer.appendChild(s); setTimeout(()=>s.remove(),1100); }
  el.classList.add('caught'); el.textContent='✦';
  updateVideoMeta(); toast('接住一条弹幕');
}
function burstDanmaku(initial){
  const st=STAGES[S.stage]; if(!S.dmOn) return;
  const roster=dmRoster();
  const hot=(st.quotes||[]).filter(q=>q.hot);
  if(hot.length){
    hot.forEach((q,i)=>{
      setTimeout(()=>{ if(S.screen==='app'){ spawnDM(q.t,{hot:true,pop:true,dur:9000}); sfx('pop'); } }, 600+i*900);
    });
    S.subLockUntil=performance.now()+4200;
    $('#vSub').style.opacity='1';
    const q=hot[0]; $('#vSub').textContent=q.at+' · 高能弹幕「'+q.t+'」';
    setTimeout(()=>{ S.subLockUntil=0; }, 4300);
  }
  setTimeout(()=>{
    const pool=roster.filter(q=>!q.hot).map(q=>q.t);
    let n=0; const want=initial?3:2;
    while(n<want && (pool.length||AMBIENT.length)){
      const txt= pool.length? pool[Math.floor(Math.random()*pool.length)] : AMBIENT[Math.floor(Math.random()*AMBIENT.length)];
      setTimeout(()=>{ if(S.screen==='app'&&S.playing&&S.dmOn) spawnDM(txt,{}); }, n*800); n++;
    }
  },1200);
}
function startDanmakuLoop(){
  if(S.dmTimer) clearInterval(S.dmTimer);
  S.dmTimer=setInterval(()=>{
    if(S.screen!=='app'||!S.playing||!S.dmOn) return;
    const st=STAGES[S.stage]; if(st.dmTotal+S.userDms===0) return;
    if(Math.random()<0.42) return;
    const roster=dmRoster(); const pool=roster.map(q=>q.t).concat(AMBIENT);
    if(!pool.length) return;
    const txt=pool[Math.floor(Math.random()*pool.length)];
    spawnDM(txt,{});
    if(dmAnims.size>7){ const first=dmAnims.values().next().value; try{first.cancel();}catch(e){} }
  },1500);
}
function setDmPaused(){
  dmAnims.forEach(a=>{ try{ if(S.playing&&S.dmOn) a.play(); else a.pause(); }catch(e){} });
}
function sendDanmaku(textArg){
  const fromInput=(typeof textArg!=='string');
  const text=(fromInput? $('#dmText').value : textArg).trim();
  if(!text){ toast('先写一句弹幕'); if(fromInput) $('#dmText').focus(); return; }
  S.userDms++;
  spawnDM(text,{me:true,pop:true,dur:8200});
  if(fromInput) $('#dmText').value='';
  updateVideoMeta(); sfx('send'); toast('弹幕已发出');
}

/* ================= 声音（配乐模块 window.Sound 的适配层） ================= */
function initAudio(){ try{ if(window.Sound&&Sound.init) Sound.init(); }catch(e){} }
function sfx(k){ try{ if(window.Sound&&Sound.sfx) Sound.sfx(k); }catch(e){} }
function applyMusic(){
  try{ if(window.Sound&&Sound.setMusic) Sound.setMusic(S.musicOn); }catch(e){}
  const bm=$('#btnMusic'); if(bm) bm.textContent='♪ 配乐 · '+(S.musicOn?'开':'关');
  const mm=$('#btnMusicM'); if(mm){ mm.textContent=S.musicOn?'♪':'♪̸'; mm.style.opacity=S.musicOn?'1':'.55'; }
  const ma=$('#btnMusicA'); if(ma){ ma.textContent=S.musicOn?'♪':'♪̸'; ma.style.opacity=S.musicOn?'1':'.5'; }
}
function toggleMusic(){ S.musicOn=!S.musicOn; initAudio(); applyMusic(); updateDuck(); syncFilmAudio(); }
let playTryAt=0;
function syncFilmAudio(){
  const fa=$('#filmAudio'); if(!fa) return;
  const active = S.screen==='app' && S.playing && !S.scrubbing && S.musicOn && S.audioUnlocked && S.filmSound;
  fa.muted = !S.musicOn;
  if(active){
    if(fa.paused){
      const now=performance.now();
      if(now-playTryAt>700){ playTryAt=now; try{ if(Math.abs(fa.currentTime-S.vt)>0.3) fa.currentTime=S.vt; }catch(e){} const pr=fa.play(); if(pr&&pr.catch) pr.catch(()=>{}); }
    } else if(!fa.seeking && Math.abs(fa.currentTime-S.vt)>0.4){ try{ fa.currentTime=S.vt; }catch(e){} }
  } else if(!fa.paused){ fa.pause(); }
}
function updateDuck(){
  const d = S.screen==='app' && S.playing && !S.scrubbing && S.musicOn && S.filmSound;
  if(d!==S.duck){ S.duck=d; try{ if(window.Sound&&Sound.setDuck) Sound.setDuck(d); }catch(e){} }
}

/* ================= 视频播放（时间驱动短片 + 取景） ================= */
function tickVideo(dt){
  const inApp=S.screen==='app';
  if(inApp && S.playing && !S.scrubbing){
    S.vt+=dt*(S.fast?2:1);
    if(S.vt>=FILM_DUR) S.vt-=FILM_DUR*Math.floor(S.vt/FILM_DUR);
  }
  const p=clamp(S.vt/FILM_DUR,0,1);
  $('#vProgBar').style.width=(p*100).toFixed(2)+'%';
  $('#vKnob').style.left=(p*100).toFixed(2)+'%';
  const tt=Math.floor(S.vt);
  const txt='00:'+pad2(tt)+' / 00:'+pad2(FILM_DUR);
  if(vTimeTxt!==txt){ vTimeTxt=txt; $('#vTime').textContent=txt; $('#vProg').setAttribute('aria-valuenow',String(tt)); }
  if(inApp && filmOK && S.vt!==lastDrawn){ lastDrawn=S.vt; drawFilm(S.vt); }
  syncFilmAudio();
  updateDuck();
}
function vloop(now){
  const dt=Math.min(0.06,(now-vlast)/1000); vlast=now;
  tickVideo(dt);
  requestAnimationFrame(vloop);
}
let vlast=performance.now();
function togglePlay(force){
  if(S.screen!=='app') return;
  setPlaying((force==null)? !S.playing : force);
  setDmPaused(); sfx('tap');
  updateDuck(); syncFilmAudio();
}

/* ================= 转场 + 桌前场景 ================= */
const SCENE_IN=240, SCENE_OUT=420, SCENE_FLASH=160;   // 合计 ≤ 5 秒
function sceneSweep(d){ return REDUCED? 900 : (d>24? 4150 : 3900); }
function startTransition(to){
  if(S.busy) return; if(to<=S.stage && to!==0) return; if(to>=STAGES.length) return;
  S.busy=true; sfx('thump'); rollClawd();
  const flash=$('#flash'); flash.classList.remove('white'); flash.classList.add('on');
  setTimeout(()=>{
    const from=STAGES[S.stage].abs, toAbs=STAGES[to].abs;
    S.lampOff=false;
    showScreen('scene');
    $('#sceneWrap').classList.remove('zoom'); $('#scrScene').classList.remove('zooming');
    S.filmSound=false; setPlaying(false);
    runScene(from,toAbs,to);
  }, SCENE_IN);
}
function runScene(fromAbs,toAbs,to){
  const sweep=sceneSweep(Math.abs(toAbs-fromAbs));
  const scene={fromAbs,toAbs,to,dur:sweep,t0:performance.now(),p:0,held:false,holdP:0,finishing:false,done:false};
  S.scene=scene;
  const sameDay=dateLabel(fromAbs)===dateLabel(toAbs);
  $('#scDate').textContent=dateLabel(fromAbs)+(sameDay? '' : ' → '+dateLabel(toAbs));
  $('#scTime').textContent=hhmm(fromAbs);
  $('#scPhase').textContent=phaseWord(((fromAbs%24)+24)%24)+' · 时间在走…';
  paintSceneAbs(fromAbs);
  const flash=$('#flash'); flash.classList.remove('on');
  S.chirpAt=0;
  function frame(now){
    if(scene.done) return;
    if(!scene.held) scene.p=clamp((now-scene.t0)/sweep,0,1);
    const e=REDUCED? scene.p : easeInOut(scene.p);
    const abs=lerp(fromAbs,toAbs,e);
    paintSceneAbs(abs);
    $('#scTime').textContent=hhmm(abs);
    $('#scPhase').textContent=phaseWord(((abs%24)+24)%24)+' · 时间在走…';
    const h=((abs%24)+24)%24;
    if(h>5.5&&h<9.5&&now>S.chirpAt){ S.chirpAt=now+rnd(800,1500); sfx('chirp'); }
    if(scene.p<1) requestAnimationFrame(frame);
    else finishScene(false);
  }
  requestAnimationFrame(frame);
}
function finishScene(early){
  const sc=S.scene; if(!sc||sc.finishing) return; sc.finishing=true; sc.done=true;
  const to=sc.to, toAbs=sc.toAbs;
  $('#scPhase').textContent='时间到了 · '+phaseWord(((toAbs%24)+24)%24)+' '+hhmm(toAbs);
  sfx('ding');
  const wrap=$('#sceneWrap'), scr=$('#scrScene'), flash=$('#flash');
  wrap.classList.add('zoom'); scr.classList.add('zooming');
  setTimeout(()=>{
    flash.classList.add('white'); flash.classList.add('on');
    setTimeout(()=>{
      S.stage=to; S.vt=freshStart(); lastDrawn=-1; S.lampOff=false; S.filmSound=false; setPlaying(false);
      renderStage(true); showScreen('app');
      $('#appScroll').scrollTop=0;
      wrap.classList.remove('zoom'); scr.classList.remove('zooming');
      flash.classList.remove('on');
      S.scene=null; S.busy=false;
      drawFilm(S.vt); syncFilmAudio();
      setTimeout(()=>{ if(S.screen==='app') burstDanmaku(true); }, 450);
    }, SCENE_FLASH);
  }, SCENE_OUT);
}
function toggleLamp(){
  S.lampOff=!S.lampOff; sfx('tap');
  const sc=S.scene; if(sc){ const e=REDUCED? sc.p : easeInOut(sc.p); paintSceneAbs(lerp(sc.fromAbs,sc.toAbs,e)); }
}
let clawdTimer=0, clawdBag=[];
function rollClawd(){
  const el=$('#scClawd'); if(!el||!CLAWD_V) return;
  // 洗牌袋：六种动效每六次转场各出现一次，相邻两次必不相同
  if(!clawdBag.length){
    clawdBag=CLAWD_KEYS.slice();
    for(let i=clawdBag.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [clawdBag[i],clawdBag[j]]=[clawdBag[j],clawdBag[i]]; }
    if(clawdBag[clawdBag.length-1]===clawdCur){ [clawdBag[0],clawdBag[clawdBag.length-1]]=[clawdBag[clawdBag.length-1],clawdBag[0]]; }
  }
  clawdCur=clawdBag.pop();
  clearTimeout(clawdTimer); el.classList.remove('poke'); el.src=CLAWD_V[clawdCur]; clawdClip(el,clawdCur);
}
function pokeClawd(){
  const el=$('#scClawd'); if(!el||!CLAWD_V) return;
  el.src=CLAWD_V.shades; clawdClip(el,'shades'); el.classList.remove('poke'); void el.offsetWidth; el.classList.add('poke');
  const tag=$('#scClawdTag'); if(tag) tag.classList.add('off');
  sfx('pop'); setTimeout(()=>sfx('star'), 280);
  clearTimeout(clawdTimer); clawdTimer=setTimeout(()=>{ el.src=CLAWD_V[clawdCur]; clawdClip(el,clawdCur); el.classList.remove('poke'); }, 4800);
}
function goNext(){
  if(S.busy) return;
  if(S.stage>=STAGES.length-1){ restart(); return; }
  startTransition(S.stage+1);
}
function prevStage(){
  if(S.busy) return;
  if(S.screen!=='app') return;
  if(S.stage<=0){ toast('已经是第一站'); return; }
  jumpTo(S.stage-1);
}
function jumpTo(i){
  if(S.busy||i===S.stage||i<0||i>=STAGES.length) return;
  if(S.screen!=='app') return;
  S.busy=true; sfx('tap');
  const flash=$('#flash'); flash.classList.add('on');
  setTimeout(()=>{
    S.stage=i; S.vt=freshStart(); lastDrawn=-1; S.scrubbing=false; S.replyOpen=null; S.fast=false; $('#video').classList.remove('fast'); S.filmSound=false; setPlaying(false);
    renderStage(true);
    $('#appScroll').scrollTop=0;
    fitFilmCanvas(); drawFilm(S.vt);
    flash.classList.remove('on');
    setTimeout(()=>{ S.busy=false; burstDanmaku(true); },340);
  },280);
}
function restart(){
  if(S.busy) return; S.busy=true;
  const flash=$('#flash'); flash.classList.add('on');
  closeShare();
  setTimeout(()=>{
    S.stage=0; S.vt=0; S.liked=false; S.coined=false; S.faved=false; S.shared=0; S.userDms=0; S.catches=0;
    S.userComments=[]; S.cmtLiked={}; S.cmtReplies={}; S.replyOpen=null; S.dmOn=true; S.dmColor='w'; S.wp=0; S.editing=false; S.lampOff=false;
    S.filmHeard=false; S.filmSound=false; S.playing=true; S.fast=false; S.scrubbing=false; S.busy=false; S.scene=null;
    $('#scrHome').classList.remove('editing'); $('#video').classList.remove('paused','fast');
    $('#dmTg').textContent='弹幕 开'; $('#dmTg').classList.remove('off');
    $$('.dmc').forEach(b=>b.classList.toggle('on',b.dataset.c==='w'));
    lastDrawn=-1;
    renderStage(false); showScreen('lock');
    $('#lockInner').style.transform='none'; $('#lockInner').style.opacity='1'; $('#lockBottom').style.opacity='1';
    flash.classList.remove('on');
    setTimeout(()=>{ S.busy=false; },380);
  },300);
}

/* ================= 提示 ================= */
let toastT=null;
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('on'),1500); }
function bump(el){ el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
function hearts(b,n){ for(let i=0;i<(n||5);i++){ const h=document.createElement('span'); h.className='heart-fly'; h.textContent='♥'; h.style.setProperty('--dx',rnd(-34,34).toFixed(0)+'px'); h.style.setProperty('--rot',rnd(-24,24).toFixed(0)+'deg'); h.style.animationDelay=(i*70)+'ms'; b.appendChild(h); setTimeout(()=>h.remove(),1100); } }
function coins(b){ for(let i=0;i<4;i++){ const h=document.createElement('span'); h.className='coin-fly'; h.textContent='●'; h.style.setProperty('--dx',rnd(-28,28).toFixed(0)+'px'); h.style.setProperty('--rot',rnd(-60,60).toFixed(0)+'deg'); h.style.animationDelay=(i*70)+'ms'; b.appendChild(h); setTimeout(()=>h.remove(),1100); } }

/* ================= 分享面板 ================= */
function openShare(){ $('#shareMask').classList.add('on'); $('#shareSheet').classList.add('on'); $('#shareSheet').setAttribute('aria-hidden','false'); }
function closeShare(){ $('#shareMask').classList.remove('on'); $('#shareSheet').classList.remove('on'); $('#shareSheet').setAttribute('aria-hidden','true'); }

/* ================= 事件绑定 ================= */
function bindLock(){
  const scr=$('#scrLock'), inner=$('#lockInner'), bot=$('#lockBottom');
  let sy=null, dy=0, pid=null, cap=false;
  scr.addEventListener('pointerdown',e=>{ if(S.screen!=='lock'||S.busy) return; if(e.target.closest('.lock-noti')) return; sy=e.clientY; dy=0; pid=e.pointerId; cap=false; scr.classList.add('dragging'); });
  scr.addEventListener('pointermove',e=>{ if(sy==null) return; dy=e.clientY-sy;
    if(!cap){ if(dy>-6) return; cap=true; try{scr.setPointerCapture(pid);}catch(_){} }   // 真的往上拖了才接管指针，横着拖是选字
    const d=Math.min(0,dy); inner.style.transition='none'; bot.style.transition='none';
    inner.style.transform='translateY('+(d*0.92)+'px)'; inner.style.opacity=String(1-Math.min(1,-d/260));
    bot.style.opacity=String(1-Math.min(1,-d/120)); });
  const end=()=>{ if(sy==null) return; scr.classList.remove('dragging'); const d=dy; sy=null; pid=null;
    if(d<-72){ inner.style.transition=''; unlock(); }
    else if(cap){ inner.style.transition='transform .35s cubic-bezier(.3,1.5,.5,1),opacity .3s'; inner.style.transform='none'; inner.style.opacity='1'; bot.style.transition='opacity .3s'; bot.style.opacity='1'; }
    cap=false;
  };
  window.addEventListener('pointerup',end); window.addEventListener('pointercancel',end);
  window.addEventListener('wheel',e=>{ if(S.screen==='lock'&&e.deltaY>18) unlock(); },{passive:true});
  let nx0=0, ny0=0;
  $('#lockNoti').addEventListener('pointerdown',e=>{ nx0=e.clientX; ny0=e.clientY; });
  $('#lockNoti').addEventListener('click',e=>{ e.stopPropagation();
    if(Math.abs(e.clientX-nx0)>5||Math.abs(e.clientY-ny0)>5) return;   // 在通知上拖了一下是在选字，不算点通知
    const sel=window.getSelection&&window.getSelection();
    if(sel && !sel.isCollapsed && sel.anchorNode && e.currentTarget.contains(sel.anchorNode)){ sel.removeAllRanges(); return; }
    notiGo(); });
}
function bindHome(){
  const scr=$('#scrHome'), app=$('#appBili');
  let lp=null, fired=false;
  app.addEventListener('pointerdown',()=>{ fired=false; clearTimeout(lp); lp=setTimeout(()=>{ fired=true; S.editing=true; scr.classList.add('editing'); sfx('pop'); },460); });
  const cancel=()=>clearTimeout(lp);
  app.addEventListener('pointerup',cancel); app.addEventListener('pointerleave',cancel); app.addEventListener('pointercancel',cancel);
  app.addEventListener('click',e=>{ if(fired){ e.preventDefault(); fired=false; return; } if(S.editing){ closeEdit(); return; } openApp(); });
  app.addEventListener('contextmenu',e=>e.preventDefault());
  scr.addEventListener('click',e=>{ if(S.editing && !e.target.closest('.app-slot')) closeEdit(); });
  $('#appOpen').addEventListener('click',e=>{ e.stopPropagation(); closeEdit(); openApp(); });
  $('#appRemove').addEventListener('click',e=>{ e.stopPropagation(); sfx('pop'); toast('演示里移不掉，故事还要靠它'); closeEdit(); });
}
function doubleTapLike(){
  const h=$('#vHeart'); h.classList.remove('go'); void h.offsetWidth; h.classList.add('go');
  const b=$('#actLike'); bump(b); sfx('heart');
  if(!S.liked){ S.liked=true; renderActionCounts(true); hearts(b,4); }
}
function bindVideo(){
  const vid=$('#video'), prog=$('#vProg');
  let lastTap=0, singleTimer=null, lpTimer=null, suppressClick=false;
  let lx0=0, ly0=0;
  vid.addEventListener('pointerdown',e=>{
    if(e.target.closest('.v-bottom')||e.target.closest('.dm')) return;
    if(e.pointerType==='mouse' && e.button!==0) return;
    lx0=e.clientX; ly0=e.clientY; clearTimeout(lpTimer);
    lpTimer=setTimeout(()=>{ lpTimer=null; S.fast=true; vid.classList.add('fast'); suppressClick=true; sfx('pop'); toast('2 倍速播放，松手恢复'); },480);
  });
  vid.addEventListener('pointermove',e=>{ if(lpTimer && (Math.abs(e.clientX-lx0)>6||Math.abs(e.clientY-ly0)>6)){ clearTimeout(lpTimer); lpTimer=null; } });
  const lpEnd=()=>{ clearTimeout(lpTimer); if(S.fast){ S.fast=false; vid.classList.remove('fast'); setTimeout(()=>{ suppressClick=false; },80); } };
  vid.addEventListener('pointerup',lpEnd); vid.addEventListener('pointercancel',lpEnd); vid.addEventListener('pointerleave',lpEnd);
  vid.addEventListener('click',e=>{
    if(e.target.closest('.v-bottom')||e.target.closest('.dm')) return;
    const sel=window.getSelection&&window.getSelection();
    if(sel && !sel.isCollapsed && sel.anchorNode && vid.contains(sel.anchorNode)){ sel.removeAllRanges(); return; }   // 视频上还留着选区时，这一下只用来清掉选区，不切换播放
    if(suppressClick){ suppressClick=false; return; }
    const now=performance.now();
    if(now-lastTap<300){ clearTimeout(singleTimer); lastTap=0; doubleTapLike(); }
    else { lastTap=now; singleTimer=setTimeout(()=>{ if(S.screen==='app'&&!S.scrubbing) togglePlay(); },270); }
  });
  // 进度条：点按 + 拖动擦洗
  let dragging=false;
  const fromEvent=e=>{ const r=prog.getBoundingClientRect(); S.vt=clamp((e.clientX-r.left)/r.width,0,1)*FILM_DUR; lastDrawn=-1; drawFilm(S.vt); };
  prog.addEventListener('pointerdown',e=>{ e.stopPropagation(); dragging=true; S.scrubbing=true; try{prog.setPointerCapture(e.pointerId);}catch(_){} fromEvent(e); });
  prog.addEventListener('pointermove',e=>{ if(!dragging) return; e.stopPropagation(); fromEvent(e); });
  const endDrag=e=>{ if(!dragging) return; dragging=false; S.scrubbing=false; e.stopPropagation(); };
  prog.addEventListener('pointerup',endDrag); prog.addEventListener('pointercancel',endDrag);
  // 弹幕开关与颜色
  $('#dmTg').addEventListener('click',e=>{ e.stopPropagation(); S.dmOn=!S.dmOn; $('#dmTg').classList.toggle('off',!S.dmOn); $('#dmTg').textContent=S.dmOn?'弹幕 开':'弹幕 关'; setDmPaused(); sfx('tap'); });
  $$('#dmColors .dmc').forEach(b=>b.addEventListener('click',e=>{ e.stopPropagation(); S.dmColor=b.dataset.c; $$('#dmColors .dmc').forEach(x=>x.classList.toggle('on',x===b)); sfx('tap'); toast('弹幕颜色：'+(S.dmColor==='w'?'白':S.dmColor==='r'?'红':'蓝')); }));
  // 发送弹幕 + 快捷弹幕
  $('#dmSend').addEventListener('click',()=>sendDanmaku());
  $('#dmText').addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); sendDanmaku(); } });
  $$('#dmQuick button').forEach(b=>b.addEventListener('click',()=>sendDanmaku(b.textContent)));
  // 五个互动按键
  $('#actLike').addEventListener('click',()=>{ const b=$('#actLike'); S.liked=!S.liked; bump(b); renderActionCounts(true); if(S.liked){ sfx('heart'); hearts(b,5); } else sfx('tap'); });
  $('#actCoin').addEventListener('click',()=>{ const b=$('#actCoin'); S.coined=!S.coined; bump(b); renderActionCounts(true); if(S.coined){ sfx('coin'); coins(b); toast('投币成功，感谢支持'); } else { sfx('tap'); toast('已收回硬币'); } });
  $('#actFav').addEventListener('click',()=>{ const b=$('#actFav'); S.faved=!S.faved; bump(b); renderActionCounts(true); sfx('pop'); toast(S.faved?'已收藏到「默认收藏夹」':'已取消收藏'); });
  $('#upFollow').addEventListener('click',e=>{ e.stopPropagation(); const b=$('#upFollow'); const on=b.classList.toggle('on'); b.textContent=on?'已关注':'＋ 关注'; sfx('pop'); toast(on?'已关注 Quanta':'已取消关注'); });
  $('#actShare').addEventListener('click',()=>{ bump($('#actShare')); sfx('tap'); openShare(); });
  $('#actCmt').addEventListener('click',()=>{ const y=$('#cmt').offsetTop-60; $('#appScroll').scrollTo({top:y,behavior:'smooth'}); setTimeout(()=>$('#cmtText').focus(),450); });
  $('#shareMask').addEventListener('click',closeShare); $('#shareCancel').addEventListener('click',closeShare);
  $$('#shareSheet [data-share]').forEach(b=>b.addEventListener('click',()=>{
    const k=b.dataset.share;
    if(k==='copy'){
      let ok=false;
      try{ if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(location.href); ok=true; } }catch(e){}
      sfx('pop'); closeShare(); toast(ok?'链接已复制':'这是本地文件，直接分享就行');
    } else { S.shared++; renderActionCounts(true); sfx('pop'); closeShare(); toast(k==='wx'?'已转发给微信好友':'已转发给 QQ 好友'); }
  }));
  // 发评论
  $('#cmtSend').addEventListener('click',()=>{ const inp=$('#cmtText'), t=inp.value.trim(); if(!t){toast('写点什么再发吧'); return;} S.userComments.push({name:'你',av:'你',cls:'me',text:t,likes:0}); inp.value=''; renderComments(false); renderActionCounts(false); sfx('pop'); toast('评论已发布'); });
  $('#cmtText').addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); $('#cmtSend').click(); } });
  // 图表卡：左右滑切站
  const card=$('#chartCard'); let cx0=null, cy0=null, cm=0;
  card.addEventListener('pointerdown',e=>{ if(e.target.closest('button,input')) return; if(e.pointerType==='mouse'&&e.button!==0) return; cx0=e.clientX; cy0=e.clientY; cm=0; });
  card.addEventListener('pointermove',e=>{ if(cx0==null) return; cm=Math.max(cm,Math.abs(e.clientX-cx0),Math.abs(e.clientY-cy0)); });
  const cEnd=e=>{ if(cx0==null) return; const dx=e.clientX-cx0, dy=e.clientY-cy0; cx0=null; if(Math.abs(dx)>64 && Math.abs(dx)>Math.abs(dy)*1.4){ if(dx<0){ if(S.stage<STAGES.length-1) jumpTo(S.stage+1); else toast('已经是最后一站'); } else { prevStage(); } } };
  card.addEventListener('pointerup',cEnd); card.addEventListener('pointercancel',()=>{ cx0=null; });
}
function bindScene(){
  const scr=$('#scrScene'); let sx=null, sy=null, moved=false;
  scr.addEventListener('pointerdown',e=>{
    const sc=S.scene; if(!sc||sc.finishing) return;
    sx=e.clientX; sy=e.clientY; moved=false;
    if(e.target.closest && (e.target.closest('#scLamp,.sc-lamp-hit')||e.target.closest('#scClawd'))) return;   // 台灯和 Clawd 不拖时间
    sc.held=true; sc.holdP=sc.p;
    try{ scr.setPointerCapture(e.pointerId); }catch(_){}
  });
  scr.addEventListener('pointermove',e=>{
    const sc=S.scene; if(!sc||sx==null||!sc.held) return;
    const dx=e.clientX-sx, dy=e.clientY-sy;
    if(Math.abs(dx)>7||Math.abs(dy)>7) moved=true;
    if(moved && Math.abs(dx)>Math.abs(dy)*0.6) sc.p=clamp(sc.holdP+dx/300,0,1);
  });
  const end=e=>{
    const sc=S.scene; if(!sc||sx==null) return; sx=null;
    if(sc.held){ sc.held=false; sc.t0=performance.now()-sc.p*sc.dur; }
    if(!moved){
      const lamp=(e.target&&e.target.closest)? e.target.closest('#scLamp,.sc-lamp-hit') : null;
      const clawd=(e.target&&e.target.closest)? e.target.closest('#scClawd') : null;
      if(lamp) toggleLamp(); else if(clawd) pokeClawd(); else finishScene(true);
    }
    moved=false;
  };
  scr.addEventListener('pointerup',end);
  scr.addEventListener('pointercancel',()=>{ const sc=S.scene; if(sc){ sc.held=false; sc.t0=performance.now()-sc.p*sc.dur; } sx=null; });
}
function bindKeys(){
  window.addEventListener('keydown',e=>{
    const t=e.target, tag=(t&&t.tagName)||''; if(tag==='INPUT'||tag==='TEXTAREA') return;
    if(S.screen==='lock'){ if(e.key==='ArrowUp'||e.key==='Enter'||e.key===' '){ e.preventDefault(); unlock(); } return; }
    if(e.key===' '){ e.preventDefault(); if(S.screen==='app') togglePlay(); }
    else if(e.key==='ArrowRight'){ e.preventDefault(); if(S.screen==='app'&&!S.busy){ if(S.stage<STAGES.length-1) startTransition(S.stage+1); else toast('已经是最后一站'); } }
    else if(e.key==='ArrowLeft'){ e.preventDefault(); if(S.screen==='app'&&!S.busy) prevStage(); }
    else if(e.key==='m'||e.key==='M'){ toggleMusic(); }
    else if(e.key==='r'||e.key==='R'){ if(!S.busy) restart(); }
  });
}
function bindTilt(){
  if(window.innerWidth<=880) return;
  const wrap=$('#phoneWrap'), phone=$('#phone'); let raf=0, tx=0, ty=0, down=false;
  window.addEventListener('pointerdown',e=>{ if(e.pointerType==='mouse') down=true; });
  const up=()=>{ down=false; };
  window.addEventListener('pointerup',up); window.addEventListener('pointercancel',up);
  window.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse') return;
    if(down||e.buttons) return;   // 按住鼠标拖选文字时不倾斜，手机一直在动会把选区抖没
    const r=wrap.getBoundingClientRect();
    const nx=clamp((e.clientX-(r.left+r.width/2))/(r.width*1.9),-1,1), ny=clamp((e.clientY-(r.top+r.height/2))/(r.height*1.9),-1,1);
    tx=-ny*2.4; ty=nx*3.6;
    if(!raf) raf=requestAnimationFrame(()=>{ raf=0; if(down) return; phone.style.transform='scale(var(--s)) rotateX('+tx.toFixed(2)+'deg) rotateY('+ty.toFixed(2)+'deg)'; });
  });
  wrap.addEventListener('pointerleave',()=>{ phone.style.transform=''; });
}
function fitPhone(){
  const mob=window.innerWidth<=880;
  if(mob){ document.documentElement.style.setProperty('--s',1); return; }
  const availH=window.innerHeight-64, availW=window.innerWidth-560;
  const s=Math.min(1, availH/888, availW/436);
  document.documentElement.style.setProperty('--s', Math.max(.5,s).toFixed(3));
}
function fitScene(){
  const scr=$('#scrScene'), hint=$('#scHint'); if(!scr) return;
  const w=scr.clientWidth, h=scr.clientHeight; if(!w||!h) return;
  let sc=Math.min(w/390, h/844);
  // 底部操作提示会盖住桌角：视口不够高时把整块舞台再收一点，让桌面和 Clawd 停在提示条上方
  if(hint && hint.offsetParent){
    const top=hint.offsetTop-8, maxSc=(top-h/2)/351;   // 舞台居中时内容最低点（设计稿 y=773）= h/2 + 351·sc
    if(maxSc>0.3 && maxSc<sc) sc=maxSc;
  }
  scr.style.setProperty('--sc', Math.max(.3, sc).toFixed(4));
}
function onResize(){ fitPhone(); fitScene(); fitFilmCanvas(); lastDrawn=-1; if(S.screen==='app') drawFilm(S.vt); }
function bindAll(){
  $('#btnBack').addEventListener('click',backHome);
  $('#btnNext').addEventListener('click',goNext);
  $('#btnRestart').addEventListener('click',restart);
  $('#btnMusic').addEventListener('click',toggleMusic);
  $('#btnMusicM').addEventListener('click',toggleMusic);
  $('#btnMusicA').addEventListener('click',toggleMusic);
  $('#phoneFace').addEventListener('transitionend',()=>{ if(S.screen==='app'){ fitFilmCanvas(); lastDrawn=-1; drawFilm(S.vt); } });
  window.addEventListener('resize',onResize);
}

/* ================= 启动 ================= */
function boot(){
  // 整页禁止选中文字（输入框除外，方便打字时选取 / 修改）
  document.addEventListener('selectstart',e=>{ if(!(e.target&&e.target.closest&&e.target.closest('input,textarea'))) e.preventDefault(); });
  { const cl=$('#scClawd'); if(cl) clawdClip(cl,clawdCur); }
  $('#lockSvg').innerHTML=scenerySvg('lk',{stars:28,seed:7});
  $('#homeSvg').innerHTML=scenerySvg('hm',{stars:22,seed:19});
  $('#scSvg').innerHTML=sceneSvg();
  buildStations(); bindAll(); bindLock(); bindHome(); bindVideo(); bindScene(); bindKeys(); bindTilt(); fitPhone();
  filmSrc=$('#stage');
  try{ filmOK=!!(window.__film && typeof window.__film.render==='function' && filmSrc && filmSrc.getContext); }catch(e){ filmOK=false; }
  renderStage(false); showScreen('lock');
  if(filmOK){ try{ window.__film.render(0); }catch(e){} }
  applyMusic();
  fitFilmCanvas();
  startDanmakuLoop();
  setInterval(()=>{ if(S.screen==='app'&&S.playing&&performance.now()>S.subLockUntil){ setSub((S.subIdx+1)%SUBS.length); } },4600);
  // 首次手势后启动声音（并允许短片原声）
  const kick=()=>{ S.audioUnlocked=true; initAudio(); window.removeEventListener('pointerdown',kick); window.removeEventListener('keydown',kick); };
  window.addEventListener('pointerdown',kick); window.addEventListener('keydown',kick);
  requestAnimationFrame(vloop);
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();

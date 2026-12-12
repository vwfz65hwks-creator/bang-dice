/* 砰！骰子版 — 遊戲規則核心（伺服器與瀏覽器共用） */
(function(root){
'use strict';
const ROLES={s:'警長',d:'副警長',o:'歹徒',r:'叛徒'};
const GOAL={s:'消滅所有歹徒與叛徒',d:'保護警長，消滅歹徒與叛徒',o:'殺死警長',r:'成為最後的倖存者'};
const SET={4:'sroo',5:'srood',6:'sroood',7:'srooodd',8:'srrooodd'};
const TGT={d:'r',r:'o',o:'d'};
const GOAL3={d:'親手消滅叛徒',r:'親手消滅歹徒',o:'親手消滅副警長'};
const CH={
bart:{n:'巴特·卡西迪',l:8,d:'受到射擊或格林機槍傷害時，可改拿一支箭代替扣命（不可拿最後一支；印第安人與炸藥無效）。可在牌桌上切換是否自動使用。'},
blackjack:{n:'黑傑克',l:8,d:'可重擲炸藥（但擲出 3 顆以上時不行）。'},
calamity:{n:'卡拉米蒂·珍妮特',l:8,d:'射擊 1 與射擊 2 可互相當作對方使用。'},
gringo:{n:'艾爾·格林戈',l:7,d:'有玩家讓你失去生命時，對方必須拿一支箭（印第安人與炸藥不算）。'},
jesse:{n:'傑西·瓊斯',l:9,d:'生命 4 以下時，對自己使用啤酒回復 2 命。'},
jourdonnais:{n:'喬杜納',l:7,d:'每次印第安人攻擊最多只失去 1 命。'},
kit:{n:'基特·卡爾森',l:7,d:'每顆格林機槍，可丟掉任一玩家（含自己）一支箭。'},
lucky:{n:'幸運杜克',l:8,d:'可多擲一次，每回合最多擲 4 次。'},
paul:{n:'保羅·雷格雷',l:9,d:'不會受到格林機槍傷害。'},
pedro:{n:'佩德羅·拉米雷茲',l:8,d:'每失去 1 命，可丟掉自己一支箭（自動，生命仍會失去）。'},
rose:{n:'蘿絲·杜蘭',l:9,d:'射擊 1 可打最遠 2 位的玩家，射擊 2 可打 2 到 3 位遠的玩家。'},
sid:{n:'席德·凱徹姆',l:8,d:'回合開始時，任一玩家（可選自己）回復 1 命。'},
slab:{n:'殺手斯萊布',l:8,d:'每回合一次，可用啤酒讓一個射擊加倍（同一目標扣 2 命），該啤酒不回血。'},
suzy:{n:'蘇西·拉法耶特',l:8,d:'回合結束時，若沒有擲出任何射擊 1 或射擊 2，回復 2 命。'},
vulture:{n:'禿鷹山姆',l:9,d:'每當其他玩家被淘汰，你回復 2 命。如果你自己和其他玩家同時被淘汰，這個能力不會觸發。'},
willy:{n:'小子威利',l:8,d:'只需 2 顆格林機槍就能啟動（每回合僅一次）。'}};
const F=[{e:'🏹',n:'印第安箭',c:'#3a7d44'},{e:'🧨',n:'炸藥',c:'#b03a2e'},{e:'🎯',n:'射擊',s:'1',c:'#3b3b3b'},{e:'🎯',n:'射擊',s:'2',c:'#555'},{e:'🍺',n:'啤酒',c:'#c9801a'},{e:'🔫',n:'格林機槍',c:'#2c6fb7'}];

const VERSION='v8';
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const log=(st,m)=>{st.log.push(m);if(st.log.length>30)st.log.shift()};
/* ---------- 遊戲邏輯 ---------- */
const cur=st=>st.players[st.turn];
const cnt=(st,f)=>st.dice.filter(x=>x==f).length;
const ev=(st,o)=>{st.evn=(st.evn||0)+1;(st.evs=st.evs||[]).push(Object.assign({id:st.evn},o));if(st.evs.length>24)st.evs.shift()};
function start(st){
  const n=st.players.length,three=n==3;
  const rs=shuf((three?'dor':SET[n]).split('')),cs=shuf(Object.keys(CH));
  st.three=three;
  st.players.forEach((p,i)=>{p.role=rs[i];p.ch=cs[i];p.max=p.life=CH[p.ch].l+(p.role=='s'?2:0);p.arrows=0;p.alive=true;p.auto=true});
  st.status='play';st.pile=9;st.winner='';st.log=[];st.newDead=[];st.goal=-1;
  st.turn=st.players.findIndex(p=>p.role==(three?'d':'s'));
  newTurn(st);log(st,three?'三人局開始，副警長先手！':'遊戲開始，警長先手！');
}
function newTurn(st){
  st.dice=[-1,-1,-1,-1,-1];st.rolls=0;st.asg=[];st.slab=0;st.queue=[];st.fresh=[];
  const P=cur(st);st.max=P.ch=='lucky'?4:3;st.phase='roll';
  if(P.ch=='sid'){st.phase='pre';st.queue=[7];skipq(st)}
}
function endTurn(st){
  if(st.status!='play')return;
  let t=st.turn;do{t=(t+1)%st.players.length}while(!st.players[t].alive);
  st.turn=t;newTurn(st);
}
function finish(st){
  const P=cur(st);
  if(P.alive&&P.ch=='suzy'&&cnt(st,2)+cnt(st,3)==0){const b=P.life;P.life=Math.min(P.max,P.life+2);if(P.life>b)ev(st,{t:'skill',who:st.turn,skill:'suzy',n:P.life-b});log(st,P.name+'（蘇西）沒有射擊，回復 2 命')}
  endTurn(st);
}
function checkWin(st){
  const al=st.players.filter(p=>p.alive);let w='';
  if(st.three){
    if(st.goal>=0)w=ROLES[st.players[st.goal].role]+'（'+st.players[st.goal].name+'）';
    else if(al.length==1)w=ROLES[al[0].role]+'（'+al[0].name+'）';
    else if(!al.length)w='無人';
  }else if(!al.some(p=>p.role=='s'))w=(al.length==1&&al[0].role=='r')?'叛徒':'歹徒';
  else if(!al.some(p=>p.role=='o'||p.role=='r'))w='警長與副警長';
  if(w){st.status='over';st.winner=w;log(st,'遊戲結束：'+w+'獲勝')}
}
function settle(st){
  const nd=st.newDead;st.newDead=[];
  if(!nd.length||st.status!='play')return;
  st.players.forEach((p,i)=>{if(p.alive&&p.ch=='vulture'){const b=p.life;p.life=Math.min(p.max,p.life+nd.length*2);if(p.life>b)ev(st,{t:'skill',who:i,skill:'vulture',n:p.life-b});log(st,p.name+'（禿鷹）回復生命')}});
  checkWin(st);
}
function take(st,i,why,from){const p=st.players[i];p.arrows++;st.pile--;if(why)ev(st,{t:'arrow',to:i,from:from,why:why});if(st.pile<=0)indian(st)}
function indian(st){
  log(st,'印第安人攻擊！依箭數扣命');ev(st,{t:'indian'});
  const dm=st.players.map(p=>p.alive?(p.ch=='jourdonnais'?Math.min(1,p.arrows):p.arrows):0);
  st.players.forEach((p,i)=>{if(p.alive&&p.ch=='jourdonnais'&&p.arrows>1){ev(st,{t:'skill',who:i,skill:'jour',n:p.arrows-1});log(st,p.name+'（喬杜納）印第安人只讓他失去 1 命')}});
  st.players.forEach(p=>p.arrows=0);st.pile=9;
  dm.forEach((n,i)=>{if(n)hurt(st,i,n,-1,'ind')});
  settle(st);
}
function hurt(st,i,n,src,kind){
  const p=st.players[i];if(!p.alive)return;
  const shot=kind=='bull'||kind=='gat';let lost=0;
  for(let k=0;k<n;k++){
    if(p.ch=='bart'&&p.auto&&shot&&st.pile>1){take(st,i);ev(st,{t:'bart',to:i,from:src});log(st,p.name+'（巴特）拿箭抵擋傷害');continue}
    lost++;
  }
  p.life-=lost;
  if(lost){ev(st,{t:'dmg',from:src,to:i,n:lost,kind:kind,life:Math.max(0,p.life),dead:p.life<=0});log(st,(src>=0&&src!=i?st.players[src].name+' → ':'')+p.name+' −'+lost+' 命'+(kind=='ind'?'（印第安人）':kind=='dyn'?'（炸藥）':kind=='gat'?'（格林機槍）':'（射擊）'))}
  if(lost&&p.ch=='pedro'){const d=Math.min(lost,p.arrows);p.arrows-=d;st.pile+=d;if(d>0){ev(st,{t:'skill',who:i,skill:'pedro',n:d});log(st,p.name+'（佩德羅）丟掉 '+d+' 支箭')}}
  if(lost&&p.ch=='gringo'&&shot&&src>=0&&src!=i&&st.players[src].alive){take(st,src,'gringo',i);log(st,st.players[src].name+' 因艾爾·格林戈被迫拿箭')}
  if(p.life<=0){
    p.life=0;p.alive=false;st.pile+=p.arrows;p.arrows=0;st.newDead.push(i);(st.fresh=st.fresh||[]).push(i);
    log(st,p.name+' 被淘汰（'+ROLES[p.role]+'）');
    if(st.three&&src>=0&&TGT[st.players[src].role]==p.role)st.goal=src;
  }
}
function roll(st,keep){
  const P=cur(st),first=st.rolls==0,fresh=[];
  const lk=st.dice.map(d=>d==1&&!(P.ch=='blackjack'&&cnt(st,1)<3));
  for(let i=0;i<5;i++)if(first||(!keep[i]&&!lk[i])){st.dice[i]=Math.floor(Math.random()*6);fresh.push(i)}
  st.rolls++;
  log(st,P.name+' 擲骰：'+st.dice.map(d=>F[d].e).join(' '));
  const na=fresh.filter(i=>st.dice[i]==0).length;
  for(let k=0;k<na&&st.status=='play'&&P.alive;k++)take(st,st.turn);
  if(st.status!='play')return;
  if(!P.alive)return endTurn(st);
  if(cnt(st,1)>=3||st.rolls>=st.max)resolve(st);
}
function resolve(st){
  const P=cur(st);
  if(cnt(st,1)>=3){log(st,P.name+' 炸藥爆炸，失去 1 命');hurt(st,st.turn,1,-1,'dyn');settle(st)}
  if(st.status!='play')return;
  if(!P.alive)return endTurn(st);
  st.asg=[];st.slab=0;st.phase='bull';
  st.queue=[...Array(cnt(st,2)).fill(2),...Array(cnt(st,3)).fill(3)];
  skipq(st);
}
function targets(st,k){
  const al=st.players.map((p,i)=>i).filter(i=>st.players[i].alive),n=al.length,a0=al.indexOf(st.turn),P=cur(st);
  if(k==4||k==7)return al;
  if(k==6)return al.filter(i=>st.players[i].arrows>0);
  if(k==8)return st.asg.map(a=>a.j);
  let D=k==2?[1]:[2];
  if(k==3&&n<=3)D=[1];
  if(P.ch=='calamity')D=n<=3?[1]:[1,2];
  if(P.ch=='rose')D=k==2?[1,2]:(n<=3?[1,2]:[2,3]);
  const ring=st.players.map((p,i)=>i).filter(i=>st.players[i].alive||(st.fresh||[]).includes(i)),r0=ring.indexOf(st.turn),rn=ring.length;
  return al.filter(i=>{if(i==st.turn)return false;const d=Math.abs(ring.indexOf(i)-r0);return D.includes(Math.min(d,rn-d))});
}
function skipq(st){
  while(st.queue.length&&!targets(st,st.queue[0]).length)st.queue.shift();
  if(!st.queue.length)done(st);
}
function done(st){
  if(st.status!='play')return;
  const P=cur(st);if(!P.alive)return endTurn(st);
  const ph=st.phase;
  if(ph=='pre'){st.phase='roll';return}
  if(ph=='bull'&&P.ch=='slab'&&cnt(st,4)>0&&st.asg.length&&!st.slab){st.phase='slab';st.queue=[8];return}
  if(ph=='bull'||ph=='slab'){
    st.asg.forEach(a=>hurt(st,a.j,a.n,st.turn,'bull'));st.asg=[];settle(st);
    if(st.status!='play')return;
    if(!P.alive)return endTurn(st);
    st.bl=P.life;st.phase='beer';st.queue=Array(Math.max(0,cnt(st,4)-(st.slab?1:0))).fill(4);
    return skipq(st);
  }
  if(ph=='beer'){
    if(cnt(st,5)>=(P.ch=='willy'?2:3)){
      log(st,'格林機槍！其他人各失去 1 命');ev(st,{t:'gatling',from:st.turn});if(P.ch=='willy'&&cnt(st,5)==2){ev(st,{t:'skill',who:st.turn,skill:'willy'});log(st,P.name+'（威利）只用 2 顆格林機槍就啟動')}st.pile+=P.arrows;P.arrows=0;
      st.players.forEach((p,i)=>{if(i!=st.turn&&p.alive){if(p.ch=='paul'){ev(st,{t:'skill',who:i,skill:'paul'});log(st,p.name+'（保羅）不受格林機槍傷害')}else hurt(st,i,1,st.turn,'gat')}});
      settle(st);if(st.status!='play')return;
    }
    if(P.ch=='kit'&&cnt(st,5)>0){st.phase='kit';st.queue=Array(cnt(st,5)).fill(6);return skipq(st)}
    return finish(st);
  }
  if(ph=='kit')return finish(st);
}
function act(st,j){
  const k=st.queue.shift(),P=cur(st),T=j>=0?st.players[j]:null;
  if(k==2||k==3){const a=st.asg.find(x=>x.j==j);a?a.n++:st.asg.push({j,n:1});log(st,P.name+' 瞄準 '+T.name)}
  else if(k==4){const g=(P.ch=='jesse'&&j==st.turn&&st.bl<=4)?2:1;if(g==2)ev(st,{t:'skill',who:st.turn,skill:'jesse'});const b0=T.life;T.life=Math.min(T.max,T.life+g);ev(st,{t:'heal',from:st.turn,to:j,n:T.life-b0,src:'beer'});log(st,P.name+' 讓 '+T.name+' 喝啤酒 +'+(T.life-b0)+' 命')}
  else if(k==6&&j>=0){T.arrows--;st.pile++;ev(st,{t:'kit',from:st.turn,to:j});log(st,P.name+'（基特）丟掉 '+T.name+' 的一支箭')}
  else if(k==7){const b1=T.life;T.life=Math.min(T.max,T.life+1);ev(st,{t:'heal',from:st.turn,to:j,n:T.life-b1,src:'sid'});log(st,P.name+'（席德）讓 '+T.name+' 回復 1 命')}
  else if(k==8&&j>=0){st.asg.find(x=>x.j==j).n++;st.slab=1;log(st,P.name+'（斯萊布）用啤酒加倍射擊 '+T.name)}
  if(st.status!='play')return;
  skipq(st);
}

/* ---------- 電腦玩家 ---------- */
function isFoe(st,a,b){
  if(a==b)return false;
  const ra=st.players[a].role,rb=st.players[b].role;
  if(st.three)return TGT[ra]==rb;
  if(ra=='s'||ra=='d')return rb=='o'||rb=='r';
  if(ra=='o')return rb=='s'||rb=='d';
  return true;
}
function botMove(st){
  const P=cur(st);
  if(st.phase=='roll'){
    if(st.rolls==0)return roll(st,[0,0,0,0,0]);
    const bj=P.ch=='blackjack'&&cnt(st,1)<3;
    const keep=st.dice.map(d=>(d==0||(bj&&d==1))?0:1);
    if(keep.every(x=>x))return resolve(st);
    return roll(st,keep);
  }
  if(!st.queue.length)return;
  const q=st.queue[0],t=targets(st,q);
  if(q==8)return act(st,-1);
  const foe=t.filter(i=>isFoe(st,st.turn,i)),ally=t.filter(i=>!isFoe(st,st.turn,i));
  let pool;
  if(q==4||q==7){const miss=i=>st.players[i].max-st.players[i].life;pool=t.slice().sort((x,y)=>(isFoe(st,st.turn,x)-isFoe(st,st.turn,y))||(miss(y)-miss(x)));return act(st,pool[0])}
  if(q==6){pool=t.filter(i=>isFoe(st,st.turn,i)==(i!=st.turn)&&i!=st.turn);if(!pool.length)pool=t;return act(st,pool[0])}
  pool=foe.length?foe:t;return act(st,pool[Math.floor(Math.random()*pool.length)]);
}

const API={VERSION,ROLES,GOAL,GOAL3,F,CH,TGT,SET,start,roll,resolve,act,endTurn,botMove,cur,cnt,targets,log};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.G=API;
})(this);

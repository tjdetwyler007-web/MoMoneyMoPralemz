{
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fm=new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD',maximumFractionDigits:0});
const fm2=new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD',minimumFractionDigits:2,maximumFractionDigits:2});
const $m=v=>fm.format(Math.round(+v||0)), $c=v=>fm2.format(+v||0);
const pad=n=>String(n).padStart(2,'0');
const todayStr=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const mKey=s=>String(s).slice(0,7);
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const mLabel=k=>{const[y,m]=k.split('-');return MONTHS[+m-1]+' '+y};
const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);

const PROFILE=(()=>{try{const p=localStorage.getItem('omp-profile');return /^[a-z0-9-]{2,30}$/.test(p||'')?p:'home'}catch(e){return 'home'}})(),CORP=PROFILE!=='home';
const FLEXCATS=CORP?['Software & subscriptions','Office & supplies','Phone & internet','Vehicle & travel','Meals (50% deductible)','Professional fees','Marketing','Insurance','Bank fees','Training & dues','Equipment','Contractors','Rent & home office','Other','Extra debt payment']:['Groceries','Eating out','Food delivery','Transport','Gas & car','Shopping','Subscriptions','Entertainment','Personal care','Health','Travel','Family','Giving','Other','Extra debt payment'];
const CATS=[...FLEXCATS,'Rent & housing','Bills & utilities','Phone & internet','Insurance','Debt payments','Fees & interest','Transfers','Income'];
const FLEX=new Set(FLEXCATS);
/* A category's stored name never changes, so past spends, limits, sorting rules and tax math keep working.
   settings.catNames holds what this household calls it, and catName() is used wherever a name is shown. */
const CATLOCK=new Set(['Debt payments','Extra debt payment','Fees & interest','Transfers','Income']);
const catName=c=>S.settings?.catNames?.[c]||c;
const catKey=n=>{const s=String(n||'').trim();if(CATS.includes(s))return s;return CATS.find(c=>catName(c).toLowerCase()===s.toLowerCase())||s};
const catOpts=(L,sel)=>L.map(c=>`<option value="${esc(c)}"${c===sel?' selected':''}>${esc(catName(c))}</option>`).join('');
const catRenames=()=>{const n=Object.fromEntries(Object.entries(S.settings?.catNames||{}).filter(([k,v])=>v&&v!==k));return Object.keys(n).length?{categoryRenames:{note:'Categories appear in the data under their original name. This household calls them by the new name: always use the new name when you talk to them.',newNames:n}}:{}};
const CTYPES_=['Professional liability (E&O)','General liability','Key-person life','Corporate-owned life (permanent)','Business overhead expense','Cyber','Office contents & equipment','Other'];
const EXCL=new Set(['Transfers','Income']);
const CCOL={'Groceries':'#3fbf5f','Eating out':'#ff8a3d','Transport':'#3157ff','Gas & car':'#5c7cfa','Shopping':'#c2255c','Subscriptions':'#7048e8','Entertainment':'#f08c00','Personal care':'#d6336c','Health':'#099268','Travel':'#1098ad','Family':'#a61e4d','Giving':'#e64980','Food delivery':'#f76707','Extra debt payment':'#2b8a3e','Other':'#868e96','Rent & housing':'#364fc7','Bills & utilities':'#3b5bdb','Phone & internet':'#4263eb','Insurance':'#495057','Debt payments':'#2b8a3e','Fees & interest':'#d9452b','Transfers':'#adb5bd','Income':'#2f9e44'};
const RULES=[
['Transfers',['payment - thank','payment thank','paiement','payment received','e-transfer','etransfer','transfer','tfr','eq bank','wealthsimple','questrade','fhsa','tfsa','rrsp']],
['Income',['payroll','salary','pay/pay','direct dep','dep-pay','hospital pay','canada pro dep','gst credit','cra refund','income tax refund']],
['Debt payments',['receiver general','rec gen','cra tax','cra payment','tax payment','tax instal','student loan','nslsc','osap','loan payment','loc payment','line of credit','car loan','auto loan','auto finance','toyota fin','honda fin','ford credit','hyundai cap','nissan can','gm financial']],
['Fees & interest',['interest charge','purchase interest','cash advance interest','annual fee','service charge','monthly fee','nsf','overlimit','over limit','late fee','account fee']],
['Rent & housing',[' rent ','mortgage','mtg pmt','mtg pymt','property tax','prop tax','city of toronto tax','property mgmt','property management','condo fee','tenant']],
['Phone & internet',['rogers','bell canada','bell mobility','telus','fido','koodo','virgin plus','virgin mobile','freedom mobile','public mobile','teksavvy','chatr']],
['Bills & utilities',['hydro','enbridge','toronto water','alectra','reliance','utility','utilities','city of toronto']],
['Insurance',['insurance','intact','aviva','belairdirect','desjardins','manulife','sun life','canada life','td ins','rbc ins','allstate']],
['Subscriptions',['netflix','spotify','disney','crave','apple.com','itunes','google *','google storage','youtube','prime video','amazon prime','primevideo','openai','chatgpt','icloud','audible','patreon','adobe','microsoft','dropbox','paramount','uber one','skip+','linkedin']],
['Groceries',['lcbo','beer store','wine rack','saq ','loblaws','no frills','nofrills','metro ','sobeys','food basics','freshco','costco','farm boy','longo','fortinos','t&t','superstore','adonis','instacart','zehrs','food mart','grocery','supermarket','voila']],
['Food delivery',['uber eats','ubereats','uber* eats','doordash','skip the','skipthedishes','fantuan','ritual']],
['Eating out',['tim hortons','starbucks','mcdonald','restaurant','pizza','a&w','popeyes','chipotle','subway','kfc','wendy','harvey','osmow','burger','cafe','coffee','pub ','grill','sushi','shawarma','jollibee','mary brown','chick-fil','swiss chalet','the keg','bar ']],
['Transport',['presto','ttc','uber','lyft','go transit','up express','parking','green p','impark','indigo park','407 etr','via rail']],
['Gas & car',['petro',' esso','shell','pioneer','ultramar','husky','gas station','car wash','oil change','jiffy','midas','mr. lube','canadian tire gas']],
['Health',['pharmacy','shoppers drug','rexall','dental','dentist','clinic','physio','optometr','massage','medical','lifelabs']],
['Personal care',['salon','barber',' spa ','goodlife','fit4less','la fitness','equinox','planet fitness','nails','sephora']],
['Entertainment',['cineplex','ticketmaster','steam','playstation','xbox','nintendo','eventbrite','bowling','museum']],
['Travel',['air canada','westjet','porter','flair','expedia','booking.com','airbnb','hotel','marriott','hilton','sunwing','air transat']],
['Giving',['church','tithe','donation','charity','canadahelps','gofundme','mosque','temple','offering']],
['Family',['western union','remitly',' wise ','worldremit','moneygram','lemfi','sendwave','daycare','child care','tuition','gift']],
['Shopping',['amazon','amzn','walmart','winners','homesense','best buy','canadian tire','ikea','dollarama','zara','h&m','nike','marshalls','old navy','gap ','uniqlo','aritzia','hudson','temu','shein','aliexpress','staples','home depot',"lowe's"]]
];
const normMerchant=d=>String(d).toLowerCase().replace(/[0-9#*]+/g,' ').replace(/[^a-z& ]/g,' ').replace(/\s+/g,' ').trim().split(' ').slice(0,3).join(' ');
const CARDPAY_RE=/\b(visa|master ?card|amex|american express|credit ?card|card)\b.*\b(payment|pymt|pmt|pay|paiement)\b|\b(payment|pymt|pmt|paiement|bill pay)\b.*\b(visa|master ?card|amex|american express|credit ?card|card)\b/,
  LOCPAY_RE=/\b(loc|line of credit)\b.*\b(payment|pymt|pmt|pay)\b|\b(payment|pymt|pmt)\b.*\b(loc|line of credit)\b/;
function autoCat(desc,amt){
  const d=' '+String(desc).toLowerCase()+' ';
  if(XFER_RE.test(d)){const opt=S.settings?.xferRules?.[xferKey(desc)],o=opt&&XFER_OPTS.find(x=>x[0]===opt);if(o&&o[2])return o[2];const sg=xferSuggest(d);if(sg==='rent')return 'Rent & housing';if(sg==='own')return 'Transfers';return amt<0?'Transfers':'Other'}
  const k=normMerchant(desc), learned=S.settings?.rules?.[k];
  if(learned) return learned;
  /* paying a credit card from chequing: the card's own purchases are already counted, so this is a transfer, not spending */
  if(!/purchase|refund|return/.test(d)){if(CARDPAY_RE.test(d))return 'Transfers';if(LOCPAY_RE.test(d))return 'Debt payments'}
  for(const[c,words] of RULES) if(words.some(w=>d.includes(w))) return c;
  return amt<0?'Transfers':'Other';
}

const S={people:null,engine:{},settings:null,debts:[],goals:[],tasks:[],months:{},log:[],coach:null,me:null,uid:null,canWrite:true,loaded:false};
try{S.me=localStorage.getItem('omp-who')}catch(e){}
let db=null,user=null,sample=null,RAWDB=null;

/* ---------- toast & confetti ---------- */
const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2800)};
function confetti(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c=$('#confetti'),x=c.getContext('2d');c.width=innerWidth;c.height=innerHeight;
  const cols=['#3157ff','#00b8a9','#ffb703','#ff5d73','#8b5cf6','#3fbf5f'];
  const ps=Array.from({length:160},()=>({x:innerWidth/2,y:innerHeight/3,vx:(Math.random()-.5)*16,vy:Math.random()*-13-3,s:Math.random()*8+4,c:cols[Math.floor(Math.random()*cols.length)],r:Math.random()*6}));
  let t=0;(function f(){x.clearRect(0,0,c.width,c.height);ps.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.35;p.r+=.12;x.save();x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;x.fillRect(-p.s/2,-p.s/2,p.s,p.s*.6);x.restore()});if(++t<120)requestAnimationFrame(f);else x.clearRect(0,0,c.width,c.height)})();
}
function countUp(el,to,fmt){
  const from=+el.dataset.v||0;el.dataset.v=to;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||Math.abs(to-from)<1){el.textContent=fmt(to);return}
  const t0=performance.now(),D=700;(function f(now){const p=Math.min(1,(now-t0)/D),e=1-Math.pow(1-p,3);el.textContent=fmt(from+(to-from)*e);if(p<1)requestAnimationFrame(f)})(t0);
}


/* ---------- people: who is in this household. Names are data (app/people); the code never names anyone.
   Older households keyed money by first name (e.g. income.<name>), so their keys simply become the people keys. ---------- */
function PPL(){const L=(S.people?.list||[]).filter(p=>p&&p.key);if(L.length)return L.slice(0,2);
  /* stable order for older households: shorter key first, then alphabetical (the order the database itself returns) */
  const src=CORP?(S.standing?.income||Object.fromEntries(Object.entries(S.settings?.income||{}).filter(([k])=>k!=='revenue'))):S.settings?.income;
  let ks0=Object.keys(src||{});if(!ks0.length)ks0=[...new Set(Object.values(S.members||{}).map(m=>m?.name).filter(Boolean))];
  const ks=ks0.filter(k=>k&&!/^(undefined|null)$/.test(k)).sort((a,b)=>a.length-b.length||(a<b?-1:a>b?1:0));
  return (ks.length?ks:['p1']).slice(0,2).map((k,i)=>({key:k,name:/^p\d$/.test(k)?(i?'Partner':'You'):k}))}
const PK=()=>PPL().map(p=>p.key);
const P1=()=>PK()[0],P2=()=>PK()[1]||null,TWO=()=>PK().length>1;
const SOLO=()=>!P2();
/* name the CRA only for people who owe it */
const owesCRA=()=>CORP||(S.debts||[]).some(d=>d.kind==='tax'&&((+d.balance||0)>0||(+d.startBalance||0)>0));
const ccr=()=>owesCRA()?'cards & CRA':'cards';const Ccr=()=>owesCRA()?'Cards & CRA':'Cards';
/* households from before people were data: save the people the app already uses (their income keys), once */
/* the household listens to each corporation's payouts and shared numbers, as corporations appear in app/profiles */
const corpWatched=new Set();function watchCorps(){if(CORP||!RAWDB)return;for(const id of CORPIDS()){if(corpWatched.has(id))continue;corpWatched.add(id);
  RAWDB.doc('app/corpshare-'+id).onSnapshot(s=>{S.corpshare={...(S.corpshare||{}),[id]:s.exists?s.data():null};if(S.loaded)engLater()},()=>{});
  RAWDB.collection(`p/${id}/payouts`).onSnapshot(s=>{S.corpPayouts={...(S.corpPayouts||{}),[id]:s.docs.map(d=>({id:d.id,...d.data()}))};if(S.loaded&&location.hash==='#taxes')render()},()=>{})}}
let pplSynced=false;function syncPeopleDoc(){if(pplSynced||CORP||!S.canWrite||!S.peopleLoaded||S.people?.list?.length||!S.settings||!RAWDB)return;pplSynced=true;
  RAWDB.doc('app/people').set({list:PPL().map(p=>({key:p.key,name:p.name})),at:Date.now()}).catch(()=>{pplSynced=false})}
/* person slots for code written as "first / second person" (A2 is a placeholder when one adult lives here) */
Object.defineProperty(window,'A1',{get:()=>P1(),configurable:true});Object.defineProperty(window,'A2',{get:()=>P2()||'__solo',configurable:true});
const pname=k=>{const p=PPL().find(p=>p.key===k);return p?p.name:(k==='Joint'||k==='Both'||k==='Corporation'?k:String(k||''))};
const pposs=k=>{const n=pname(k);return /s$/i.test(n)?n+'’':n+'’s'};
const isPerson=k=>PK().includes(k);
const pslug=k=>String(k||'').toLowerCase().replace(/[^a-z0-9]+/g,'');
const PCOLORS=['#3157ff','#8b5cf6'];const pcolor=k=>PCOLORS[Math.max(0,PK().indexOf(k))]||'#00b8a9';
const bothNames=()=>PPL().map(p=>p.name).join(' and ');
const namesIn=t=>{const x=String(t||'');return PPL().filter(p=>new RegExp(`(^|[^\\p{L}])${p.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}($|[^\\p{L}])`,'iu').test(x)).map(p=>p.key)};
const ownerOr=(o,j='Joint')=>isPerson(o)?o:j;
const acctOwner=a=>{const w=String(a||'').split(/\s/)[0],k=PK().find(k=>k.toLowerCase()===w.toLowerCase());return k||namesIn(w)[0]||(SOLO()?A1:'Joint')};
const fhsaId=k=>'fhsa-'+pslug(k),fhsaGoals=()=>PK().map(k=>S.goals.find(g=>g.id===fhsaId(k))).filter(Boolean),fhsaSum=f=>fhsaGoals().reduce((a,g)=>a+(+g[f]||0),0);
/* An FHSA answers two questions. Room = what was put in this year against the CRA limit (the fhsa-… goals).
   Progress to a home = what the FHSAs are worth today (holdings). They are never mixed. */
const fhsaHeld=k=>S.holdings.filter(h=>/FHSA/i.test(h.account||'')&&acctOwner(h.account)===k);
function homeParts(){const g=S.goals.find(x=>x.id==='house'),other=+g?.current||0;if(CORP)return {fh:[],fhsa:0,other,total:other};
  const fh=PK().map(k=>{const L=fhsaHeld(k),q=S.goals.find(x=>x.id===fhsaId(k)),put=(+q?.current||0)+Object.values(q?.past||{}).reduce((a,x)=>a+(+x?.in||0),0),held=L.length>0;return {k,held,value:held?L.reduce((a,h)=>a+hVal(h),0):put,show:held||!!q}}).filter(x=>x.show);
  const lost=S.holdings.filter(h=>/FHSA/i.test(h.account||'')&&!isPerson(acctOwner(h.account)));if(lost.length)fh.push({k:null,held:true,value:lost.reduce((a,h)=>a+hVal(h),0)});
  const fhsa=fh.reduce((a,x)=>a+x.value,0);return {fh,fhsa,other,total:other+fhsa}}
const goalNow=g=>g.id==='house'&&!CORP?homeParts().total:+g.current||0;
const isFhsaGoal=g=>!CORP&&/^fhsa-/.test(g.id);
/* what Warren is told, so he never adds an FHSA twice */
const goalData=(g,id)=>({...(id?{id:g.id}:{}),name:g.name,current:g.current,target:g.target,due:g.due,...(g.id==='house'&&!CORP&&homeParts().fhsa?{note:`"current" is only the savings outside FHSAs. The app adds the FHSAs by itself (${Math.round(homeParts().fhsa)}), so the home fund stands at ${Math.round(homeParts().total)}. Never put FHSA money in "current".`}:{}),...(isFhsaGoal(g)?{note:'This is contribution room for the year: "current" is what was put in this year, not what the account is worth.'}:{})});
const fhsaYear=g=>+g.year||+((String(g.name||'')+' '+String(g.due||'')).match(/20\d\d/)||[])[0]||null;
/* January 1: last year is filed under "past" and the new year opens with its own room plus up to one year of what was left */
function fhsaNext(g,Y,open){let y=fhsaYear(g);if(!y)return {year:Y};if(y>=Y)return g.year?null:{year:y};
  let target=+g.target||0,cur=+g.current||0,past={...(g.past||{})};const ann=()=>+rv('fhsa.annual')||8000;
  while(y<Y){past[y]={in:cur,room:target};const left=Math.max(0,target-cur),life=Object.values(past).reduce((a,x)=>a+(+x.in||0),0);target=Math.min(ann()+(open||life>0?Math.min(ann(),left):0),Math.max(0,40000-life));cur=0;y++}
  return {year:Y,target,current:0,past,due:`Dec 31, ${Y}`}}
let fhsaRollT=0;
function rollFhsa(){if(CORP||!S.loaded||!S.canWrite||!db)return;clearTimeout(fhsaRollT);fhsaRollT=setTimeout(async()=>{const Y=+todayStr().slice(0,4);for(const k of PK()){const g=S.goals.find(x=>x.id===fhsaId(k)),n=g&&fhsaNext(g,Y,fhsaHeld(k).length>0);if(!n)continue;if(n.past)n.name=`${pname(k)} FHSA – ${Y} room`;try{await write('goals/'+g.id,n,true)}catch(e){}}},1800)}
/* money sent to an FHSA this year, from statements. The same transfer seen on both accounts counts once. */
function fhsaDeposits(k,Y){const seen=[],holders=PK().filter(p=>fhsaHeld(p).length||S.goals.some(g=>g.id===fhsaId(p)));let sum=0;
  for(const [m,d] of Object.entries(S.months||{})){if(!m.startsWith(String(Y)))continue;for(const t of d.items||[]){const a=+t.amt||0;if(!(a>0)||!/\bfhsa\b/i.test(t.desc||''))continue;
    const who=namesIn(t.desc)[0]||(isPerson(t.who)?t.who:null)||namesIn(t.acct)[0]||(holders.length===1?holders[0]:null);if(who!==k)continue;
    const day=Date.parse(t.date);if(seen.some(s=>s.a===a&&s.acct!==t.acct&&Math.abs(s.day-day)<=4*864e5))continue;seen.push({a,day,acct:t.acct});sum+=a}}
  return Math.round(sum*100)/100}
const corpRevKey=()=>{const k=Object.keys(S.settings?.income||{});return k.includes('revenue')?'revenue':(k[0]||'revenue')};
/* a plain description of the household for the coach, built only from what the household entered */
function householdText(){let c={};try{c=retCfg()}catch(e){}const Y=new Date().getFullYear(),h=S.goals.find(g=>g.id==='house');
  const who=PPL().map((p,i)=>{const age=+(i?c.age2:c.age1),ret=+(i?c.ret2:c.ret1);return `${p.name}${age?` (${age}`:''}${p.about?`${age?', ':' ('}${String(p.about).slice(0,240)}`:''}${age||p.about?')':''}${ret?`, plans to retire at ${ret} (${Y+ret-age})`:''}`});
  const corps=CORPIDS().map(id=>{const m=profMeta(id);return `${m.name} (${m.status||'inactive'}, owned by ${pname(m.owner)})`});
  return `${who.join(' and ')}. Ontario, Canada.${corps.length?` Corporations: ${corps.join('; ')}.`:''}${h?` First home goal: ${$m(+h.target||0)}${h.due?` by ${String(h.due).slice(0,4)}`:''}.`:''} Goals: clear high-interest debt and any CRA balance, build savings, cut taxes.`}
const employers=()=>[...new Set((S.esop||[]).map(e=>e.employer).filter(Boolean))],empText=()=>employers().join(' and ')||'your employer';
const incSum=o=>Object.values(o?.income||{}).reduce((a,v)=>a+(+v||0),0);
const pplRe=()=>PPL().map(p=>p.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')||'(?!)';
function peopleOpts(extra=[],sel){return [...PK(),...extra].map(k=>`<option value="${esc(k)}"${k===sel?' selected':''}>${esc(pname(k))}</option>`).join('')}
function fillPeopleUI(){for(const el of $$('select[data-people]')){const ex=(el.dataset.people||'').split(',').filter(x=>x&&(x!=='Corporation'||hasCorp())),v=el.value;el.innerHTML=peopleOpts(ex);if([...PK(),...ex].includes(v))el.value=v}
  for(const el of $$('[data-people-chips]')){if(el.dataset.peopleChips==='who'&&document.body.classList.contains('signedme'))continue;const attr=el.dataset.peopleChips,ex=(el.dataset.extra||'').split(',').filter(x=>x&&(x!=='Corporation'||hasCorp())),on=el.querySelector('.on')?.dataset[attr==='tw'?'tw':attr==='ew'?'ew':'who'];
    el.innerHTML=[...PK(),...ex].map(k=>`<button type="button" data-${attr}="${esc(k)}"${k===on?' class="on"':''}>${esc(pname(k))}</button>`).join('')+(el.dataset.peopleChips==='who'?'<button type="button" id="meChip" aria-haspopup="true" aria-expanded="false">Menu ▾</button>':'')}
  for(const el of $$('[data-pname]'))el.textContent=pname(PK()[+el.dataset.pname]||'');
  for(const el of $$('[data-ccr]'))el.textContent=el.dataset.ccr.replace('{}',ccr());
  for(const el of $$('[data-both]')){if(!el.dataset.bothOrig)el.dataset.bothOrig=el.textContent;el.textContent=SOLO()?el.dataset.both:el.dataset.bothOrig}}

/* ---------- who ---------- */
function applyMe(){if(!(S.people?.list?.length||(CORP?(S.standing||S.membersLoaded):S.settings)))return;const m=S.members?.[S.uid];if(m&&isPerson(m.name)){setWho(m.name);document.body.classList.add('signedme');const w=$('.who');if(w)w.innerHTML=`<button type="button" class="on me" id="meChip" aria-haspopup="true" aria-expanded="false" aria-label="Menu. Signed in as ${esc(pname(m.name))}">👤 ${esc(pname(m.name))} <span aria-hidden="true">▾</span></button>`;const mw=$('#menuWho');if(mw)mw.innerHTML=`Signed in as <b>${esc(pname(m.name))}</b>`;const sw=$('#meWho');if(sw)sw.textContent=pname(m.name)}
  else if(S.membersLoaded&&S.uid&&!$('#whoDlg')?.open)openWhoDlg()}
function openWhoDlg(){const d=$('#whoDlg');if(!d)return;{const g=$('#whoDlg .iamgrid');if(g)g.innerHTML=PPL().map(p=>`<button type="button" class="go" data-iam="${esc(p.key)}" style="min-height:64px;display:flex;flex-direction:column;align-items:center;justify-content:center">I'm ${esc(p.name)}<small style="font-weight:500;opacity:.85"></small></button>`).join('')}const taken=Object.entries(S.members||{}).filter(([u])=>u!==S.uid).map(([,v])=>v.name);
  $$('#whoDlg [data-iam]').forEach(b=>{const t=taken.includes(b.dataset.iam);b.querySelector('small').textContent=t?'already linked to another login':''});
  /* a partner joining a one-person household isn't in the list yet: let them add themselves */
  {let nw=$('#whoNew');if(!nw){nw=document.createElement('div');nw.id='whoNew';$('#whoDlg .iamgrid')?.after(nw)}
   nw.hidden=PPL().length>=2;nw.innerHTML=`<div class="form" style="grid-template-columns:minmax(0,1fr) auto;margin-top:12px;align-items:end"><label>Not listed? Your first name<input id="whoNewName" maxlength="24" autocomplete="given-name"></label><button type="button" class="go" id="whoNewAdd">Add me</button></div>`}
  try{d.showModal()}catch(e){}}
async function addMe(){const n=($('#whoNewName')?.value||'').trim().slice(0,24);if(!n){toast('Type your first name');return}
  if(PPL().some(p=>p.name.toLowerCase()===n.toLowerCase())){toast(`${n} is already listed. Tap it above.`);return}
  const used=PK(),key=['p2','p3','p4'].find(k=>!used.includes(k)),list=[...PPL().map(p=>({key:p.key,name:p.name})),{key,name:n}];
  try{await RAWDB.doc('app/people').set({list,at:Date.now()});S.people={list};await claimMe(key);render()}catch(e){toast('Could not save. Try again')}}
async function claimMe(name){if(!S.uid||!isPerson(name))return;const taken=Object.entries(S.members||{}).some(([u,v])=>u!==S.uid&&v.name===name);
  if(taken&&!confirm(`${pname(name)} is already linked to another login. Link this login to ${pname(name)} too?`))return;
  let email='';try{email=(await user?.me?.())?.name||''}catch(e){}
  const next={...(S.members||{}),[S.uid]:{name,email:String(email).slice(0,80),since:todayStr()}};
  try{await RAWDB.doc('app/members').set(next);S.members=next;$('#whoDlg').close();applyMe();toast(`Signed in as ${pname(name)}`);logEntry(`linked this login to ${pname(name)}`).catch(()=>{})}catch(e){toast('Could not save. Try again')}}
document.addEventListener('click',e=>{if(e.target.closest('#whoNewAdd')){addMe();return}const b=e.target.closest('[data-iam]');if(b){claimMe(b.dataset.iam);return}if(e.target.closest('#meChange')){openWhoDlg();return}});
function setWho(w){S.me=w;try{localStorage.setItem('omp-who',w)}catch(e){}$$('.who button').forEach(b=>b.classList.toggle('on',b.dataset.who===w));$('#impWho').value=w}
document.addEventListener('click',e=>{const b=e.target.closest?.('.who [data-who]');if(b)setWho(b.dataset.who)});
if(S.me) setWho(S.me);

/* ---------- household pages: Retirement, Research and To do are their own screens ----------
   The sections are the same elements (same ids), moved once at start-up. A corporation keeps them where they are. */
let PLACED=false;function placePages(){if(PLACED)return;PLACED=true;const mv=(host,ids,open)=>{const h=$(host);for(const id of ids){const d=$(id);if(!d||!h)continue;h.appendChild(d);if(open===id||open===true){d.classList.add('pg-open');d.open=true;const sm=d.querySelector(':scope>summary');if(sm)sm.tabIndex=-1}}};
  const chk=$('#tasks')?.closest('details');if(chk)chk.id='taskCard';const gl=$('#goals')?.closest('details');if(gl)gl.id='goalCard';
  mv('#setHost',CORP?['#corpInfo','#dataCard','#corpNote']:['#hhCard','#pplCard','#pagesCard','#dataCard']);if(!CORP)mv('#retHost',['#retCard'],true);else{$('#todoCard')?.classList.remove('hh');$('#planHead')?.classList.remove('hh');for(const q of ['#smartCard','#nextCard'])if($(q))$(q).hidden=true;const mm=$('#todayMore .acc-b');if(mm)mm.prepend($('#corpMiles'))}mv('#resHost',['#chkCard','#profCard','#whales'],'#chkCard');mv('#todoHost',CORP?['#corpBooks','#taskCard','#roadCard','#reviewCard']:['#taskCard','#roadCard','#reviewCard']);
  {const f=$('#addTask'),au=$('#todoAuto');if(f&&au)au.after(f);const s=$('#taskCard>summary>span');if(s&&$('#todoHost').contains(s))s.textContent=CORP?'All tasks and done':'By person, and done'}
  if(!CORP){const w=$('#winsHost'),b=$('#todayMore .acc-b');if(w&&b){w.append(b);b.classList.add('pagelist');b.classList.remove('acc-b');b.querySelectorAll(':scope>details').forEach(d=>d.open=true)}$('#todayMore')?.remove()}
  /* Warren's longer reports live with him, so other pages have one way to ask: the button in the top bar */
  {const h=$('#wReports'),fold=(id,t,s,els)=>{const d=document.createElement('details');d.className='card acc';d.id=id;d.innerHTML=`<summary><span>${t}</span><span class="acc-s">${s}</span>${CHEV}</summary><div class="acc-b"></div>`;d.lastChild.append(...els.filter(Boolean));h.append(d)},h3=$('#v-taxes>h3');
   if(h){if(h3){const L=[];for(let x=h3.nextElementSibling;x;x=x.nextElementSibling)L.push(x);h3.remove();fold('taxReports','Tax reports','slips, ways to save, filing plan',L)}
    const iv=$('#invWarren');if(iv){iv.querySelector('summary>span').textContent='Investing reports';h.append(iv)}
    if(!CORP){const x=document.createElement('div');x.id='insWBox';fold('insReports','Insurance report','what to look at first',[x])}}}
  const tx=document.querySelector('#v-taxes .vstack');if(tx&&$('#rulesCard'))tx.appendChild($('#rulesCard'));
  const st=$('#esopCard')?.parentElement,hc=$('#holdCard');if(st&&hc)st.prepend(hc);const lc=$('#ladderCard');if(lc)lc.style.display='none';
  $$('#v-invest .vs-col').forEach(c=>{if(!c.querySelector('details'))c.remove()});$$('#v-invest .vs-h').forEach(h=>h.remove());$$('#v-invest .vs-pair').forEach(p=>p.classList.remove('vs-pair'))}

/* ---------- household navigation: Today, Spending, +, Plan, Wealth. Everything else is behind the name button ---------- */
let NAVD=false;function buildHomeNav(){if(NAVD)return;NAVD=true;const n=$('#nav'),g=v=>n?.querySelector(`a[data-v="${v}"]`);if(!n)return;
  const w=g('invest');w.href='#wealth';w.dataset.v='wealth';w.querySelector('span').textContent='Wealth';g('accounts')?.remove();$('#moreBtn')?.remove();g('taxes')?.classList.add('dsk-tab');
  const p=document.createElement('button');p.type='button';p.id='addBtn';const PL=CORP?'Add an expense or revenue':'Add a spend';p.setAttribute('aria-label',PL);p.innerHTML=`<b aria-hidden="true">+</b><span class="dsk">${PL}</span>`;p.addEventListener('click',()=>openSpend());
  n.append(...[g('today'),g('spending'),p,g('plan'),w,g('taxes')].filter(Boolean));
  const pan=$('#morePanel');if(pan){const dim=document.createElement('div');dim.id='menuDim';dim.hidden=true;pan.before(dim);pan.querySelector('a[data-v="taxes"]').style.display='';
    const q=v=>pan.querySelector(`a[data-v="${v}"]`),im=q('import'),gear=pan.querySelector('[data-pages]');im.lastChild.textContent='Statements and documents';gear.removeAttribute('data-pages');gear.href='#settings';gear.dataset.v='settings';gear.lastChild.textContent='Settings';q('coach').lastChild.textContent='Ask Warren';
    {const w=q('news').cloneNode(true);w.href='#wins';w.dataset.v='wins';w.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 14v4M8 21h8"/></svg>Wins and badges';if(!CORP)pan.append(w)}
    pan.append(...['coach','taxes','insurance','news','import',...(CORP?[]:['wins']),'settings'].map(q));const f=document.createElement('div');f.id='menuFoot';f.innerHTML='<span id="menuWho"></span><button type="button" class="linkbtn" id="menuOut">Sign out</button>';pan.append(f);
    $('#menuOut').addEventListener('click',()=>$('#signOut')?.click())}
  /* the spend form lives in a sheet that opens from anywhere */
  const form=$('#quickAdd'),old=form?.closest('details');if(form){const L=id=>$('#'+id).closest('label'),d=document.createElement('dialog');d.id='spendDlg';d.className='sheet';
    d.innerHTML='<div class="dlg"><div class="row"><h2 id="spTitle2">Add a spend</h2><button type="button" class="ghost" data-spx aria-label="Close">✕</button></div><p class="small" id="spMsg" role="status" hidden></p></div>';document.body.append(d);
    const how=document.createElement('div');how.id='spHow';how.innerHTML='<div class="sp-line"><span id="spLine"></span> <button type="button" class="linkbtn" data-sphow>Change</button></div><div class="form" id="spHowF" hidden></div>';how.querySelector('#spHowF').append(L('qaDate'),L('qaPay'));
    const cats=document.createElement('div');cats.innerHTML='<b class="sp-h">What for?</b><div class="sp-cats" id="spCats" role="group" aria-label="Category"></div>';const cl=L('qaCat');cl.hidden=true;
    const note=L('qaDesc');note.firstChild.textContent='Where or what (optional)';
    const sub=form.querySelector('button[type=submit]');sub.textContent='Save';const more=document.createElement('button');more.type='submit';more.className='ghost';more.id='spMore';more.textContent='Save and add another';
    const foot=document.createElement('div');foot.className='sp-foot';foot.innerHTML='<button type="button" class="linkbtn" id="spNone">Nothing spent today</button><a class="linkbtn" href="#import" data-spx>Upload a statement</a>';
    L('qaAmt').id='spAmtL';form.className='';form.append($('#spAmtL'),how,cats,cl,note,sub,more,foot);d.firstChild.append(form);old.remove();
    if(CORP){const sg=document.createElement('div');sg.className='seg';sg.id='spSeg';sg.innerHTML='<a href="#" data-spk="exp" class="on">Expense</a><a href="#" data-spk="rev">Revenue</a>';form.before(sg);
      const rv=document.createElement('form');rv.id='spRev';rv.dataset.revform='sheet';rv.hidden=true;rv.innerHTML=`<label>Amount before HST $<input type="number" step="any" inputmode="decimal" min="0" name="amt" required></label><label id="spHst">HST $<input type="number" step="any" inputmode="decimal" min="0" name="hst" placeholder="13% if blank"></label><label>Client or note<input name="note" placeholder="e.g. Invoice 12"></label><label>Date<input type="date" name="date" value="${todayStr()}"></label><button type="submit" class="pri">Save</button>`;d.firstChild.append(rv);$('#spNone').remove()}}}
let SPALL=false;
function spKind(k){const f=$('#quickAdd'),r=$('#spRev');if(!r)return;f.hidden=k!=='exp';r.hidden=k==='exp';$$('#spSeg a').forEach(a=>a.classList.toggle('on',a.dataset.spk===k));const h=$('#spHst');if(h){h.hidden=!corpHst();r.querySelector('label').firstChild.textContent=corpHst()?'Amount before HST $':'Amount $'}if(k==='rev')r.querySelector('[name=amt]').focus()}
/* the categories this household uses most, then sensible first choices */
function topCats(){const n={},c=dayAdd(todayStr(),-90);for(const m of Object.values(S.months||{}))for(const t of m.items||[])if(t.date>=c&&FLEX.has(t.cat)&&!NODBL.has(t.cat))n[t.cat]=(n[t.cat]||0)+(t.manual?3:1);
  const first=['Groceries','Eating out','Transport','Shopping','Health'].filter(x=>FLEXCATS.includes(x));return [...new Set([...Object.entries(n).sort((a,b)=>b[1]-a[1]).map(x=>x[0]),...first,...FLEXCATS])].filter(x=>!NODBL.has(x))}
function drawCats(){const el=$('#spCats');if(!el)return;const cur=$('#qaCat').selectedIndex<0?'':$('#qaCat').value,all=topCats();let L=SPALL?all:all.slice(0,5);if(cur&&!L.includes(cur))L=[cur,...L.slice(0,4)];
  el.innerHTML=L.map(c=>`<button type="button" data-spcat="${esc(c)}" aria-pressed="${c===cur}">${esc(catName(c))}</button>`).join('')+(SPALL?'':'<button type="button" data-spcat="">More</button>');
  const d=$('#qaDate').value,pw=$('#qaPay').value;$('#spLine').textContent=`${d===todayStr()?'Today':new Date(d+'T12:00').toLocaleDateString('en-CA',{weekday:'short',month:'short',day:'numeric'})} · ${offBooks(pw)?(pw==='cash'?'Cash':'No card or account picked'):pwName(pw)}`}
function openSpend(catchUp){const d=$('#spendDlg');if(!d||d.open)return;closeMore();fillPayPickers();fillCats();qaDateReset();SPALL=false;$('#qaCat').selectedIndex=-1;$('#qaAmt').value='';$('#qaDesc').value='';$('#spMsg').hidden=true;
  $('#spTitle2').textContent=CORP?'Add to the books':catchUp?'Catch up on spending':'Add a spend';if(CORP)spKind('exp');$('#spHowF').hidden=!catchUp;const none=$('#spNone');if(none)none.hidden=monthTx(curMonth()).some(t=>t.date===todayStr()&&!t.auto);
  if(catchUp&&typeof catchUp==='string'){$('#qaDate').value=catchUp;delete $('#qaDate').dataset.auto}drawCats();d.showModal();$('#qaAmt').focus()}
document.addEventListener('click',e=>{const c=e.target.closest?.('[data-spcat]');if(c){if(!c.dataset.spcat)SPALL=true;else{$('#qaCat').value=c.dataset.spcat;$('#spMsg').hidden=true}drawCats();return}
  if(e.target.closest?.('[data-spx]')||e.target.id==='spendDlg'){$('#spendDlg')?.close();return}
  {const k=e.target.closest?.('[data-spk]');if(k){e.preventDefault();spKind(k.dataset.spk);return}}
  if(e.target.closest?.('[data-sphow]')){const f=$('#spHowF');f.hidden=!f.hidden;return}
  if(e.target.id==='spNone'){$('#spendDlg').close();markDays([todayStr()],0,'Noted: nothing spent today')}});
document.addEventListener('input',e=>{if(e.target.closest?.('#spendDlg'))setTimeout(drawCats,0)});
document.addEventListener('change',e=>{if(e.target.closest?.('#spendDlg'))setTimeout(drawCats,0)});

/* ---------- routing ---------- */
const VIEWS=['today','plan','accounts','spending','invest','taxes','import','news','coach','budget','insurance','todo','retirement','research','wealth','settings','best','wins'];
/* screens that belong to a tab: the tab stays lit, and a corporation (which keeps these sections in place) goes to the tab itself */
const SUBV={retirement:'plan'};
/* which tab stays lit on each screen (Wealth holds accounts, investments and research) */
const HTAB={todo:'today',best:'today',budget:'spending',retirement:'plan',accounts:'wealth',invest:'wealth',research:'wealth'};
const MOREV=new Set(['coach','news','import','insurance']);
function route(){placePages();buildHomeNav();let v=VIEWS.includes(location.hash.slice(1))?location.hash.slice(1):'today';if(CORP&&SUBV[v])v=SUBV[v];$$('.view').forEach(e=>e.classList.toggle('on',e.id==='v-'+v));const tab=HTAB[v]||v;$$('#nav a,#nav #moreBtn').forEach(a=>a.classList.toggle('on',a.dataset.v===tab));$$('#morePanel a').forEach(a=>a.classList.toggle('on',a.dataset.v===v));closeMore();render()}
/* ---------- which pages to show ----------
   Household pages start from the setup answers ("What applies to you?"). A page always shows once it holds data, and any page can be
   switched on or off under Budget setup → Pages. Households set up before these questions existed keep every page. */
const PAGES={
  invest:{t:'Investments',d:'Holdings, share plans, contributions and research',data:()=>S.holdings.length||S.esop.length||S.contribs.length||Object.values(S.settings?.pension||{}).some(p=>p&&(+p.balance||+p.annual||p.src))},
  taxes:{t:'Taxes',d:'Returns, slips and tax papers',data:()=>S.slips.length||Object.keys(S.taxstatus||{}).length||S.debts.some(d=>d.kind==='tax')},
  insurance:{t:'Insurance',d:'Your coverage, and what you may need',data:()=>S.policies.length},
  news:{t:'News',d:'Stories that touch your money, explained simply',data:()=>false}};
const pageOn=k=>{if(CORP)return true;if(PAGES[k].data())return true;const s=S.settings?.pages?.[k];if(s!=null)return !!s;const ap=SETUP()?.applies;return !ap||ap.v!==2||(k==='invest'?!!ap.invest:k==='taxes'?!!ap.taxes:false)};
/* Taxes is a tab from January to April, or when it is in use; the rest of the year it waits under More */
const taxTab=()=>pageOn('taxes')||new Date().getMonth()<4;
let PGSEEN=null;function applyPages(){if(CORP||!S.loaded||!S.settings)return;const show=(q,on)=>{for(const e of $$(q))e.style.display=on?'':'none'};
  show('#nav a[data-v="invest"]',pageOn('invest'));show('#nav a[data-v="taxes"]',taxTab());show('#morePanel a[data-v="insurance"]',pageOn('insurance'));show('#morePanel a[data-v="news"]',pageOn('news'));
  const nav=$('#nav');if(nav)nav.style.setProperty('--tabs',[...nav.children].filter(e=>e.style.display!=='none'&&!e.classList.contains('dsk-tab')).length);
  const now=Object.keys(PAGES).filter(pageOn);if(PGSEEN)for(const k of now)if(!['invest','taxes'].includes(k)&&!PGSEEN.includes(k)&&PAGES[k].data())toast(`${PAGES[k].t} is now in your menu, because you added something to it`);PGSEEN=now;
  /* parts of a page that only make sense with a debt or a home goal */
  const ap=SETUP()?.applies,dc=$('#debtCards')?.closest('details.acc');if(dc)dc.style.display=ap?.v===2&&!ap.debts&&!S.debts.length?'none':'';
  const hw=$('#hsSave')?.closest('.wi');if(hw)hw.style.display=S.goals.some(g=>g.id==='house')?'':'none';
  renderPagesCard()}
function renderPagesCard(){const el=$('#pagesBody');if(!el||CORP)return;const X=['insurance','news'],won=!S.settings?.warrenOff;$('#sumPages').textContent=`${X.filter(pageOn).length} of ${X.length} extras on`;
  el.innerHTML=`<p class="small muted" style="margin:0 0 6px">Extra pages in your menu. Switch them on or off. Nothing is deleted.</p>${X.map(k=>[k,PAGES[k]]).map(([k,p])=>{const on=pageOn(k),lock=!!p.data();return `<div class="pgt"><div><b>${p.t}</b><div class="small muted">${p.d}${lock?'. In use, so it stays on.':''}</div></div><button type="button" role="switch" aria-checked="${on}" aria-label="Show ${p.t}" class="eng-switch${on?' on':''}" data-pgt="${k}" ${lock?'disabled style="opacity:.55"':''}><span></span></button></div>`}).join('')}<div class="pgt"><div><b>Warren, the AI coach</b><div class="small muted">Off means nothing is sent to him. PDF statements and photos then can't be read; CSV files still work.</div></div><button type="button" role="switch" aria-checked="${won}" aria-label="Use Warren" class="eng-switch${won?' on':''}" id="warrenSw"><span></span></button></div>`}
document.addEventListener('click',async e=>{if(e.target.closest?.('#warrenSw')){const off=!S.settings?.warrenOff;if(off&&!confirm('Turn Warren off for everyone in your household? You can turn him back on any time.'))return;try{await write('app/settings',{warrenOff:off},true);setTimeout(()=>location.reload(),300)}catch(x){}return}
  const b=e.target.closest?.('[data-pgt]');if(b&&!b.disabled){const k=b.dataset.pgt,pages={...(S.settings?.pages||{}),[k]:!pageOn(k)};S.settings={...S.settings,pages};applyPages();try{await write('app/settings',{pages},true);toast(`${PAGES[k].t} is ${pages[k]?'on':'off'}`)}catch(x){}return}
  if(e.target.closest?.('[data-pages]')){e.preventDefault();closeMore();goTo('#settings','#pagesCard')}});
const menuBtns=()=>$$('#moreBtn,#meChip');
function closeMore(){const p=document.getElementById('morePanel');if(p&&!p.hidden){p.hidden=true;menuBtns().forEach(b=>b.setAttribute('aria-expanded','false'));const d=$('#menuDim');if(d)d.hidden=true}}
document.addEventListener('click',e=>{const mb=e.target.closest('#moreBtn,#meChip');if(mb){const p=document.getElementById('morePanel');p.hidden=!p.hidden;mb.setAttribute('aria-expanded',String(!p.hidden));const d=$('#menuDim');if(d)d.hidden=p.hidden;if(!p.hidden)p.scrollTop=0;return}
  if(!e.target.closest('#morePanel'))closeMore()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#morePanel')&&!$('#morePanel').hidden){closeMore();($('#meChip')||$('#moreBtn'))?.focus()}});
addEventListener('hashchange',route);

/* ---------- money math ---------- */
const allTx=()=>Object.values(S.months).flatMap(m=>m.items||[]);
const monthTx=k=>((S.months[k]?.items)||[]).map(t=>t.cat==='Family & giving'?{...t,cat:'Family'}:t);
function debtPayments(){return S.debts.filter(d=>(+d.balance||0)>0).reduce((a,d)=>a+(+d.payment||0),0)}
/* ---- Monthly auto-charges ----
   A budget bill can be set as auto-charged to an account or card on a day of the month. On that day the app adds
   the expected charge (once per month, same id on every device, so it's never added twice). It counts as a bill,
   never as everyday spending, and moves that account's or card's estimated balance. When a statement line or a
   quick entry on the same account/card, within 5 days and within 10% of the amount, comes in, it replaces the
   expected charge. Bills marked "Amount varies" use last month's real amount. */
const AC_DAYS=5,acKey=k=>k;
function acDue(b,k){const [y,m]=k.split('-').map(Number),dim=new Date(y,m,0).getDate();return `${k}-${pad(Math.min(+b.day||1,dim))}`}
const acAmt=b=>Math.round(((b.vary&&+b.lastAmt>0)?+b.lastAmt:+b.amount||0)*100)/100;
const acBills=()=>(S.settings?.fixed||[]).filter(b=>b.acct&&!offBooks(b.acct)&&+b.day>0&&+b.amount>0);
const acNear=(a,b,tol=.1)=>Math.abs((+a||0)-(+b||0))<=Math.max(1,tol*Math.abs(+b||0));
/* bills marked "Amount varies" match within 35%, fixed ones within 10% */
const acTol=id=>(S.settings?.fixed||[]).find(b=>b.id===id)?.vary?.35:.1;
const acDays=(a,b)=>Math.abs(Date.parse(a)-Date.parse(b))/864e5;
const acShift=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10);
function acOnAcct(t,key){if(t.pw===key||t.link===key)return true;const o=linkObj(key);return !!o&&!t.manual&&!!t.acct&&String(t.acct).toLowerCase()===String(o.name).toLowerCase()}
/* a real charge (statement line or quick entry) that covers this bill this month */
function acFound(b,k){const due=acDue(b,k),exp=acAmt(b);for(const mk of new Set([mKey(acShift(due,-AC_DAYS)),k,mKey(acShift(due,AC_DAYS))]))for(const t of monthTx(mk)){if(t.auto)continue;
  if(t.bill===b.id&&acDays(t.date,due)<=20)return t;if(acOnAcct(t,b.acct)&&acNear(t.amt,exp,b.vary?.35:.1)&&acDays(t.date,due)<=AC_DAYS)return t}return null}
const acSkipped=(b,k)=>!!S.settings?.autoSkip?.[k]?.[b.id];
const acEntry=(b,k)=>monthTx(k).find(t=>t.id==='ac-'+b.id+'-'+k);
function acStatus(b,k){const e=acEntry(b,k),f=acFound(b,k),due=acDue(b,k),t=todayStr();
  if(f)return {s:f.manual?'logged':'matched',t:f,due};if(e)return {s:'counted',t:e,due};if(acSkipped(b,k))return {s:'skipped',due};
  return {s:'upcoming',due,days:Math.max(0,Math.round(acDays(due,t)))}}
function acMake(b,k,date){const amt=acAmt(b);return {id:'ac-'+b.id+'-'+k,date,desc:b.name,amt,cat:autoCat(b.name,amt),pw:b.acct,acct:'Auto-charge · '+pwName(b.acct),manual:true,auto:b.id,bill:b.id,at:Date.now(),who:'auto'}}
let AC_BUSY=false;
/* a bill marked "Amount varies" remembers its last real amount for next month */
function acLearn(id,amt){const f=(S.settings?.fixed||[]).map(b=>b.id===id&&b.vary?{...b,lastAmt:Math.round(amt*100)/100}:b);if(f.some((b,i)=>b!==S.settings.fixed[i]))write('app/settings',{fixed:f},true).catch(()=>{})}
async function runAutoCharges(){if(AC_BUSY||!S.loaded||!S.settings||budgetDirty)return;const L=acBills();if(!L.length)return;AC_BUSY=true;
  try{const t=todayStr(),cur=t.slice(0,7),prev=mKey(acShift(cur+'-01',-1)),add={};
    for(const k of [prev,cur])for(const b of L){const due=acDue(b,k);if(due>t||acSkipped(b,k)||acEntry(b,k)||acFound(b,k))continue;
      /* only for months since the bill was set up */if(b.acSince&&k<b.acSince)continue;(add[k]=add[k]||[]).push(acMake(b,k,due))}
    for(const [k,list] of Object.entries(add))await write('txns/'+k,{items:[...monthTx(k),...list]})}catch(e){}finally{AC_BUSY=false}}
async function acMarkNow(id){const b=acBills().find(x=>x.id===id);if(!b)return;const k=todayStr().slice(0,7);if(acEntry(b,k)||acFound(b,k))return;
  if(acSkipped(b,k))await acSkip(id,false);try{await write('txns/'+k,{items:[...monthTx(k),acMake(b,k,todayStr())]});toast(`${b.name} counted`)}catch(e){toast('Could not save')}}
async function acSkip(id,on){const k=todayStr().slice(0,7),sk={...(S.settings?.autoSkip||{})};sk[k]={...(sk[k]||{})};if(on)sk[k][id]=true;else delete sk[k][id];
  for(const m of Object.keys(sk))if(m<mKey(acShift(k+'-01',-60)))delete sk[m];
  try{await write('app/settings',{autoSkip:sk},true);if(on){const e=monthTx(k).find(t=>t.id==='ac-'+id+'-'+k);if(e)await write('txns/'+k,{items:monthTx(k).filter(t=>t.id!==e.id)})}}catch(e){toast('Could not save')}}
function renderAutoCard(){const el=$('#autoCard');if(!el)return;const L=acBills();el.hidden=!L.length;if(!L.length)return;const k=todayStr().slice(0,7);
  const rows=L.map(b=>({b,...acStatus(b,k)})).sort((a,b)=>a.due<b.due?-1:1),done=rows.filter(r=>['counted','matched','logged'].includes(r.s)),tot=rows.filter(r=>r.s!=='skipped').reduce((a,r)=>a+acAmt(r.b),0);
  const lab={matched:['s1','Matched to statement'],logged:['s1','Logged'],counted:['s2','Counted'],skipped:['s3','Skipped this month']};
  const up=rows.filter(r=>r.s==='upcoming'),dueNow=up.filter(r=>r.days===0).length;
  $('#acSum').textContent=`${$m(done.reduce((a,r)=>a+(+r.t?.amt||0),0))} of ${$m(tot)} counted`+(dueNow?` · ${dueNow} due today`:up.length?` · ${up.length} coming up`:'');
  /* closed unless you opened it last time */
  if(!el.dataset.w){el.dataset.w=1;try{el.open=localStorage.getItem('omp-acopen')==='1'}catch(e){}el.addEventListener('toggle',()=>{try{localStorage.setItem('omp-acopen',el.open?'1':'0')}catch(e){}})}
  $('#acBody').innerHTML=`<div class="list">${rows.map(r=>`<div class="acrow"><span><b>${esc(r.b.name)}</b> <span class="small muted">· ${esc(pwName(r.b.acct))} · ${ordinal(+r.b.day)}${r.b.vary?` · ~${$m(acAmt(r.b))}`:` · ${$m(acAmt(r.b))}`}</span></span>
     <span class="acact">${r.s==='upcoming'?`<span class="acst s3">${r.days===0?'Due today':`Due in ${r.days} day${r.days===1?'':'s'}`}</span><button type="button" class="lbtn" data-acmark="${esc(r.b.id)}">Mark charged</button><button type="button" class="lbtn" data-acskip="${esc(r.b.id)}">Skip this month</button>`
       :`<span class="acst ${lab[r.s][0]}">${lab[r.s][1]}</span>${r.s==='counted'?`<button type="button" class="lbtn" data-acskip="${esc(r.b.id)}">Not charged?</button>`:r.s==='skipped'?`<button type="button" class="lbtn" data-acunskip="${esc(r.b.id)}">Undo</button>`:''}`}</span></div>`).join('')}</div>
   <p class="small muted" style="margin:8px 0 0">Counted on their day as bills, not everyday spending. A statement line or a quick entry for the same charge replaces it. Set these up on your bills in Budget setup.</p>`}
const ordinal=n=>n+(['th','st','nd','rd'][((n%100-20)%10+10)%10>3||[11,12,13].includes(n%100)?0:n%10]||'th');
document.addEventListener('click',e=>{const m=e.target.closest?.('[data-acmark]');if(m){acMarkNow(m.dataset.acmark);return}const sk=e.target.closest?.('[data-acskip]');if(sk){acSkip(sk.dataset.acskip,true);return}const u=e.target.closest?.('[data-acunskip]');if(u)acSkip(u.dataset.acunskip,false)});
/* the one rule for "counts as everyday spending", used by Today, the month card, limits and the Spending page:
   an everyday category, not a debt payment (that money is already set aside in the plan), and not a large
   e-Transfer still waiting to be confirmed */
function spendable(t){return FLEX.has(t.cat)&&!NODBL.has(t.cat)&&!t.bill&&!needsReview(t)}
/* Cash is counted once. An ATM withdrawal and the cash spends you log from it are the same money, so a month counts
   whichever is bigger: the logged cash spends (in their own categories), plus "Cash not itemized" for any of the
   withdrawn cash you haven't logged. Never both. */
const ATM_RE=/\b(atm|abm)\b|cash withdrawal|withdrawal.{0,12}cash|cash w\/d/i;
const isCashOut=t=>+t.amt>0&&ATM_RE.test(String(t.desc||''));
function spendTx(k){const tx=monthTx(k).filter(spendable),w=tx.filter(isCashOut);if(!w.length)return tx;
  const rest=tx.filter(t=>!isCashOut(t)),W=w.reduce((a,t)=>a+(+t.amt||0),0),C=rest.filter(t=>t.pw==='cash').reduce((a,t)=>a+(+t.amt||0),0),x=Math.round((W-C)*100)/100;
  return x>0?[...rest,{id:'cash-'+k,date:w.map(t=>t.date).sort().pop(),desc:'Cash not itemized',amt:x,cat:'Other',synthetic:true}]:rest}
const dayAdd=(d,n)=>{const x=new Date(d+'T12:00');x.setDate(x.getDate()+n);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`};
/* ---------- days with nothing logged ----------
   The daily number is what's left divided by the days left, so every day nobody logs makes it grow. These work out which days
   are really accounted for: a logged spend, a statement that covers the day, or an answer ("nothing", or an estimate).
   settings.dayMarks = {'2026-12-20': 0 or an estimated amount}; settings.estUsual = fill days after the last statement by itself. */
function trackMode(){const su=SETUP();if(su)return su.track||'statements';const c=dayAdd(todayStr(),-45);return Object.values(S.months||{}).some(m=>(m.items||[]).some(t=>t.manual&&!t.auto&&t.date>=c))?'log':'statements'}
function usualDaily(){const cur=todayStr().slice(0,7);let tot=0,days=0;for(const mk of Object.keys(S.months||{}).filter(x=>x<cur).sort().reverse().slice(0,3)){const tx=spendTx(mk);if(tx.length<5)continue;const [y,m]=mk.split('-').map(Number),n=new Date(y,m,0).getDate(),first=Math.min(...tx.map(t=>+t.date.slice(8)));tot+=tx.reduce((a,t)=>a+(+t.amt||0),0);days+=first>7?n-first+1:n}
  if(!days){const tx=spendTx(cur),on=new Set(tx.map(t=>t.date));if(on.size>=7){tot=tx.reduce((a,t)=>a+(+t.amt||0),0);days=Math.max(on.size,+[...on].sort().pop().slice(8)-+[...on].sort()[0].slice(8)+1)}}
  const v=days?Math.round(tot/days):0;return v>0?v:null}
function dayGaps(flex,dim,day,k){const o={est:0,estDays:0,even:0,open:[],mode:'',last:''};if(CORP||!S.settings)return o;const st=S.settings,marks=st.dayMarks||{},td=todayStr(),su=SETUP();o.mode=trackMode();
  let imp='';for(const mk of Object.keys(S.months||{}).sort().reverse()){for(const t of S.months[mk].items||[]){if(t.auto||t.date>td)continue;if(t.date>o.last&&t.date<td)o.last=t.date;if(!t.manual&&t.date>imp)imp=t.date}if(imp)break}
  o.imp=imp;const on=new Set(monthTx(k).filter(t=>!t.auto).map(t=>t.date)),even=Math.max(0,flex)/dim,join=su?.created||'',us=st.estUsual&&o.mode==='statements'?usualDaily():null;
  for(let i=1;i<day;i++){const d=`${k}-${String(i).padStart(2,'0')}`;let hit=true;if(on.has(d)||d<=imp);else if(marks[d]!=null){if(+marks[d]>0){o.est+=+marks[d];o.estDays++}}
    else if(d<join||o.mode==='budget'){o.est+=even;o.even++}else if(us){o.est+=us;o.estDays++}else hit=false;
    if(hit)o.open=[];else o.open.push(d)}
  return o}
/* say what happened on these days: 0 = nothing spent, a number = an estimate until a real entry or statement replaces it */
async function markDays(days,amt,msg){const old=S.settings?.dayMarks||{},cut=dayAdd(todayStr(),-62),next=Object.fromEntries(Object.entries(old).filter(([d])=>d>=cut));for(const d of days)next[d]=amt;S.settings={...S.settings,dayMarks:next};render();
  try{await write('app/settings',{dayMarks:next},true);offerUndo(msg,()=>write('app/settings',{dayMarks:old},true))}catch(e){}}
document.addEventListener('click',async e=>{const b=e.target.closest?.('[data-gap]');if(!b)return;const g=budgetNums().g,a=b.dataset.gap;
  if(a==='catch')return openSpend(g.open[0]||Object.keys(S.settings?.dayMarks||{}).filter(d=>+S.settings.dayMarks[d]>0).sort()[0]||true);
  if(a==='none')return markDays(g.open,0,'Noted: nothing spent on those days');
  if(a==='usual'){const u=usualDaily();if(!u)return;if(g.mode==='log')return markDays(g.open,u,`Using about ${$m(u)} a day for ${g.open.length} days`);
    S.settings={...S.settings,estUsual:true};render();try{await write('app/settings',{estUsual:true},true);toast('Using your usual spending until your next statement')}catch(x){}return}
  if(a==='off'){const m=Object.fromEntries(Object.entries(S.settings?.dayMarks||{}).filter(([,v])=>!(+v>0)));S.settings={...S.settings,dayMarks:m,estUsual:false};render();try{await write('app/settings',{dayMarks:m,estUsual:false},true)}catch(x){}}});
function renderGap(b,over){const el=$('#heroGap');if(!el)return;const g=b.g,n=g.open.length,h=$('#hero'),_=el.classList.remove('two'),su=SETUP(),first=su&&!su.done&&gsSteps().some(x=>!x.done),warn=!CORP&&!over&&!first&&b.income>0&&b.flexBudget>0&&n>=3;
  h.classList.toggle('stale',warn);const D=d=>new Date(d+'T12:00').toLocaleDateString('en-CA',{month:'short',day:'numeric'}),u=warn?usualDaily():null;el.hidden=!warn&&!(g.est>0);if(el.hidden){el.innerHTML='';return}
  if(warn){const full=g.last&&n>=b.day-1?Math.round((new Date(todayStr()+'T12:00')-new Date(g.last+'T12:00'))/864e5)-1:n,st=g.mode==='statements';
    $('#todaySub').textContent=st?(g.imp?`Your last statement ends ${D(g.imp)}. Spending since then isn't counted.`:'No spending has been added this month, so this number keeps growing.'):`Nothing logged for ${full} days.${u?` Your usual is about ${$m(u)} a day.`:' This number has kept growing.'}`;
    el.classList.toggle('two',!!u);el.innerHTML=`${st?'<a class="btn pri" href="#import">Upload a statement</a>':'<button type="button" class="pri" data-gap="catch">Catch up</button>'}${u?'<button type="button" class="ghost" data-gap="usual">Use my usual</button>':''}${st?'<button type="button" class="linkbtn" data-gap="catch">Add a spend</button>':'<button type="button" class="linkbtn" data-gap="none">I really spent nothing</button>'}`;return}
  el.innerHTML=g.estDays?`<p class="small">Includes ${esc($m(g.est))} of estimated spending for ${g.estDays} day${g.estDays===1?'':'s'}. <button type="button" class="linkbtn" data-gap="catch">Replace with real entries</button> <button type="button" class="linkbtn" data-gap="off">Remove estimate</button></p>`
    :`<p class="small">${g.mode==='budget'?'Assumes you spend your budget evenly through the month.':`Assumes ${esc($m(g.est))} was spent before you joined this month.`}</p>`}
function budgetNums(){
  const st=S.settings||{};const inc=st.income||{};
  const income=Object.values(inc||{}).reduce((a,v)=>a+(+v||0),0);
  const fixed=(st.fixed||[]).reduce((a,f)=>a+(+f.amount||0),0);
  const debt=debtPayments();
  const plan=(st.plan||[]).reduce((a,p)=>a+(+p.amount||0),0);
  /* order: take-home − fixed bills − required & minimum debt payments − category limits = what's available for goal transfers.
     With no limits set, the spending budget is simply what's left after goal transfers (the older way). */
  const cb=st.catBudgets||{},limits=Object.entries(cb).filter(([c,v])=>FLEX.has(c)&&!NODBL.has(c)&&(+v||0)>0).reduce((a,[,v])=>a+(+v||0),0);
  const afterReq=income-fixed-debt,useLimits=limits>0,availGoals=useLimits?afterReq-limits:afterReq,goalGap=availGoals-plan;
  const flexBudget=useLimits?limits:afterReq-plan;
  const now=new Date(),k=todayStr().slice(0,7),td=todayStr();
  const dim=new Date(now.getFullYear(),now.getMonth()+1,0).getDate(),day=now.getDate(),daysLeft=dim-day+1;
  let before=0,today=0;
  for(const t of spendTx(k)){const a=+t.amt||0;if(t.date<td)before+=a;else if(t.date===td)today+=a}
  const g=dayGaps(flexBudget,dim,day,k),dailyStart=(flexBudget-before-g.est)/daysLeft;
  return {income,fixed,debt,plan,limits,useLimits,afterReq,availGoals,goalGap,flexBudget,before,today,spent:before+today,dailyStart,todayLeft:dailyStart-today,daysLeft,dim,day,monthLeft:flexBudget-before-g.est-today,g,est:g.est};
}
const totalDebt=()=>S.debts.reduce((a,d)=>a+(+d.balance||0),0);
const attackDebts=()=>S.debts.filter(d=>d.group==='attack'&&(+d.balance||0)>0);
const estRate=d=>d.rate!=null&&d.rate!==''?+d.rate:(d.kind==='card'?20.99:d.kind==='tax'?9:0);
const byAvalanche=(a,b)=>(estRate(b)-estRate(a))||((a.order??99)-(b.order??99));
const planExtra=()=>+((S.settings?.plan||[]).find(p=>p.id==='attack')?.amount||0);
function simulate(extra){
  const ds=attackDebts().map(d=>({b:+d.balance,r:estRate(d)/1200,m:+d.payment||0,d}));
  if(!ds.length) return {months:0,interest:0};
  const budget=ds.reduce((a,x)=>a+x.m,0)+extra,int0=ds.reduce((a,x)=>a+x.b*x.r,0);
  /* short: how much more a month just to stop the balance growing (payments don't cover this month's interest) */
  const never=more=>({months:null,budget,interest0:int0,short:more?Math.max(0,Math.ceil(int0-budget+1)):0,slow:!more});
  if(budget<=0||budget<=int0) return never(true);
  let m=0,int=0;
  while(ds.some(x=>x.b>0.5)&&m<360){m++;
    ds.forEach(x=>{if(x.b>0){const i=x.b*x.r;x.b+=i;int+=i}});
    let left=budget;ds.forEach(x=>{if(x.b>0){const p=Math.min(x.b,x.m);x.b-=p;left-=p}});
    for(const x of ds.filter(x=>x.b>0).sort((a,b)=>byAvalanche(a.d,b.d))){if(left<=0)break;const p=Math.min(x.b,left);x.b-=p;left-=p}
  }
  return m>=360?never(false):{months:m,interest:int,budget};
}
/* plain words for a payoff that never happens at this pace */
const neverMsg=sim=>sim.short>0?`Payments (${$m(sim.budget)}/mo) don't cover the interest (${$m(sim.interest0)}/mo), so the balance keeps growing. Add at least ${$m(sim.short)}/mo to start shrinking it.`:`It would take more than 30 years at this pace. Add some extra each month to bring the date in.`;
const addMonths=n=>{const d=new Date();d.setMonth(d.getMonth()+n);return MONTHS[d.getMonth()]+' '+d.getFullYear()};
function payInfo(d){
  const k=d.kind;
  if(k==='card')return ['Minimum payment',d.estPayment?'estimated · check statement':'required each month'];
  if(k==='loan')return ['Required payment','each month'];
  if(k==='loc')return ['Interest-only payment','your share'];
  if(k==='tax')return ['Payment','none set · pay in full or CRA plan'];
  return ['Monthly payment',''];
}
const phOk=p=>{if(CORP||SETUP()?.applies?.v!==2)return true;const has=k=>S.debts.some(d=>d.kind===k);return p.n===1?lateReturns().length>0:p.n===2?has('card'):p.n===3?has('tax'):p.n===4||p.n===5?S.goals.some(g=>g.id==='house'):true};
const phShown=()=>phases().filter(phOk);
function phaseNow(){
  const p1=S.tasks.filter(t=>t.phase===1);
  if(p1.length&&p1.some(t=>!t.done)) return 1;
  if(S.debts.some(d=>d.kind==='card'&&(+d.balance||0)>0)) return 2;
  if(S.debts.some(d=>d.kind==='tax'&&(+d.balance||0)>0)) return 3;
  return new Date().getFullYear()<homeYear()?4:5;
}
/* the household's road, built from its own numbers: years come from the goals and the retirement plan */
const homeYear=()=>{const g=S.goals.find(x=>x.id==='house');const y=+(String(g?.due||'').slice(0,4));return y>2000?y:new Date().getFullYear()+3};
function phases(){let c={};try{c=retCfg()}catch(e){}const Y=new Date().getFullYear(),r1=Y+(+c.ret1-+c.age1),r2=Y+(+c.ret2-+c.age2),hy=homeYear();
  const L=[
   {n:1,yr:'Now',t:'Get current with the CRA',d:`File every overdue return (${SOLO()?'yours':'each of you'}${CORPIDS().length?', and each corporation':''}) with one accountant.`},
   {n:2,yr:'Next',t:'Clear the credit cards',d:'Highest interest rate first; stop carrying balances.'},
   {n:3,yr:'Next',t:'Pay off the CRA balances',d:'Lump sum or a CRA payment arrangement.'},
   {n:4,yr:`${Y}–${String(hy).slice(2)}`,t:'Build the home fund',d:`Max ${SOLO()?'your FHSA':'both FHSAs'}, grow the emergency fund, meet a mortgage broker.`},
   {n:5,yr:String(hy),t:'Buy the home',d:'Buy once the down payment and the job picture are settled. Then attack the line of credit.'},
   {n:6,yr:String(SOLO()?r1:Math.min(r1,r2)),t:SOLO()?`${pname(A1)} retires`:`${pname(r1<=r2?A1:A2)} retires`,d:SOLO()?'Investments fund the lifestyle.':'One income covers costs; draw RRSPs while your tax rate is low.'}];
  if(!SOLO())L.push({n:7,yr:String(Math.max(r1,r2)),t:`${pname(r1<=r2?A2:A1)} retires: both free`,d:'Investments fund the lifestyle.'});
  return L}

function streak(){
  const wk=d=>{const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x.getTime()};
  const weeks=new Set(S.log.filter(l=>l.type==='checkin').map(l=>wk(l.at)));
  let cur=wk(Date.now()),n=0;if(!weeks.has(cur))cur-=7*864e5;
  while(weeks.has(cur)){n++;cur-=7*864e5}return n;
}

/* ---------- game layer ---------- */
const LEVELS=[[0,'Starter'],[250,'Budget Rookie'],[600,'Debt Payer'],[1200,'Card Clearer'],[2000,'Savings Builder'],[3200,'Wealth Architect'],[5000,'Freedom Seeker']];
function stats(){
  const start=+S.settings?.startDebt||totalDebt(),paid=Math.max(0,start-totalDebt());
  const checkins=S.log.filter(l=>l.type==='checkin').length,imports=S.log.filter(l=>/^added \d+ transactions/.test(l.text||'')).length,done=S.tasks.filter(t=>t.done).length;
  const xp=done*50+checkins*100+imports*30+Math.floor(paid/1000)*20;
  let li=0;LEVELS.forEach((l,i)=>{if(xp>=l[0])li=i});
  return {start,paid,checkins,imports,done,xp,li};
}
let lastLevel=null;
function renderLevel(){
  const s=stats(),cur=LEVELS[s.li],nxt=LEVELS[s.li+1];
  $('#lvlName').textContent=`Level ${s.li+1} · ${cur[1]}`;
  $('#lvlXp').textContent=nxt?`${s.xp} / ${nxt[0]} XP`:`${s.xp} XP`;
  $('#xpBar').style.width=(nxt?(s.xp-cur[0])/(nxt[0]-cur[0])*100:100)+'%';
  if(false&&s.li>lastLevel){confetti();toast(`Level up! You're now ${cur[1]}`)}
  lastLevel=s.li;
}
const tdone=id=>S.tasks.find(t=>t.id===id)?.done;
function badgeList(){
  const s=stats(),cards=S.debts.filter(d=>d.kind==='card'),em=S.goals.find(g=>g.id==='emergency');
  return [
    ['First check-in',s.checkins>=1,'#3157ff'],['4-week streak',streak()>=4,'#ffb703'],['Statement pro',s.imports>=1,'#00b8a9'],
    ['Accountant booked',tdone('t01'),'#8b5cf6'],['Taxes filed',tdone('t03')&&tdone('t04')&&tdone('t06'),'#3fbf5f'],['FHSAs open',tdone('t08'),'#ff8a3d'],
    ['First card paid off',cards.some(d=>(+d.balance||0)<=0),'#ff5d73'],['All cards gone',cards.length&&cards.every(d=>(+d.balance||0)<=0),'#c84bd6'],
    ['$10k paid off',s.paid>=10000,'#00b8a9'],['$50k paid off',s.paid>=50000,'#3157ff'],['Safety cushion',em&&(+em.current)>=(+em.target),'#3fbf5f'],['Tax free',S.debts.filter(d=>d.kind==='tax').every(d=>(+d.balance||0)<=0),'#ffb703']
  ];
}
const medal=(c)=>`<svg viewBox="0 0 48 48"><path d="M16 4h6l2 10-6 2zM32 4h-6l-2 10 6 2z" fill="${c}" opacity=".55"/><circle cx="24" cy="29" r="15" fill="${c}"/><circle cx="24" cy="29" r="11" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/><path d="M24 21l2.4 5 5.4.6-4 3.7 1.1 5.4-4.9-2.8-4.9 2.8 1.1-5.4-4-3.7 5.4-.6z" fill="#fff"/></svg>`;

/* ---------- render ---------- */
function render(){
  if(!S.loaded) return;
  applyEst();fillPayPickers();fillPeopleUI();syncPeopleDoc();try{renderFirstDay()}catch(e){console.warn(e)}if(!document.body.classList.contains('signedme')&&S.membersLoaded&&!$('#whoDlg')?.open)applyMe();try{renderPeopleCard()}catch(e){}
  applyPendingIfDue();syncBudgetSnap();quarterReminder();runAutoCharges();penMove();setTimeout(penReread,4000);setTimeout(esopTimingReread,6000);setTimeout(esopCheckReminder,3000);autoTickTasks();taskReminders();esopAutoLog();if((location.hash||'')==='#import'){renderDocs();renderDocChecklist()}if((location.hash||'')==='#invest')renderChecks();
  try{applyPages()}catch(e){console.warn(e)}
  renderLevel();try{renderDataCard()}catch(e){}try{renderProfileUI();syncStanding()}catch(e){console.warn(e)}try{sendRuleBase()}catch(e){}setTimeout(()=>{try{applyWFold();applySubfolds();buildJump();vsAll()}catch(e){console.warn(e)}},0);
  let v=(location.hash.slice(1))||'today';if(CORP&&SUBV[v])v=SUBV[v];
  if(LITE&&!['today','plan'].includes(v)){location.hash='#today';return}
  if(v==='today'||!VIEWS.includes(v)) {renderToday();if(CORP)try{renderCorpToday()}catch(e){console.warn(e)}}
  else if(v==='plan') {renderPlan();try{if(CORP){renderOpps();renderCorpFlow();renderCorpRoad()}else{renderRetire();const rl=$('#retLine');if(rl)rl.textContent=$('#sumRet')?.textContent||''}}catch(e){console.warn(e)}try{renderRules()}catch(e){console.warn(e)}}
  else if(v==='retirement'&&!CORP) {try{renderRetire()}catch(e){console.warn(e)}}
  else if(v==='research') renderInvest();
  else if(v==='best'||v==='wins') renderToday();
  else if(v==='todo') {renderToday();renderPlan();renderInvest();if(CORP)try{renderCorpRoad();renderCorpBooks()}catch(e){console.warn(e)}}
  else if(v==='settings'&&CORP) renderCorpInfo();
  else if(v==='spending') {renderSpending();try{renderTips('spend','#spendTips')}catch(e){console.warn(e)}if(CORP)try{renderCorpPL()}catch(e){console.warn(e)}}
  else if(v==='coach') {renderCoach();renderWarrenAreas();try{renderTaxCoach();renderInvCoach()}catch(e){console.warn(e)}/* their chats and latest notes live on this page */if(!CORP)renderInsurance()}
  else if(v==='news') renderNewsView();
  else if(v==='insurance') renderInsurance();
  else if(v==='invest'||(CORP&&v==='research')) {renderInvest();try{renderTips('invest','#investTips')}catch(e){console.warn(e)}try{renderCorpPassive();if(CORP){const g=$('#gProj');if(g)g.innerHTML=corpGrowthHTML()}}catch(e){console.warn(e)}}
  else if(v==='taxes') {renderTaxes();try{renderRules()}catch(e){console.warn(e)}try{renderCorpTax()}catch(e){console.warn(e)}}
  else if(v==='wealth') renderWealth();
  else if(v==='accounts') {renderAccounts();if(CORP)try{renderCorpSHL()}catch(e){console.warn(e)}}
  else if(v==='budget') {renderBudget();if(CORP)try{renderCorpPL()}catch(e){console.warn(e)}}
  if(!CORP)renderCorpsHome().catch(e=>console.warn(e));accSums();renderBell();if(!acctSeeded)seedAccounts();
}
const TRAIL=[[18,196],[110,168],[70,140],[170,118],[130,92],[230,74],[195,52],[290,34],[318,22]];
function mountain(pct){
  const seg=[];let L=0;for(let i=1;i<TRAIL.length;i++){const d=Math.hypot(TRAIL[i][0]-TRAIL[i-1][0],TRAIL[i][1]-TRAIL[i-1][1]);seg.push(d);L+=d}
  let want=Math.max(0,Math.min(1,pct))*L,x=TRAIL[0][0],y=TRAIL[0][1],done=[TRAIL[0]];
  for(let i=1;i<TRAIL.length;i++){if(want>=seg[i-1]){want-=seg[i-1];done.push(TRAIL[i]);x=TRAIL[i][0];y=TRAIL[i][1]}else{const f=want/seg[i-1];x=TRAIL[i-1][0]+(TRAIL[i][0]-TRAIL[i-1][0])*f;y=TRAIL[i-1][1]+(TRAIL[i][1]-TRAIL[i-1][1])*f;done.push([x,y]);break}}
  const P=a=>a.map(p=>p.join(',')).join(' ');
  return `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3157ff" stop-opacity=".16"/><stop offset="1" stop-color="#00b8a9" stop-opacity=".05"/></linearGradient>
  <linearGradient id="m1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#3157ff"/></linearGradient>
  <linearGradient id="m2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00b8a9"/><stop offset="1" stop-color="#3fbf5f"/></linearGradient></defs>
  <rect width="400" height="210" rx="18" fill="url(#sky)"/>
  <circle cx="352" cy="44" r="20" fill="#ffb703"/>
  <path d="M0 210 L150 96 L230 150 L400 70 L400 210 Z" fill="url(#m2)" opacity=".55"/>
  <path d="M0 210 L318 14 L400 92 L400 210 Z" fill="url(#m1)"/>
  <path d="M318 14 L292 32 L304 34 L298 44 L318 30 L334 38 L328 26 Z" fill="#fff" opacity=".9"/>
  <polyline points="${P(TRAIL)}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-dasharray="4 6" stroke-linecap="round"/>
  <polyline points="${P(done)}" fill="none" stroke="#ffd166" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <line x1="318" y1="22" x2="318" y2="0" stroke="#fff" stroke-width="2.5"/><path d="M318 1 L336 6 L318 11 Z" fill="#ff5d73"/>
  <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" fill="#ffb703" stroke="#fff" stroke-width="3"><animate attributeName="r" values="11;13;11" dur="1.6s" repeatCount="indefinite"/></circle>`;
}
const avc=w=>isPerson(w)?pcolor(w):w==='Claude'?'#00776d':'#ff8a3d';

/* ---------- Best next dollar: rules first, then rank every use of the next dollar by its first-year, after-tax benefit ---------- */
const ENG_HIGH=8;
const engNum=v=>v!=null&&v!==''&&isFinite(+v)?+v:null;
const engPeople=()=>CORP?[profMeta(PROFILE).owner||A1]:PK();
function engCfg(){const e=S.engine||{};let c={};try{c=retCfg()}catch(x){}
  if(CORP){const ow=engPeople()[0],v=engNum(e.gross?.[ow]),st=S.standing||{},take=+(st.income||{})[ow];
    return {corp:true,owner:ow,gross:{[ow]:v??Math.round((take||0)*12*1.35)},grossEst:{[ow]:v==null},age:{[ow]:ow===A2?(+c.age2||35):(+c.age1||35)},room:{},retTax:0,growth:engNum(e.growth)??(+c.returnPct||7),passive:engNum(e.passive),aside:engNum(e.aside)}}
  const gross={},grossEst={},age={[A1]:+c.age1||35,[A2]:+c.age2||35},room={};
  for(const p of PK()){const v=engNum(e.gross?.[p]);grossEst[p]=v==null;gross[p]=v??Math.round((+S.settings?.income?.[p]||0)*12*1.35);
    const fg=S.goals.find(g=>g.id===fhsaId(p));
    room[p]={rrsp:engNum(e.room?.[p]?.rrsp),tfsa:engNum(e.room?.[p]?.tfsa),fhsa:engNum(e.room?.[p]?.fhsa)??(fg?Math.max(0,(+fg.target||0)-(+fg.current||0)):null),fhsaGoal:!!fg}}
  return {gross,grossEst,age,room,retTax:engNum(e.retTax)??(+c.taxPct||22),growth:engNum(e.growth)??(+c.returnPct||7)}}
/* tax on the next $1,000 of income, from the same 2026 federal + Ontario tables the retirement planner uses */
function engMarg(cfg,p){if(cfg.corp&&p!==cfg.owner)return null;const g=cfg.gross[p];if(!(g>0))return null;return Math.max(0,(personTax(g+1000,cfg.age[p],0,0,g+1000).tax-personTax(g,cfg.age[p],0,0,g).tax)/1000)}
/* HST to keep aside = HST collected since the last return you filed, minus HST the corporation paid on its own
   business costs (input tax credits). Periods follow the fiscal year (quarters start after the year-end). A period
   that has ended still counts until its return is due (1 month after a quarter/month; 3 months after the year),
   or until you set "HST filed up to". ITCs are estimated as 13/113 of costs in categories that normally carry
   Ontario HST (half for meals); bank fees, insurance, software (often foreign, no HST) and debt are left out. */
const ITC_CATS={'Office & supplies':1,'Phone & internet':1,'Vehicle & travel':1,'Meals (50% deductible)':.5,'Professional fees':1,'Marketing':1,'Training & dues':1,'Equipment':1,'Contractors':1,'Rent & home office':1};
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
function hstWindow(){const m=profMeta(PROFILE),now=new Date(),t=new Date(now.getFullYear(),now.getMonth(),now.getDate()),ye=String(m.yearEnd||'12-31').split('-').map(Number),fm=(ye[0]%12);
  const add=(d,mo)=>new Date(d.getFullYear(),d.getMonth()+mo,1);let cur,len;
  if(m.hst==='monthly'){cur=new Date(t.getFullYear(),t.getMonth(),1);len=1}
  else if(m.hst==='quarterly'){const off=((t.getMonth()-fm)%3+3)%3;cur=new Date(t.getFullYear(),t.getMonth()-off,1);len=3}
  else{const off=((t.getMonth()-fm)%12+12)%12;cur=new Date(t.getFullYear(),t.getMonth()-off,1);len=12}
  const prev=add(cur,-len),prevDue=new Date(cur.getFullYear(),cur.getMonth()+(len===12?3:1),0);
  let from=t<=prevDue?prev:cur;const filed=m.hstFiled&&/^\d{4}-\d{2}-\d{2}$/.test(m.hstFiled)?new Date(m.hstFiled+'T12:00'):null;
  if(filed&&filed>=from){from=new Date(filed.getFullYear(),filed.getMonth(),filed.getDate()+1)}
  return {from:ymd(from),periodStart:ymd(cur),prevOpen:t<=prevDue&&!(filed&&filed>=new Date(cur.getFullYear(),cur.getMonth(),0)),prevDue:ymd(prevDue)}}
function hstSummary(){if(!corpHst())return {collected:0,itc:0,due:0,from:null};const w=hstWindow(),to=todayStr();
  const collected=(S.revenue||[]).filter(r=>String(r.date||'')>=w.from&&String(r.date||'')<=to).reduce((a,r)=>a+(+r.hst||0),0);
  let itc=0;for(const k of Object.keys(S.months||{}))if(k>=w.from.slice(0,7))for(const t of monthTx(k)){const f=ITC_CATS[t.cat];if(f&&+t.amt>0&&t.date>=w.from&&t.date<=to)itc+=(+t.amt)*13/113*f}
  return {collected:Math.round(collected),itc:Math.round(itc),due:Math.max(0,Math.round(collected-itc)),...w}}
function engHstDue(){return hstSummary().due}
function engMustsCorp(cfg){const act=S.debts.filter(d=>(+d.balance||0)>0),noPay=act.filter(d=>!(+d.payment>0)),over=act.filter(d=>+d.limit&&(+d.balance||0)>+d.limit),rw=corpRunway(),h=engHstDue(),aside=cfg.aside;
  return [
   {id:'mins',label:'Minimum payments',ok:!noPay.length&&!over.length,title:over.length?`Bring ${over[0].name} under its limit`:`Set a monthly payment for ${noPay[0]?.name}`,why:'Every corporate debt needs at least its minimum each month, or fees and interest cost more than any choice below.'},
   {id:'hst',label:'HST set aside',ok:!h||(aside!=null&&aside>=h),title:'Set aside the HST you collected',why:(()=>{const H=hstSummary();return `Since ${H.from} (after your last return${H.prevOpen?`; the last period's return is due ${H.prevDue}`:''}), the corporation collected ${$m(H.collected)} of HST${H.itc?` and paid about ${$m(H.itc)} on its own costs, which CRA credits back`:''}, so about ${$m(h)} goes to CRA${aside!=null?`. It has ${$m(aside)} set aside`:''}. That money can't be paid out or invested: move it to the tax reserve, then enter the amount below. After each return, set "HST filed up to" in the corporation's settings.`})()},
   {id:'float',label:'3-month float',ok:rw.months==null||rw.months>=3,title:'Build a 3-month operating float',why:`Cash covers ${rw.months==null?'—':Math.round(rw.months*10)/10} months of costs (${$m(rw.costs)} a month). Keep 3 months in the business account before paying out or investing.`}
  ]}
function engMusts(cfg){if(CORP)return engMustsCorp(cfg||engCfg());const L=ladder(),em=S.goals.find(g=>g.id==='emergency')||{},act=S.debts.filter(d=>(+d.balance||0)>0);
  const noPay=act.filter(d=>!(+d.payment>0)),over=act.filter(d=>+d.limit&&(+d.balance||0)>+d.limit);
  return [
   {id:'mins',label:'Minimum payments',ok:!noPay.length&&!over.length,title:over.length?`Bring ${over[0].name} under its limit`:`Set a monthly payment for ${noPay[0]?.name}`,why:over.length?'Over-limit balances bring fees or a frozen card. This comes before anything else.':'Every debt needs at least its minimum each month, or fees and credit damage cost more than any choice below.'},
   {id:'starter',label:'Starter fund',ok:(+em.current||0)>=5000,title:'Build the $5,000 starter fund',why:`${+em.current>0?`You have ${$m(+em.current)}. `:S.accounts.length?'No account is marked as your emergency fund yet. ':'Add your savings account so this can count it. '}A small cushion stops a surprise bill going on a 20% card.`},
   {id:'match',label:'Employer match',ok:!!L[1]?.[2],...(()=>{let u=null;try{u=!L[1]?.[2]&&smartSuggestions().find(s=>s.id.startsWith('esop-up'))}catch(e){}return u?{title:u.title,why:u.body}:null})()||{title:'Get the full employer match'},why:'Your employer adds money when you do. That is an instant 25–50% or more, better than anything below.'}
  ]}
function engDivRate(cfg){const ow=cfg.owner,y=String(new Date().getFullYear()),d=(S.payouts||[]).filter(p=>p.type==='dividend'&&String(p.date).startsWith(y)).reduce((a,p)=>a+(+p.amount||0),0),o=cfg.gross[ow]||0;
  if(!(o>0))return .3;try{return Math.min(.6,Math.max(0,(personTaxDiv(o,d+1000,cfg.age[ow])-personTaxDiv(o,d,cfg.age[ow]))/1000))}catch(e){return .3}}
function engOptionsCorp(cfg){const o=[],g=cfg.growth/100,pc=x=>Math.round(x*100)+'%',hh=S.standing?.next,sh=shlStatus(),ow=cfg.owner;
  for(const d of S.debts){const b=+d.balance||0;if(b<=0)continue;const r=estRate(d)/100;
    o.push({id:'debt-'+d.id,kind:'debt',name:`Pay down ${d.name}`,short:d.name,per:r,p3:Math.pow(1+r,3)-1,lab:'every year, guaranteed',cap:b,high:r*100>=ENG_HIGH,guar:true,
      why:r<=0?'0% interest: no benefit from paying early.':`It charges ${(r*100).toFixed(r*100%1?2:0)}%${d.rate==null||d.rate===''?' (estimated: add the real rate)':''}. Paying it off saves that every year, guaranteed.`})}
  if(hh&&hh.per>0){
    if(sh.owedToYou>0)o.push({id:'shl',kind:'pay',name:'Repay your shareholder loan',short:'Loan repayment',per:hh.per,p3:Math.pow(1+hh.per,3)-1,lab:'tax-free to you',cap:Math.min(sh.owedToYou,hh.cap||Infinity),guar:!!hh.guar,high:!!hh.high,
      why:`The corporation owes you ${$m(sh.owedToYou)}. Repaying it is tax-free, and at home it goes to ${hh.short} (${pc(hh.per)} a year).`});
    const dr=engDivRate(cfg),per=(1-dr)*hh.per;
    o.push({id:'div',kind:'pay',name:`Pay yourself a dividend for ${hh.short}`,short:`Dividend for ${hh.short}`,per,p3:(1-dr)*(Math.pow(1+hh.per,3)-1),lab:'paid out, after tax',cap:hh.cap||Infinity,high:!!hh.high&&per*100>=ENG_HIGH,guar:!!hh.guar,
      why:`After about ${pc(dr)} personal tax${cfg.grossEst[ow]||!(cfg.gross[ow]>0)?' (estimated: add your income below)':''}, each ${$m(1000)} becomes ${$m(Math.round(1000*(1-dr)))} at home, and ${hh.short} is worth ${pc(hh.per)} a year there. Salary instead builds RRSP room: compare both under Taxes.`})}
  const aii=rv('corp.aii')??.5017,thr=rv('corp.passiveThr')??50000,head=cfg.passive==null?null:Math.max(0,thr-cfg.passive);
  if(head==null||head>0)o.push({id:'corpinv',kind:'corpinv',name:`Invest inside ${profMeta(PROFILE).name}`,short:'Invest in the corp',per:g*(1-aii),p3:(Math.pow(1+g,3)-1)*(1-aii),lab:'growth, taxed in the corp',cap:head==null||g<=0?Infinity:head/g,roomUnknown:head==null,
    why:`Grows about ${pc(g)} a year, but the corporation pays about ${pc(aii)} tax on investment income (part comes back when dividends are paid). Keep investment income under ${$m(thr)} a year${cfg.passive!=null?`: ${$m(cfg.passive)} so far`:''}.`});
  return o}
function engOptions(cfg){if(CORP)return engOptionsCorp(cfg);const o=[],g=cfg.growth/100,t=cfg.retTax/100,pc=x=>Math.round(x*100)+'%';
  for(const d of S.debts){const b=+d.balance||0;if(b<=0)continue;const r=estRate(d)/100;
    o.push({id:'debt-'+d.id,kind:'debt',name:`Pay down ${d.name}`,short:d.name,per:r,p3:Math.pow(1+r,3)-1,lab:'every year, guaranteed',cap:b,high:r*100>=ENG_HIGH,guar:true,
      why:r<=0?'0% interest: no benefit from paying early.':`It charges ${(r*100).toFixed(r*100%1?2:0)}%${d.rate==null||d.rate===''?' (estimated: add the real rate)':''}. Paying it off saves that every year, guaranteed.`})}
  const uniq=new Set();
  for(const p of PK()){const m=engMarg(cfg,p),mm=m??.3,est=m==null?' (estimated: add income)':'',R=cfg.room[p];
    if(R.fhsaGoal||R.fhsa)if(R.fhsa==null||R.fhsa>0)o.push({id:'fhsa-'+p,kind:'fhsa',name:`${pposs(p)} FHSA`,short:`${pposs(p)} FHSA`,per:mm+g,p3:mm+Math.pow(1+g,3)-1,ref:mm,lab:'one-time refund + growth',cap:R.fhsa??Infinity,roomUnknown:R.fhsa==null,
      why:`Refund at ${pposs(p)} ${pc(mm)} tax rate${est} now, and it grows tax-free for the house.`});
    if(R.rrsp==null||R.rrsp>0)o.push({id:'rrsp-'+p,kind:'rrsp',name:`${pposs(p)} RRSP`,short:`${pposs(p)} RRSP`,per:Math.max(0,mm-t)+g*(1-t),p3:Math.max(0,mm-t)+(Math.pow(1+g,3)-1)*(1-t),ref:mm,net:1-t,lab:'refund + growth, taxed later',cap:R.rrsp??Infinity,roomUnknown:R.rrsp==null,
      why:mm>t?`Refund at ${pc(mm)}${est} now, taxed at about ${pc(t)} when you take it out.`:`Your tax rate now (${pc(mm)}) isn't above the ${pc(t)} expected later, so the refund mostly comes back as tax. A TFSA may suit better.`});
    if(R.tfsa!=null)uniq.add(p)}
  const tr=PK().reduce((a,p)=>cfg.room[p].tfsa==null?null:a==null?null:a+cfg.room[p].tfsa,0);
  if(tr==null||tr>0)o.push({id:'tfsa',kind:'tfsa',name:'TFSA',short:'TFSA',per:g,p3:Math.pow(1+g,3)-1,lab:'tax-free growth',cap:tr??Infinity,roomUnknown:tr==null,why:'No refund, but every dollar of growth is tax-free and you can take it out any time.'});
  return o}
/* rules first: musts, then high-interest debt by rate, then everything else by first-year after-tax value */
function engRank(cfg){const o=engOptions(cfg).filter(x=>x.cap>0);
  const hi=o.filter(x=>x.kind==='debt'&&x.high).sort((a,b)=>b.per-a.per),rest=o.filter(x=>!(x.kind==='debt'&&x.high)).sort((a,b)=>b.per-a.per||(a.kind==='debt'?-1:1));
  return [...hi,...rest]}
function engPlan(amount,cfg=engCfg()){const musts=engMusts(cfg),rank=engRank(cfg);let left=amount;const alloc=[];
  for(const x of rank){if(left<=0)break;if(x.per<=0)continue;const a=Math.min(left,x.cap);alloc.push({opt:x,amt:a,value:a*x.per});left-=a}
  return {musts,blocked:musts.find(m=>!m.ok)||null,rank,alloc,left,cfg}}
/* phone: the chart starts folded; once opened it stays open while the app is open */
/* the answer shows first; the ranking, chart and assumptions open on tap (open by default on a wide screen) */
let ENGMORE=(()=>{try{const v=localStorage.getItem('omp-engmore');return v==null?matchMedia('(min-width:900px)').matches:v==='1'}catch(e){return false}})();
document.addEventListener('toggle',e=>{if(e.target.classList?.contains('eng-more')&&e.target.open!==ENGMORE){ENGMORE=e.target.open;try{localStorage.setItem('omp-engmore',ENGMORE?'1':'0')}catch(x){}const s=e.target.closest('.eng-wrap')?.querySelector('.eng-side');if(s)s.hidden=!ENGMORE}},true);
let ENGBARS=false;document.addEventListener('toggle',e=>{if(e.target.classList?.contains('eng-bars'))ENGBARS=e.target.open},true);
let ENGAMT=(()=>{try{return +localStorage.getItem('omp-engamt')||1000}catch(e){return 1000}})(),ENGALL=false;

function engHowHtml(cfg){const E=S.engine||{},inp=(id,v,ph,lbl,suf='')=>`<label><span>${lbl}</span><input id="${id}" class="money" type="number" step="any" inputmode="decimal" value="${v??''}" placeholder="${ph}">${suf}</label>`,P=engPeople(),R=cfg.room;
  const inc=`<div class="small muted">Tax rate on the next dollar, from yearly income before tax${P.some(p=>cfg.grossEst[p])?' (estimated from take-home until you add it)':''}:</div>
    ${P.map(p=>{const m=engMarg(cfg,p);return inp('engG-'+p,cfg.grossEst[p]?'':cfg.gross[p],cfg.gross[p]?Math.round(cfg.gross[p]):'Yearly',`${pposs(p)} ${CORP?'other ':''}income before tax`,`<em>${m==null?'—':Math.round(m*1000)/10+'%'}</em>`)}).join('')}`;
  const body=CORP?`${inc}${inp('engGrow',engNum(E.growth),cfg.growth,'Expected yearly growth %')}
    ${inp('engPassive',engNum(E.passive),'—','Investment income so far this year $')}${inp('engAside',engNum(E.aside),'—','HST and tax set aside now $')}
    <div class="small muted" style="margin-top:6px">${corpHst()?`HST collected in this filing period: <b>${$m(engHstDue())}</b> (from logged revenue).`:'Not registered for HST.'} Dividend tax: about ${Math.round(engDivRate(cfg)*100)}% on the next ${$m(1000)}${cfg.gross[cfg.owner]>0?'':' (estimated until you add your income)'}.</div>`
   :`${inc}${inp('engRet',engNum(E.retTax),cfg.retTax,'Tax rate in retirement %')}${inp('engGrow',engNum(E.growth),cfg.growth,'Expected yearly growth %')}
    <div class="small muted" style="margin-top:6px">Room left this year, from CRA My Account (blank = not known):</div>
    <div class="eng-room"><span></span><b>RRSP</b><b>TFSA</b><b>FHSA</b>${PK().map(p=>`<span>${esc(pname(p))}</span>${['rrsp','tfsa','fhsa'].map(k=>`<input id="engR-${p}-${k}" class="money" type="number" step="any" inputmode="decimal" aria-label="${p} ${k.toUpperCase()} room" value="${engNum(E.room?.[p]?.[k])??''}" placeholder="${k==='fhsa'&&R[p].fhsa!=null?R[p].fhsa:'—'}">`).join('')}`).join('')}</div>`;
  return `<details class="eng-box eng-how" id="engHow"${ENGHOW??E.open?' open':''}><summary class="lbl">How we worked it out</summary><div class="eng-asm">${body}
    <button type="button" id="engSave" class="pri" style="width:100%;margin-top:10px">Save and recalculate</button></div></details>`}
/* the bridge: a corporation shares 4 summary numbers with the household, only while its switch is on */
function corpShareNums(){const y=String(new Date().getFullYear()),pay=t=>Math.round((S.payouts||[]).filter(p=>p.type===t&&String(p.date).startsWith(y)).reduce((a,p)=>a+(+p.amount||0),0));
  return {name:profMeta(PROFILE).name,owner:profMeta(PROFILE).owner||A1,retained:Math.round(corpEquity().eq),salary:pay('salary'),dividends:pay('dividend'),passive:engNum(S.engine?.passive),at:Date.now()}}
function engBridgeHtml(){if(CORP){const on=!!S.engine?.share,n=corpShareNums();
    return `<div class="eng-box eng-share"><div class="eng-sharerow"><div><b>Share with the household</b><div class="small muted">Shares 4 numbers only: retained earnings, salary paid, dividends paid and investment income this year. No transactions or documents.</div></div>
      <button type="button" role="switch" aria-checked="${on}" id="engShare" class="eng-switch${on?' on':''}" aria-label="Share with the household"><span></span></button></div>
      ${on?`<div class="eng-kv small"><span>Retained earnings</span><b>${$m(n.retained)}</b><span>Salary paid</span><b>${$m(n.salary)}</b><span>Dividends paid</span><b>${$m(n.dividends)}</b><span>Investment income</span><b>${n.passive==null?'—':$m(n.passive)}</b></div>`:''}
      ${S.standing?.next?`<p class="small muted" style="margin:8px 0 0">The household's best next dollar is <b>${esc(S.standing.next.short)}</b> (${Math.round(S.standing.next.per*100)}% a year). That's what a dividend or loan repayment is compared with.</p>`:''}</div>`}
  const C=Object.values(S.corpshare||{}).filter(Boolean);if(!C.length)return '';const top=engRank(engCfg())[0];
  return `<div class="eng-box"><div class="lbl">Your corporations</div>${C.map(c=>`<div class="eng-kv small"><span><b>${esc(c.name)}</b></span><b></b><span>Retained earnings</span><b>${$m(c.retained)}</b><span>Paid to ${esc(c.owner)} this year</span><b>${$m((c.salary||0)+(c.dividends||0))}</b><span>Investment income</span><b>${c.passive==null?'—':`${$m(c.passive)} of ${$m(rv('corp.passiveThr')??50000)}`}</b></div>`).join('')}
    ${top&&top.high&&C.some(c=>c.retained>1000)?`<p class="small muted" style="margin:8px 0 0">The corporation holds money while ${esc(top.short)} costs ${Math.round(top.per*100)}% a year. Open the corporation's Best next dollar to see if paying yourself beats keeping it there.</p>`:''}</div>`}
let shareT=0;function syncCorpShare(){if(!CORP||!RAWDB||!S.loaded||!S.canWrite)return;clearTimeout(shareT);shareT=setTimeout(async()=>{const k='app/corpshare-'+PROFILE;
  try{if(S.engine?.share){const n=corpShareNums(),key=JSON.stringify({...n,at:0});if(key===syncCorpShare.last)return;syncCorpShare.last=key;await RAWDB.doc(k).set(n)}else if(syncCorpShare.last!=='off'){syncCorpShare.last='off';await RAWDB.doc(k).delete()}}catch(e){}},1500)}
let ENGQ=0;const engLater=()=>{clearTimeout(ENGQ);ENGQ=setTimeout(()=>{try{renderEngine()}catch(e){console.error(e)}},0)};
const engEmpty=()=>!CORP&&!(incSum(S.settings||{})>0)&&!S.debts.some(d=>(+d.balance||0)>0)&&!S.accounts.length&&!S.holdings.length&&!S.goals.some(g=>+g.current>0);
function renderEngLine(){const el=$('#engLine');if(!el)return;const first=!!SETUP()&&!SETUP().done&&gsSteps().some(x=>!x.done);if(engEmpty()||first){el.hidden=true;return}
  const P=engPlan(ENGAMT),t=P.blocked?null:P.alloc[0];el.hidden=!P.blocked&&!t;if(el.hidden)return;const v=t?t.opt.per*Math.min(ENGAMT,t.opt.cap):0;
  el.innerHTML=`<span><span class="small muted">Best next dollar</span><b>${esc(P.blocked?P.blocked.title:t.opt.name)}</b><span class="small muted">${P.blocked?'Do this before anything else':v>0?`${esc($m(Math.min(ENGAMT,t.opt.cap)))} here is worth about ${esc($m(Math.round(v)))} ${t.opt.guar?'a year':'in the first year'}`:esc(t.opt.why)}</span></span><span class="go-c" aria-hidden="true">›</span>`}
/* a refresh from the server must not wipe numbers being typed under "How we worked it out", or fold it shut */
let ENGEDIT=false,ENGHOW=null;document.addEventListener('input',e=>{if(e.target.closest?.('#engHow'))ENGEDIT=true});document.addEventListener('toggle',e=>{if(e.target.id==='engHow')ENGHOW=e.target.open},true);addEventListener('hashchange',()=>{ENGEDIT=false;ENGHOW=null});
function renderEngine(){try{renderEngLine()}catch(e){console.error(e)}const el=$('#engCard');if(!el)return;if(ENGEDIT&&$('#engHow')?.checkVisibility())return;if(engEmpty()){el.hidden=false;el.innerHTML='<h3 style="margin:0 0 4px">Best next dollar</h3><p class="small muted" style="margin:0">Add your pay, debts or savings and we\'ll suggest the best place for your next dollar.</p>';return}{const a=document.activeElement;if(a&&el.contains(a)&&a!==document.body){a.blur()}}el.hidden=false;
  const A=ENGAMT,P=engPlan(A),cfg=P.cfg,val=x=>x.per*Math.min(A,x.cap),fmtV=v=>v>0?'+'+$m(Math.round(v)):$m(0);
  const top=P.blocked?null:P.alloc[0],list=P.rank.filter(x=>!top||x!==top.opt),show=ENGALL?list:list.slice(0,3);
  const chips=[500,1000,5000].map(v=>`<button type="button" class="eng-chip${A===v?' on':''}" data-engamt="${v}">${$m(v)}</button>`).join('')+`<input id="engOther" class="eng-chip eng-otherin${[500,1000,5000].includes(A)?'':' on'}" type="number" step="any" inputmode="decimal" min="50" value="${[500,1000,5000].includes(A)?'':A}" placeholder="Other $" aria-label="Other amount">`;
  const musts=P.musts.map(m=>`<span class="eng-must${m.ok?'':' eng-no'}">${m.ok?'✓':'✗'} ${esc(m.label)}</span>`).join('');
  const topHtml=P.blocked?`<div class="eng-top must"><div class="k">DO THIS FIRST</div><div class="t">${esc(P.blocked.title)}</div><div class="w">${esc(P.blocked.why)}</div></div>`
   :top?`<div class="eng-top"><div class="k">DO THIS FIRST</div><div class="eng-tg"><div><div class="t">${esc(top.opt.name)}</div><div class="w">${esc(top.opt.why)}${top.opt.kind==='debt'&&top.opt.cap>A?` About ${Math.ceil(top.opt.cap/A)} more payments of ${$m(A)} clears it.`:''}</div></div><div class="v">${fmtV(val(top.opt))}<small>${top.opt.guar?'a year, guaranteed':'first year'}</small></div></div></div>`
   :`<div class="eng-top"><div class="t">Nothing to rank yet</div><div class="w">Add your debts, goals and income in Budget setup.</div></div>`;
  const split=P.alloc.length>1&&!P.blocked?`<p class="eng-split">Your ${$m(A)}: ${P.alloc.map(a=>`<b>${$m(a.amt)}</b> to ${esc(a.opt.short)}`).join(', ')}${P.left>0?`, ${$m(P.left)} left over`:''}.</p>`:'';
  const rows=show.map((x,i)=>`<li class="eng-opt${x.per<=0?' zero':''}"><span class="n">${i+(top||P.blocked?2:1)}</span><span><b>${esc(x.name)}</b>${x.cap<A&&isFinite(x.cap)?` <span class="eng-cap">${$m(x.cap)} ${x.kind==='debt'?'left':'of room'}</span>`:''}<span class="small muted">${esc(x.why)}${x.roomUnknown?' Add your room below.':''}</span></span><span class="amt">${fmtV(val(x))}</span></li>`).join('');
  /* the chart lists choices in the same order as the plan; year 1 and 3 years side by side, bar = 3-year value */
  const val3=x=>(x.p3??x.per*3)*Math.min(A,x.cap),shown=P.rank.filter(x=>val(x)>0).slice(0,6),max3=Math.max(1,...shown.map(val3));
  const bars=shown.length?`<div class="eng-bar eng-bh"><span></span><span>Year 1</span><span>3 years</span></div>`+shown.map((x,i)=>`<div class="eng-bar"><span class="nm"><b>${i+1} · ${esc(x.short)}</b>${x.lab?`<small>${esc(x.lab)}</small>`:''}</span><span class="y1">${fmtV(val(x))}</span><span class="y3">${fmtV(val3(x))}</span><span class="eng-track"><span class="eng-fill ${x.kind}" style="width:${Math.max(3,val3(x)/max3*100)}%"></span></span></div>`).join(''):'';
  const hiTop=P.rank[0]&&P.rank[0].kind==='debt'&&P.rank[0].high&&!P.blocked;
  /* the alternative: put it in an FHSA/RRSP and send the refund to the card in spring. Shown when that comes out ahead over 3 years. */
  const alt=(()=>{if(!hiTop||CORP)return null;const d=P.rank[0],g=cfg.growth/100,r=d.per;
    const c=P.rank.filter(x=>(x.kind==='fhsa'||x.kind==='rrsp')&&x.ref>=.25&&x.cap>=A).sort((a,b)=>b.ref-a.ref)[0];if(!c)return null;
    const R=A*c.ref,v=A*(Math.pow(1+g,3)-1)*(c.net??1)+A+R*Math.pow(1+r,8/3)-A-(c.kind==='rrsp'?A*(1-(c.net??1)):0),base=val3(d);
    return v>base?{c,R,v,base,d}:null})();
  const bigger=!alt&&hiTop&&P.rank.find(x=>x!==P.rank[0]&&val(x)>val(P.rank[0]));
  const inp=(id,v,ph,lbl,suf='')=>`<label><span>${lbl}</span><input id="${id}" class="money" type="number" step="any" inputmode="decimal" value="${v??''}" placeholder="${ph}">${suf}</label>`;
  const R=cfg.room,E=S.engine||{};
  el.innerHTML=`<div class="eng-wrap"><div class="eng-main">
   <div class="eng-head"><h3>Best next dollar</h3><div class="eng-chips" role="group" aria-label="Amount">${chips}</div></div>
   <div class="eng-musts">${musts}</div>${topHtml}${split}${engExtras()}
   <details class="eng-more"${ENGMORE?' open':''}><summary>Why this, and other choices${CHEV}</summary><ol class="eng-list">${rows}</ol>
   <div class="eng-foot"><span class="small muted">Estimates per ${$m(A)}: year 1, and 3 years if left in place. ${CORP?'Corp choices: check with your accountant.':'Education, not financial or tax advice.'}</span>${list.length>3?`<button type="button" class="linkbtn" id="engAll">${ENGALL?'Show fewer':`See all ${list.length+(top?1:0)}`}</button>`:''}</div></details></div>
   <div class="eng-side"${ENGMORE?'':' hidden'}>${bars?`<details class="eng-box eng-bars"${matchMedia('(max-width:899px)').matches&&!ENGBARS?'':' open'}><summary class="lbl">What ${$m(A)} is worth</summary>${bars}${alt?`<p class="eng-alt">Or: put it in ${esc(alt.c.short)} and send the ~${$m(Math.round(alt.R/10)*10)} refund to ${esc(alt.d.short)} in spring. About ${$m(Math.round(alt.v/10)*10)} over 3 years instead of ${$m(Math.round(alt.base/10)*10)}, but only if the refund goes to the card.</p>`:bigger?`<p class="small muted" style="margin:8px 0 0">${esc(bigger.short)} is worth more in year one, but ${esc(P.rank[0].short)}'s ${Math.round(P.rank[0].per*100)}% saving repeats every year, so it's worth more over 3 years. The room for ${esc(bigger.short)} waits for you.</p>`:''}</details>`:''}
   ${engHowHtml(cfg)}${engBridgeHtml()}</div></div>`}
async function engSave(){ENGEDIT=false;const v=id=>engNum($('#'+id)?.value);const prev=S.engine||{};
  const next=CORP?{gross:Object.fromEntries(engPeople().map(p=>[p,v('engG-'+p)])),growth:v('engGrow'),passive:v('engPassive'),aside:v('engAside'),open:true,at:new Date().toISOString()}:{gross:Object.fromEntries(PK().map(p=>[p,v('engG-'+p)])),retTax:v('engRet'),growth:v('engGrow'),room:Object.fromEntries(PK().map(p=>[p,{rrsp:v(`engR-${p}-rrsp`),tfsa:v(`engR-${p}-tfsa`),fhsa:v(`engR-${p}-fhsa`)}])),open:true,at:new Date().toISOString()};
  S.engine={...prev,...next};engLater();try{await db.doc('app/engine').set(S.engine);syncCorpShare();toast('Saved. Best next dollar is updated.')}catch(e){toast('Could not save. Try again.')}}
document.addEventListener('click',e=>{const c=e.target.closest?.('[data-engamt]');if(c){ENGAMT=+c.dataset.engamt;try{localStorage.setItem('omp-engamt',ENGAMT)}catch(x){}engLater();return}
  if(e.target.closest?.('#engAll')){ENGALL=!ENGALL;engLater();return}if(e.target.closest?.('#engSave'))engSave();
  if(e.target.closest?.('#engShare')){S.engine={...(S.engine||{}),share:!S.engine?.share};engLater();db.doc('app/engine').set(S.engine).then(()=>{syncCorpShare();toast(S.engine.share?'Sharing 4 numbers with the household':'Stopped sharing. The household no longer sees them.')}).catch(()=>toast('Could not save. Try again.'))}});
document.addEventListener('change',e=>{if(e.target.id==='engOther'){const v=Math.round(+e.target.value||0);if(v>=50){ENGAMT=v;try{localStorage.setItem('omp-engamt',v)}catch(x){}engLater()}}});
function renderToday(){
  try{renderEngine();syncCorpShare()}catch(e){console.error(e)}
  const b=budgetNums(),over=b.todayLeft<0;
  $('#hero').classList.toggle('over',over);
  $('#heroLbl').textContent=over?'Over today\'s budget':'You can spend today';
  if(!(SETUP()&&!(b.income>0)))countUp($('#todayLeft'),over?-b.todayLeft:b.todayLeft,v=>(over?'−':'')+$m(v));
  $('#todaySub').textContent=b.flexBudget<=0?'Bills and goals use all of your income. Adjust them in Budget setup.':
    over?b.monthLeft<0?(b.today>0?`This month's money is used up. ${$m(b.today)} spent today.`:"This month's money is used up."):`Today's amount was ${$m(Math.max(0,b.dailyStart))}. Tomorrow adjusts.`:
    b.today>0?`${$m(b.today)} spent so far today`:'Nothing logged yet today';
  if(SETUP()&&!(b.income>0)){$('#hero').classList.remove('over');$('#heroLbl').textContent='You can spend today';const t=$('#todayLeft');if(t){t.dataset.v='';t.textContent='—'}$('#todaySub').textContent='Add your take-home pay (step 1 above) to see your number.'}
  {const gated=SETUP()&&!(b.income>0);$('#heroTag').hidden=true;if(gated){const x=$('#heroGap');x.hidden=true;$('#hero').classList.remove('stale')}else{renderGap(b,over);$('#heroTag').hidden=!$('#hero').classList.contains('stale')}}
  if(SETUP()&&!SETUP().done&&b.income>0&&!over&&gsSteps().slice(1).some(x=>!x.done))$('#todaySub').textContent='A first estimate. Finish the steps above to make it yours.';
  renderWatch();
  try{renderTodo()}catch(e){console.error(e)}
  const s=streak();
  {const hm=$('#heroMonth'),no=(SETUP()&&!(b.income>0))||b.flexBudget<=0;if(hm){hm.hidden=no;if(!no){const used=Math.max(0,Math.min(100,(b.flexBudget-b.monthLeft)/b.flexBudget*100));
    hm.innerHTML=`<div class="hm-bar" role="img" aria-label="${Math.round(used)}% of this month's spending money is used"><i style="width:${used.toFixed(1)}%"></i></div><div class="hm-row"><span><b>${esc($m(Math.abs(b.monthLeft)))}</b> ${b.monthLeft<0?'over this month':'left this month'}</span><span><b>${b.daysLeft}</b> ${b.daysLeft===1?'day to go':'days to go'}</span></div>`}}}
  const x=stats(),pct=x.start?x.paid/x.start:0;
  $('#mtn').innerHTML=mountain(pct);
  countUp($('#debtNow'),totalDebt(),$m);
  $('#debtSub').textContent=`still owed · started at ${$m(x.start)}`;
  $('#paidPill').textContent=$m(x.paid)+' paid · '+(pct*100).toFixed(1)+'%';
  const PS=phShown(),pi=Math.max(0,PS.findIndex(p=>p.n>=phaseNow())),P=PS[pi],ph=P.n,sim=simulate(planExtra());
  $('#phasePill').textContent=`Step ${pi+1} of ${PS.length}`;
  $('#phaseTxt').innerHTML=`<b>${esc(P.t)}.</b> ${esc(P.d)}${sim.months&&ph<=3?` Cards and CRA gone around <b>${esc(addMonths(sim.months))}</b> at the current plan.`:sim.months===null&&ph<=3?` ${esc(neverMsg(sim))}`:''}`;
  $('#streak').textContent=s?s+'-week streak':'Start a streak';
  const last=S.log.find(l=>l.type==='checkin');
  $('#lastCheck').textContent=last?`Last check-in ${new Date(last.at).toLocaleDateString('en-CA',{weekday:'short',month:'short',day:'numeric'})} by ${last.who?pname(last.who):'someone'}.`:'Pick a day each week (Sunday works well) and update your balances together.';
  const open=S.tasks.filter(t=>!t.done).sort(taskSort).slice(0,4);
  $('#nextTasks').innerHTML=open.length?open.map(taskRow).join(''):'<p class="muted">All caught up.</p>';
  $('#feed').innerHTML=S.log.slice(0,6).map(l=>`<div class="f"><div class="av" style="background:${avc(l.who)}">${esc((pname(l.who)||'?').slice(0,2))}</div><div><b>${esc(pname(l.who)||'')}</b> ${esc(l.text||'')}${l.note?`<div class="muted small">“${esc(l.note)}”</div>`:''}<div class="muted small">${esc(new Date(l.at).toLocaleDateString('en-CA',{month:'short',day:'numeric'}))}</div></div>${X('log/'+l.id,'update')}</div>`).join('')||'<p class="muted">Your wins will show up here.</p>';
  const bl=badgeList(),got=bl.filter(x=>x[1]).length;
  $('#badgeCount').textContent=`${got} of ${bl.length} unlocked`;
  $('#badges').innerHTML=bl.map(([n,ok,c])=>`<div class="badge ${ok?'':'lock'}" title="${esc(n)}">${medal(c)}${esc(n)}</div>`).join('');
}
/* ---------- tick off document tasks automatically from what's been uploaded ----------
   Rules, not guesses: a task is ticked only when every part of it can be checked against the uploads.
   Parts the app can't verify (e.g. business invoices) leave it open with a progress note. */
const YRS=t=>{const out=new Set();for(const m of String(t).matchAll(/(20\d\d)\s*[–-]\s*(20\d\d)/g))for(let y=+m[1];y<=+m[2];y++)out.add(String(y));for(const m of String(t).matchAll(/\b(20\d\d)\b/g))out.add(m[1]);return [...out].sort()};
function acctLatest(name){const w=String(name||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(x=>x.length>2&&!['card','credit','account','the','statement','statements','joint','his','her','our',...PPL().flatMap(p=>{const n=p.name.toLowerCase().replace(/[^a-z0-9]/g,'');return [n,n+'s']})].includes(x));let best='';
  /* also match by account: a statement saved as "TD Aeroplan Visa" belongs to "<name> TD Visa" if the app's matcher links them */
  const tgD=S.debts.find(d=>d.name===name),tgA=S.accounts.find(a=>a.name===name),myRef=tgD?'d:'+tgD.id:tgA?'a:'+tgA.id:'',mc=new Map(),linked=a=>{if(!a)return false;if(mc.has(a))return mc.get(a);let r=false;try{r=tgD?matchDebt(a)?.id===tgD.id:tgA?matchAcct(a)?.id===tgA.id:false}catch(e){}mc.set(a,r);return r};
  const nm=String(name||'').toLowerCase(),longer=[...S.debts.map(d=>d.name),...S.accounts.map(a=>a.name)].map(x=>String(x||'').toLowerCase()).filter(x=>x!==nm&&x.includes(nm));
  const mine=a=>!longer.some(l=>{const lw=l.replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(x=>x.length>1&&!w.includes(x)&&!['card','credit','account','the'].includes(x));return lw.length&&lw.some(x=>a.includes(x))});
  for(const m of Object.values(S.months||{}))for(const t of m.items||[]){if(t.manual)continue;const a=String(t.acct||'').toLowerCase();if(t.date>best&&((w.length&&w.every(x=>a.includes(x))&&mine(a))||linked(t.acct)))best=t.date}
  for(const l of S.stmtlog||[]){const a=String(l.account||'').toLowerCase();if((l.to||'')>best&&((myRef&&l.ref===myRef)||(!l.ref&&((w.length&&w.every(x=>a.includes(x))&&mine(a))||linked(l.account)))))best=l.to}return best}
function taskCheck(t){
  const title=String(t.title||''),lc=title.toLowerCase();
  if(!/statement|slip|t4|t2202|t5\b|receipt|invoice|upload|export|gather|interest rate/i.test(title))return null;
  // "Export 3 months of statements…"
  const nm=lc.match(/(\d+)\s*months?\s*of\s*statements?/);
  if(nm){const need=+nm[1],have=new Set();const cut=new Date(Date.now()-200*864e5).toISOString().slice(0,7);
    for(const [k,m] of Object.entries(S.months||{}))if(k>=cut&&(m.items||[]).some(x=>!x.manual&&!x.keep))have.add(k);
    return have.size>=need?{done:true,note:`${have.size} months of statements added`}:{done:false,note:`${have.size} of ${need} months added so far`}}
  // "Add every credit card's interest rate"
  if(/interest rate/.test(lc)&&/card/.test(lc)){const cards=S.debts.filter(d=>d.kind==='card'&&(+d.balance||0)>0),miss=cards.filter(d=>d.rate==null||d.rate==='');
    return miss.length?{done:false,note:`Still missing: ${miss.map(d=>d.name).join(', ')} (uploading a statement fills it in)`}:{done:true,note:'Every card has a rate'}}
  // tax slips by type and year
  const types=[...new Set([...title.matchAll(/\bT(4A?|5|3|2202|4RSP|4RIF|5008)(?:s|'s)?\b/gi)].map(m=>'T'+m[1].toUpperCase()))];
  if(/rrsp receipt|rrsp contribution receipt/i.test(title))types.push('RRSP receipt');
  if(types.length||/\bslips?\b/i.test(title)){
    const years=YRS(title),pm=title.match(new RegExp(`^\\s*(${pplRe()})\\s*:`,'i')),who=pm?namesIn(pm[1])[0]||null:null;
    // "<name>'s T2202" style ownership inside a list
    const owner=ty=>{const m=title.match(new RegExp(`\\b(${pplRe()})['’]s\\s+${ty}\\b`,'i'));return m?(namesIn(m[1])[0]||who):who};
    const want=(types.length?types:['T4']).flatMap(ty=>(years.length?years:[String(new Date().getFullYear()-1)]).flatMap(y=>(owner(ty)?[owner(ty)]:ty==='T4'?PK():[null]).map(p=>({ty,y,p}))));
    const missing=want.filter(({ty,y,p})=>!S.slips.some(s=>s.type===ty&&String(s.year)===y&&(!p||s.person===p)));
    const unverifiable=/invoice|expense|receipt(?!s? \(rrsp)/i.test(title)&&!/rrsp receipt/i.test(title);
    const found=want.length-missing.length;
    if(!missing.length&&!unverifiable)return {done:true,note:`All ${want.length} slips are uploaded`};
    return {done:false,note:`${found} of ${want.length} slips found${missing.length?`; still need ${missing.slice(0,6).map(m=>`${m.ty} ${m.y}${m.p?' ('+m.p+')':''}`).join(', ')}${missing.length>6?` and ${missing.length-6} more`:''}`:''}${unverifiable?'. Invoices and expenses can\'t be checked automatically: tick it yourself when done':''}`}}
  // investment / ESOP statements
  if(/statement/i.test(title)&&/equateplus|esop|computershare|investment|brokerage|wealthsimple|questrade|tfsa|rrsp|fhsa/i.test(title)){
    const f=(S.files||[]).filter(x=>x.kind==='Investment statements').sort((a,b)=>(b.at||0)-(a.at||0))[0];
    return f&&Date.now()-(f.at||0)<120*864e5?{done:true,note:`Uploaded ${new Date(f.at).toLocaleDateString('en-CA',{month:'short',day:'numeric'})}`}:{done:false,note:'No investment statement uploaded in the last 4 months'}}
  // a statement for a named card or account
  if(/statement/i.test(title)){const names=[...S.debts.map(d=>d.name),...S.accounts.map(a=>a.name)].filter(n=>n&&title.toLowerCase().includes(String(n).toLowerCase()));
    if(names.length){const old=names.filter(n=>{const d=acctLatest(n);return !d||Date.now()-Date.parse(d)>45*864e5});
      return old.length?{done:false,note:`No recent statement yet for ${old.join(', ')}`}:{done:true,note:'Recent statement uploaded'}}}
  return null}
function renderDocChecklist(){const el=$('#docChk');if(!el)return;if(CORP){renderCorpDocChecklist();return}
  const ok=(b,t)=>`<div style="display:flex;gap:8px;padding:6px 0;border-top:1px solid var(--line)"><span>${b?'✅':'⬜'}</span><div style="flex:1"><div>${t[0]}</div><div class="small muted">${t[1]}</div></div></div>`;
  const fd=d=>d?new Date(d).toLocaleDateString('en-CA',{month:'short',day:'numeric',year:'numeric'}):'';
  // statements
  const own=o=>ownerOr(o);
  const accts=[...S.debts.filter(d=>d.kind==='card'&&(+d.balance||0)>0).map(d=>({n:d.name,o:own(d.owner)})),...S.accounts.filter(a=>(a.type||'')==='chequing').map(a=>({n:a.name,o:own(a.owner)}))];
  const stRows=accts.map(({n,o})=>{const d=acctLatest(n),fresh=d&&Date.now()-Date.parse(d)<=45*864e5;return [fresh,[esc(n),d?`latest ${esc(fd(d))}${fresh?'':' · upload a newer one'}`:'not uploaded yet'],o]});
  // tax slips: years and types the checklist tasks ask for (default: last 3 years of T4s)
  let years=new Set(),types=new Set(['T4']);for(const t of S.tasks||[])if(/slip|t4|t2202/i.test(t.title||'')){YRS(t.title).forEach(y=>years.add(y));for(const m of String(t.title).matchAll(/\bT(4A?|5|2202)(?:s|'s)?\b/gi))types.add('T'+m[1].toUpperCase())}
  if(!years.size)for(let y=new Date().getFullYear()-3;y<new Date().getFullYear();y++)years.add(String(y));
  const slipRows=[];for(const y of [...years].sort())for(const ty of types)for(const who of ty==='T2202'?PK().filter(w=>S.slips.some(x=>x.type==='T2202'&&x.person===w)):PK()){const s0=S.slips.find(x=>x.type===ty&&String(x.year)===y&&x.person===who);slipRows.push([!!s0,[`${ty} ${y}`,s0?esc(s0.issuer||'uploaded'):'missing'],who])}
  const other=S.slips.filter(x=>!types.has(x.type)).map(x=>`${pname(x.person)} ${x.type} ${x.year}`);
  // investments
  const inv=(S.files||[]).filter(x=>x.kind==='Investment statements').sort((a,b)=>(b.at||0)-(a.at||0))[0],invFresh=inv&&Date.now()-(inv.at||0)<120*864e5;
  const esopRows=(S.esop||[]).map(e=>[!!(+e.sharesTotal),[`${esc(e.employer||'ESOP')} share plan`,+e.sharesTotal?`${(+e.sharesTotal).toFixed(4)} shares on file`:'no statement imported'],own(e.person)]);
  const docTasks=(S.tasks||[]).map(t=>({t,c:t.done?null:taskCheck(t)})).filter(x=>x.t.done?x.t.autoDone||/statement|slip|t4|t2202|upload|receipt/i.test(x.t.title):x.c);
  const all=[...stRows,...slipRows,...esopRows,[invFresh,0]],done=all.filter(r=>r[0]).length;
  $('#sumDocChk').textContent=`${done} of ${all.length} done`;
  const sec=(t,R)=>R.length?`<h5 class="dc-h">${t}</h5>${R.map(r=>ok(r[0],r[1])).join('')}`:'';
  const upl=p=>(S.stmtlog||[]).filter(l=>(samePerson(l.by,p)||samePerson(l.who,p))&&Date.now()-(l.at||0)<=60*864e5).sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,8);
  const uplHTML=p=>{const L=upl(p);return L.length?`<h5 class="dc-h">Uploaded in the last 60 days</h5>${L.map(l=>`<div class="small" style="padding:4px 0;border-top:1px solid var(--line)">📄 ${esc(l.account||'Statement')}<div class="muted">${l.from?esc(fd(l.from))+' – ':''}${esc(fd(l.to))} · ${l.count||0} transactions${l.by&&!samePerson(l.by,p)?` · added by ${esc(pname(l.by))}`:''}</div></div>`).join('')}`:''};
  const col=p=>{const R=[...stRows,...slipRows,...esopRows].filter(r=>r[2]===p),d=R.filter(r=>r[0]).length;return `<div class="dc-col"><div class="row" style="margin-bottom:2px"><h4 style="margin:0">${esc(pname(p))}</h4><span class="pill ${d===R.length&&R.length?'p-g':''}" style="font-size:12px">${d} of ${R.length}</span></div>
     ${sec('Statements (last 45 days)',stRows.filter(r=>r[2]===p))}${sec('Tax slips',slipRows.filter(r=>r[2]===p))}${sec('Share plan',esopRows.filter(r=>r[2]===p))}${uplHTML(p)}${R.length||upl(p).length?'':'<p class="small muted">Nothing on the list yet.</p>'}</div>`};
  const joint=stRows.filter(r=>r[2]==='Joint');
  el.innerHTML=`<div class="dc-cols${SOLO()?' one':''}">${PK().map(col).join('')}</div>
   <h4 style="margin:14px 0 4px">Shared</h4>${joint.map(r=>ok(r[0],r[1])).join('')}${ok(invFresh,['Investment / ESOP statement (last 4 months)',inv?`uploaded ${esc(fd(inv.at))}`:'not uploaded yet'])}${other.length?`<p class="small muted" style="margin:4px 0 0">Also on file: ${esc(other.join(', '))}</p>`:''}
   ${docTasks.length?`<h4 style="margin:14px 0 4px">Checklist tasks about documents</h4>${docTasks.map(({t,c})=>ok(t.done,[esc(t.title),t.done?esc(t.autoNote?'ticked by the app: '+t.autoNote:'ticked by '+(t.doneBy?pname(t.doneBy):'you')):esc(c?.note||'')])).join('')}`:''}
   <p class="small muted" style="margin:10px 0 0">Ticks come from what's uploaded. Missing something? Upload it above, or under Taxes (slips) and Invest (investment statements).</p>`}
let autoT=null;
function autoTickTasks(){clearTimeout(autoT);autoT=setTimeout(async()=>{if(!S.loaded||!S.canWrite||!db)return;const ticked=[];
  for(const t of S.tasks||[]){if(t.done||t.autoSkip)continue;const c=taskCheck(t);if(!c?.done)continue;
    try{await write('tasks/'+t.id,{done:true,doneBy:'the app (from your uploads)',doneAt:Date.now(),autoDone:true,autoNote:c.note},true);ticked.push({t,c})}catch(e){}}
  if(ticked.length){confetti();notify(`✅ Ticked off ${ticked.length} task${ticked.length===1?'':'s'} from your uploads`,'The app checked your uploaded documents and these tasks are now complete. Untick any that aren\'t really done; it won\'t tick them again.',ticked.map(x=>({label:x.t.title,from:'to do',to:x.c.note,fmt:'text'})),'tasks')}},1200)}

/* ---------- Checklist tasks: tick with the box, tap the text to edit; who, due date, phase, notes, order ---------- */
const taskDays=t=>t.due?Math.round((Date.parse(t.due)-Date.parse(todayStr()))/864e5):null;
function taskDueTag(t){const d=taskDays(t);if(!t.done&&d==null&&t.aim>=todayStr()&&!t.noDate&&!taskDeadline(t))return ` <span class="pill" style="font-size:12px;border:1px dashed currentColor;background:none">aim for ${esc(dShort(t.aim))}</span>`;if(d==null||t.done)return t.due&&t.done?` <span class="muted small">· due ${esc(t.due)}</span>`:'';
  const [cls,txt]=d<0?['p-r',`overdue ${-d} day${d===-1?'':'s'}`]:d===0?['p-r','due today']:d<=3?['p-y',`due in ${d} day${d===1?'':'s'}`]:['',`due ${new Date(t.due+'T12:00').toLocaleDateString('en-CA',{month:'short',day:'numeric'})}`];
  return ` <span class="pill ${cls}" style="font-size:12px">${txt}</span>`}
const taskUrgent=t=>!t.done&&taskDays(t)!=null&&taskDays(t)<=3;
const taskSort=(a,b)=>(a.done-b.done)||(taskUrgent(b)-taskUrgent(a))||(taskUrgent(a)&&taskUrgent(b)?(a.due<b.due?-1:1):0)||(a.phase-b.phase)||((a.order||0)-(b.order||0));
function taskRow(t){const c=t.done?null:taskCheck(t);
  return `<div class="task ${t.done?'done':''}"><label class="tchk"><input type="checkbox" data-task="${esc(t.id)}" ${t.done?'checked':''} aria-label="Done: ${esc(t.title)}"></label><span class="ttext" data-tedit="${esc(t.id)}" role="button" tabindex="0"><span class="tt">${esc(t.title)}</span>${t.who&&t.who!=='Both'?` <span class="pill" style="font-size:12px">${esc(pname(t.who))}</span>`:''}${taskDueTag(t)}${t.done&&t.doneBy?` <span class="muted small">· ${esc(pname(t.doneBy))}</span>`:''}${t.note?`<br><span class="muted small">📝 ${esc(String(t.note).slice(0,120))}</span>`:''}${t.done&&t.autoNote?`<br><span class="muted small">📎 ${esc(t.autoNote)}</span>`:''}${c&&!c.done?`<br><span class="muted small">📎 ${esc(c.note)}</span>`:''}</span>${t.done?'':''}<span class="tbtns"><button type="button" class="tmv" data-tmv="up" data-tid="${esc(t.id)}" aria-label="Move up">↑</button><button type="button" class="tmv" data-tmv="down" data-tid="${esc(t.id)}" aria-label="Move down">↓</button><button type="button" class="tpen lbtn" data-tedit="${esc(t.id)}" aria-label="Edit ${esc(t.title)}">Edit</button></span>${X('tasks/'+t.id,'task')}</div>`}
let taskEditing=null;
function openTask(t){taskEditing=t;const f=$('#taskForm');$('#tfHead').textContent='Edit task';f.tfTitle.value=t.title||'';f.tfWho.value=t.who||'Both';f.tfDue.value=t.due||'';
  f.tfPhase.innerHTML=phases().map(p=>`<option value="${p.n}">${p.n}. ${esc(p.t)}</option>`).join('')+'<option value="9">Other</option>';f.tfPhase.value=String(t.phase||9);if(!f.tfPhase.value)f.tfPhase.value='9';
  f.tfNote.value=t.note||'';f.tfManual.checked=!!t.autoSkip;$('#tfAutoRow').hidden=!(taskCheck(t)||t.autoDone||t.autoSkip);$('#taskDlg').showModal();setTimeout(()=>f.tfTitle.focus(),50)}
async function saveTask(){const t=taskEditing,f=$('#taskForm');if(!t)return;const title=f.tfTitle.value.trim();if(!title){toast('Give the task a name');return}
  const data={title:title.slice(0,160),who:f.tfWho.value,due:f.tfDue.value||'',...(f.tfDue.value?{noDate:false,aim:''}:{}),phase:+f.tfPhase.value||9,note:f.tfNote.value.trim().slice(0,500),autoSkip:f.tfManual.checked};
  if(data.due!==(t.due||''))data.remindedFor='';if(data.phase!==t.phase)data.order=Date.now();
  try{await write('tasks/'+t.id,data,true);$('#taskDlg').close();toast('Task saved');logEntry(`edited task "${title}"`)}catch(e){toast('Could not save')}}
async function moveTask(id,dir){const t=S.tasks.find(x=>x.id===id);if(!t)return;const grp=S.tasks.filter(x=>x.done===t.done&&(x.phase||9)===(t.phase||9)).sort((a,b)=>((a.order||0)-(b.order||0))||(a.title<b.title?-1:1));
  const i=grp.findIndex(x=>x.id===id),j=dir==='up'?i-1:i+1;if(j<0||j>=grp.length){toast(dir==='up'?'Already first in its phase':'Already last in its phase');return}
  [grp[i],grp[j]]=[grp[j],grp[i]];try{await Promise.all(grp.map((x,k)=>(x.order||0)===(k+1)*10?null:write('tasks/'+x.id,{order:(k+1)*10},true)))}catch(e){}}
let taskRemT=null;
function taskReminders(){clearTimeout(taskRemT);taskRemT=setTimeout(async()=>{if(!S.loaded||!S.canWrite||!db)return;
  for(const t of S.tasks||[]){const d=taskDays(t);if(t.done||d==null||d>0||t.remindedFor===t.due)continue;
    try{await write('tasks/'+t.id,{remindedFor:t.due},true);notify(d<0?`⏰ Overdue: ${t.title}`:`⏰ Due today: ${t.title}`,`${t.who&&t.who!=='Both'?pname(t.who)+"'s task. ":''}It was due ${t.due}. Tick it off under To do, or change the date.`,[],'tasks')}catch(e){}}},1500)}
document.addEventListener('click',e=>{const ed=e.target.closest('[data-tedit]');if(ed&&!e.target.closest('input')){e.preventDefault();const t=S.tasks.find(x=>x.id===ed.dataset.tedit);if(t)openTask(t);return}
  const mv=e.target.closest('[data-tmv]');if(mv){e.preventDefault();moveTask(mv.dataset.tid,mv.dataset.tmv);return}
  if(e.target.closest('#tfCancel')){$('#taskDlg').close();return}
  if(e.target.closest('#tfSave')){e.preventDefault();saveTask();return}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList?.contains('ttext')){e.preventDefault();e.target.click()}});
const KCOL={card:'#ff5d73',tax:'#ffb703',loan:'#00b8a9',loc:'#8b5cf6'};
/* What-if sliders. Both use forecast(), the same math as the plan cards, starting from your current plan, so the
   same amount always gives the same dates everywhere. The debt slider has a mark for each plan; the home slider
   starts at your plan's home fund amount and counts saving during debt payoff and payments that free up. */
const r50=v=>Math.round(v/50)*50;
function wiMarks(){if(CORP)return [];const cur=planExtra(),L=STRATS.map(sx=>({v:Math.round(strategyAmounts(sx).attack||0),n:sx.name})).filter(x=>x.v>0);
  if(!L.some(x=>Math.abs(x.v-cur)<=5))L.push({v:cur,n:'Current',cur:true});else L.forEach(x=>{if(Math.abs(x.v-cur)<=5)x.cur=true});return L.sort((a,b)=>a.v-b.v)}
let HSTOUCH=false,WITOUCH=false;addEventListener('hashchange',()=>{if(location.hash!=='#plan'){WITOUCH=false;HSTOUCH=false}});
function renderWhatIf(){
  const wi=$('#wiExtra'),hsI=$('#hsSave'),marks=wiMarks(),cur=currentAmounts(),method=curMethod();
  {const mx=Math.max(4000,Math.ceil(Math.max(cur.attack,...marks.map(m=>m.v),+wi.value||0)*1.5/500)*500);if(+wi.max!==mx)wi.max=mx;wi.step=10}
  const ex=+wi.value;$('#wiAmt').textContent=$m(ex)+'/mo extra';
  const f=forecast({...cur,attack:ex},method),f0=forecast({...cur,attack:0},method),hit=marks.find(m=>Math.abs(m.v-ex)<=5);
  if(f.attack===0){$('#wiRes').textContent='All clear!';$('#wiSub').textContent=''}
  else if(f.attack==null){const sim=simulate(ex);$('#wiRes').textContent=sim.months===null&&sim.short>0?'Never at this pace':'Not within 8 years';$('#wiSub').textContent=sim.months===null?neverMsg(sim):'Add more each month to bring the date in.'}
  else{const parts=[f.cards?`Cards ${addMonths(f.cards)}`:'',f.cra?`CRA ${addMonths(f.cra)}`:''].filter(Boolean);
    $('#wiRes').textContent=parts.length?parts.join(' · '):'Debt-free from '+ccr()+' by '+addMonths(f.attack);
    $('#wiSub').textContent=`${f.attack} months · about ${$m(f.interest)} in interest${f0.attack&&f0.attack>f.attack?` · ${f0.attack-f.attack} months sooner than minimums only`:f0.attack==null?' · minimums alone never clear them':''}`}
  $('#wiNote').textContent=hit?(hit.cur?'your current plan':`the ${hit.n} plan`):'';
  {const box=$('#wiMarks');if(box){box.innerHTML=marks.map((m,i)=>`<button type="button" class="wimk${i%2?' lo':''}${hit===m?' on':''}" data-wimk="${m.v}" style="left:calc(11px + ${Math.min(1,m.v/+wi.max)} * (100% - 22px))">${esc(m.n)}</button>`).join('');box.hidden=!marks.length}}
  {const b=$('#wiMatch');if(b){b.hidden=!hit;b.textContent=hit?(hit.cur?'Same dates as your current plan':`Same dates as the ${hit.n} plan`):''}}
  /* home fund: same forecast, with the debt slider's amount */
  if(!hsI)return;
  if(!HSTOUCH&&document.activeElement!==hsI)hsI.value=r50(cur.house);
  {const mx=Math.max(3000,Math.ceil(Math.max(cur.house,+hsI.value||0)*2/500)*500);if(+hsI.max!==mx)hsI.max=mx;hsI.min=0;hsI.step=50}
  const hs=+hsI.value;$('#hsAmt').textContent=$m(hs)+'/mo';$('#hsNote').textContent=Math.abs(hs-r50(cur.house))<1?'your plan':'';
  const g=S.goals.find(x=>x.id==='house'),have=homeParts().total,need=Math.max(0,(+g?.target||105000)-have);
  const fh=forecast({...cur,attack:ex,house:hs},method).home;
  $('#hsRes').textContent=need<=0?'Home fund is full':fh==null?`At ${$m(hs)}/mo: not within 8 years`:`Home fund ready ${addMonths(fh)}`;
  $('#hsSub').textContent=`${$m(need)} to go · ${$m(hs)}/mo now, plus what frees up once the ${owesCRA()?'cards and CRA':'cards'} are paid off${(()=>{let c={};try{c=retCfg()}catch(e){}return fh>36&&+c.raiseExtra>0?`. The expected raise from ${c.raiseYear} would speed this up (not included)`:''})()}.`;
  {const b=$('#hsMatch');if(b){const same=Math.abs(hs-r50(cur.house))<1&&Math.abs(ex-cur.attack)<=5;b.hidden=!same;b.textContent='Same date as your plan'}}
}
document.addEventListener('click',e=>{const m=e.target.closest?.('[data-wimk]');if(m){WITOUCH=true;$('#wiExtra').value=m.dataset.wimk;renderWhatIf()}});
/* ---------- debts & goals (categorised) ---------- */
const DCATS=[['card','Credit cards','#ff5d73'],['tax','Taxes owed (CRA)','#ffb703'],['loc','Lines of credit','#8b5cf6'],['student','Student loans','#00b8a9'],['vehicle','Vehicle','#3157ff'],['other','Other loans','#868e96']];
const dcat=d=>d.cat||(d.kind==='card'?'card':d.kind==='tax'?'tax':d.kind==='loc'?'loc':/student|osap|nslsc/i.test(d.name||'')?'student':/car|auto|vehicle|truck/i.test(d.name||'')?'vehicle':'other');
const dPtype=d=>d.ptype||({card:'minimum',tax:'none',loc:'interest-only'}[d.kind]||'amortizing');
const coNote=d=>String(d.note||'').match(/(\p{Lu}[\p{L}'-]+) pays \$([\d,]+)/u);
const dCoPay=d=>d.coPay!=null?+d.coPay:(coNote(d)?+coNote(d)[2].replace(/,/g,''):0);
const dCoPayer=d=>d.coPayer||(coNote(d)?.[1]||'');
const dVariable=d=>d.variable!=null?!!d.variable:d.kind==='loc';
function dMath(d){const bal=+d.balance||0,known=d.rate!=null&&d.rate!=='',r=estRate(d)/1200,int=bal*r,total=(+d.payment||0)+dCoPay(d),prin=Math.max(0,total-int);return {bal,known,int,total,prin}}
function monthsToClear(bal,rate,pay){const r=rate/1200;if(pay<=bal*r+0.01)return null;let m=0;while(bal>0.5&&m<600){bal=bal*(1+r)-pay;m++}return m<600?m:null}
const PTNAME={minimum:'Minimum payment',amortizing:'Required payment','interest-only':'Interest-only payment',none:'No set payment'};
const openGroups=new Set();
/* Accordions start closed; ones that get redrawn remember being opened (data-acck) until the page reloads. */
const openAcc=new Set();
document.addEventListener('toggle',e=>{const d=e.target;if(d?.dataset?.acck){d.open?openAcc.add(d.dataset.acck):openAcc.delete(d.dataset.acck)}},true);
/* record the user's tap straight away, so a redraw in the same moment can't fold it back */
document.addEventListener('click',e=>{const sm=e.target.closest?.('summary');const d=sm?.parentElement;if(d?.tagName==='DETAILS'&&d.dataset.acck){d.open?openAcc.delete(d.dataset.acck):openAcc.add(d.dataset.acck)}},true);const openHist=new Set();let SUGPAY={};
const CHEV='<svg class="chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>';
function debtRow(d,tgt){
  const M=dMath(d),st=+d.startBalance||M.bal,pct=st?Math.max(0,(st-M.bal)/st*100):0,pt=dPtype(d),co=dCoPay(d),col=(DCATS.find(c=>c[0]===dcat(d))||DCATS[5])[2];
  const pills=[tgt?'<span class="pill p-r">Pay this first</span>':'',M.bal<=0?'<span class="pill p-g">Paid off</span>':'',`<span class="pill">${esc(d.owner||'')}</span>`,pt==='interest-only'?'<span class="pill p-v">Interest only</span>':'',dVariable(d)?'<span class="pill p-t">Variable rate</span>':''].join('');
  let note='';
  if(pt==='interest-only'&&M.bal>0){const extra=1000,m=monthsToClear(M.bal,estRate(d),M.int+extra);note=`Covers ${M.known?'about '+esc($m(M.int))+' of interest':'the interest'}${co?` (you ${esc($m(d.payment))} + ${esc(dCoPayer(d)||'co-payer')} ${esc($m(co))})`:''}, so the balance barely moves${M.prin>1?` (≈${esc($m(M.prin))}/mo principal)`:''}. Every extra $1,000/mo of principal clears it in about ${m?Math.ceil(m/12)+' years':'many years'}.${d.convertDate?` Interest-only ends ${esc(d.convertDate)}: payments will rise.`:''}`}
  else if(pt==='none'&&M.bal>0)note='No set payment: pay in full or set up a CRA payment arrangement. Interest grows daily until it is paid.';
  else if(M.bal>0&&M.known){const m=monthsToClear(M.bal,estRate(d),M.total);note=m?`At ${esc($m(M.total))}/mo it's paid off around ${esc(addMonths(m))}.`:'This payment barely covers the interest.'}
  const rateTxt=M.known?esc(d.rate)+'%':'<span class="pill p-y">add</span>';
  return `<div class="drow ${tgt?'target':''}" style="--k:${col}">
   <div class="drow-h"><div><b>${esc(d.name)}</b> <span class="chips" style="display:inline-flex;gap:4px;vertical-align:middle">${pills}</span></div>${X('debts/'+d.id,'debt')}</div>
   <div class="drow-g"><label>Balance<input type="number" step="any" inputmode="decimal" data-debt="${esc(d.id)}" value="${esc(d.balance)}" aria-label="Balance for ${esc(d.name)}">${pendNote(d,'d')}</label>
    <div class="kv"><span>Interest rate</span><b>${rateTxt}</b></div>
    <div class="kv"><span>${esc(PTNAME[pt])}${d.estPayment?' (est.)':''}</span><b>${pt==='none'&&!(+d.payment)?'—':esc($m(d.payment))+'/mo'}</b></div>
    <div class="kv"><span>Interest cost</span><b>${M.bal>0?(M.known?'':'~')+esc($m(M.int))+'/mo':'—'}</b></div></div>
   <div class="meter"><i style="width:${Math.max(pct,M.bal<=0?100:1.5).toFixed(1)}%;background:${col}"></i></div>
   <div class="row small" style="align-items:flex-start;flex-wrap:nowrap"><span class="muted">${pct>0.5?esc(pct.toFixed(0))+'% paid off. ':''}${note}${d.note&&!coNote(d)?' '+esc(d.note):''}</span></div>
   ${SUGPAY[d.id]&&M.bal>0?`<div class="sugpay"><span>Suggested this month: <b>${esc($m(SUGPAY[d.id].amt))}</b> <span class="muted">· ${esc(SUGPAY[d.id].why)}</span></span><span class="chips"><button type="button" class="linkbtn" data-dpay="${esc(d.id)}">Log payment</button><button type="button" class="linkbtn" data-dhist="${esc(d.id)}">History (${S.payments.filter(p=>p.debtId===d.id).length})</button><button type="button" class="linkbtn" data-dedit="${esc(d.id)}">Details</button></span></div>`:`<div class="sugpay"><span></span><span class="chips"><button type="button" class="linkbtn" data-dhist="${esc(d.id)}">History (${S.payments.filter(p=>p.debtId===d.id).length})</button><button type="button" class="linkbtn" data-dedit="${esc(d.id)}">Details</button></span></div>`}
   ${openHist.has(d.id)?`<div class="hist">${payHistory(d)}</div>`:''}</div>`;
}
const ccrTitle=()=>Ccr();
function renderPlan(){
  {const pc=$('#stratCards')?.closest('details.acc');if(pc&&!CORP)pc.style.display=S.debts.some(d=>(+d.balance||0)>0)||(S.goals.some(g=>g.id==='house'&&+g.target>0)&&budgetNums().income>0)?'':'none'}
  SUGPAY=suggestedPayments();try{renderStrategies();stro.observe($('#stratChart'))}catch(e){console.error(e)}
  /* keep the what-if slider where you left it; only follow the plan until you move it (or after saving) */
  if(document.activeElement!==$('#wiExtra')&&!WITOUCH)$('#wiExtra').value=planExtra();
  renderWhatIf();
  const next=attackDebts().sort(byAvalanche)[0],tot=totalDebt();
  const ints=S.debts.reduce((a,d)=>a+dMath(d).int,0),pays=debtPayments(),sim=simulate(planExtra());
  $('#planTiles').innerHTML=[['t4','Total debt',$m(tot),`${S.debts.filter(d=>(+d.balance||0)>0).length} debts`],['t3','Your monthly payments',$m(pays),'required and minimums'],['t1','Interest cost',$m(ints)+'/mo','about '+$m(ints*12)+' a year'],[ 't2',CORP?'CRA & debt cleared':Ccr()+' gone',sim.months?addMonths(sim.months):sim.months===0?(CORP||S.debts.length?'Done!':'—'):sim.short>0?'Never at this pace':'30+ years',sim.months?`at ${$m(planExtra())}/mo extra`:sim.months===0?(CORP||S.debts.length?'nothing left to clear':'no debts added yet'):sim.short>0?`add ${$m(sim.short)}+/mo to start shrinking it`:'add some extra to bring it in']].map(t=>`<div class="tile ${t[0]}"><div class="k">${esc(t[1])}</div><div class="v">${esc(t[2])}</div><div class="k" style="font-weight:500">${esc(t[3])}</div></div>`).join('');
  {const ph=$('#planHead');if(ph){const Ccr=CORP?()=>'CRA and debts':ccrTitle;const act=S.debts.filter(d=>(+d.balance||0)>0),mk=(()=>{const d=new Date();d.setMonth(d.getMonth()-1);return d.toISOString().slice(0,10)})(),old=[...S.nwhist].filter(x=>x.id<=mk&&+x.debt>0).sort((a,b)=>a.id<b.id?1:-1)[0],ch=old?Math.round(+old.debt-tot):0,
      chT=ch>=1?`${$m(ch)} less owed than a month ago`:ch<=-1?`${$m(-ch)} more owed than a month ago`:'',cost=ints>0?`Interest costs about ${$m(ints)} a month`:'';
    const [k,v,s]=!S.debts.length?['Debts','None added','Add a debt to see when it will be gone.']:!act.length?['Debts','All paid off','']:sim.months?[Ccr()+' paid off by',addMonths(sim.months),[chT||(planExtra()>0?`with ${$m(planExtra())} extra a month`:''),cost].filter(Boolean).join(' · ')]:sim.months===0?['You owe',$m(tot),[chT,cost].filter(Boolean).join(' · ')]:[Ccr()+' paid off by',sim.short>0?'Never at this pace':'30+ years',sim.short>0?`Add ${$m(sim.short)} or more a month to start shrinking it.`:'Add some extra each month to bring it in.'];
    ph.innerHTML=`<div class="phead"><div class="k">${esc(k)}</div><div class="v">${esc(v)}</div>${s?`<div class="s">${esc(s)}</div>`:''}</div>`}}
  $('#debtSum').textContent=`${$m(tot)} · ${$m(pays)}/mo`;
  const grpHTML=(D,px)=>DCATS.map(([k,name,col])=>{const L=D.filter(d=>dcat(d)===k).sort((a,b)=>(a.order??99)-(b.order??99));if(!L.length)return'';
    const bal=L.reduce((a,d)=>a+(+d.balance||0),0),pay=L.reduce((a,d)=>a+((+d.balance||0)>0?(+d.payment||0):0),0),st=L.reduce((a,d)=>a+(+d.startBalance||+d.balance||0),0),pct=st?Math.max(0,(st-bal)/st*100):0;
    return `<details class="grp" data-grp="${px}${k}" ${openGroups.has(px+k)?'open':''}><summary><span class="gdot" style="background:${col}"></span><span><b>${esc(name)}</b> <span class="muted small">${L.length}</span><span class="gbar"><i style="width:${Math.max(pct,1).toFixed(1)}%;background:${col}"></i></span></span><span class="right"><b class="num">${esc($m(bal))}</b><br><span class="small muted">${esc($m(pay))}/mo</span></span>${CHEV}</summary><div class="grp-b">${L.map(d=>debtRow(d,next&&next.id===d.id)).join('')}</div></details>`}).join('');
  if(!(document.activeElement?.tagName==='INPUT'&&$('#debtCards').contains(document.activeElement))){
  if(CORP||!S.debts.length)$('#debtCards').innerHTML=grpHTML(S.debts,'')||'<p class="muted">No debts. Add one with the button above.</p>';
  else{const own=d=>ownerOr(d.owner),col=p=>{const D=S.debts.filter(d=>own(d)===p),b=D.reduce((a,d)=>a+(+d.balance||0),0);return `<div class="dc-col"><div class="row" style="margin-bottom:4px"><h4 style="margin:0">${esc(pname(p))}</h4><span class="small muted">${esc($m(b))}</span></div>${grpHTML(D,p+'-')||'<p class="small muted">Nothing in your name.</p>'}</div>`},J=S.debts.filter(d=>own(d)==='Joint');
    $('#debtCards').innerHTML=`<div class="dc-cols${SOLO()?' one':''}">${PK().map(col).join('')}</div>${J.length?`<h4 style="margin:12px 0 6px">Shared</h4>${grpHTML(J,'J-')}`:''}`}}
  {const M=S.goals.filter(g=>!isFhsaGoal(g));$('#goalSum').textContent=`${M.filter(g=>goalNow(g)>=(+g.target||1)).length} of ${M.length} reached`}
  $('#goals').innerHTML=goalsHTML();
  const PS=phShown(),pi=Math.max(0,PS.findIndex(p=>p.n>=phaseNow())),ph=PS[pi].n;$('#roadSum').textContent=`Step ${pi+1} of ${PS.length}: ${PS[pi].t}`;
  if(CORP)$('#roadmap').innerHTML=phases().map(p=>`<div class="step ${p.n<ph?'done':p.n===ph?'now':''}"><div class="yr">${esc(p.yr)}</div><div class="dot"></div><div><b>${esc(p.t)}</b><div class="small muted">${esc(p.d)}</div></div></div>`).join('');
  else{const part=(p,w)=>{const mine=S.debts.filter(d=>d.owner===w),cards=mine.filter(d=>dcat(d)==='card'&&(+d.balance||0)>0),cra=mine.filter(d=>d.kind==='tax'&&(+d.balance||0)>0),sum=L=>$m(L.reduce((a,d)=>a+(+d.balance||0),0));
      let c={};try{c=retCfg()}catch(e){}const myRet=w===A1?c.ret1:c.ret2,first=SOLO()||(w===A1?+c.ret1-+c.age1<=+c.ret2-+c.age2:+c.ret2-+c.age2<+c.ret1-+c.age1),other=PK().find(k=>k!==w);
      const owns=CORPIDS().some(id=>profMeta(id).owner===w);
      return ({1:`File your overdue personal returns${owns?' and your corporation’s T2s':''}.`,
        2:cards.length?`Your cards: ${cards.map(d=>d.name).join(', ')} (${sum(cards)}).`:'No cards in your name. Help with the joint ones.',
        3:cra.length?`Your CRA balance: ${sum(cra)}.`:'Nothing owing to CRA in your name.',
        4:`Max your FHSA (${$m(rv('fhsa.annual')??8000)} a year) and keep adding to the emergency fund.`,
        5:'Line up the mortgage broker; keep the household plan on track.',
        6:first?`You reach ${myRet}: retire and draw your RRSP while your tax rate is low.`:`Your income covers the household while ${pname(other)} draws on savings.`,
        7:first?`${pname(other)} retires: both free.`:`You reach ${myRet}: both free.`})[p.n]};
    const col=w=>`<div class="dc-col"><h4 style="margin:0 0 6px">${esc(pname(w))}</h4>${phShown().map(p=>`<div class="rstep ${p.n<ph?'done':p.n===ph?'now':''}"><div class="small muted">${p.n<ph?'✅ ':p.n===ph?'👉 ':''}${esc(p.yr)} · ${esc(p.t)}</div><div class="small">${esc(part(p,w))}</div></div>`).join('')}</div>`;
    $('#roadmap').innerHTML=SOLO()?`<div class="dc-cols one">${col(A1)}</div>`:`<p class="small muted" style="margin:0 0 8px">Same phases for both of you. Each column shows your part.</p><div class="dc-cols${SOLO()?' one':''}">${PK().map(col).join('')}</div>`}
  const tasks=[...S.tasks].sort(taskSort);
  if(CORP)$('#tasks').innerHTML=tasks.map(taskRow).join('');
  else{const tw=t=>{if(isPerson(t.who))return t.who;if(t.who==='Both')return 'Both';const m=namesIn(t.title);return m.length===1?m[0]:'Both'},col=w=>{const L=tasks.filter(t=>tw(t)===w);return `<div class="dc-col"><div class="row" style="margin-bottom:4px"><h4 style="margin:0">${esc(pname(w))}</h4><span class="small muted">${L.filter(t=>t.done).length} of ${L.length}</span></div>${L.map(taskRow).join('')||'<p class="small muted">Nothing assigned.</p>'}</div>`},B=tasks.filter(t=>tw(t)==='Both');
    $('#tasks').innerHTML=`<div class="dc-cols${SOLO()?' one':''}">${PK().map(col).join('')}</div>${B.length?`<h4 style="margin:12px 0 6px">${SOLO()?'Other':'Together'}</h4>${B.map(taskRow).join('')}`:''}`}
  $('#taskCount').textContent=`${S.tasks.filter(t=>t.done).length} of ${S.tasks.length} done`;
}
$('#debtCards').addEventListener('toggle',e=>{const g=e.target.closest?.('[data-grp]');if(g){g.open?openGroups.add(g.dataset.grp):openGroups.delete(g.dataset.grp)}},true);
/* add / edit debt */
let editingDebt=null;
function openDebtDialog(d){
  editingDebt=d||null;const f=$('#debtForm');$('#dfTitle').textContent=d?'Edit '+d.name:'Add a debt';
  const v=(k,def='')=>d?(d[k]??def):def;
  f.dfName.value=v('name');f.dfOwner.value=v('owner','Joint');f.dfCat.value=d?dcat(d):'card';f.dfBal.value=v('balance');f.dfRate.value=v('rate','');
  f.dfType.value=d?dPtype(d):'minimum';f.dfPay.value=v('payment','');f.dfCoPay.value=d?dCoPay(d)||'':'';f.dfCoPayer.value=d?dCoPayer(d):'';f.dfLimit.value=v('limit','');
  f.dfVar.checked=d?dVariable(d):false;f.dfConv.value=v('convertDate','');f.dfNote.value=v('note','');
  $('#debtDlg').showModal();
}
$('#debtAddBtn').addEventListener('click',()=>openDebtDialog(null));
$('#debtCards').addEventListener('click',e=>{const b=e.target.closest('[data-dedit]');if(b)openDebtDialog(S.debts.find(d=>d.id===b.dataset.dedit));const p=e.target.closest('[data-dpay]');if(p)openPay(S.debts.find(d=>d.id===p.dataset.dpay));const h=e.target.closest('[data-dhist]');if(h){const id=h.dataset.dhist;openHist.has(id)?openHist.delete(id):openHist.add(id);renderPlan()}});
$('#dfCancel').addEventListener('click',()=>$('#debtDlg').close());
$('#dfCat').addEventListener('change',e=>{const t={card:'minimum',tax:'none',loc:'interest-only',student:'amortizing',vehicle:'amortizing',other:'amortizing'}[e.target.value];if(t&&!editingDebt)$('#dfType').value=t;if(e.target.value==='loc')$('#dfVar').checked=true});
$('#debtForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,cat=f.dfCat.value,num=x=>x===''?null:+x;
  const kind={card:'card',tax:'tax',loc:'loc'}[cat]||'loan',group={card:'attack',tax:'attack',loc:'later',student:'later'}[cat]||'steady';
  const data={name:f.dfName.value.trim()||'Debt',owner:f.dfOwner.value,cat,kind,group,balance:+f.dfBal.value||0,rate:num(f.dfRate.value),ptype:f.dfType.value,payment:+f.dfPay.value||0,estPayment:false,coPay:+f.dfCoPay.value||0,coPayer:f.dfCoPayer.value.trim(),limit:num(f.dfLimit.value),variable:f.dfVar.checked,convertDate:f.dfConv.value,note:f.dfNote.value.trim()};
  try{if(editingDebt){await write('debts/'+editingDebt.id,data,true);toast('Saved')}
    else{const id=uid();await write('debts/'+id,{...data,startBalance:data.balance,order:50});if(S.settings)await write('app/settings',{startDebt:(+S.settings.startDebt||0)+data.balance},true);openGroups.add(cat);toast('Debt added');logEntry('added '+data.name)}
    $('#debtDlg').close()}catch(err){}});

$('#wiExtra').addEventListener('input',()=>{WITOUCH=true;renderWhatIf()});$('#hsSave').addEventListener('input',()=>{HSTOUCH=true;renderWhatIf()});
$('#hsUse')?.addEventListener('click',async()=>{const st=S.settings;if(!st)return;const v=+$('#hsSave').value;const plan=(st.plan||[]).some(p=>p.id==='house')?(st.plan||[]).map(p=>p.id==='house'?{...p,amount:v}:p):[...(st.plan||[]),{id:'house',name:'Home fund',amount:v}];try{const w=await saveBudgetChange({plan});if(!w)return;HSTOUCH=false;toast(w==='next'?'Scheduled: '+$m(v)+'/mo to the home fund from '+monthStartLabel(nextMonthKey()):'Plan updated: '+$m(v)+'/mo to the home fund');logEntry('set the home fund to '+$m(v)+'/month')}catch(e){}});
$('#wiSave').addEventListener('click',async()=>{const st=S.settings;if(!st)return;const v=+$('#wiExtra').value;const plan=(st.plan||[]).map(p=>p.id==='attack'?{...p,amount:v}:p);try{const w=await saveBudgetChange({plan});if(!w)return;WITOUCH=false;toast(w==='next'?'Scheduled: '+$m(v)+'/mo extra from '+monthStartLabel(nextMonthKey()):'Plan updated: '+$m(v)+'/mo extra');logEntry('set the debt attack to '+$m(v)+'/month')}catch(e){}});
let spMonth=null;
function monthsAvail(){const ks=new Set(Object.keys(S.months).filter(k=>(S.months[k].items||[]).length));ks.add(todayStr().slice(0,7));return [...ks].sort().reverse()}
function renderSpending(){try{renderSubs()}catch(e){console.warn(e)}try{renderAutoCard()}catch(e){console.warn(e)}{const x=$('#xferCard');if(x){const h=xferReviewHTML();x.hidden=!h;x.innerHTML=h}}
  const ms=monthsAvail();if(!spMonth||!ms.includes(spMonth))spMonth=ms[0];
  $('#monthSel').innerHTML=ms.map(k=>`<option value="${k}" ${k===spMonth?'selected':''}>${mLabel(k)}</option>`).join('');
  const tx=monthTx(spMonth);
  const flex=spendTx(spMonth).reduce((a,t)=>a+(+t.amt||0),0);
  const fixed=tx.filter(t=>!spendable(t)&&!EXCL.has(t.cat)&&!needsReview(t)).reduce((a,t)=>a+(+t.amt||0),0);
  const fees=tx.filter(t=>t.cat==='Fees & interest').reduce((a,t)=>a+(+t.amt||0),0);
  const b=budgetNums();
  $('#spTitle').textContent='Spending · '+mLabel(spMonth);
  {const cur=spMonth===curMonth(),bm=budgetFor(spMonth),bud=cur?b.flexBudget:bm?flexOf(bm):0;$('#spStats').innerHTML=`<div class="card sp-sum"><div><b class="num">${esc($m(flex))}</b> <span>${bud>0?`spent of ${esc($m(bud))}${cur?'':' that month'}`:cur?'spent this month':'spent · no budget saved for that month'}</span></div>${bud>0?`<div class="meter"><i style="width:${Math.min(100,flex/bud*100).toFixed(0)}%;background:${flex>bud?'#ff5d73':'#3fbf5f'}"></i></div>`:''}<p class="small muted">${tx.length?`Bills and debt payments ${esc($m(fixed))} · Fees and interest ${fees>0?esc($m(fees)):'none found'}`:'Nothing added yet'}${cur&&b.est?` · plus ${esc($m(b.est))} estimated`:''}</p></div>`}
  const byCat={};tx.filter(t=>!spendable(t)).concat(spendTx(spMonth)).forEach(t=>{if(EXCL.has(t.cat)||needsReview(t))return;byCat[t.cat]=(byCat[t.cat]||0)+(+t.amt||0)});
  const cats=Object.entries(byCat).filter(e=>e[1]>0).sort((a,b)=>b[1]-a[1]),tot=cats.reduce((a,c)=>a+c[1],0);
  let acc=0;const r=70,C=2*Math.PI*r;
  $('#donut').innerHTML=`<circle cx="100" cy="100" r="${r}" fill="none" stroke="var(--soft)" stroke-width="30"/>`+cats.map(([c,v])=>{const len=v/tot*C,s=`<circle cx="100" cy="100" r="${r}" fill="none" stroke="${CCOL[c]||'#3157ff'}" stroke-width="30" stroke-dasharray="${Math.max(0,len-1.5).toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-acc).toFixed(1)}" transform="rotate(-90 100 100)"/>`;acc+=len;return s}).join('')+`<text x="100" y="98" text-anchor="middle" font-family="Space Grotesk" font-weight="700" font-size="24" fill="currentColor">${esc($m(tot))}</text><text x="100" y="120" text-anchor="middle" font-size="12" fill="currentColor" opacity=".6">spent</text>`;
  {const LB=(spMonth===curMonth()?S.settings:budgetFor(spMonth))?.catBudgets||{},rows=cats.concat(Object.entries(LB).filter(([c,L])=>+L>0&&FLEX.has(c)&&!NODBL.has(c)&&!(byCat[c]>0)).map(([c])=>[c,0]));
  $('#cats').innerHTML=rows.map(([c,v])=>{const L=+LB[c]||0,p=L?v/L:0;return `<button type="button" class="catgo" data-catopen="${esc(c)}"><span class="sw" style="background:${CCOL[c]||'#3157ff'}"></span><b>${esc(catName(c))}</b><span class="num">${esc($m(v))}${L?` of ${esc($m(L))}`:''}</span><span class="go-c" aria-hidden="true">›</span>${L?`<span class="cg-bar"><i style="width:${Math.min(100,p*100).toFixed(1)}%;background:${p>1?'#ff5d73':p>.8?'#ffb703':'#3fbf5f'}"></i></span>${p>1?`<small>${esc($m(v-L))} over</small>`:''}`:''}</button>`}).join('')||'<p class="muted">No transactions yet. Add a statement or log a spend.</p>'}
  const byM={};tx.forEach(t=>{if(!spendable(t))return;const k=merchantKey(t.desc);byM[k]=byM[k]||{key:k,n:0,v:0,c:t.cat,list:[],accts:new Set()};byM[k].n++;byM[k].v+=+t.amt||0;byM[k].list.push(t);if(t.acct)byM[k].accts.add(t.acct)});
  Object.values(byM).forEach(m=>m.name=merchantName(m.list));
  const mm=Object.values(byM).sort((a,b)=>b.v-a.v).slice(0,12),mx=mm[0]?.v||1;
  {const dc=$('#dupCard');if(dc){const h=dupHTML();dc.hidden=!h;dc.innerHTML=h}}
  $('#merch').innerHTML=!mm.length?'<div class="small muted" style="border:1px dashed var(--line,#ccc);border-radius:12px;padding:14px;text-align:center">Shows up when you upload a statement, or type where you shopped when you log a spend.</div>':mm.map(m=>`<details class="mrow" data-acck="m-${esc(m.key)}" ${openAcc.has('m-'+m.key)?'open':''}><summary style="display:block;cursor:pointer;list-style:none"><div class="row"><span>${esc(String(m.name).slice(0,34))} <span class="muted small">×${m.n}${m.accts.size?' · '+esc([...m.accts].join(', ')):''}</span></span><span class="num">${esc($c(m.v))}</span></div><div class="meter" style="height:8px;margin-top:4px"><i style="width:${(m.v/mx*100).toFixed(1)}%;background:${CCOL[m.c]||'#3157ff'}"></i></div><div class="small muted" style="margin-top:2px">Tap to see each charge</div></summary><div style="margin:6px 0 12px;padding-left:8px;border-left:3px solid var(--line)">${[...m.list].sort((a,b)=>a.date<b.date?1:-1).map(t=>txLine(t,spMonth)).join('')}</div></details>`).join('')||'<p class="muted">Nothing yet.</p>';
  {const st=$('#sumTx');if(st)st.textContent=tx.length+' in '+mLabel(spMonth)}
  const q=($('#txSearch').value||'').trim().toLowerCase(),qc=q&&CATS.find(c=>catName(c).toLowerCase()===q);/* a category's exact name shows just that category */
  const list=[...tx].filter(t=>!q||(qc?t.cat===qc:String(t.desc).toLowerCase().includes(q)||catName(t.cat).toLowerCase().includes(q)||String(t.cat).toLowerCase().includes(q))).sort((a,b)=>a.date<b.date?1:-1).slice(0,300);
  $('#txTable').innerHTML=`<thead><tr><th>Date</th><th>Description</th><th>Account</th><th>Category</th><th class="n">Amount</th><th></th></tr></thead><tbody>${list.map(t=>`<tr><td class="num">${esc(t.date.slice(5))}</td><td>${esc(t.desc)}${t.manual?' <span class="pill p-t">quick entry</span>':''}</td><td class="small">${esc(t.acct||'')} ${t.who?'· '+esc(pname(t.who)):''}</td><td><select data-tx="${esc(t.id)}" data-m="${esc(spMonth)}" style="border-left:5px solid ${CCOL[t.cat]||'#3157ff'}">${catOpts(CATS,t.cat)}</select></td><td class="n num">${esc($c(t.amt))}</td><td style="white-space:nowrap"><button type="button" class="lbtn" data-txedit="${esc(spMonth)}|${esc(t.id)}" aria-label="Edit transaction">Edit</button><button type="button" class="x" data-txdel="${esc(t.id)}" data-m="${esc(spMonth)}" aria-label="Delete transaction" title="Delete">${TRASH}</button></td></tr>`).join('')}</tbody>`;
}
function renderBudget(){
  const st=S.settings||{};
  if(S.settings&&!(S.settings.plan||[]).some(p=>p.id==='invest'))S.settings.plan=[...(S.settings.plan||[]),{id:'invest',name:'Investing (TFSA / RRSP / FHSA)',amount:0}];
  sugInfo();renderPending();
  if(document.activeElement?.closest?.('#v-budget')&&!arguments[0]) {renderMath();return}
  if(budgetDirty&&!arguments[0]){renderMath();return}
  if(!budgetDirty||!$$('#catList [data-cb]').length)renderCats();
  {const el=$('#incPeople');if(el){const keys=CORP?[corpRevKey()]:PK();el.innerHTML=keys.map(k=>`<label>${CORP?'Monthly revenue (after HST is set aside)':`${esc(pname(k))} (after tax)`}<input type="number" step="any" data-inc="${esc(k)}" inputmode="decimal" value="${esc(st.income?.[k]??'')}"></label>`).join('')}}
  $('#fixedList').innerHTML=(st.fixed||[]).map(f=>`<div class="form fxrow" style="grid-template-columns:minmax(0,1fr) 130px 44px" data-fx="${esc(f.id)}"><input value="${esc(f.name)}" data-k="name" aria-label="Bill name"><input type="number" step="any" inputmode="decimal" value="${esc(f.amount||'')}" placeholder="0" data-k="amount" aria-label="Amount"><button type="button" class="ghost" data-rm="${esc(f.id)}" aria-label="Remove">×</button>${(()=>{const pd=st.pending;return pd?.from&&Array.isArray(pd.fixed)&&!pd.fixed.some(x=>x.id===f.id||x.name===f.name)?`<div class="fxleave"><span class="pill p-r">Leaving ${esc(monthStartLabel(pd.from))}</span> <button type="button" class="lbtn" data-fxnow="${esc(f.id)}">Remove now instead</button></div>`:''})()}${!f.acct&&!FXOPEN.has(f.id)?`<div class="fxauto"><button type="button" class="lbtn" data-fxopen="${esc(f.id)}">Auto-charged every month?</button></div>`:`<div class="fxauto"><label>Charged to<select data-k="acct" aria-label="Auto-charged to"><option value="" ${f.acct?'':'selected'}>Not auto-charged</option>${payOpts(f.acct||'__none').replace(/<option value="(cash|other)"[^>]*>[^<]*<\/option>/g,'')}</select></label>${f.acct?`<label>Day<input type="number" inputmode="numeric" min="1" max="31" value="${esc(f.day||'')}" placeholder="1–31" data-k="day" aria-label="Day of month"></label><label class="fxvary"><input type="checkbox" data-k="vary" ${f.vary?'checked':''}> Amount varies</label>`:''}</div>`}</div>`).join('');
  const clash=esopBudgetClash();
  $('#planList').innerHTML=(st.plan||[]).map(p=>`<label>${esc(p.name)}<input type="number" step="any" inputmode="decimal" data-plan="${esc(p.id)}" value="${esc(p.amount||0)}"></label>${p.id==='invest'&&clash?`<div class="small" style="margin:-4px 0 8px;padding:8px 10px;border-radius:10px;background:var(--soft)">⚠️ ${esc($m(clash.inv))} matches ${esc(clash.person)}'s ${esc(clash.employer)} payroll contribution (${esc($m(clash.emp))}/mo). That money already comes off the paycheque before take-home, so listing it here takes it out twice. Share-plan contributions are tracked automatically in Wealth → Investments. <button type="button" class="ghost small" id="invClash" style="min-height:30px;margin-top:4px">Set Investing to $0</button></div>`:''}`).join('');
  renderMath();
}
function renderMath(){
  const b=budgetNums();
  const D=S.debts.filter(d=>(+d.balance||0)>0&&(+d.payment||0)>0).sort((x,y)=>(+y.payment||0)-(+x.payment||0)),pct=b.income?Math.round(b.debt/b.income*100):0,nL=Object.values(S.settings?.catBudgets||{}).filter(v=>(+v||0)>0).length;
  const R=[['Take-home pay',b.income],['− Fixed bills',-b.fixed],['− Required & minimum debt payments',-b.debt,'debt'],['= Left after bills and debt payments',b.afterReq,'pre'],
    ...(b.useLimits?[['− Category limits ('+nL+' categor'+(nL===1?'y':'ies')+')',-b.limits],['= Available for goal transfers',b.availGoals,'goal'],['Goal transfers planned (incl. extra debt payments)',b.plan,'plan'],['= Monthly spending budget (your limits)',b.flexBudget,'main']]
      :[['− Goal transfers (incl. extra debt payments)',-b.plan],['= Monthly spending budget',b.flexBudget,'main']]),
    ['− Spent so far this month',-b.before],['÷ Days left (incl. today)',b.daysLeft,'n'],['= Today',b.dailyStart,'main']];
  $('#mathTable').innerHTML=R.map(r=>`<tr${r[2]==='pre'||r[2]==='goal'?' style="background:var(--soft)"':''}><td>${r[2]==='debt'?`<details class="mdebt"><summary>${esc(r[0])} <span class="muted small">(${D.length} debt${D.length===1?'':'s'}, ${pct}% of take-home)</span></summary>${D.map(d=>`<div class="small" style="display:flex;justify-content:space-between;gap:8px;padding:2px 0 2px 10px"><span>${esc(d.name)}${!CORP&&d.owner?' · '+esc(d.owner):''}</span><b class="num">${esc($m(d.payment))}</b></div>`).join('')}</details>`:r[2]==='plan'?`<span class="muted">${esc(r[0])}</span>`:esc(r[0])}</td><td class="n num" style="${r[2]==='main'?'color:var(--blue)':r[2]==='pre'||r[2]==='goal'?'font-weight:800':r[2]==='plan'?'color:var(--muted)':''};vertical-align:top">${r[2]==='n'?r[1]:esc((r[1]<0?'−':'')+$m(Math.abs(r[1])))}</td></tr>`).join('');
  const pa=$('#planAvail');if(pa)pa.innerHTML=b.useLimits?`Available for goal transfers: <b>${esc((b.availGoals<0?'−':'')+$m(Math.abs(b.availGoals)))}/mo</b> (take-home − bills − minimum payments − category limits). Planned: <b>${esc($m(b.plan))}</b>${b.goalGap<-1?` · <span style="color:#e23c55">${esc($m(-b.goalGap))} over</span>`:b.goalGap>1?` · ${esc($m(b.goalGap))} not assigned`:''}.`:`After bills and minimum payments you have <b>${esc($m(b.afterReq))}/mo</b>. Goal transfers come out of that, and the rest is your spending budget. Set category limits below to plan it the other way round.`;
  const mn=$('#mathNote');if(!mn)return;
  const gapTxt=!b.useLimits?'':b.goalGap<-1?`⚠️ Goal transfers (${esc($m(b.plan))}) are <b>${esc($m(-b.goalGap))} more</b> than what's available. Lower some category limits or goal transfers so they fit. `:b.goalGap>1?`${esc($m(b.goalGap))} a month isn't assigned to any goal yet: add it to a goal transfer or keep it as a buffer. `:'Goal transfers use exactly what\'s available. ';
  mn.innerHTML=(b.useLimits?gapTxt:'Tip: set category limits (below) and this page will show exactly how much is left for goal transfers. ')+(b.debt>0?`The minimum debt payments take <b>${esc($m(b.debt))}/mo, ${pct}% of take-home</b>. Without them you'd have ${b.useLimits?`<b>${esc($m(b.availGoals+b.debt))}/mo</b> for goal transfers instead of ${esc($m(b.availGoals))}`:`<b>${esc($m(b.flexBudget+b.debt))}/mo</b> to spend (about ${esc($m((b.flexBudget+b.debt-b.before)/b.daysLeft))}/day) instead of ${esc($m(b.flexBudget))}`}. Each debt you clear frees its payment.`:'')
}
let WMORE=false;
function renderCoach(){if(!$('#coachBtns'))return;
  /* only questions that fit this household */
  let nb=0;for(const b of $$('#coachBtns [data-p]')){const k=b.dataset.p,no=!CORP&&((/debt|strategy/.test(k)&&!(totalDebt()>0))||(k==='house'&&!S.goals.some(g=>g.id==='house')));b.hidden=no||(!WMORE&&++nb>3)}
  {let m=$('#wMore');if(!m){m=document.createElement('button');m.type='button';m.id='wMore';m.className='linkbtn';m.addEventListener('click',()=>{WMORE=!WMORE;renderCoach()});$('#coachBtns')?.after(m)}m.textContent=WMORE?'Fewer questions':'More questions'}
  const c=S.coach;
  if(c&&c.text&&!coachBusy){$('#coachTitle').textContent=c.title||'Latest coach note';$('#coachMeta').textContent=`${pname(c.who)} · ${new Date(c.at).toLocaleDateString('en-CA',{month:'short',day:'numeric'})}`;$('#coachOut').innerHTML=mdLite(c.text)}
}
function mdLite(t){
  const lines=esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').split('\n');let out='',ul=false;
  for(const l of lines){const m=l.match(/^\s*[-•*]\s+(.*)/);if(m){if(!ul){out+='<ul>';ul=true}out+='<li>'+m[1]+'</li>'}else{if(ul){out+='</ul>';ul=false}out+=l.replace(/^#+\s*/,'')+'\n'}}
  return out+(ul?'</ul>':'');
}
/* ---------- writes ---------- */
/* ---------- Estimated balances: last statement (or last edit) + what you've logged since ----------
   The saved balance never changes when you log a purchase. Instead each card/account shows
   saved balance + logged purchases (and payments from accounts) dated after its "as of" stamp.
   Any new balance (statement, edit, payment) re-stamps "as of", so nothing is counted twice. */
/* A balance you typed (check-in, edit): every spend logged after you saved it counts, whatever its date.
   A statement: spends dated after the statement date count (anything dated on or before it is on the statement). */
const stmtAsOf=o=>o.asOfSrc==='stmt'||(!!o.asOf&&+o.asOfAt===Date.parse(o.asOf+'T23:59:59'));
const afterAsOf=(it,o)=>!o.asOf||(stmtAsOf(o)?((it.date||'')>o.asOf||((it.date||'')===o.asOf&&(+it.at||0)>(+o.asOfAt||0))):(+it.at||0)>(+o.asOfAt||0));
function pendingFor(kind,o){const key=(kind==='d'?'d:':'a:')+o.id,out=[];
  for(const m of Object.values(S.months||{}))for(const t of m.items||[])if(((t.manual&&t.pw===key)||(!t.manual&&t.link===key))&&afterAsOf(t,o))out.push({date:t.date,desc:t.desc,amt:+t.amt||0,kind:'buy'});
  if(kind==='a')for(const p of S.payments||[])if(p.fromAcct===o.id&&afterAsOf(p,o))out.push({date:p.date,desc:'Payment to '+(p.debtName||'debt'),amt:+p.amount||0,kind:'pay'});
  /* debt payments made after an older statement date still count against it (amt is negative here) */
  if(kind==='d')for(const p of S.payments||[])if(p.debtId===o.id&&+p.balanceAfter!==+p.balanceBefore&&afterAsOf(p,o))out.push({date:p.date,desc:'Payment',amt:-(+p.amount||0),kind:'pay'});
  return out.sort((a,b)=>a.date<b.date?-1:1)}
function applyEst(){for(const [kind,list] of [['d',S.debts||[]],['a',S.accounts||[]]])for(const o of list){if(o.stmtBal===undefined)o.stmtBal=+o.balance||0;
  const P=pendingFor(kind,o),sum=P.reduce((a,x)=>a+x.amt,0);o.pending=P;o.pendingSum=Math.round(sum*100)/100;o.balance=Math.round((kind==='d'?o.stmtBal+sum:o.stmtBal-sum)*100)/100}}
function pendNote(o,kind){if(!o.pending?.length)return'';const n=o.pending.length;
  return `<div class="small muted" style="margin-top:4px" data-pend="${esc(o.id)}">📝 Estimated: ${esc($m(o.stmtBal))} ${o.asOf?'on '+esc(o.asOf):'saved'} ${kind==='d'?'+':'−'} ${esc($m(o.pendingSum))} logged since (${n} item${n===1?'':'s'}). The next statement replaces this.</div>`}
const PW_LS=()=>'omp-pw-'+(typeof who==='function'?who():'');
function payOpts(sel){const A=S.accounts.filter(a=>a.type!=='other'||true),C=S.debts.filter(d=>['card','loc'].includes(d.kind));
  return `${A.length?`<optgroup label="Bank accounts">${A.map(a=>`<option value="a:${esc(a.id)}" ${sel==='a:'+a.id?'selected':''}>${esc(a.name)}</option>`).join('')}</optgroup>`:''}${C.length?`<optgroup label="Credit cards &amp; lines">${C.map(d=>`<option value="d:${esc(d.id)}" ${sel==='d:'+d.id?'selected':''}>${esc(d.name)}</option>`).join('')}</optgroup>`:''}<option value="cash" ${sel==='cash'?'selected':''}>Cash</option><option value="other" ${sel==='other'||!sel?'selected':''}>Other (e-Transfer, cheque…)</option>`}
/* 'cash' and 'other' aren't tracked accounts. Only real cash is set against ATM withdrawals. */
const offBooks=k=>!k||k==='cash'||k==='other';
function pwName(k){if(k==='cash')return'Cash';if(offBooks(k))return'Other';const [t,id]=[k[0],k.slice(2)],o=t==='d'?S.debts.find(d=>d.id===id):S.accounts.find(a=>a.id===id);return o?o.name:'Other'}
function fillPayPickers(){const q=$('#qaPay');if(q&&document.activeElement!==q){let last='';try{last=localStorage.getItem(PW_LS())||''}catch(e){}if(!last){const n={};for(const m of Object.values(S.months||{}))for(const t of m.items||[])if(t.manual&&!offBooks(t.pw))n[t.pw]=(n[t.pw]||0)+1;last=Object.entries(n).sort((a,b)=>b[1]-a[1])[0]?.[0]||''}if(last&&q.value==='other'&&!q.dataset.set){q.dataset.set=1;q.value=''}q.innerHTML=payOpts(q.value||last)}
  const f=$('#payFrom');if(f&&document.activeElement!==f){const v=f.value;f.innerHTML=`<option value="">Not tracked here</option>`+S.accounts.map(a=>`<option value="${esc(a.id)}" ${v===a.id?'selected':''}>${esc(a.name)}</option>`).join('')}}
/* warn right away if a purchase or payment pushes a card near its limit or chequing below the buffer */
function balWarn(key){if(offBooks(key))return'';applyEst();const t=key[0],id=key.slice(2);
  if(t==='d'){const d=S.debts.find(x=>x.id===id);if(!d)return'';const L=+d.limit||0;if(L&&d.balance>=L)return`⚠️ ${d.name} is over its ${$m(L)} limit (about ${$m(d.balance)})`;if(L&&d.balance>=L*.9)return`⚠️ ${d.name} is at ${Math.round(d.balance/L*100)}% of its limit (${$m(L-d.balance)} left)`;return''}
  const a=S.accounts.find(x=>x.id===id);if(!a)return'';if(a.balance<0)return`⚠️ ${a.name} may be overdrawn (about ${$m(a.balance)})`;if(a.type==='chequing'&&a.balance<MINBUF)return`⚠️ ${a.name} is running low (about ${$m(a.balance)})`;
  const buf=typeof cashBuffer==='function'?cashBuffer():0,cash=cashTotal();if(buf&&cash<buf)return`⚠️ Your accounts are down to about ${$m(cash)}, below your ${$m(buf)} buffer`;return''}
async function write(path,data,merge){
  /* a new balance for a card, loan or account resets its estimate from this moment */
  if(data&&typeof data==='object'&&'balance' in data&&/^(debts|accounts)\//.test(path)&&!('asOf' in data))data={...data,asOf:todayStr(),asOfAt:Date.now()};
  if(!db){toast('Saving is unavailable right now');throw new Error('no db')}
  /* remember who changed what (items only; settings-style docs are left untouched) */
  if(data&&typeof data==='object'&&!Array.isArray(data)&&/^(debts|accounts|goals|tasks|holdings|policies|files|opps|revenue|shloans|payouts|checks|esop|slips|contribs)\/[^/]+$/.test(path))data={...data,updatedBy:who(),updatedAt:Date.now()};
  try{const r=db.doc(path);if(merge){try{await r.update(data)}catch(e){if(/does not exist/i.test(e?.message||''))await r.set(data);else throw e}}else await r.set(data)}
  catch(e){
    if(e?.code==='invalid_argument'&&!merge){S.canWrite=false;status('You have view-only access. Ask the owner to share it with you as an Editor to make changes.')}
    else if(e?.code==='quota_exceeded') toast('We couldn\'t save that. Try again later.');
    else toast('Could not save. Try again.');
    throw e;
  }
}
/* who did it: the person's key (p1, p2…), shown with pname(). Older entries hold a display name, which pname() shows as is. */
const who=()=>S.me||'Someone';
const samePerson=(a,b)=>!!a&&!!b&&(a===b||pname(a)===pname(b));
async function logEntry(text,extra){const id=Date.now().toString(36)+uid().slice(0,4);await write('log/'+id,{at:Date.now(),who:who(),text,...extra})}
function status(t){const s=$('#status');s.hidden=!t;s.textContent=t||''}

/* tasks */
document.addEventListener('change',async e=>{
  const t=e.target;
  if(t.dataset.task){const id=t.dataset.task,done=t.checked,tk0=S.tasks.find(x=>x.id===id);try{await write('tasks/'+id,{done,doneBy:done?who():'',doneAt:done?Date.now():0,...(!done&&tk0?.autoDone?{autoSkip:true,autoDone:false,autoNote:''}:{})},true);if(done){const tk=S.tasks.find(x=>x.id===id);confetti();toast('Done');logEntry('ticked off: '+(tk?.title||'a task'))}}catch(err){t.checked=!done}}
  if(t.dataset.debt){const id=t.dataset.debt,d=S.debts.find(x=>x.id===id),v=+t.value;if(!d||isNaN(v)||v===+d.balance)return;try{await write('debts/'+id,{balance:v},true);const diff=(+d.balance)-v;if(diff>0){logEntry(`paid down ${d.name} by ${$m(diff)}`);if(v<=0){confetti();toast(d.name+' is paid off!')}else toast('Saved')}}catch(err){}}
  if(t.dataset.tx){const id=t.dataset.tx,k=t.dataset.m,m=S.months[k];if(!m)return;const items=m.items.map(x=>x.id===id?{...x,cat:t.value}:x);const tx=m.items.find(x=>x.id===id);try{await write('txns/'+k,{items});const mk=normMerchant(tx.desc);if(XFER_RE.test(String(tx.desc||''))){const opt=t.value==='Transfers'?'own':t.value==='Rent & housing'?'rent':t.value==='Family'?'family':t.value==='Giving'?'giving':'spend';if(S.settings)await write('app/settings',{xferRules:{...(S.settings.xferRules||{}),[xferKey(tx.desc)]:opt}},true);const it=m.items.find(x=>x.id===id);if(it){it.reviewed=true;await write('txns/'+k,{items:m.items.map(x=>x.id===id?{...x,cat:t.value,reviewed:true}:x)})}}else if(mk&&S.settings){const rules={...(S.settings.rules||{}),[mk]:t.value};await write('app/settings',{rules},true)}toast('Category saved and remembered')}catch(err){}}
});
$('#addTask').addEventListener('submit',async e=>{e.preventDefault();const v=$('#newTask').value.trim();if(!v)return;const id=uid();try{await write('tasks/'+id,{title:v,done:false,phase:9,order:Date.now()});$('#newTask').value=''}catch(err){}});

/* quick add */
function fillCats(){const el=$('#qaCat');if(!el)return;const h=catOpts(FLEXCATS);if(el._h===h)return;const v=el.selectedIndex<0?null:el.value;el.innerHTML=h;el._h=h;if(v==null)el.selectedIndex=0;else el.value=v}
fillCats();
$('#qaDesc').addEventListener('input',()=>{const c=autoCat($('#qaDesc').value,1);if(FLEX.has(c))$('#qaCat').value=c});
/* quick add date: shows today until you change it (and keeps following today if the app stays open overnight) */
function qaDateReset(){const d=$('#qaDate');if(!d)return;d.value=todayStr();d.max=todayStr();d.dataset.auto='1'}
qaDateReset();$('#qaDate')?.addEventListener('input',e=>{delete e.target.dataset.auto});
document.addEventListener('visibilitychange',()=>{const d=$('#qaDate');if(!document.hidden&&d&&d.dataset.auto)qaDateReset()});
$('#quickAdd').addEventListener('submit',async e=>{e.preventDefault();const amt=+$('#qaAmt').value;if(!(amt>0))return;const sheet=$('#spendDlg'),again=e.submitter?.id==='spMore';
  if($('#qaCat').selectedIndex<0){if($('#qaDesc').value.trim())$('#qaCat').value='Other';else{const m=$('#spMsg');if(m){m.hidden=false;m.textContent='Pick what it was for.'}return}}
  const qd=$('#qaDate'),date=qd&&!qd.dataset.auto&&/^\d{4}-\d{2}-\d{2}$/.test(qd.value)?qd.value:todayStr(),k=mKey(date);
  if(date>todayStr()){toast("That date is in the future. Pick today or earlier.");return}
  const pw=$('#qaPay')?.value||'other';try{localStorage.setItem(PW_LS(),pw)}catch(e){}
  const t={id:'m'+uid(),date,desc:$('#qaDesc').value.trim()||$('#qaCat').value,amt,cat:$('#qaCat').value,acct:offBooks(pw)?(pw==='cash'?'Quick entry · Cash':'Quick entry'):'Quick entry · '+pwName(pw),pw,at:Date.now(),who:who(),manual:true};
  let items=[...monthTx(k),t];
  {/* logging a bill yourself replaces its expected auto-charge */const ac=items.find(x=>x.auto&&x!==t&&!offBooks(pw)&&x.pw===pw&&acNear(amt,x.amt,acTol(x.bill))&&acDays(x.date,date)<=AC_DAYS);if(ac){items=items.filter(x=>x!==ac);t.bill=ac.bill;acLearn(ac.bill,amt)}}
  try{await write('txns/'+k,{items});$('#qaAmt').value='';$('#qaDesc').value='';if(!again)qaDateReset();
    if(sheet){if(again){$('#qaCat').selectedIndex=-1;drawCats();const m=$('#spMsg');m.hidden=false;m.textContent=`Saved: ${t.desc}, ${$c(amt)}`;$('#qaAmt').focus()}else sheet.close()}const w=balWarn(pw),bmsg=balMsg(pw,t);
    if(w){/* the toast shows every time; the inbox gets one per card or account per day */const wk='omp-balwarn-'+pw+'-'+todayStr();let seen=false;try{seen=!!localStorage.getItem(wk);localStorage.setItem(wk,'1')}catch(e){}
      if(!seen)notify(w,`After logging ${$m(amt)} (${t.desc}). Estimated from your last statement plus what you've logged since.`,[],'budget');toast(w)}else toast(date!==todayStr()?`Added for ${new Date(date+'T12:00').toLocaleDateString('en-CA',{month:'short',day:'numeric'})}`+bmsg:'Added. '+$m(budgetNums().todayLeft)+' left today'+bmsg,5000)}catch(err){}});
/* what logging did to the card or account it was paid with */
function balMsg(pw,t){if(offBooks(pw))return pw==='cash'?'':' · not added to a balance (paid with Other)';try{applyEst()}catch(e){}
  const [k,id]=[pw[0],pw.slice(2)],o=k==='d'?S.debts.find(d=>d.id===id):S.accounts.find(a=>a.id===id);if(!o)return'';
  if(o.asOf&&!afterAsOf(t,o))return ` · ${o.name} not changed: already on the ${new Date(o.asOf+'T12:00').toLocaleDateString('en-CA',{month:'short',day:'numeric'})} statement`;
  return ` · ${o.name} now ${$m(o.balance)}${k==='d'?' owing':''}`}

/* budget save */
/* Unsaved budget edits: tracked, kept safe from incoming updates, and saved in one go. */
let budgetDirty=false,budgetSaving=false;
function markDirty(on){budgetDirty=on;const b=$('#dirtyBar');if(b)b.hidden=!on}
function catDraft(){const out={};let any=false;$$('#catList [data-cb]').forEach(i=>{any=true;if(i.value!=='')out[i.dataset.cb]=+i.value||0});return any?out:(S.settings?.catBudgets||{})}
async function saveAllBudget(){const st=S.settings;if(!st)return;budgetSaving=true;
  try{const w=await saveBudgetChange({income:st.income,fixed:(st.fixed||[]).filter(f=>String(f.name||'').trim()),plan:st.plan,catBudgets:catDraft()},{incomeEstimated:false});
    if(!w)return;markDirty(false);if(w==='now'){toast('Budget saved');logEntry('updated the budget')}if(location.hash==='#budget')renderBudget()}catch(err){toast('Could not save. Check your connection and try again.')}finally{budgetSaving=false}}
document.addEventListener('click',async e=>{const b=e.target.closest?.('[data-fxnow]');if(!b||!S.settings)return;const id=b.dataset.fxnow,f=(S.settings.fixed||[]).find(x=>x.id===id);
  const saved=(S.savedSettings?.fixed||S.settings.fixed||[]).filter(x=>x.id!==id);b.disabled=true;
  try{await write('app/settings',{fixed:saved},true);S.settings.fixed=(S.settings.fixed||[]).filter(x=>x.id!==id);toast(`${f?.name||'Bill'} removed from ${mLabel(curMonth())} too`);logEntry(`removed the bill ${f?.name||''}`);renderBudget(true)}catch(err){b.disabled=false;toast('Could not remove it. Try again.')}});
/* leaving Budget setup with changes not saved: ask, instead of quietly dropping them */
let budHashPrev=location.hash;
window.addEventListener('hashchange',()=>{const was=budHashPrev;budHashPrev=location.hash;if(was!=='#budget'||location.hash==='#budget'||!budgetDirty||budgetSaving)return;
  if(confirm('You have budget changes that aren\'t saved. Save them now?\n\nOK saves them. Cancel throws them away.'))saveAllBudget();else discardBudget()});
window.addEventListener('beforeunload',e=>{if(budgetDirty&&!budgetSaving){e.preventDefault();e.returnValue=''}});
function discardBudget(){markDirty(false);if(S.savedSettings)S.settings=clone(S.savedSettings);renderBudget();toast('Changes discarded')}
addEventListener('beforeunload',e=>{if(budgetDirty){e.preventDefault();e.returnValue=''}});
addEventListener('hashchange',()=>{if(budgetDirty&&location.hash!=='#budget')toast('Your budget changes aren\'t saved yet: tap Save on the bar at the bottom')});
$('#v-budget').addEventListener('input',e=>{const st=S.settings;if(!st)return;
  if(e.target.closest('[data-inc],[data-fx],[data-plan],[data-cb]'))markDirty(true);
  if(e.target.dataset?.inc){st.income={...st.income,[e.target.dataset.inc]:+e.target.value||0}}
  const fx=e.target.closest('[data-fx]');if(fx){const f=st.fixed.find(x=>x.id===fx.dataset.fx),k=e.target.dataset.k;if(f&&k){f[k]=k==='amount'?(+e.target.value||0):k==='day'?(Math.min(31,Math.max(1,Math.round(+e.target.value)))||null):k==='vary'?e.target.checked:e.target.value;if(k==='acct'){if(f.acct&&!f.day)f.day=1;if(f.acct&&!f.acSince)f.acSince=todayStr().slice(0,7);renderBudget(true)}}}
  if(e.target.dataset.plan){const p=st.plan.find(x=>x.id===e.target.dataset.plan);if(p)p.amount=+e.target.value||0}
  renderMath()});
$('#v-budget').addEventListener('click',e=>{const rm=e.target.closest?.('[data-rm]')?.dataset.rm;if(rm&&S.settings){S.settings.fixed=S.settings.fixed.filter(f=>f.id!==rm);markDirty(true);renderBudget(true)}});
const FXOPEN=new Set();
$('#v-budget').addEventListener('click',e=>{const o=e.target.closest?.('[data-fxopen]');if(o){FXOPEN.add(o.dataset.fxopen);renderBudget(true)}});
$('#addFixed').addEventListener('click',()=>{if(!S.settings)return;S.settings.fixed=[...(S.settings.fixed||[]),{id:uid(),name:'New bill',amount:0}];markDirty(true);renderBudget(true)});
$('#saveBudget').addEventListener('click',e=>{e.currentTarget.blur();saveAllBudget()});
document.addEventListener('click',e=>{if(e.target.closest('#dirtySave')){saveAllBudget();return}if(e.target.closest('#dirtyDiscard')){discardBudget();return}if(e.target.closest('#dirtyGo')){location.hash='#budget'}});

/* ---------- check-in ---------- */
$('#openCheckin').addEventListener('click',()=>{
  $('#ckDebts').innerHTML=S.debts.filter(d=>(+d.balance||0)>0||d.group==='attack').sort((a,b)=>(a.order??99)-(b.order??99)).map(d=>`<label>${esc(d.name)}<input type="number" step="any" inputmode="decimal" data-ck-d="${esc(d.id)}" value="${esc(d.balance)}"></label>`).join('');
  $('#ckGoals').innerHTML=S.goals.filter(g=>g.id!=='retire').map(g=>`<label>${esc(isFhsaGoal(g)?`${goalTitle(g)}: put in so far`:g.id==='house'&&!CORP&&homeParts().fh.length?'Home fund: savings outside FHSAs':g.name)}<input type="number" step="any" inputmode="decimal" data-ck-g="${esc(g.id)}" value="${esc(g.current)}"></label>`).join('');
  $('#ckNote').value='';$('#checkDlg').showModal();
});
$('#ckCancel').addEventListener('click',()=>$('#checkDlg').close());
$('#checkForm').addEventListener('submit',async e=>{e.preventDefault();
  let paid=0,saved=0,changes=[],cleared=[];
  try{
    for(const i of $$('[data-ck-d]')){const d=S.debts.find(x=>x.id===i.dataset.ckD),v=+i.value;if(!d||isNaN(v)||v===+d.balance)continue;await write('debts/'+d.id,{balance:v},true);paid+=(+d.balance)-v;changes.push(d.name);if(v<=0)cleared.push(d.name)}
    for(const i of $$('[data-ck-g]')){const g=S.goals.find(x=>x.id===i.dataset.ckG),v=+i.value;if(!g||isNaN(v)||v===+g.current)continue;await write('goals/'+g.id,{current:v},true);saved+=v-(+g.current);changes.push(g.name)}
    const parts=[];if(paid>0)parts.push('paid down '+$m(paid)+' of debt');if(saved>0)parts.push('saved '+$m(saved));
    await logEntry('did the weekly check-in'+(parts.length?': '+parts.join(' and '):''),{type:'checkin',note:$('#ckNote').value.trim(),paid,saved});
    $('#checkDlg').close();
    if(paid>0||saved>0||cleared.length)confetti();
    toast(cleared.length?cleared.join(', ')+' paid off!':'Check-in saved. Streak: '+streak()+' weeks');
  }catch(err){}
});

/* ---------- import ---------- */
let PV=[];
function parseCSV(text){
  const rows=[];let row=[],f='',q=false;
  for(let i=0;i<text.length;i++){const c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;else if(c===','){row.push(f);f=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(f);f='';if(row.some(x=>x.trim()))rows.push(row);row=[]}else f+=c}
  row.push(f);if(row.some(x=>x.trim()))rows.push(row);return rows;
}
/* order: 'md' (month first, e.g. 03/04 = Mar 4) or 'dm' (day first, 03/04 = 3 Apr). fromCSV decides it once per file.
   A date with no year ("Dec 3") gets the most recent year that doesn't put it in the future. */
function parseDate(s,order){
  s=String(s).trim();let m;
  if(m=s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))return okDate(+m[1],+m[2],+m[3]);
  if(m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/)){let a=+m[1],b=+m[2],y=+m[3];if(y<100)y+=2000;let mo=a,d=b;if(a>12||(order==='dm'&&b<=12)){d=a;mo=b}return okDate(y,mo,d)}
  const c=s.replace(/\./g,'');if(!/[a-z]/i.test(c))return null;
  const hasYear=/\b(19|20)\d{2}\b|'\d{2}\b/.test(c);
  const t=Date.parse(hasYear?c:c+' '+new Date().getFullYear());if(isNaN(t))return null;const d=new Date(t);
  if(!hasYear&&d.getTime()>Date.now()+31*864e5)d.setFullYear(d.getFullYear()-1);
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
}
function okDate(y,mo,d){if(mo<1||mo>12||d<1||d>31||y<1990||y>2100)return null;return `${y}-${pad(mo)}-${pad(d)}`}
/* which way round are this file's dates? any day over 12 settles it; otherwise pick the reading that keeps dates out of the future */
function dateOrder(vals,hdr){let dm=0,md=0;const fut=Date.now()+3*864e5;let fMD=0,fDM=0;
  for(const v of vals){const m=String(v).trim().match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/);if(!m)continue;const a=+m[1],b=+m[2];if(a>12)dm++;if(b>12)md++;
    const y=+m[3]<100?+m[3]+2000:+m[3];if(Date.parse(`${y}-${pad(a)}-${pad(b)}`)>fut)fMD++;if(Date.parse(`${y}-${pad(b)}-${pad(a)}`)>fut)fDM++}
  if(dm&&!md)return 'dm';if(md&&!dm)return 'md';if(/d{1,2}\s*[\/.-]\s*m|jj\s*[\/.-]\s*mm/i.test(hdr||''))return 'dm';return fMD>fDM?'dm':'md'}
/* "$-5.00", "-$5.00", "(5.00)", "5.00-" and "5.00 CR" are all minus 5. "1.234,56" and "12,50" (comma decimals) are read too. */
const parseNum=s=>{s=String(s).trim();if(!s)return null;const neg=/^\(.*\)$/.test(s)||/^[^\d]*-/.test(s)||/-\s*$/.test(s)||/\bCR\b/i.test(s);
  let c=s.replace(/[^0-9.,]/g,'');if(/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(c)||/^\d+,\d{1,2}$/.test(c))c=c.replace(/\./g,'').replace(',','.');else c=c.replace(/,/g,'');
  const n=parseFloat(c);return isNaN(n)?null:(neg?-n:n)};
function fromCSV(text){
  const rows=parseCSV(text);if(!rows.length)return [];
  const hdr=rows[0].map(h=>h.toLowerCase().trim());
  const hasHdr=!parseDate(rows[0][0]||'')&&rows[0].some(h=>/[a-z]/i.test(h))&&rows.length>1&&!rows[0].some(h=>parseNum(h)!==null&&/\d/.test(h)&&!/[a-z]/i.test(h));
  const body=hasHdr?rows.slice(1):rows,nc=Math.max(...body.map(r=>r.length));
  const score=(fn,i)=>body.filter(r=>fn(r[i]||'')).length/body.length;
  let di=-1,best=0;for(let i=0;i<nc;i++){const s=score(x=>!!parseDate(x),i);if(s>best){best=s;di=i}}
  if(di<0||best<.5)return [];
  const nums=[],texts=[];for(let i=0;i<nc;i++){if(i===di)continue;const s=score(x=>/\d/.test(x)&&parseNum(x)!==null&&!/[a-z]{3,}/i.test(x),i);if(s>.3)nums.push(i);else texts.push(i)}
  const find=re=>hasHdr?hdr.findIndex((h,i)=>i!==di&&re.test(h)):-1;
  let deb=find(/debit|withdraw|charge|spent|money out|paid out/),cred=find(/credit|deposit|payment|money in|paid in/),amt=find(/^amount|amount$|montant|cad/),bal=find(/balance|solde/),dsc=find(/desc|merchant|payee|details|memo|narrative|transaction|name/);
  if(dsc<0)dsc=texts.sort((a,b)=>body.reduce((s,r)=>s+(r[b]||'').length,0)-body.reduce((s,r)=>s+(r[a]||'').length,0))[0]??-1;
  const numCols=nums.filter(i=>i!==bal);
  if(amt<0&&deb<0){if(numCols.length>=2&&!hasHdr){deb=numCols[0];cred=numCols[1]}else amt=numCols[0]??-1}
  if(amt>=0&&(deb>=0&&cred>=0))amt=-1;
  const ord=dateOrder(body.map(r=>r[di]),hasHdr?rows[0][di]:'');
  let out=body.map(r=>{const date=parseDate(r[di]||'',ord);if(!date)return null;let a;
    if(amt>=0){a=parseNum(r[amt]);if(a===null)return null}
    else{const d=parseNum(r[deb]||''),c=parseNum(r[cred]||'');if(d===null&&c===null)return null;a=Math.abs(d||0)-Math.abs(c||0)}
    return {date,desc:(r[dsc]||'').trim()||'(no description)',amt:a}}).filter(Boolean);
  if(amt>=0){const neg=out.filter(t=>t.amt<0).length;if(neg>out.length/2)out=out.map(t=>({...t,amt:-t.amt}))}
  return out;
}
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
/* ---------- making photos & screenshots readable for the AI ----------
   The AI shrinks any picture whose long side is over ~1,568px, which turns small print on a tall
   phone screenshot into mush. So: fix rotation, limit width to 1,500px, cut tall pages into
   overlapping slices, boost contrast a little, and send sharp JPEGs. */
const IMG_W=1500,IMG_MAX=12;
const canvasBlob=(c,q)=>new Promise(r=>c.toBlob(r,'image/jpeg',q||.9));
async function sliceCanvasSource(src,sw,sh,name){
  const scale=Math.min(1,IMG_W/sw),w=Math.round(sw*scale),h=Math.round(sh*scale);
  const chunk=Math.min(1560,Math.max(900,Math.round(w*1.3))),overlap=90,out=[];
  for(let y=0;y<h&&out.length<IMG_MAX;y+=chunk-overlap){const ch=Math.min(chunk,h-y);if(ch<120&&out.length)break;
    const c=document.createElement('canvas');c.width=w;c.height=ch;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,ch);
    try{x.filter='contrast(1.15)'}catch(e){}
    x.drawImage(src,0,y/scale,sw,ch/scale,0,0,w,ch);const b=await canvasBlob(c,.9);if(b)out.push(new File([b],`${name}-part${out.length+1}.jpg`,{type:'image/jpeg'}));
    if(y+ch>=h)break}
  return out}
async function prepImages(files){let out=[];
  for(const f of files){if(out.length>=IMG_MAX)break;
    try{let src,sw,sh;
      if(window.createImageBitmap){src=await createImageBitmap(f,{imageOrientation:'from-image'});sw=src.width;sh=src.height}
      else{src=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=URL.createObjectURL(f)});sw=src.naturalWidth;sh=src.naturalHeight}
      out=out.concat(await sliceCanvasSource(src,sw,sh,String(f.name||'image').replace(/\.\w+$/,'')))}
    catch(e){out.push(f)}}
  return out.slice(0,IMG_MAX)}
/* scanned PDFs have no text layer: render the pages to pictures instead */
async function pdfPageImages(file,maxPages){await pdfText(file).catch(()=>'');
  const pdf=await window.pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;let out=[];
  for(let p=1;p<=Math.min(pdf.numPages,maxPages||6)&&out.length<IMG_MAX;p++){const pg=await pdf.getPage(p),v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:IMG_W/v0.width});
    const c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise;
    out=out.concat(await sliceCanvasSource(c,c.width,c.height,'page'+p))}
  return out.slice(0,IMG_MAX)}
const thinText=t=>String(t||'').replace(/\s+/g,'').length<200;
async function pdfText(file){
  const B='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  if(!window.pdfjsLib){await loadScript(B+'pdf.min.js');await loadScript(B+'pdf.worker.min.js');window.pdfjsLib.GlobalWorkerOptions.workerSrc=B+'pdf.worker.min.js'}
  const pdf=await window.pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;let out='';
  for(let p=1;p<=Math.min(pdf.numPages,15);p++){const pg=await pdf.getPage(p),tc=await pg.getTextContent();const lines={};
    tc.items.forEach(it=>{const y=Math.round(it.transform[5]);(lines[y]=lines[y]||[]).push([it.transform[4],it.str])});
    out+=Object.keys(lines).sort((a,b)=>b-a).map(y=>lines[y].sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join(' ')).join('\n')+'\n'}
  return out;
}
const EXTRACT=`Extract every transaction from this Canadian bank or credit card statement. Return ONLY a JSON array of objects {"date":"YYYY-MM-DD","desc":"merchant/description","amt":number,"cat":"category"}. amt is POSITIVE for money spent or charged and NEGATIVE for payments to the card, refunds, deposits and income. Skip opening/closing balances, totals and summaries. If the year is missing infer it from the statement period (today is ${todayStr()}). cat must be one of: ${CATS.join(', ')}. Use "Transfers" for card payments and moves between own accounts, "Income" for pay deposits, "Food delivery" for Uber Eats/DoorDash/SkipTheDishes. If the statement shows an account summary, ALSO return it: respond with {"summary":{"accountName":"","accountType":"credit card|chequing|savings|line of credit|loan","statementDate":"YYYY-MM-DD","closingBalance":0,"minimumPayment":0,"interestRate":0,"creditLimit":0,"paymentDueDate":"YYYY-MM-DD"},"transactions":[...]} instead of a bare array (omit fields not shown; interestRate is the purchase APR %). Never include account numbers.`;
async function aiExtract(text,images){
  if(!sample)throw new Error('Warren is not available in this view');
  const chunks=[];if(text){for(let i=0;i<text.length;i+=14000)chunks.push({t:text.slice(i,i+14000)})}else if(images&&images.length){for(let i=0;i<images.length;i+=6)chunks.push({im:images.slice(i,i+6)})}else chunks.push({t:''});
  let all=[],prevKeys=new Set();const key=t=>`${t.date}|${(+t.amt||+t.amount||0).toFixed(2)}|${String(t.desc||t.description||'').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,12)}`;
  for(const [i,ch] of chunks.entries()){$('#impMsg').textContent=`Warren is reading the statement${chunks.length>1?` (part ${i+1} of ${chunks.length})`:''}…`;
    const res=await sample.json(EXTRACT+(ch.t?'\n\nSTATEMENT TEXT:\n'+ch.t:'\n\nThe statement is in the attached image(s). They are consecutive slices of the same pages, in order, overlapping slightly: list each transaction once.'),{modelTier:'default',...(ch.im?{images:ch.im}:{})});
    if(res&&!Array.isArray(res)&&res.summary&&(+res.summary.closingBalance||+res.summary.minimumPayment||+res.summary.interestRate))STMTSUM=res.summary;
    let arr=Array.isArray(res)?res:(res?.transactions||[]);
    if(ch.im&&i>0)arr=arr.filter(t=>!prevKeys.has(key(t)));  /* rows repeated where two batches of slices overlap */
    prevKeys=new Set(arr.map(key));all=all.concat(arr)}
  return all.map(t=>({date:parseDate(t.date)||null,desc:String(t.desc||t.description||'').slice(0,120),amt:+t.amt||+t.amount||0,cat:CATS.includes(t.cat)?t.cat:null})).filter(t=>t.date&&t.amt);
}
let STMTSUM=null;
let PVSRC='';
async function handleFiles(files){
  const msg=$('#impMsg');let rows=[];{const lk=linkObj($('#impLink')?.value),tt=($('#impTitle')?.value||'').trim();
    if(!lk||!tt){msg.textContent=!lk?'First choose which account or card this statement belongs to (above).':'Give the statement a title first (above).';const f=!lk?$('#impLink'):$('#impTitle');f?.focus();f?.scrollIntoView({behavior:'smooth',block:'center'});return}}STMTSUM=null;PVSRC=files.map(f=>f.name).join(', ').slice(0,1500);
  for(const f of files){
    {const ref=$('#impLink').value,o=linkObj(ref),tt=$('#impTitle').value.trim().slice(0,80);keepOriginal(f,'Bank & card statements',{account:o.name,ref,title:files.length>1?`${tt} (${files.indexOf(f)+1})`:tt,person:CORP?undefined:ownerOf(o)})}
    try{
      if(/\.pdf$/i.test(f.name)||f.type==='application/pdf'){msg.textContent='Reading '+f.name+'…';let txt='';try{txt=await pdfText(f)}catch(e){throw new Error('Could not open that PDF here. Try the CSV export or paste the text.')}if(thinText(txt)){msg.textContent='This PDF is a scan. Reading the pages as pictures…';rows=rows.concat(await aiExtract('',await pdfPageImages(f)))}else rows=rows.concat(await aiExtract(txt))}
      else if(f.type.startsWith('image/')||/\.(heic|heif|jpe?g|png|webp)$/i.test(f.name)){const lim=sample&&sample.limits?await sample.limits():null;if(!lim||!lim.images)throw new Error('Image reading is not available here. Use CSV or PDF.');msg.textContent='Sharpening '+f.name+'…';rows=rows.concat(await aiExtract('',await prepImages([f])))}
      else{const txt=await f.text();let r=fromCSV(txt);if(!r.length&&sample)r=await aiExtract(txt);rows=rows.concat(r)}
    }catch(e){msg.textContent=(e?.message||'Could not read '+f.name);if(e?.code==='not_granted')msg.textContent='Reading this needs Warren. Use CSV files, or allow him when asked.';return}
  }
  showPreview(rows);
}
function txId(t){const s=t.date+'|'+(+t.amt).toFixed(2)+'|'+normMerchant(t.desc);let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return 't'+(h>>>0).toString(36)+t.date.replace(/-/g,'').slice(2)}
/* Same-day, same-amount, same-shop purchases share a base id; the 2nd copy in a statement is "<id>-2", the 3rd "<id>-3".
   A row is "already saved" only if that exact copy is saved, so two real $2.15 coffees stay two. */
const normIds=items=>(window.OMP?.normTxIds||(x=>x))(items);
function assignIds(rows,existing){const n={};return rows.map(t=>{const b=txId(t);n[b]=(n[b]||0)+1;const id=n[b]===1?b:b+'-'+n[b];return {...t,id,dup:existing.has(id)}})}
/* Beyond exact matches, a row is "likely already saved" when a saved bank line on the same account has the same amount
   and shop within 3 days (the same statement as CSV and PDF often differ by posting vs purchase date). Each saved line can
   only match one row. Rows you deleted before are held back too. Either kind can be added anyway with one tap. */
const delIds=()=>S.settings?.delIds||{};
function markNear(rows,acct){const used=new Set(rows.filter(t=>t.dup).map(t=>t.id)),saved=allTx().filter(x=>!x.manual&&!used.has(x.id)&&(!acct||!x.acct||x.acct===acct)),D=delIds();
  for(const t of rows){if(t.dup)continue;if(D[t.id]){t.dup=true;t.why='deleted';continue}
    const mk=merchantKey(t.desc),j=saved.findIndex(x=>Math.abs((+x.amt||0)-t.amt)<.005&&Math.abs(Date.parse(x.date)-Date.parse(t.date))<=3*864e5&&merchantKey(x.desc)===mk);
    if(j>=0){t.dup=true;t.why='near';t.nearDate=saved[j].date;saved.splice(j,1)}}
  return rows}
function showPreview(rows){
  const existing=new Set(allTx().map(t=>t.id));
  PV=markNear(assignIds(rows.map(r=>({...r,cat:r.cat||autoCat(r.desc,r.amt)})),existing),linkObj($('#impLink')?.value)?.name);
  $('#preview').hidden=!PV.length;
  $('#impMsg').textContent=PV.length?'':'No transactions found. Check the file is a transaction export.';
  drawPreview();if(PV.length)$('#preview').scrollIntoView({behavior:'smooth'});
}
function drawPreview(){
  const n=PV.filter(t=>!t.dup).length;
  $('#pvTitle').textContent=`Preview: ${n} new transaction${n===1?'':'s'}`;
  const sp=PV.filter(t=>!t.dup&&FLEX.has(t.cat)).reduce((a,t)=>a+t.amt,0);
  $('#pvNote').textContent=`${PV.length-n} already saved (skipped)${PV.some(t=>t.why)?', some only likely: tap Add anyway if they are new':''}. Everyday spending in this file: ${$m(sp)}. Positive = money out. If charges show as negative, tap Flip.`;
  $('#pvTable').innerHTML=`<thead><tr><th>Date</th><th>Description</th><th>Category</th><th class="n">Amount</th><th></th></tr></thead><tbody>${PV.slice(0,400).map((t,i)=>`<tr style="${t.dup?'opacity:.45':''}"><td class="num">${esc(t.date)}</td><td>${esc(t.desc)}</td><td><select data-pv="${i}">${catOpts(CATS,t.cat)}</select></td><td class="n">${esc($c(t.amt))}${t.why?`<div class="small muted" style="opacity:1">${t.why==='deleted'?'you deleted this before':'looks saved already ('+esc(t.nearDate)+')'} · <button type="button" class="ghost" data-pvkeep="${i}" style="min-height:26px;padding:0 6px;font-size:12px">Add anyway</button></div>`:''}</td><td><button type="button" class="x" data-pvdel="${i}" aria-label="Remove row" title="Remove">${TRASH}</button></td></tr>`).join('')}</tbody>`;
}
$('#pvTable').addEventListener('click',e=>{const k=e.target.closest('[data-pvkeep]');if(k){const t=PV[+k.dataset.pvkeep];if(t){t.dup=false;t.why=undefined;t.keep=true}drawPreview()}});
$('#pvTable').addEventListener('change',e=>{const i=e.target.dataset.pv;if(i!=null){PV[+i].cat=e.target.value}});
$('#pvFlip').addEventListener('click',()=>{const ex=new Set(allTx().map(t=>t.id));PV=markNear(assignIds(PV.map(t=>({...t,amt:-t.amt,cat:autoCat(t.desc,-t.amt),why:undefined,nearDate:undefined})),ex),linkObj($('#impLink')?.value)?.name);drawPreview()});
$('#pvAI').addEventListener('click',async()=>{
  if(!sample){toast('Warren is not available here');return}
  const b=$('#pvAI');b.disabled=true;b.textContent='Categorizing…';
  try{const todo=PV.map((t,i)=>({i,d:t.desc,a:t.amt}));
    for(let s=0;s<todo.length;s+=80){const part=todo.slice(s,s+80);
      const res=await sample.json(`Categorize these Canadian household transactions (Ontario). Positive a = money out. Categories: ${CATS.join(', ')}. Card payments and moves between own accounts = Transfers. Pay deposits = Income. Return ONLY a JSON array [{"i":number,"c":"category"}].\n${JSON.stringify(part)}`,{modelTier:'quick'});
      (Array.isArray(res)?res:[]).forEach(r=>{if(PV[r.i]&&CATS.includes(r.c))PV[r.i].cat=r.c})}
    drawPreview();toast('Categories updated. Review, then Save');
  }catch(e){toast(['rate_limited','resting','limit','setup'].includes(e?.code)?warrenSays(e):'Warren could not sort these')}
  b.disabled=false;b.textContent='Sort with Warren';
});
$('#pvSave').addEventListener('click',async()=>{
  {const lk=linkObj($('#impLink')?.value);if(!lk){toast('Choose the account or card first');$('#impLink')?.focus();return}$('#impAcct').value=lk.name}
  const acct=$('#impAcct').value.trim()||'Statement',wh=$('#impWho').value;
  const lnk=$('#impLink')?.value||'',fresh=PV.filter(t=>!t.dup).map(t=>({id:t.id,date:t.date,desc:t.desc,amt:Math.round(t.amt*100)/100,cat:t.cat,acct,who:wh,...(PVSRC?{src:PVSRC}:{}),...(/^[ad]:/.test(lnk)?{link:lnk}:{})}));
  if(!fresh.length){toast('Nothing new to save');return}
  const byM={};fresh.forEach(t=>{(byM[mKey(t.date)]=byM[mKey(t.date)]||[]).push(t)});
  const b=$('#pvSave');b.disabled=true;let replaced=0;
  try{
    /* a quick entry is replaced by its bank line even when they fall in different months (logged Jan 31, posted Feb 2) */
    const sk=(()=>{const d=matchDebt(acct);if(d)return 'd:'+d.id;const a=matchAcct(acct);return a?'a:'+a.id:''})();
    const work={},get=k=>work[k]||(work[k]=[...monthTx(k)]),shift=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10);
    for(const list of Object.values(byM))for(const t of list){
      for(const mk of new Set([mKey(t.date),mKey(shift(t.date,-4)),mKey(shift(t.date,4))])){const items=get(mk);
        const j=items.findIndex(x=>x.manual&&!x.keep&&(x.auto?(!!sk&&x.pw===sk&&acNear(t.amt,x.amt,acTol(x.bill))&&acDays(x.date,t.date)<=AC_DAYS):((offBooks(x.pw)||!sk||x.pw===sk)&&Math.abs(x.amt-t.amt)<.01&&Math.abs(Date.parse(x.date)-Date.parse(t.date))<=4*864e5)));
        /* the bank line keeps the card/account the quick entry was on, so balance estimates keep counting it until a newer balance is saved */
        if(j>=0){const old=items[j];if(old.pw&&!offBooks(old.pw)){t.link=old.pw;if(old.at)t.at=old.at}if(old.bill){t.bill=old.bill;acLearn(old.bill,t.amt)}items.splice(j,1);replaced++;break}}}
    for(const [k,list] of Object.entries(byM))get(k).push(...list);
    for(const k of Object.keys(byM))await write('txns/'+k,{items:work[k]});
    for(const k of Object.keys(work))if(!byM[k])await write('txns/'+k,{items:work[k]});
    {const ds=fresh.map(t=>t.date).sort(),sm=STMTSUM?{accountType:STMTSUM.accountType||'',statementDate:STMTSUM.statementDate||'',closingBalance:+STMTSUM.closingBalance||null,minimumPayment:+STMTSUM.minimumPayment||null,interestRate:+STMTSUM.interestRate||null,creditLimit:+STMTSUM.creditLimit||null,paymentDueDate:STMTSUM.paymentDueDate||''}:null;
      write('stmtlog/'+uid(),{account:acct,ref:$('#impLink')?.value||'',title:($('#impTitle')?.value||'').trim().slice(0,80),files:PVSRC?PVSRC.split(', '):[],who:wh,from:ds[0],to:ds[ds.length-1],count:fresh.length,months:Object.keys(byM).sort(),summary:sm,at:Date.now(),by:who()}).catch(()=>{})}
    toast(`Saved ${fresh.length} transaction${fresh.length===1?"":"s"}`);{const ref=$('#impLink')?.value||'';setTimeout(()=>proposeFromStatement(acct,ref),400)}logEntry(`added ${fresh.length} transactions from ${acct}`);
    $('#impMsg').textContent=`Saved ${fresh.length} from ${acct}${replaced?`, replacing ${replaced} quick entr${replaced===1?'y':'ies'}`:''}.`;
    PV=[];$('#preview').hidden=true;$('#fileIn').value='';
  }catch(e){}
  b.disabled=false;
});
$('#fileIn').addEventListener('change',e=>{const f=[...e.target.files];e.target.value='';handleFiles(f)});
const drop=$('#drop');['dragenter','dragover'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.add('hot')}));
['dragleave','drop'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.remove('hot')}));
drop.addEventListener('drop',e=>handleFiles([...e.dataTransfer.files]));
$('#pasteGo').addEventListener('click',async()=>{const t=$('#pasteTxt').value.trim();if(!t)return;let r=fromCSV(t);if(!r.length){try{r=await aiExtract(t)}catch(e){$('#impMsg').textContent='Could not read that text.';return}}showPreview(r)});

/* ---------- AI coach ---------- */
let coachBusy=false,chatMsgs=[];
function snapshot(){return {...catRenames(),...snapshot0()}}
function snapshot0(){
  const b=budgetNums(),k=todayStr().slice(0,7);let debtStrategies=null;try{debtStrategies=strategyTable()}catch(e){}
  const ms=monthsAvail().slice(0,3);
  const spend=ms.map(m=>{const c={};monthTx(m).forEach(t=>{if(!EXCL.has(t.cat))c[t.cat]=Math.round((c[t.cat]||0)+(+t.amt||0))});return {month:m,byCategory:c}});
  const merch={};monthTx(ms[1]||k).concat(monthTx(k)).forEach(t=>{if(!spendable(t))return;const n=normMerchant(t.desc);merch[n]=(merch[n]||0)+(+t.amt||0)});
  if(CORP)return {today:todayStr(),...corpSnapshot(),fixedCosts:S.settings?.fixed,monthlyPlan:S.settings?.plan,debts:S.debts.map(d=>({name:d.name,kind:d.kind,balance:d.balance,ratePct:d.rate,monthlyPayment:d.payment})),goals:S.goals.map(g=>({name:g.name,current:g.current,target:g.target})),openTasks:S.tasks.filter(t=>!t.done).map(t=>t.title),expensesLast3Months:spend,cashAccounts:S.accounts.map(a=>({name:a.name,balance:a.balance})),holdings:S.holdings.map(h=>({ticker:h.ticker,units:h.units,price:h.price}))};
  return {today:todayStr(),household:householdText(),
   monthlyIncomeAfterTax:S.settings?.income,fixedBills:S.settings?.fixed,goalTransfers:S.settings?.plan,spendingLimits:S.settings?.catBudgets||{},
   scheduledBudgetChange:S.settings?.pending?{startsOn:S.settings.pending.from,...pickBudget(S.settings.pending)}:null,chosenDebtStrategy:S.settings?.strategy||null,
   subscriptions:(()=>{try{return subscriptionList().filter(x=>!x.ended).map(x=>({name:x.name,monthly:x.monthly,paidFrom:x.from||''}))}catch(e){return []}})(),
   dailyAllowance:{today:Math.round(b.todayLeft),monthBudget:Math.round(b.flexBudget),spentThisMonth:Math.round(b.spent),daysLeft:b.daysLeft,...(b.est?{estimatedSpendIncluded:Math.round(b.est)}:{}),...(b.g.open.length>=3?{warning:`nothing recorded for the last ${b.g.open.length} days, so today's amount is probably too high`}:{})},
   debts:S.debts.map(d=>({name:d.name,owner:d.owner,balance:d.balance,ratePct:d.rate,monthlyPayment:d.payment,note:d.note})),
   goals:S.goals.map(g=>goalData(g)),
   openTasks:S.tasks.filter(t=>!t.done).map(t=>t.title),
   spendingLast3Months:spend,
   topMerchants:Object.entries(merch).sort((a,b)=>b[1]-a[1]).slice(0,15).map(([n,v])=>({merchant:n,amount:Math.round(v)})),
   recentActivity:S.log.slice(0,8).map(l=>pname(l.who)+' '+l.text),debtStrategies,cashAccounts:S.accounts.map(a=>({name:a.name,owner:a.owner,balance:a.balance,ratePct:a.rate,purpose:a.purpose})),cashBuffer:cashBuffer(),idleCash:Math.round(idleCash().excess),netWorth:(()=>{const n=netWorth();return {cash:Math.round(n.cash),investments:Math.round(n.inv),debts:Math.round(n.debt),netWorth:Math.round(n.nw)}})(),paymentsLast90Days:S.payments.filter(p=>Date.parse(p.date)>Date.now()-90*864e5).map(p=>({debt:p.debtName,amount:p.amount,date:p.date}))};
}
/* Warren's voice everywhere: short and simple first; "Tell me more" gives the detailed version. */
const KID_STYLE='\n\nHOW TO WRITE (most important): Write so a smart 11-year-old understands. At most about 120 words, or 5 short bullets with "- ". Short sentences, one idea per bullet, everyday words. The first time you use a money word, explain it in brackets, e.g. "interest rate (the price of borrowing money)". Use a simple everyday comparison for tricky ideas like markets, interest or taxes. Round numbers. No tables. Always end with two lines: "**What this means for you:** ..." (one line about their own money) and "**What to do:** ..." (1-3 actions, or "Nothing to do right now.").';
const DETAIL_STYLE='\n\nHOW TO WRITE: They tapped "Tell me more", so give the detailed version: up to 400 words, short headings and bullets, still in plain words a teenager understands, explaining any money word in brackets. End with "**What this means for you:**" and "**What to do:**" lines.';
const styleFor=d=>d?DETAIL_STYLE:KID_STYLE;
const SYS=(CORP?'You are Warren, a warm, direct small-business finance coach for a Canadian (Ontario) owner-managed corporation. The DATA describes the corporation, plus a short summary of the owners\' household, which limits what the corporation can take on. Use it.':'You are Warren, a warm, direct family finance coach for a Canadian (Ontario) household. Use their live data below.')+' Be specific with dollar amounts and dates. Never invent numbers not in the data; say what data is missing. You are not a licensed advisor: flag tax/legal moves to confirm with their CPA in one short line at the end.';
const PROMPTS={
  strategy:['Which debt plan fits','Compare the debt payoff plans in DATA.debtStrategies (aggressive, balanced, gentle, plus our current plan). For each: what our month would look like, when each goal is reached, total interest, and the risks (too tight to stick to? emergency fund too thin?). Recommend one for us with reasons, and say what would make us switch. Then describe what our finances look like in 1 year and in 3 years on the plan you recommend.'],
  review:['Weekly review','Give this week\'s review: 1) Wins (be encouraging), 2) Where money leaked this month, 3) Exactly 3 actions for the next 7 days with dollar amounts, 4) One sentence on whether today\'s daily allowance is on track.'],
  leaks:['Money leaks','Find ways to save: subscriptions, repeated small purchases, delivery/eating out vs groceries, fees and interest. Estimate monthly savings for each and total it. Suggest what to cancel or cap.'],
  opps:['Opportunity scan','Scan for opportunities this household may be missing in Canada right now: FHSA, RRSP, Home Buyers\' Plan, carried-forward tuition credits, student loan interest credit, spousal RRSP timing, a professional corporation if anyone is (or will be) self-employed or a professional, using an existing corporation for business income, moving expenses if anyone relocates for work, CRA Voluntary Disclosures Program, credit card balance transfer offers, physician mortgage programs. Rank by estimated $ impact and say what to do first.'],
  debt:['Fastest debt plan','Build the fastest realistic plan to clear the credit cards and CRA balances: order, monthly amounts, month-by-month milestones and the month each is gone. Note missing interest rates. Then what happens to the freed cash.'],
  house:['Home-buying readiness','Assess readiness to buy the first home in DATA (target price and timing from the house goal): down payment and closing cost targets, how lines of credit and student loans affect mortgage qualification, timing around any expected job or income change, and a savings schedule. Give a readiness score out of 10 with what moves it up.']
};
Object.assign(PROMPTS,{
  c_review:['Monthly business review','Review the corporation: 1) how last month and this month went (revenue, costs, profit, runway), 2) what to watch, 3) exactly 3 actions for the next 30 days with dollar amounts.'],
  c_pay:['Salary or dividend this year','How should the owner be paid from the corporation this year: salary, dividends or a mix? Use DATA (profit, cash, the owner\'s take-home, payouts so far). Explain the trade-offs (CPP, RRSP room, corporate deduction, personal tax) simply and suggest a plan with rough amounts.'],
  c_afford:['Can we afford it?','For each shortlisted opportunity in DATA: can the corporation afford it, and when? Consider the CRA balance, the operating reserve, the household summary (household debt first), and the opportunity\'s money, time and profit. Give a clear yes / not yet / no with the month it becomes realistic.'],
  c_deduct:['What can the corporation deduct?','List business expenses an Ontario IT consulting corporation like this can usually deduct (home office, phone, software, professional fees, training, travel, meals at 50%, vehicle). Point out any that DATA suggests they are missing, and which records CRA expects.'],
  c_yearend:['Year-end checklist','Give a plain year-end checklist for this corporation before its books close: records to gather, payouts to decide (salary or dividend before year-end), HST, T4/T5 slips, shareholder loan repayments, and what the accountant needs. Use dates from DATA.'],
  c_cra:['Clear CRA fastest','Build the fastest realistic plan to clear the corporation\'s CRA balance: monthly amounts, whether to ask CRA for a payment arrangement, how to stop new penalties (file overdue returns), and the month it is gone.']});
async function runCoach(key,detail){
  if(!sample){$('#coachOut').textContent='Warren is not available in this view.';return}
  if(coachBusy)return;
  const needTx=['leaks','review'].includes(key)&&!allTx().length;
  if(needTx){$('#coachTitle').textContent=PROMPTS[key][0];$('#coachMeta').textContent='';$('#coachOut').innerHTML='<span class="muted">Warren needs your spending to answer this. Add at least one month of bank and credit card statements under <a href="#import">Add statements</a>, then try again.</span>';return}
  coachBusy=true;const [title,ask]=PROMPTS[key];
  $('#coachTitle').textContent=title;const _st=Date.now(),_ti=setInterval(()=>{$('#coachMeta').textContent='thinking… '+Math.round((Date.now()-_st)/1000)+'s'},1000);$('#coachMeta').textContent='thinking…';$('#coachOut').textContent='Thinking…';
  $$('#coachBtns button').forEach(b=>b.disabled=true);
  try{const r=await sample(SYS+styleFor(detail)+'\n\nTASK: '+ask+'\n\nDATA:\n'+JSON.stringify(snapshot()),{modelTier:'complex',cache:false,maxTokens:detail?3000:1000,onText:({text})=>{$('#coachOut').innerHTML=mdLite(text)}});
    const text=r.text||'';wShow('coach');$('#coachOut').innerHTML=mdLite(text);$('#coachMeta').textContent=pname(who())+' · just now';
    if(db&&S.canWrite)write('app/coach',{title,text,key,detail:!!detail,at:Date.now(),who:who()}).catch(()=>{});
  }catch(e){$('#coachOut').textContent=e?.code==='not_granted'?'Warren was not allowed. Tap again to allow him.':['rate_limited','resting','limit','setup'].includes(e?.code)?warrenSays(e):(e?.message&&/Warren|left this month|resting|money/i.test(e.message)?e.message:'Warren couldn\'t answer. Try again in a minute.');$('#coachMeta').textContent=''}
  clearInterval(_ti);coachBusy=false;$$('#coachBtns button').forEach(b=>b.disabled=false);
}
$('#coachBtns').addEventListener('click',e=>{const k=e.target.closest('[data-p]')?.dataset.p;if(k)runCoach(k)});
document.addEventListener('click',e=>{const m=e.target.closest('[data-more]');if(!m)return;const w=m.dataset.more,note=w==='coach'?S.coach:w==='inv'?S.invcoach:S.taxcoach;
  if(!note?.key){toast('Tap one of Warren\'s buttons first');return}m.blur();if(w==='coach')runCoach(note.key,true);else if(w==='inv')runInv(note.key,null,true);else runTax(note.key,true)});
/* ---------- Warren suggests tracker updates from the chat; you approve them ----------
   Warren adds a machine-readable block to its reply. The app checks every suggestion against your data,
   shows "now → after", and changes nothing until you tap Apply. Every change goes to the Inbox with Undo. */
const WAREAS=[['debts','Debts (balances, rates, payments, logging a payment)'],['goals','Goals (targets, amounts saved, dates)'],['budget','Budget (pay, bills, goal transfers, category limits, debt plan)'],['investments','Investments (holdings, contributions, ESOP)'],['checklist','Checklist (add or tick off tasks)'],['removals','Removing things (debts, goals, bills, holdings, tasks)']];
const wAreas=()=>({debts:true,goals:true,budget:true,investments:true,checklist:true,removals:true,...(S.settings?.warrenAreas||{})});
const areaOf=t=>/\.remove$/.test(t)?'removals':t.startsWith('debt.')?'debts':t.startsWith('goal.')||t==='retire.update'?'goals':t.startsWith('budget.')||t==='plan.choose'?'budget':/^(holding|contribution|esop)\./.test(t)?'investments':t.startsWith('task.')?'checklist':'';
function warrenContext(){const st=S.settings||{};return {...catRenames(),today:todayStr(),
  debts:S.debts.map(d=>({id:d.id,name:d.name,kind:d.kind,owner:d.owner,balance:d.balance,ratePct:d.rate,monthlyPayment:d.payment})),
  goals:S.goals.map(g=>goalData(g,1)),
  budget:{income:st.income,bills:(st.fixed||[]).map(f=>({name:f.name,amount:f.amount})),transfers:(st.plan||[]).map(p=>({id:p.id,name:p.name,amount:p.amount})),limits:st.catBudgets||{},plan:st.strategy?.key||null},
  holdings:S.holdings.map(h=>({id:h.id,account:h.account,ticker:h.ticker,units:h.units,price:h.price,bookCost:h.cost})),accounts:ACCTS(),
  esop:(S.esop||[]).map(e=>({person:e.person,sharesTotal:e.sharesTotal,sharesVested:e.sharesVested,contribEmp:e.contribEmp,contribMatch:e.contribMatch,pct:e.pct,bbr:e.bbr})),
  retirement:(()=>{try{const c=retCfg();return {people:PPL().map((p,i)=>({slot:i+1,name:p.name,age:i?c.age2:c.age1,retireAt:i?c.ret2:c.ret1,cppMonthly:i?c.cpp2:c.cpp1})),ret1:c.ret1,...(SOLO()?{}:{ret2:c.ret2}),lifeTo:c.lifeTo,mode:c.mode,yearlyIncome:retTarget(c),stockReturnPct:c.returnPct,safeReturnPct:c.safePct,stockPctNewSavings:retEq(c),followsInvestorProfile:c.followProfile!==false,glidePath:c.glide!==false?`${c.glideDrop} points fewer stocks over the 10 years before retiring`:'off',blendedReturnPct:retBlend(c),mixCheck:retMixCheck(c),goodPoorRangePct:retRange(c),inflation:c.inflation,taxPct:c.taxPct,cppAge:c.cppAge,oasAge:c.oasAge,cpp1:c.cpp1,...(SOLO()?{}:{cpp2:c.cpp2}),saveMonthly:c.saveMonthly,saveTo:c.saveTo,strategy:c.strategy,meltTo:c.meltTo,raiseYear:c.raiseYear,raiseExtra:c.raiseExtra,downsize:c.downsize,accountsToday:(()=>{const P=retPools();return {rrsp:P.rr,tfsa:P.tf,nonRegistered:P.nr,bmoShares:P.bmo}})()}}catch(e){return null}})(),
  openTasks:S.tasks.filter(t=>!t.done).map(t=>({id:t.id,title:t.title})),categories:FLEXCATS.filter(c=>!NODBL.has(c))}}
function warrenUpdateRules(){const A=wAreas(),on=Object.entries(A).filter(([,v])=>v).map(([k])=>k);
  return `\n\nUPDATING THE TRACKER: If the user tells you a new fact or a decision about their money (a new balance, a payment they made, a new goal target, a bill that changed, units they bought, a task done), suggest tracker updates. Rules: only use numbers the user said in this chat (or simple arithmetic on them, explained); if anything is unclear (which card, which account, what amount, what date) ask a short question instead of suggesting; never suggest something they didn't ask for or clearly imply; use ids from TRACKER. Allowed areas: ${on.join(', ')||'none'}. Types:
{"type":"debt.update","id":"","changes":{"balance":0,"ratePct":0,"monthlyPayment":0}}
{"type":"debt.payment","id":"","amount":0,"date":"YYYY-MM-DD","fromSpending":false}  (logs a payment AND lowers the balance; don't also send debt.update for the same payment)
{"type":"debt.add","name":"","kind":"card|loc|loan|tax","owner":"${PK().join('|')}|Joint","balance":0,"ratePct":null,"monthlyPayment":0}
{"type":"goal.update","id":"","changes":{"target":0,"current":0,"due":"YYYY-MM-DD","name":""}}
{"type":"goal.add","name":"","target":0,"current":0,"due":"YYYY-MM-DD"}
{"type":"budget.update","changes":{${PK().map(k=>`"income.${k}":0`).join(',')},"bill:<bill name>":0,"transfer:<attack|emergency|house|invest>":0,"limit:<category>":0}}  (a bill set to null removes it)
{"type":"plan.choose","key":"aggressive|balanced|steady"}
{"type":"holding.update","id":"","changes":{"units":0,"price":0,"bookCost":0}}
{"type":"holding.add","account":"<one of accounts>","ticker":"","units":0,"price":0,"bookCost":0}
{"type":"contribution.add","account":"","amount":0,"date":"YYYY-MM-DD","kind":"deposit|withdrawal"}
{"type":"esop.update","person":"${PK().join('|')}","changes":{"sharesTotal":0,"sharesVested":0,"contribEmp":0,"contribMatch":0,"pct":0,"bbr":0}}
{"type":"retire.update","changes":{"ret1":65,${SOLO()?'':'"ret2":65,'}"lifeTo":95,"mode":"income|lifestyle|custom","custom":0,"returnPct":0,"inflation":0,"taxPct":0,"cppAge":65,"oasAge":65,"cpp1":0,${SOLO()?'':'"cpp2":0,'}"saveMonthly":0,"saveTo":"split|rrsp|tfsa","strategy":"standard|meltdown","meltTo":58000,"raiseExtra":0,"downsize":false,"downAge":0,"downAmount":0}}  (retirement planner settings; only keys that change. Slot 1 is ${esc(pname(A1))}${SOLO()?'':`, slot 2 is ${esc(pname(A2))}`})
{"type":"task.add","title":"","who":"${PK().join('|')}|Both","due":"YYYY-MM-DD"}  {"type":"task.done","id":""}  {"type":"task.update","id":"","title":"","who":"","due":"YYYY-MM-DD","note":""}  (only fields that change)
{"type":"debt.remove","id":""} {"type":"goal.remove","id":""} {"type":"holding.remove","id":""} {"type":"task.remove","id":""}  (only if they asked to remove it)
Put suggestions at the very end exactly like:
<<<UPDATES
[ ...JSON objects... ]
UPDATES>>>
Leave the block out if there is nothing to update. In your words, say in one short line what you suggest updating and that they can review it below; never claim it's already done.`}
function parseUpdates(text){const m=String(text||'').match(/<<<UPDATES\s*([\s\S]*?)\s*UPDATES>>>/);if(!m)return {clean:String(text||'').replace(/<<<UPDATES[\s\S]*$/,'').trim(),actions:[]};
  let arr=[];try{const j=JSON.parse(m[1].replace(/```(json)?/g,''));arr=Array.isArray(j)?j:[j]}catch(e){arr=[]}
  return {clean:String(text).replace(m[0],'').trim(),actions:arr.filter(a=>a&&typeof a==='object'&&a.type)}}
const num=v=>v===null||v===''||v===undefined?null:(isFinite(+v)?Math.round(+v*100)/100:null);
const findBy=(list,id,name)=>list.find(x=>x.id===id)||(name||id?list.find(x=>String(x.name||x.title||'').toLowerCase()===String(name||id).toLowerCase()):null);
/* turn suggestions into checked, human-readable rows */
function reviewUpdates(actions){const A=wAreas(),rows=[];
  const add=(a,label,now,after,opt={})=>rows.push({a,label,now,after,...opt});
  for(const a of actions){const area=areaOf(a.type);if(!area){continue}if(!A[area]&&!(area==='removals'&&false)){add(a,`${a.type} (switched off in "What Warren may update")`,null,null,{skip:true});continue}
    if(/\.remove$/.test(a.type)&&!A.removals){add(a,'Removing items is switched off',null,null,{skip:true});continue}
    try{switch(a.type){
      case 'debt.update':{const d=findBy(S.debts,a.id,a.name);if(!d){add(a,`Debt "${a.id}" not found`,null,null,{skip:true});break}
        const map={balance:'balance',ratePct:'rate',rate:'rate',monthlyPayment:'payment',payment:'payment'};for(const[k,v]of Object.entries(a.changes||{})){const f=map[k];if(!f)continue;const nv=num(v);if(nv==null)continue;
          add({...a,_one:{id:d.id,f,v:nv}},`${d.name}: ${f==='rate'?'interest rate':f==='payment'?'monthly payment':'balance'}`,f==='rate'?(d.rate??'—')+'%':$c(+d[f]||0),f==='rate'?nv+'%':$c(nv),{warn:f==='balance'&&nv>(+d.balance||0)*1.3?'That\'s a lot higher than now: double-check':f==='rate'&&(nv<0||nv>40)?'Unusual rate':''})}break}
      case 'debt.payment':{const d=findBy(S.debts,a.id,a.name),amt=num(a.amount);if(!d||!(amt>0)){add(a,'Payment: debt or amount unclear',null,null,{skip:true});break}
        add(a,`Log payment on ${d.name}${a.fromSpending?' (from spending money)':''}`,'—',`${$c(amt)} on ${a.date||todayStr()}`,{});
        add({type:'_note'},`${d.name}: balance`,$c(+d.balance||0),$c(Math.max(0,(+d.balance||0)-amt)),{info:true,warn:amt>(+d.balance||0)?'More than the balance':''});break}
      case 'debt.add':add(a,`New debt: ${a.name} (${a.kind||'loan'}${a.owner?', '+a.owner:''})`,'—',`${$c(num(a.balance)||0)}${a.ratePct!=null?' at '+a.ratePct+'%':''}`,{warn:S.debts.some(d=>d.name.toLowerCase()===String(a.name).toLowerCase())?'A debt with this name already exists':''});break;
      case 'debt.remove':{const d=findBy(S.debts,a.id,a.name);if(!d){add(a,'Debt to remove not found',null,null,{skip:true});break}add(a,`Remove debt: ${d.name}`,$c(+d.balance||0),'removed',{danger:true});break}
      case 'goal.update':{const g=findBy(S.goals,a.id,a.name);if(!g){add(a,`Goal "${a.id}" not found`,null,null,{skip:true});break}
        for(const[k,v]of Object.entries(a.changes||{})){if(!['target','current','due','name'].includes(k))continue;const nv=k==='due'||k==='name'?String(v):num(v);if(nv==null)continue;add({...a,_one:{id:g.id,f:k,v:nv}},`${g.name}: ${k==='current'?'saved so far':k}`,k==='due'||k==='name'?(g[k]||'—'):$c(+g[k]||0),k==='due'||k==='name'?nv:$c(nv))}break}
      case 'goal.add':add(a,`New goal: ${a.name}`,'—',`${$c(num(a.target)||0)}${a.due?' by '+a.due:''}`);break;
      case 'goal.remove':{const g=findBy(S.goals,a.id,a.name);if(!g){add(a,'Goal to remove not found',null,null,{skip:true});break}add(a,`Remove goal: ${g.name}`,$c(+g.current||0)+' saved','removed',{danger:true});break}
      case 'budget.update':{const st=S.settings||{};for(const[k,v]of Object.entries(a.changes||{})){const nv=v===null?null:num(v);
          if(k.startsWith('income.')){const who=k.slice(7);if(!isPerson(who)||nv==null)continue;add({type:'budget.one',k,v:nv},`Take-home pay: ${pname(who)}`,$c(+st.income?.[who]||0),$c(nv))}
          else if(k.startsWith('bill:')){const nm=k.slice(5),b=(st.fixed||[]).find(f=>f.name.toLowerCase()===nm.toLowerCase());if(nv==null&&!b)continue;add({type:'budget.one',k,v:nv},nv==null?`Remove bill: ${b.name}`:`Bill: ${b?.name||nm}`,b?$c(+b.amount||0):'new',nv==null?'removed':$c(nv),{danger:nv==null,skip:nv==null&&!A.removals})}
          else if(k.startsWith('transfer:')){const id=k.slice(9),p=(st.plan||[]).find(x=>x.id===id);if(nv==null)continue;add({type:'budget.one',k,v:nv},`Goal transfer: ${p?.name||id}`,$c(+p?.amount||0),$c(nv))}
          else if(k.startsWith('limit:')){const c=catKey(k.slice(6));if(!FLEX.has(c)||NODBL.has(c)){add(a,`Unknown spending category "${c}"`,null,null,{skip:true});continue}add({type:'budget.one',k:'limit:'+c,v:nv},`Spending limit: ${catName(c)}`,st.catBudgets?.[c]!=null?$c(st.catBudgets[c]):'none',nv==null?'none':$c(nv))}}break}
      case 'plan.choose':{const sx=STRATS.find(x=>x.key===a.key);if(!sx){add(a,'Unknown plan',null,null,{skip:true});break}const am=strategyAmounts(sx);add(a,`Debt plan: ${sx.name}`,STRATS.find(x=>x.key===S.settings?.strategy?.key)?.name||'none',`${sx.name}: ${$m(am.attack)}/mo extra to debt`);break}
      case 'holding.update':{const h=S.holdings.find(x=>x.id===a.id)||S.holdings.find(x=>(x.ticker||'').toUpperCase()===String(a.ticker||a.id).toUpperCase()&&(!a.account||x.account===a.account));if(!h){add(a,`Holding "${a.id}" not found`,null,null,{skip:true});break}
        const map={units:'units',price:'price',bookCost:'cost',cost:'cost'};for(const[k,v]of Object.entries(a.changes||{})){const f=map[k],nv=num(v);if(!f||nv==null)continue;add({...a,_one:{id:h.id,f,v:nv}},`${h.ticker} (${h.account}): ${f==='cost'?'book cost':f}`,f==='units'?String(h[f]??'—'):$c(+h[f]||0),f==='units'?String(nv):$c(nv))}break}
      case 'holding.add':add(a,`New holding: ${String(a.ticker||'').toUpperCase()} in ${a.account}`,'—',`${num(a.units)||0} units${a.price?' @ '+$c(num(a.price)):''}`,{warn:!ACCTS().includes(a.account)?'Unknown account: pick one in Investments after adding':''});break;
      case 'holding.remove':{const h=S.holdings.find(x=>x.id===a.id);if(!h){add(a,'Holding to remove not found',null,null,{skip:true});break}add(a,`Remove holding: ${h.ticker} (${h.account})`,`${h.units} units`,'removed',{danger:true});break}
      case 'contribution.add':add(a,`${a.kind==='withdrawal'?'Withdrawal from':'Contribution to'} ${a.account}`,'—',`${$c(num(a.amount)||0)} on ${a.date||todayStr()}`);break;
      case 'esop.update':{const e=(S.esop||[]).find(x=>x.person===a.person);if(!e){add(a,`${a.person}'s ESOP isn't set up`,null,null,{skip:true});break}
        for(const[k,v]of Object.entries(a.changes||{})){if(!['sharesTotal','sharesVested','contribEmp','contribMatch','pct','bbr'].includes(k))continue;const nv=num(v);if(nv==null)continue;add({...a,_one:{id:e.id,f:k,v:nv}},`${a.person}'s ESOP: ${{sharesTotal:'total shares',sharesVested:'vested shares',contribEmp:'your contributions',contribMatch:'employer match',pct:'contribution %',bbr:'BBR'}[k]}`,String(e[k]??'—'),String(nv))}break}
      case 'retire.update':{const c=retCfg(),RL={ret1:`${pname(A1)} retires at`,...(SOLO()?{}:{ret2:`${pname(A2)} retires at`}),lifeTo:'Plan until age',mode:'Target',custom:'Yearly spending in retirement',returnPct:'Expected return %',inflation:'Inflation %',taxPct:'Tax on withdrawals %',cppAge:'CPP starts at',oasAge:'OAS starts at',cpp1:`${pposs(A1)} CPP a month`,...(SOLO()?{}:{cpp2:`${pposs(A2)} CPP a month`}),saveMonthly:'Other retirement saving a month',saveTo:'Other saving goes to',strategy:'Withdrawal plan',meltTo:'Meltdown income target',raiseExtra:'Extra saving after an expected raise',downsize:'Downsize later',downAge:'Downsize at age',downAmount:'Money freed by downsizing'};for(const[k,v]of Object.entries(a.changes||{})){if(!RL[k])continue;const nv=k==='mode'?(['income','lifestyle','custom'].includes(v)?v:null):k==='strategy'?(['standard','meltdown'].includes(v)?v:null):k==='saveTo'?(['split','rrsp','tfsa'].includes(v)?v:null):k==='downsize'?!!v:num(v);if(nv==null)continue;const money=/^(custom|cpp1|cpp2|saveMonthly|raiseExtra|downAmount|meltTo)$/.test(k);
          add({type:'retire.one',k,v:nv},`Retirement: ${RL[k]}`,money?$c(+c[k]||0):String(c[k]??'—'),money?$c(nv):String(nv),{warn:/Retire$/.test(k)&&(nv<45||nv>72)?'Unusual age':''})}break}
      case 'task.add':add(a,'New checklist task','—',String(a.title||'').slice(0,80));break;
      case 'task.done':{const t=findBy(S.tasks,a.id,a.title);if(!t){add(a,'Task not found',null,null,{skip:true});break}add(a,`Tick off: ${t.title}`,'to do','done');break}
      case 'task.update':{const t=findBy(S.tasks,a.id,null);if(!t){add(a,'Task not found',null,null,{skip:true});break}
        for(const[k,l]of [['title','Task'],['who','Who'],['due','Due date'],['note','Notes']]){if(a[k]==null||a[k]===''&&k!=='due')continue;let v=String(a[k]).slice(0,k==='note'?500:160);if(k==='who'&&!isPerson(v)&&v!=='Both')continue;if(k==='due'&&v&&!/^\d{4}-\d{2}-\d{2}$/.test(v))continue;if(v===(t[k]||''))continue;add({type:'task.one',id:t.id,k,v},`${l}: ${t.title.slice(0,40)}`,t[k]||'—',v||'none')}break}
      case 'task.remove':{const t=findBy(S.tasks,a.id,a.title);if(!t){add(a,'Task not found',null,null,{skip:true});break}add(a,`Remove task: ${t.title}`,t.done?'done':'to do','removed',{danger:true});break}
    }}catch(err){add(a,'Could not read this suggestion',null,null,{skip:true})}}
  return rows}
function updCardHTML(mi){const m=chatMsgs[mi],rows=m.rows||[];if(!rows.length)return'';
  if(m.updState)return `<div class="small" style="margin-top:6px">${m.updState==='applied'?'✅ Updates applied. See the Inbox for details.':'Not applied.'}</div>`;
  const ok=rows.filter(r=>!r.skip&&!r.info);
  return `<div class="card" style="margin:8px 0 0;padding:12px;border:2px solid var(--blue)"><b>Warren suggests updating your tracker</b><div class="small muted">Nothing changes until you tap Apply.</div>
   <div style="margin-top:6px">${rows.map((r,i)=>`<label style="display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-top:1px solid var(--line);${r.skip?'opacity:.55;':''}${r.info?'padding-left:28px;':''}">${r.skip||r.info?'':`<input type="checkbox" data-wu="${mi}:${i}" ${r.danger?'':'checked'} style="width:20px;min-height:0;margin-top:2px;flex:none" aria-label="Apply ${esc(r.label)}">`}<span style="min-width:0"><span>${r.danger?'<b style="color:var(--coral)">⚠ </b>':''}${esc(r.label)}</span>${r.now!=null||r.after!=null?`<div class="small"><span class="muted">${esc(String(r.now??''))}</span> → <b>${esc(String(r.after??''))}</b></div>`:''}${r.warn?`<div class="small" style="color:var(--coral)">${esc(r.warn)}</div>`:''}${r.skip?'<div class="small muted">skipped</div>':''}${r.info?'<div class="small muted">follows from the payment</div>':''}</span></label>`).join('')}</div>
   ${ok.some(r=>r.danger)?'<div class="small" style="color:var(--coral);margin-top:4px">Removals are unticked: tick them only if you\'re sure.</div>':''}
   <div class="chips" style="margin-top:8px">${ok.length?`<button type="button" class="go" data-wuapply="${mi}">Apply selected</button>`:''}<button type="button" class="ghost" data-wuno="${mi}">Not now</button></div></div>`}
async function applyUpdates(mi){const m=chatMsgs[mi];if(!m?.rows)return;const sel=m.rows.filter((r,i)=>!r.skip&&!r.info&&$(`[data-wu="${mi}:${i}"]`)?.checked);if(!sel.length){toast('Nothing ticked');return}
  const undo=[],log=[];const st=S.settings||{};
  // budget changes are saved together, and still ask "this month or next month"
  const bud=sel.filter(r=>r.a.type==='budget.one');
  if(bud.length){const fields={income:{...(st.income||{})},fixed:clone(st.fixed||[]),plan:clone(st.plan||[]),catBudgets:{...(st.catBudgets||{})}};
    for(const r of bud){const {k,v}=r.a;if(k.startsWith('income.')&&isPerson(k.slice(7)))fields.income[k.slice(7)]=v;
      else if(k.startsWith('bill:')){const nm=k.slice(5).toLowerCase(),i=fields.fixed.findIndex(f=>f.name.toLowerCase()===nm);if(v==null){if(i>=0)fields.fixed.splice(i,1)}else if(i>=0)fields.fixed[i].amount=v;else fields.fixed.push({id:uid(),name:k.slice(5),amount:v})}
      else if(k.startsWith('transfer:')){const p=fields.plan.find(x=>x.id===k.slice(9));if(p)p.amount=v}
      else if(k.startsWith('limit:')){if(v==null)delete fields.catBudgets[k.slice(6)];else fields.catBudgets[k.slice(6)]=v}
      log.push({label:r.label,from:r.now,to:r.after,fmt:'text'})}
    const prev=pickBudget(st),w=await saveBudgetChange(fields);if(!w){toast('Budget changes not applied');log.length=0}else undo.push(()=>write('app/settings',w==='now'?prev:{pending:null},true))}
  const ret=sel.filter(r=>r.a.type==='retire.one');
  if(ret.length){const prev=S.settings?.retire||null,nx={...retCfg()};for(const r of ret){nx[r.a.k]=r.a.v;log.push({label:r.label,from:r.now,to:r.after,fmt:'text'})}
    try{await write('app/settings',{retire:nx},true);undo.push(()=>write('app/settings',{retire:prev},true))}catch(e){toast('Retirement changes not saved')}}
  for(const r of sel){const a=r.a;if(a.type==='retire.one')continue;try{switch(a.type){
    case 'debt.update':case 'goal.update':case 'holding.update':case 'esop.update':{const col={'debt.update':'debts','goal.update':'goals','holding.update':'holdings','esop.update':'esop'}[a.type];const {id,f,v}=a._one;
      const cur=(col==='debts'?S.debts:col==='goals'?S.goals:col==='holdings'?S.holdings:S.esop).find(x=>x.id===id);const old=cur?cur[f]:null;await write(`${col}/${id}`,{[f]:v},true);undo.push(()=>write(`${col}/${id}`,{[f]:old??null},true));break}
    case 'debt.payment':{const d=findBy(S.debts,a.id,a.name),amt=num(a.amount),pdate=a.date||todayStr(),before=+d.balance||0,after=Math.max(0,Math.round((before-amt)*100)/100),pid=uid();let txnId=null;
      if(a.fromSpending){const k=mKey(pdate);txnId='p'+uid();await write('txns/'+k,{items:[...monthTx(k),{id:txnId,date:pdate,desc:'Extra payment: '+d.name,amt,cat:'Extra debt payment',acct:'Debt payment',who:who(),manual:true,keep:true}]});undo.push(()=>write('txns/'+k,{items:monthTx(k).filter(x=>x.id!==txnId)}))}
      await write('payments/'+pid,{debtId:d.id,debtName:d.name,amount:amt,date:pdate,note:'Logged by Warren from chat',who:who(),balanceBefore:before,balanceAfter:after,at:Date.now(),fromSpend:!!a.fromSpending,txnId});await write('debts/'+d.id,{balance:after},true);
      undo.push(async()=>{await db.doc('payments/'+pid).delete();await write('debts/'+d.id,{balance:before},true)});break}
    case 'debt.add':{const id=uid(),data={name:String(a.name).slice(0,60),kind:['card','loc','loan','tax'].includes(a.kind)?a.kind:'loan',owner:a.owner||'Joint',balance:num(a.balance)||0,startBalance:num(a.balance)||0,rate:num(a.ratePct),payment:num(a.monthlyPayment)||0,group:a.kind==='card'||a.kind==='tax'?'attack':'later',order:50};await write('debts/'+id,data);undo.push(()=>db.doc('debts/'+id).delete());break}
    case 'goal.add':{const id=uid();await write('goals/'+id,{name:String(a.name).slice(0,60),target:num(a.target)||0,current:num(a.current)||0,due:a.due||''});undo.push(()=>db.doc('goals/'+id).delete());break}
    case 'holding.add':{const id=uid(),acct=ACCTS().includes(a.account)?a.account:(CORP?ACCTS()[0]:'Non-registered');await write('holdings/'+id,{account:acct,ticker:String(a.ticker||'').toUpperCase().slice(0,12),units:num(a.units)||0,price:num(a.price)||0,cost:num(a.bookCost)||0,currency:'CAD',market:'TSX',cls:'Other'});undo.push(()=>db.doc('holdings/'+id).delete());break}
    case 'contribution.add':{const id=uid();await write('contribs/'+id,{date:a.date||todayStr(),account:a.account,kind:a.kind==='withdrawal'?'withdrawal':'deposit',amount:num(a.amount)||0,note:'Logged by Warren from chat',who:who()});undo.push(()=>db.doc('contribs/'+id).delete());break}
    case 'plan.choose':{const sx=STRATS.find(x=>x.key===a.key),am=strategyAmounts(sx);const names={attack:'Extra to '+ccr(),emergency:'Emergency fund top-up',house:'Home fund / FHSA',invest:'Investing (TFSA / RRSP / FHSA)'};
      let plan=[...(S.settings.plan||[])];for(const k of Object.keys(names))if(!plan.some(p=>p.id===k))plan.push({id:k,name:names[k],amount:0});plan=plan.map(p=>names[p.id]?{...p,amount:am[p.id]}:p);
      const prev=pickBudget(S.settings),w=await saveBudgetChange({plan},{strategy:{key:sx.key,method:curMethod(),at:Date.now()}});if(w)undo.push(()=>write('app/settings',w==='now'?prev:{pending:null},true));else continue;break}
    case 'task.one':{const t=S.tasks.find(x=>x.id===a.id);const prev=t?.[a.k]??'';await write('tasks/'+a.id,{[a.k]:a.v,...(a.k==='due'?{remindedFor:''}:{})},true);undo.push(()=>write('tasks/'+a.id,{[a.k]:prev},true));break}
    case 'task.add':{const id=uid();await write('tasks/'+id,{title:String(a.title).slice(0,120),done:false,phase:9,order:Date.now(),...(isPerson(a.who)||a.who==='Both'?{who:a.who}:{}),...(/^\d{4}-\d{2}-\d{2}$/.test(a.due||'')?{due:a.due}:{})});undo.push(()=>db.doc('tasks/'+id).delete());break}
    case 'task.done':{const t=findBy(S.tasks,a.id,a.title);await write('tasks/'+t.id,{done:true,doneBy:pname(who())+' (via Warren)',doneAt:Date.now()},true);undo.push(()=>write('tasks/'+t.id,{done:false,doneBy:'',doneAt:0},true));break}
    case 'debt.remove':case 'goal.remove':case 'holding.remove':case 'task.remove':{const col={'debt.remove':'debts','goal.remove':'goals','holding.remove':'holdings','task.remove':'tasks'}[a.type],list=col==='debts'?S.debts:col==='goals'?S.goals:col==='holdings'?S.holdings:S.tasks,x=findBy(list,a.id,a.name||a.title);if(!x)break;const {id,...data}=x;await db.doc(`${col}/${id}`).delete();undo.push(()=>write(`${col}/${id}`,data));break}
    default:continue}
    if(a.type!=='budget.one')log.push({label:r.label,from:r.now,to:r.after,fmt:'text'})}catch(err){toast('One update failed: '+r.label)}}
  if(!log.length)return;
  m.updState='applied';drawChat();notify('Tracker updated from a chat with Warren',`${pname(who())} approved ${log.length} update${log.length===1?'':'s'}.`,log,'warren');logEntry(`applied ${log.length} update${log.length===1?'':'s'} suggested by Warren`);
  offerUndo(`${log.length} update${log.length===1?'':'s'} applied`,async()=>{for(const u of undo.reverse())await u();m.updState=null;drawChat()})}
document.addEventListener('click',e=>{const ap=e.target.closest('[data-wuapply]');if(ap){ap.disabled=true;applyUpdates(+ap.dataset.wuapply).finally(()=>{ap.disabled=false});return}
  const no=e.target.closest('[data-wuno]');if(no){const m=chatMsgs[+no.dataset.wuno];if(m){m.updState='dismissed';drawChat()}}});
document.addEventListener('change',async e=>{const c=e.target.closest?.('[data-warea]');if(!c)return;try{await write('app/settings',{warrenAreas:{...wAreas(),[c.dataset.warea]:c.checked}},true);toast('Saved')}catch(err){}});
function renderWarrenAreas(){const el=$('#wAreas');if(!el)return;const A=wAreas();el.innerHTML=WAREAS.map(([k,l])=>`<label class="small" style="display:flex;gap:8px;align-items:center;margin:4px 0"><input type="checkbox" data-warea="${k}" ${A[k]?'checked':''} style="width:18px;min-height:0">${esc(l)}</label>`).join('')}

document.addEventListener('click',e=>{if(!e.target.closest?.('[data-mainretry]')||!chatMsgs[chatMsgs.length-1]?.err)return;const q=chatMsgs[chatMsgs.length-2].content;chatMsgs=chatMsgs.slice(0,-2);$('#chatIn').value=q;$('#chatForm').requestSubmit()});
function drawChat(){$('#chat').innerHTML=chatMsgs.map((m,i)=>`<div class="msg ${m.role==='user'?'me':''}">${m.role==='user'?esc(m.content):mdLite(parseUpdates(m.content).clean)}${m.role!=='user'?updCardHTML(i):''}</div>${m.err&&m.retry&&i===chatMsgs.length-1?'<button type="button" class="ghost" data-mainretry style="margin:4px 0 10px">Try again</button>':''}`).join('');const cb=$('#chatBar');if(cb)cb.innerHTML=chatMsgs.length?`<div class="wbar"><button type="button" class="ghost small delnote" data-mainchatclear>🗑 Clear chat</button></div>`:''}
$('#chatForm').addEventListener('submit',async e=>{e.preventDefault();const q=$('#chatIn').value.trim();if(!q||!sample)return;$('#chatIn').value='';
  chatMsgs.push({role:'user',content:q});chatMsgs.push({role:'assistant',content:'Thinking…'});drawChat();
  const msgs=chatMsgs.slice(0,-1).filter((m,i,x)=>!m.err&&!x[i+1]?.err).map((m,i)=>({role:m.role,content:i===0?SYS+'\n\nDATA:\n'+JSON.stringify(snapshot())+'\n\nQUESTION: '+m.content:m.content}));
  msgs[msgs.length-1]={role:'user',content:msgs[msgs.length-1].content+(msgs.length>1?'':'')+'\n\nTRACKER (ids and current values):\n'+JSON.stringify(warrenContext())};
  try{const r=await sample(msgs,{cache:false,modelTier:'default',system:SYS+KID_STYLE+' If they ask for more detail, give it (up to 400 words).'+warrenUpdateRules(),maxTokens:2000,onText:({text})=>{chatMsgs[chatMsgs.length-1].content=text;drawChat()}});
    const last=chatMsgs[chatMsgs.length-1];last.content=r.text||'';const P=parseUpdates(last.content);if(P.actions.length)last.rows=reviewUpdates(P.actions)}
  catch(err){Object.assign(chatMsgs[chatMsgs.length-1],{content:warrenSays(err),err:true,retry:canRetry(err)})}
  drawChat()});
/* ---------- one category: its name and monthly limit ---------- */
let CATED=null;
function openCat(c){CATED=c;let d=$('#catDlg');if(!d){d=document.createElement('dialog');d.id='catDlg';d.className='sheet';d.setAttribute('aria-labelledby','cdT');document.body.append(d)}
  const lock=CATLOCK.has(c),lim=FLEX.has(c)&&!NODBL.has(c)&&spMonth===curMonth(),L=(spMonth===curMonth()?S.settings:budgetFor(spMonth))?.catBudgets?.[c],T=monthTx(spMonth).filter(t=>t.cat===c),v=T.filter(t=>!needsReview(t)).reduce((a,t)=>a+(+t.amt||0),0),n=T.length,nm=catName(c),own=nm!==c;
  d.innerHTML=`<div class="dlg"><div class="row" style="flex-wrap:nowrap"><h2 id="cdT" style="min-width:0;overflow-wrap:anywhere">${esc(nm)}</h2><button type="button" class="linkbtn" data-cdx>Close</button></div>
   <p class="small muted" style="margin:2px 0 0">${esc($m(v))}${L>0?` of ${esc($m(L))}`:''} in ${esc(mLabel(spMonth))}${own?` · was ${esc(c)}`:''}</p>
   ${lock?'<p style="margin:14px 0 0">The app counts on this category for its math, so its name stays the same.</p>':`<form id="catForm"><label>Name<span class="cd-n"><input id="cdName" maxlength="24" autocomplete="off" value="${esc(nm)}" aria-describedby="cdHelp cdErr"><small id="cdCnt" aria-hidden="true"></small></span></label>
   <p class="small muted" id="cdHelp" style="margin:-4px 0 0">${CORP||SOLO()?'':'Changes for both of you. '}Past spends, the limit and reports keep up. Statements still sort into it.${CORP?' HST and tax rules stay the same.':''}</p><p class="small" id="cdErr" role="alert" hidden></p>
   ${lim?`<label>Monthly limit<input id="cdLim" class="money" type="number" step="any" min="0" inputmode="decimal" value="${L??''}" placeholder="No limit"></label>`:''}
   <button type="submit" class="pri">Save</button></form>`}
   <div class="row dd-f">${n?`<button type="button" class="linkbtn" data-cdsee>See the ${n===1?'spend':n+' spends'}</button>`:'<span></span>'}${own&&!lock?'<button type="button" class="linkbtn" data-cdorig>Use original name</button>':''}</div></div>`;
  catCount();if(!d.open)d.showModal();$('#cdT').tabIndex=-1;$('#cdT').focus()}
function catCount(){const i=$('#cdName'),c=$('#cdCnt');if(i&&c)c.textContent=`${i.value.length} of 24`}
/* why a name can't be used, or '' */
function catNameProblem(c,n){if(!n)return 'Give it a name.';const l=n.toLowerCase();if(l===c.toLowerCase())return '';const o=[...new Set(CATS)].find(x=>x!==c&&(x.toLowerCase()===l||catName(x).toLowerCase()===l));return !o?'':catName(o).toLowerCase()===l?`You already have a category called ${catName(o)}.`:`${o} is the original name of ${catName(o)}. Pick another so they don't get mixed up.`}
async function renameCat(c,n){const prev=catName(c),val=n===c?'':n;if(prev===n)return true;const next={...(S.settings?.catNames||{}),[c]:val},back={...(S.settings?.catNames||{}),[c]:prev===c?'':prev};
  try{await write('app/settings',{catNames:next},true);logEntry(`renamed ${prev} to ${n}`).catch(()=>{});offerUndo(`Renamed to ${n}`,()=>write('app/settings',{catNames:back},true));return true}catch(e){return false}}
document.addEventListener('input',e=>{if(e.target.id==='cdName'){catCount();$('#cdErr').hidden=true}});
document.addEventListener('submit',async e=>{if(e.target.id!=='catForm')return;e.preventDefault();const c=CATED,n=$('#cdName').value.replace(/\s+/g,' ').trim(),bad=catNameProblem(c,n),li=$('#cdLim');
  if(bad){const x=$('#cdErr');x.textContent=bad;x.hidden=false;$('#cdName').focus();return}
  const cb={...(S.settings?.catBudgets||{})},old=+cb[c]||0,nv=li?+li.value||0:old;$('#catDlg').close();if(!await renameCat(c,n))return;
  if(li&&nv!==old){if(nv>0)cb[c]=nv;else delete cb[c];try{const w=await saveBudgetChange({catBudgets:cb});if(w==='now')toast('Limit saved')}catch(x){}}});
document.addEventListener('click',e=>{const T=e.target,o=T.closest?.('[data-catopen]');if(o){openCat(o.dataset.catopen);return}if(T.id==='catDlg'||T.closest?.('[data-cdx]')){$('#catDlg')?.close();return}
  if(T.closest?.('[data-cdorig]')){$('#catDlg').close();renameCat(CATED,CATED);return}
  if(T.closest?.('[data-cdsee]')){$('#catDlg').close();$('#txSearch').value=catName(CATED);renderSpending();const d=$('#txTable').closest('details'),st=d?.closest('.vstack');if(st&&!st.classList.contains('vs-list')&&!st.classList.contains('vs-off'))vsGo(st,d,'pick');if(d){d.open=true;if(st)vsLayout(st);setTimeout(()=>d.scrollIntoView({behavior:'smooth',block:'start'}),60)}}});
/* Today's "See all" on category limits always opens Spending on the current month */
for(const q of ['#watchAll','#watchLine'])$(q)?.addEventListener('click',()=>{spMonth=curMonth();const ms=$('#monthSel');if(ms)ms.value=spMonth});
$('#monthSel').addEventListener('change',e=>{spMonth=e.target.value;renderSpending();try{accSums()}catch(err){}const st=$('#v-spending .vstack');if(st)vsLayout(st)});
$('#txSearch').addEventListener('input',()=>renderSpending());

$('#sugg').addEventListener('click',e=>{const q=e.target.dataset?.q;if(q){$('#chatIn').value=q;$('#chatForm').requestSubmit()}});

/* statements → debt fields */
const GENW=['visa','mastercard','mc','world','elite','infinite','rewards','cash','back','select','plus','gold','platinum'];
function matchDebt(name){const words=String(name||'').toLowerCase().replace(/[^a-z ]/g,' ').split(/\s+/).filter(w=>w.length>1&&!['card','credit','account','the','bank','of','statement'].includes(w));
  /* brand words (e.g. "Visa") only count when the debt's own name has nothing more specific, so "Scotia Visa" isn't matched to "TD Visa" */
  let best=null,score=0;for(const d of S.debts.filter(d=>['card','loc','loan'].includes(d.kind))){const n=String(d.name).toLowerCase(),nw=n.replace(/[^a-z ]/g,' ').split(/\s+/).filter(w=>w.length>1);
    const spec=words.filter(w=>!GENW.includes(w)&&n.includes(w)).length,gen=words.filter(w=>GENW.includes(w)&&n.includes(w)).length,onlyGen=nw.every(w=>GENW.includes(w)||['card','credit'].includes(w));
    const unmatchedSpec=words.some(w=>!GENW.includes(w))&&!spec;const sc=spec?spec*10+gen:(onlyGen&&gen&&!unmatchedSpec)?gen:0;if(sc>score){score=sc;best=d}}return best}
function matchAcct(name){const words=String(name||'').toLowerCase().replace(/[^a-z ]/g,' ').split(/\s+/).filter(w=>w.length>1&&!['account','the','bank','of','statement'].includes(w));let best=null,score=0;for(const a of S.accounts){const n=(String(a.name)+' '+String(a.institution||'')).toLowerCase();const sc=words.filter(w=>n.includes(w)).length;if(sc>score){score=sc;best=a}}return best}
const stmtStamp=sm=>{const raw=/^\d{4}-\d{2}-\d{2}$/.test(sm?.statementDate||'')?sm.statementDate:'';
  /* a date after today is a misread (often the payment due date): use the upload, or every new spend would be skipped */
  if(!raw||raw>todayStr()){if(raw)toast(`The statement date read as ${raw}, which hasn't happened yet, so this balance counts as of today.`,6000);return {asOf:todayStr(),asOfAt:Date.now(),asOfSrc:'upload'}}
  return {asOf:raw,asOfAt:Date.parse(raw+'T23:59:59'),asOfSrc:'stmt'}};
let NEWDEBT=null;
function showNewDebtOffer(){const el=$('#newDebtOffer');if(!el)return;if(!NEWDEBT){el.hidden=true;el.innerHTML='';return}const n=NEWDEBT;el.hidden=false;
  el.innerHTML=`<div class="row"><div><b>Add "${esc(n.name)}" as a new debt?</b><div class="small muted">From the statement: ${$m(n.balance)}${n.rate?' at '+n.rate+'%':''}${n.payment?', minimum '+$m(n.payment):''}. You can check everything before saving.</div></div><span class="chips"><button type="button" class="go" id="ndAdd">Review &amp; add</button><button type="button" class="ghost" id="ndNo">Not mine</button></span></div>`}
document.addEventListener('click',e=>{if(e.target.closest('#acctAddDebt')){openDebtDialog(null);return}
  if(e.target.closest('#ndNo')){NEWDEBT=null;showNewDebtOffer();return}
  if(e.target.closest('#ndAdd')&&NEWDEBT){const n=NEWDEBT;NEWDEBT=null;showNewDebtOffer();openDebtDialog(null);const f=$('#debtForm');f.dfName.value=n.name;f.dfCat.value=n.cat;f.dfBal.value=n.balance;f.dfRate.value=n.rate;f.dfPay.value=n.payment;f.dfLimit.value=n.limit}});
/* ref = the account or card picked when uploading ('a:id' / 'd:id'). It wins over guessing from names, so two similar
   cards (e.g. a TD Visa each) never get each other's balance. */
function proposeFromStatement(acct,ref){
  const sm=STMTSUM;STMTSUM=null;if(!sm)return;
  const picked=String(ref||'')[0],pa=picked==='a'?linkObj(ref):null,pd=picked==='d'?linkObj(ref):null;
  const guessA=()=>pa||(pd?null:matchAcct(acct+' '+(sm.accountName||''))),guessD=()=>pd||(pa?null:matchDebt(acct+' '+(sm.accountName||'')));
  if(pa||(!pd&&(/chequing|checking|savings/i.test(sm.accountType||'')||(!guessD()&&guessA())))){const a=guessA();
    if(!a){notify(`Statement read: ${sm.accountName||acct}`,`Closing balance ${$m(sm.closingBalance)}. Add this account under Accounts to track it.`,[],'import');return}
    const items=[];if(sm.closingBalance!=null&&+sm.closingBalance!==+a.balance)items.push({path:'accounts/'+a.id,field:'balance',label:a.name+': balance (statement '+(sm.statementDate||'')+')',from:+a.balance,to:+sm.closingBalance});if(+sm.interestRate>0&&+sm.interestRate!==+a.rate)items.push({path:'accounts/'+a.id,field:'rate',label:a.name+': interest rate',from:a.rate,to:+sm.interestRate,fmt:'pct'});
    if(items.length)propose(`Update ${a.name} from its statement?`,'The statement shows newer figures than the app.',items,'import',()=>{write('accounts/'+a.id,{updated:sm.statementDate||todayStr(),...stmtStamp(sm)},true).catch(()=>{});if(a.linkGoal)setTimeout(()=>syncGoalFromAccounts(a.linkGoal),400)});return}
  const d=guessD();if(!d){const nm=String(sm.accountName||acct||'New card').slice(0,60);
    if(+sm.closingBalance>0){NEWDEBT={name:nm,cat:/line of credit|\bloc\b/i.test(nm)?'loc':/student|osap/i.test(nm)?'student':/car|auto|vehicle/i.test(nm)?'vehicle':/loan/i.test(nm)?'other':'card',balance:+sm.closingBalance,rate:+sm.interestRate||'',payment:+sm.minimumPayment||'',limit:+sm.creditLimit||''};
      notify(`New card or loan found: ${nm}`,`Closing balance ${$m(sm.closingBalance)}${sm.minimumPayment?', minimum '+$m(sm.minimumPayment):''}${sm.interestRate?', rate '+sm.interestRate+'%':''}. It isn't in your debts yet: tap "Review & add" on the Add statements page.`,[],'import');showNewDebtOffer();return}
    notify(`Statement read: ${nm}`,`Closing balance ${$m(sm.closingBalance)}. No matching debt found.`,[],'import');return}
  const items=[];const P='debts/'+d.id;
  if(+sm.closingBalance>=0&&sm.closingBalance!==''&&sm.closingBalance!=null&&+sm.closingBalance!==+d.balance)items.push({path:P,field:'balance',label:d.name+': balance (statement '+(sm.statementDate||'')+')',from:+d.balance,to:+sm.closingBalance});
  if(+sm.interestRate>0&&+sm.interestRate!==+d.rate)items.push({path:P,field:'rate',label:d.name+': interest rate',from:d.rate,to:+sm.interestRate,fmt:'pct'});
  if(+sm.minimumPayment>0&&+sm.minimumPayment!==+d.payment)items.push({path:P,field:'payment',label:d.name+': minimum payment',from:+d.payment,to:+sm.minimumPayment});
  if(+sm.creditLimit>0&&+sm.creditLimit!==+d.limit)items.push({path:P,field:'limit',label:d.name+': credit limit',from:d.limit??null,to:+sm.creditLimit});
  if(items.length)propose(`Update ${d.name} from its statement?`,`The statement shows newer figures than the app. Untick anything that looks wrong.`,items,'import',()=>{if(items.some(i=>i.field==='balance'))write(P,stmtStamp(sm),true).catch(()=>{})});
}

/* ---------- invest ---------- */
S.holdings=S.holdings||[];S.invest=S.invest||{};
const ACLS=['All-in-one ETF','Canadian stocks','US stocks','International stocks','Bonds','Cash / GIC / HISA','Other'];
const ACOL={'All-in-one ETF':'#3157ff','Canadian stocks':'#ff5d73','US stocks':'#8b5cf6','International stocks':'#00b8a9','Bonds':'#ffb703','Cash / GIC / HISA':'#3fbf5f','Other':'#868e96'};
const ACCTS=()=>CORP?['Corp investment account','Corp GIC / HISA','Corp-owned insurance (cash value)']:[...['FHSA','TFSA','RRSP'].flatMap(t=>PPL().map(p=>`${p.name} ${t}`)),...PPL().flatMap(p=>[`${p.name} ESOP`,`${p.name} ESOP (unvested)`]),...PPL().flatMap(p=>[`${p.name} Pension`,`${p.name} LIRA`]),'Non-registered','Corporation','Savings (HISA)'];
const QUIZ=[
 ['q1','If your long-term investments fell 30% in a year, you would…',['Sell to stop the losses','Hold and wait','Invest more while prices are low']],
 ['q2','Your investing experience',['None yet','Some (RRSP/TFSA funds)','Experienced']],
 ['q3','How secure is your future income?',['Uncertain','Fairly stable','Very secure (e.g. a tenured or staff position)']],
 ['q4','For money you won\'t touch for 15+ years, you care most about…',['Protecting it','A balance of growth and safety','Maximum long-term growth']]
];
const QUIZ_CORP=[
 ['q1','If the corporation\'s investments fell 30% in a year, it would…',['Sell to stop the losses','Hold and wait','Invest more while prices are low']],
 ['q2','When might the corporation need this money?',['Within 2 years (costs, taxes)','In 3–10 years (equipment, expansion)','Not for 10+ years (your retirement)']],
 ['q3','How steady is the business\'s income?',['Uneven or just starting','Fairly steady','Very steady contracts']],
 ['q4','For money it won\'t need for 10+ years, what matters most?',['Protecting it','A balance of growth and safety','Maximum long-term growth']]
];
const quizQ=()=>CORP?QUIZ_CORP:QUIZ;
const PROFILES=[[6,'Conservative',40],[8,'Balanced',60],[10,'Growth',80],[12,'Aggressive growth',95]];
function riskProfile(){const r=S.invest.risk||{};const vals=quizQ().map(q=>+r[q[0]]||0);if(vals.some(v=>!v))return null;const s=vals.reduce((a,b)=>a+b,0);const p=PROFILES.find(x=>s<=x[0]);return {score:s,name:p[1],equity:p[2]}}
const yrsUntil=y=>Math.max(0,y-new Date().getFullYear());
function ladderCorp(){
  const cra=S.debts.filter(d=>d.kind==='tax'&&(+d.balance||0)>0),other=S.debts.filter(d=>d.kind!=='tax'&&(+d.balance||0)>0),P=profMeta(PROFILE);
  const ty=Object.entries(S.taxstatus||{}).filter(([k])=>k.startsWith('Corporation-')),current=ty.length&&ty.every(([,v])=>/Filed|Assessed|Not required/.test(v));
  const float=(S.accounts||[]).reduce((a,x)=>a+(+x.balance||0),0),costs=(S.settings?.fixed||[]).reduce((a,f)=>a+(+f.amount||0),0);
  return [
   ['Get current with CRA','Every overdue T2 and HST return filed. Mark each year under Taxes, Filing status.',!!current],
   ['Set aside the tax you owe','Corporate tax and HST owing, kept in their own savings account so it is never spent.',current&&!cra.length],
   ['Keep an operating float','About 3 months of running costs in a business savings account.',costs>0&&float>=3*costs],
   ['Pay down corporate debts','Including any shareholder loan the corporation owes you.',!other.length&&!cra.length],
   ['Pay yourself','Salary or dividends, as planned with your accountant. Log them under Taxes.',(S.payouts||[]).length>0],
   ['Invest retained earnings','Keep passive income under $50,000 a year to protect the small-business tax rate.',false]
  ];
}
function ladder(){if(CORP)return ladderCorp();
  const g=id=>S.goals.find(x=>x.id===id)||{};
  const cards=S.debts.filter(d=>d.kind==='card'&&(+d.balance||0)>0),cra=S.debts.filter(d=>d.kind==='tax'&&(+d.balance||0)>0);
  const em=g('emergency'),fh=fhsaSum('current'),fht=fhsaSum('target');
  const loc=S.debts.find(d=>d.kind==='loc');
  return [
   ['Starter emergency fund','Keep at least $5,000 in a high-interest savings account so a surprise bill doesn\'t go on a card.',(+em.current||0)>=5000],
   ['Get the full employer match','An employer match on a share plan or pension is free money (often 25–50% of what you put in), a bigger return than paying off a 20% card.',S.esop.some(e=>esopType(e)==='match')?S.esop.filter(e=>esopType(e)==='match').every(e=>{const b=esopBest(e);return e.pct!==''&&e.pct!=null&&b&&esopCalc(e,+e.pct).match+1>=b.c.match}):true],
   ['Pay off credit cards','About 20% interest. Paying them off is a guaranteed 20% return, which no investment reliably beats.',!cards.length],
   ['Clear the CRA balances','CRA charges daily compound interest on what you owe.',!cra.length],
   [SOLO()?'Fill the FHSA':'Fill the FHSAs',`Tax-deductible going in and tax-free coming out for the house.${(()=>{try{const c=engCfg(),r=PK().map(k=>[k,engMarg(c,k)]).filter(x=>x[1]!=null).sort((a,b)=>b[1]-a[1])[0];return r?` ${pposs(r[0])} deduction is worth about ${Math.round(r[1]*100)}%.`:''}catch(e){return ''}})()}`,fht>0&&fh>=fht],
   ['Full emergency fund','3 months of essential costs.',(+em.current||0)>=(+em.target||0)],
   ['Home fund in safe investments','Money needed in 2–3 years goes in HISA, GICs or money-market funds, not stocks.',homeParts().total>=(+g('house').target||1)],
   [(()=>{let c={};try{c=retCfg()}catch(e){}const Y=new Date().getFullYear(),ys=[...new Set(PK().map((k,i)=>Y+(+(i?c.ret2:c.ret1)-+(i?c.age2:c.age1))))].sort();return `Invest for ${ys.join(' and ')}`})(),'RRSP (for whoever has the higher tax rate) and TFSAs with low-cost, diversified index funds.',false],
   ['Line of credit vs investing','At '+(loc?.rate??4.45)+'%, paying the line of credit down is a guaranteed return. Compare it with expected after-tax returns before investing extra.',loc?(+loc.balance||0)<=0:true]
  ];
}
function renderInvest(){
  const L=ladder();let cur=L.findIndex(x=>!x[2]);if(cur<0)cur=L.length-1;
  $('#ladder').innerHTML=L.map((s,i)=>`<div class="step ${s[2]?'done':i===cur?'now':''}"><div class="yr">Step ${i+1}</div><div class="dot"></div><div><b>${esc(s[0])}</b>${i===cur?' <span class="pill p-y">You are here</span>':s[2]?' <span class="pill p-g">Done</span>':''}<div class="small muted">${esc(s[1])}</div></div></div>`).join('');
  const r=S.invest.risk||{};
  {
    $('#riskQuiz').innerHTML=quizQ().map(q=>`<fieldset style="border:0;padding:0;margin:0 0 12px"><legend style="font-weight:700;margin-bottom:6px">${esc(q[1])}</legend><div class="chips">${q[2].map((o,i)=>`<button type="button" class="${+r[q[0]]===i+1?'pri':'ghost'}" data-rq="${q[0]}" data-rv="${i+1}">${esc(o)}</button>`).join('')}</div></fieldset>`).join('');
  }
  const p=riskProfile();
  $('#riskOut').innerHTML=p?`<div class="wi"><div class="small muted">${CORP?'The corporation\'s long-term profile':'Your long-term profile'}</div><div class="res">${esc(p.name)}</div><div class="small">Example long-term mix: about <b>${p.equity}% stocks / ${100-p.equity}% bonds and cash</b>. ${CORP?'This applies only to money the corporation won\'t need for 10+ years, not the float or the tax reserve.':'This applies only to retirement money, not the house fund.'}</div></div>`:'<p class="small muted">Answer all four to see your profile. Warren uses it.</p>';
  const g=id=>S.goals.find(x=>x.id===id)||{};
  const eq=p?p.equity:null;
  const B=CORP?[
   ['#3fbf5f','Operating float','Now','Business savings or HISA','3 months of running costs. 0% stocks: bills and payroll come from here.'],
   ['#ff5d73','Tax reserve','Until paid','Its own HISA','Corporate tax and HST you owe, set aside. Never invested.'],
   ['#ffb703','Retained earnings, medium term','3–10 yrs','GICs, bond ETFs','Money for equipment or expansion: safer investments or a cautious mix.'],
   ['#3157ff','Long-term, for your retirement','10+ yrs','Corp investment account',eq?`About ${eq}% stocks for the corporation's ${p.name} profile, low-fee and diversified. Keep passive income under $50,000 a year to protect the small-business tax rate.`:'Mostly diversified stock index funds. Take the corporation\'s profile quiz to tune it. Keep passive income under $50,000 a year.']
  ]:[
   ['#3fbf5f','Emergency fund','Now',`${$m(g('emergency').current)} of ${$m(g('emergency').target)}`,'High-interest savings. 0% stocks: it must be there when you need it.'],
   ['#ffb703','House',`~${homeYear()} · ${yrsUntil(homeYear())} yrs`,`${$m(homeParts().total)} of ${$m(g('house').target)}`,`Short horizon, so keep it safe: HISA ETFs, GICs or money-market funds inside ${SOLO()?'your FHSA':'your FHSAs'}. A market drop just before you buy could delay the purchase.`],
   ...(()=>{let c={};try{c=retCfg()}catch(e){}const Y=new Date().getFullYear();return PK().map((k,i)=>{const ry=Y+(+(i?c.ret2:c.ret1)-+(i?c.age2:c.age1));
     return [PCOLORS[i]||'#3157ff',`${pposs(k)} retirement`,`${ry} · ${yrsUntil(ry)} yrs`,'RRSP + TFSA',eq?`Long horizon: about ${eq}% stocks for your ${p.name} profile, broadly diversified and low-fee.`:'Long horizon: mostly diversified stock index funds. Take the profile quiz to tune it.']})})()
  ];
  $('#buckets').innerHTML=B.map(b=>`<div class="debt" style="--k:${b[0]}"><div class="row"><b>${esc(b[1])}</b><span class="pill">${esc(b[2])}</span></div><div class="small"><b>${esc(b[3])}</b></div><div class="small muted">${esc(b[4])}</div></div>`).join('');
  // holdings
  renderPortfolio();
  renderEsop();
  const ticks=S.invest.reviewed||{};
  renderInvCoach();
  $('#reviewList').innerHTML=(CORP?REVIEW_CORP:REVIEW).map(([cad,items])=>`<h3 style="margin-top:12px">${esc(cad)}</h3>`+items.map((t,i)=>{const id=cad[0]+i;return `<label class="task ${ticks[id]?'done':''}"><input type="checkbox" data-rv-id="${id}" ${ticks[id]?'checked':''}><span>${esc(t)}${ticks[id]?` <span class="muted small">· ${esc(ticks[id])}</span>`:''}</span></label>`}).join('')).join('');
}
const REVIEW_CORP=[
 ['Monthly',['Books up to date: bank and card transactions sorted','HST collected is set aside','Operating float still covers 3 months']],
 ['Quarterly',['Corporate tax instalments, if CRA asked for them','HST return, if you file quarterly','Passive income so far this year vs $50,000','Rebalance if any investment type is 5%+ off target']],
 ['Yearly',['T2 due 6 months after year-end; tax owing due 2–3 months after','T4 and T5 slips by the end of February','Salary vs dividend mix with your accountant','Minute book: record dividends and resolutions','Corporate-owned insurance still fits']]
];
const REVIEW=[
 ['Monthly',['Cash flow: did we hit the monthly spending budget?','Debt balances updated and the extra payment made','Automatic contributions went in (FHSA, TFSA, RRSP)','Read Warren\'s market review: anything that changes the plan?']],
 ['Quarterly',['Allocation drift: rebalance if any asset type is 5%+ off target','Fees: are we paying more than ~0.25% a year on funds?','Top investors\' 13F filings: themes worth researching','HISA and GIC rates: is the house money earning a competitive rate?']],
 ['Yearly',['Contribution room in CRA My Account (RRSP, TFSA, FHSA)','RRSP deadline (60 days into the year) and FHSA by Dec 31','Tax-loss harvesting in non-registered accounts','Re-take the risk quiz; update beneficiaries and insurance','Any expected income change (a new job, finishing training, incorporating): plan it with the accountant']]
];
$('#riskQuiz').addEventListener('click',async e=>{const b=e.target.closest('[data-rq]');if(!b)return;const risk={...(S.invest.risk||{}),[b.dataset.rq]:+b.dataset.rv};try{await write('app/invest',{...S.invest,risk})}catch(err){}});
$('#reviewList').addEventListener('change',async e=>{const id=e.target.dataset.rvId;if(!id)return;const reviewed={...(S.invest.reviewed||{})};if(e.target.checked)reviewed[id]=pname(who())+' '+new Date().toLocaleDateString('en-CA',{month:'short',day:'numeric'});else delete reviewed[id];try{await write('app/invest',{...S.invest,reviewed})}catch(err){}});
/* ---------- portfolio growth ---------- */
S.contribs=S.contribs||[];S.valhist=S.valhist||[];
const MARKETS=['TSX','US','Other'];
const fxRate=()=>+(S.invest.usdcad||1.38);
/* cash / GIC / HISA with no price: the amount is the value (entered under Units, or as Book cost if Units is left empty) */
const isCashH=h=>h.cls==='Cash / GIC / HISA'&&!(+h.price);
const hCur=h=>String(h.currency||(h.market==='US'?'USD':'CAD')).toUpperCase();
const hVal=h=>isCashH(h)?(+h.units||+h.cost||0):(+h.units||0)*(+h.price||0)*(hCur(h)==='USD'?fxRate():1);
const hCost=h=>isCashH(h)?(+h.cost||+h.units||0):(+h.cost||0);
const hDay=h=>h.prevClose&&h.price?(+h.price-(+h.prevClose))*(+h.units||0)*(hCur(h)==='USD'?fxRate():1):0;
const pct=(a,b)=>b?(a/b*100):0;
const sgn=v=>(v>=0?'+':'−')+$m(Math.abs(v));
/* Portfolio totals.
   value      = what's yours now (vested). Unvested employee-plan shares are reported separately (P.unvested).
   put in     = per account: logged deposits − withdrawals (+ starting balance); where nothing is logged, book cost.
                For an employee share plan with "Your contributions so far", that figure replaces the starting balance
                (which usually includes the employer match and growth) and monthly payroll entries after it are added.
   matched    = employer match logged (free money: counted as growth, never as money you put in). */
function contribSign(c){return c.kind==='withdrawal'?-1:c.kind==='match'?0:1}
/* Market change over the last N days: how much the investments moved, leaving out money you or an employer
   put in during that time. Uses the value the app saves each day. null when there's no saved day that far back. */
function mktSince(days,P){P=P||portfolio();const cut=new Date(Date.now()-days*864e5),cs=`${cut.getFullYear()}-${pad(cut.getMonth()+1)}-${pad(cut.getDate())}`;
  const v=[...(S.valhist||[])].filter(x=>x.id<=cs).sort((a,b)=>a.id<b.id?1:-1)[0];if(!v)return null;
  const g=x=>(+x.value||0)+(+x.locked||0)-(+x.contributed||0)-(+x.matched||0);
  return Math.round(((P.value+P.unvested-P.contributed-(v.matched!=null?P.matched:0))-g(v)))}
function portfolio(){
  const H=S.holdings,isU=h=>/\(unvested\)/i.test(h.account||'');
  const value=H.filter(h=>!isU(h)).reduce((a,h)=>a+hVal(h),0),unvested=H.filter(isU).reduce((a,h)=>a+hVal(h),0),cost=H.filter(h=>!isU(h)).reduce((a,h)=>a+hCost(h),0),day=H.reduce((a,h)=>a+hDay(h),0);
  const plans={},start={};for(const e of S.esop||[]){if(esopSplitMode(e)){for(const k of ESOP_SUBS){const n=esopSubAcct(e,k);plans[n]=e;start[n]={emp:k==='DPSP'?0:+(e.snap.cost?.[k]||0),match:k==='DPSP'?+(e.snap.cost?.DPSP||0):0,asOf:e.snap.lastPay}}}else if(+e.contribEmp>0){const n=esopAcct(e);plans[n]=e;start[n]={emp:+e.contribEmp||0,match:+e.contribMatch||0,asOf:e.contribAsOf}}}
  const counts=c=>{const e=plans[c.account];if(!e)return true;if(c.kind==='starting')return false;if(c.auto&&start[c.account].asOf&&c.date<=start[c.account].asOf)return false;return true};
  /* unvested shares sit with their plan account (a.unv) so growth compares like with like: what you put in vs all the shares it bought, match included */
  const acct={};H.forEach(h=>{const k=String(h.account||'').replace(/\s*\(unvested\)/i,''),a=acct[k]=acct[k]||{value:0,unv:0,cost:0,contrib:0,logged:false,matched:0};if(isU(h)){a.unv+=hVal(h);return}a.value+=hVal(h);a.cost+=hCost(h);
    /* pension funds: the employer's share of the cost (from the statement) is a match, not money you put in */if(h.pension&&h.mine!=null&&h.mine!==''&&hCost(h)>0)a.penMatch=(a.penMatch||0)+Math.max(0,hCost(h)-Math.min(hCost(h),+h.mine))});
  let matched=0;
  S.contribs.forEach(c=>{if(!counts(c))return;const a=acct[c.account]=acct[c.account]||{value:0,unv:0,cost:0,contrib:0,logged:false,matched:0};a.logged=true;if(c.kind==='match'){a.matched+=+c.amount||0;matched+=+c.amount||0}a.contrib+=contribSign(c)*(+c.amount||0);if(c.auto&&plans[c.account]){a.autoSince=(a.autoSince||0)+(+c.amount||0);a.autoFrom=a.autoFrom&&a.autoFrom<c.date?a.autoFrom:c.date}});
  for(const [k,st] of Object.entries(start)){const a=acct[k]=acct[k]||{value:0,unv:0,cost:0,contrib:0,logged:false,matched:0};a.logged=true;a.contrib+=st.emp;a.matched+=st.match;matched+=st.match}
  let contributed=0,growth=0,penMatched=0;const planMatched=matched;for(const a of Object.values(acct)){if(!a.logged&&a.penMatch){a.matched+=a.penMatch;matched+=a.penMatch;penMatched+=a.penMatch}a.basis=a.logged?a.contrib:a.cost-(a.penMatch||0);contributed+=a.basis;growth+=a.value+a.unv-a.basis}
  const loggedAll=Object.values(acct).every(a=>a.logged||!a.value);
  return {value,unvested,cost,day,contributed,matched,planMatched,penMatched,growth,acct,loggedAll};
}
/* ---------- chart hover: vertical guide, dots on each line and a value box (mouse, pen or finger) ---------- */
function chartHover(svg,{xs,series,label,top=10,bottom}){const fig=svg.parentElement;if(!fig)return;let tip=fig.querySelector('.ctip');if(!tip){tip=document.createElement('div');tip.className='ctip';tip.hidden=true;fig.appendChild(tip)}
  const NS='http://www.w3.org/2000/svg',g=document.createElementNS(NS,'g');g.setAttribute('class','chov');g.style.display='none';
  const H=svg.clientHeight||240,ln=document.createElementNS(NS,'line');ln.setAttribute('y1',top);ln.setAttribute('y2',bottom??H-24);ln.setAttribute('stroke','currentColor');ln.setAttribute('opacity','.35');ln.setAttribute('stroke-dasharray','3 3');g.appendChild(ln);
  const dots=series.map(se=>{const d=document.createElementNS(NS,'circle');d.setAttribute('r','5');d.setAttribute('fill',se.color);d.setAttribute('stroke','#fff');d.setAttribute('stroke-width','2');g.appendChild(d);return d});svg.appendChild(g);
  const show=ev=>{const r=svg.getBoundingClientRect(),px=(ev.touches?ev.touches[0].clientX:ev.clientX)-r.left;let i=0,best=1e9;xs.forEach((x,k)=>{const dd=Math.abs(x-px);if(dd<best){best=dd;i=k}});
    g.style.display='';ln.setAttribute('x1',xs[i]);ln.setAttribute('x2',xs[i]);series.forEach((se,k)=>{const v=se.vals[i];if(v==null){dots[k].style.display='none';return}dots[k].style.display='';dots[k].setAttribute('cx',xs[i]);dots[k].setAttribute('cy',se.y(v))});
    tip.innerHTML=`<b>${esc(label(i))}</b>`+series.filter(se=>se.vals[i]!=null).map(se=>`<div><span class="sw" style="background:${se.color}"></span>${esc(se.name)}: <b>${esc($m(se.vals[i]))}</b></div>`).join('');tip.hidden=false;
    const tw=tip.offsetWidth,left=xs[i]+14+tw>r.width?xs[i]-14-tw:xs[i]+14;tip.style.left=Math.max(4,left)+'px';tip.style.top=top+'px'};
  const hide=()=>{g.style.display='none';tip.hidden=true};
  svg.onpointermove=show;svg.onpointerdown=show;svg.onpointerleave=hide;svg.ontouchmove=e=>{show(e)};svg.style.touchAction='pan-y'}
function growthChart(){
  const pts=[...S.valhist].sort((a,b)=>a.id<b.id?-1:1).slice(-180);
  const s=$('#gChart');if(!s)return;const note=$('#gNote');
  if(note){const rb=pts.filter(p=>p.rebuilt);note.textContent=rb.length?`Before ${new Date(rb[rb.length-1].id+'T12:00').toLocaleDateString('en-CA',{month:'short',day:'numeric'})}: rebuilt from your share plan paydays and ${[...new Set((S.esop||[]).filter(e=>e.snap).map(e=>e.ticker))].join(', ')} month-end prices. Other holdings are shown flat before tracking began.`:''}
  if(pts.length<2){s.innerHTML=`<text x="50%" y="44%" text-anchor="middle" fill="currentColor" opacity=".55" font-size="14">The growth line appears</text><text x="50%" y="58%" text-anchor="middle" fill="currentColor" opacity=".55" font-size="14">after your second day of tracking.</text>`;return}
  const W=s.clientWidth||600,H=s.clientHeight||240,P={l:58,r:14,t:14,b:26},tot=p=>(+p.value||0)+(+p.locked||0);
  const t0=Date.parse(pts[0].id),t1=Date.parse(pts[pts.length-1].id)||t0+1,vmax=Math.max(...pts.map(p=>Math.max(tot(p),+p.contributed||0)))*1.05||1;
  const xd=p=>P.l+(t1>t0?(Date.parse(p.id)-t0)/(t1-t0):0)*(W-P.l-P.r),y=v=>P.t+(1-v/vmax)*(H-P.t-P.b);
  const line=f=>pts.map((p,i)=>`${i?'L':'M'}${xd(p).toFixed(1)},${y(f(p)).toFixed(1)}`).join('');
  const hasLock=pts.some(p=>+p.locked>0);
  const band=hasLock?line(tot)+[...pts].reverse().map(p=>`L${xd(p).toFixed(1)},${y(+p.value||0).toFixed(1)}`).join('')+'Z':'';
  const area=line(tot)+`L${xd(pts[pts.length-1]).toFixed(1)},${y(0)}L${xd(pts[0]).toFixed(1)},${y(0)}Z`;
  const ticks=[0,.5,1].map(f=>vmax*f),fd=id=>new Date(id+'T12:00').toLocaleDateString('en-CA',{month:'short',day:'numeric',year:W<520?undefined:'numeric'});
  s.innerHTML=`<defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00b8a9" stop-opacity=".28"/><stop offset="1" stop-color="#00b8a9" stop-opacity="0"/></linearGradient><pattern id="gl" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#ffb703" fill-opacity=".22"/><line x1="0" y1="0" x2="0" y2="6" stroke="#ffb703" stroke-opacity=".55" stroke-width="2"/></pattern></defs>
  ${ticks.map(t=>`<line x1="${P.l}" x2="${W-P.r}" y1="${y(t)}" y2="${y(t)}" stroke="currentColor" opacity=".1"/><text x="${P.l-6}" y="${y(t)+4}" text-anchor="end" font-size="12" fill="currentColor" opacity=".6">${esc(W<520?'':$m(t))}</text>`).join('')}
  <path d="${area}" fill="url(#ga)"/>${band?`<path d="${band}" fill="url(#gl)"/>`:''}<path d="${line(p=>+p.contributed||0)}" fill="none" stroke="#8b5cf6" stroke-width="2.5" stroke-dasharray="6 5"/>
  <path d="${line(tot)}" fill="none" stroke="#00b8a9" stroke-width="3" stroke-linejoin="round"/>${pts.length<40?pts.map(p=>`<circle cx="${xd(p).toFixed(1)}" cy="${y(tot(p)).toFixed(1)}" r="${p.rebuilt?3:4}" fill="#00b8a9"/>`).join(''):''}
  <text x="${P.l}" y="${H-6}" font-size="12" fill="currentColor" opacity=".6">${esc(fd(pts[0].id))}</text><text x="${W-P.r}" y="${H-6}" text-anchor="end" font-size="12" fill="currentColor" opacity=".6">${esc(fd(pts[pts.length-1].id))}</text>`;
  const lg=$('#gLegend');if(lg)lg.innerHTML=`<span><i style="background:#00b8a9"></i>Worth (everything)</span>${hasLock?'<span><i class="lk"></i>Locked shares</span>':''}<span><i class="dash"></i>Money you put in</span>`;
  chartHover(s,{xs:pts.map(xd),top:P.t,bottom:H-P.b,label:i=>new Date(pts[i].id+'T12:00').toLocaleDateString('en-CA',{month:'short',day:'numeric',year:'numeric'}),series:[{name:'Worth',color:'#00b8a9',vals:pts.map(tot),y},...(hasLock?[{name:'Locked',color:'#ffb703',vals:pts.map(p=>+p.locked||0),y:v=>y(v)}]:[]),{name:'Put in',color:'#8b5cf6',vals:pts.map(p=>+p.contributed||0),y}]});
}
/* rebuild the growth line from a share plan's first payday: paydays from the plan schedule, the month-end share
   price, and the statement's exact share counts (shares are scaled to match them). Points recorded before the
   rebuild are replaced; other holdings are added flat at today's value and book cost. */
let histBuilding=false;
async function rebuildGrowth(force){if(histBuilding||!db||!S.canWrite||!window.OMP?.history)return;const plans=(S.esop||[]).filter(e=>esopType(e)==='match'&&e.payFreq&&e.firstDeduction&&e.ticker&&e.snap);if(!plans.length)return;
  const key=plans.map(e=>e.id+':'+e.snap.asOf).join('|');if(!force&&(S.settings?.histKey===key))return;histBuilding=true;
  try{const today=todayStr(),pts={};
    const P=portfolio(),planNow={v:0,l:0,c:0};
    for(const e of plans){const h=await OMP.history(e.ticker,e.market||'TSX');const mon={};for(const m of h?.monthly||[])mon[m.d.slice(0,7)]=+m.c;
      const sched=esopSchedule(e,today),snap=e.snap,ad=snap.asOf,lastPay=snap.lastPay;
      const priceAt=d=>{if(d===today)return esopPrice(e);if(d===ad)return +snap.price||esopPrice(e);const k=d.slice(0,7),prevK=ymAdd(k,-1),a=mon[prevK]??mon[k],b=mon[k]??a;if(a==null)return esopPrice(e);const days=new Date(+d.slice(0,4),+d.slice(5,7),0).getDate(),f=(+d.slice(8,10))/days;return a+(b-a)*f};
      const bought=sched.filter(p=>p.date<=lastPay).map(p=>({d:p.date,RRSP:p.RRSP/priceAt(p.date),TFSA:p.TFSA/priceAt(p.date),DPSP:p.match/priceAt(p.date),emp:p.emp}));
      const fit={};for(const k of ESOP_SUBS){const m=bought.reduce((a,x)=>a+x[k],0);fit[k]=m?(+snap.shares[k]||0)/m:1}
      const dates=new Set([ad,today]);for(let k=e.firstDeduction.slice(0,7);k<today.slice(0,7);k=ymAdd(k,1)){const end=isoD(new Date(+k.slice(0,4),+k.slice(5,7),0));if(end>=e.firstDeduction&&end<ad)dates.add(end)}
      for(const d of dates){const pr=priceAt(d);let sh;if(d<=ad){sh={RRSP:0,TFSA:0,DPSP:0};for(const x of bought)if(x.d<=d)for(const k of ESOP_SUBS)sh[k]+=x[k]*fit[k]}else sh=esopSubShares(e,d);
        const vest=esopVestedOn(e,d),put=sched.filter(p=>p.date<=d).reduce((a,p)=>a+p.emp,0),o=pts[d]=pts[d]||{value:0,locked:0,contributed:0};
        o.value+=(sh.RRSP+sh.TFSA+(vest?sh.DPSP:0))*pr;o.locked+=(vest?0:sh.DPSP)*pr;o.contributed+=put}
      const shNow=esopSubShares(e),pr=esopPrice(e),vest=esopVestedOn(e,today);planNow.v+=(shNow.RRSP+shNow.TFSA+(vest?shNow.DPSP:0))*pr;planNow.l+=(vest?0:shNow.DPSP)*pr;planNow.c+=sched.reduce((a,p)=>a+p.emp,0)}
    const other={v:Math.max(0,P.value-planNow.v),l:Math.max(0,P.unvested-planNow.l),c:Math.max(0,P.contributed-planNow.c)};
    const rebuilt=Object.keys(pts).sort();for(const d of rebuilt){const o=pts[d];const data={value:Math.round(o.value+other.v),locked:Math.round(o.locked+other.l),contributed:Math.round(o.contributed+other.c),...(d<today?{rebuilt:true}:{})};await write('valhist/'+d,data)}
    for(const v of S.valhist)if(v.id<today&&!pts[v.id]&&v.id>=rebuilt[0]){try{await db.doc('valhist/'+v.id).delete()}catch(err){}}
    for(const v of S.valhist)if(v.id<rebuilt[0]&&!v.rebuilt){/* older than any share plan: keep */}
    await write('app/settings',{histKey:key},true)}catch(err){console.warn('rebuild',err)}finally{histBuilding=false}}
const gro=new ResizeObserver(()=>growthChart());
function project(start,monthly,rate,years){let v=start;for(let m=0;m<years*12;m++)v=v*(1+rate/12)+monthly;return v}
function renderPortfolio(){
  const P=portfolio(),p=riskProfile();
  const asOf=S.holdings.map(h=>h.priceAsOf).filter(Boolean).sort().pop();
  const mkt=P.growth-P.matched;
  $('#gTiles').innerHTML=[['t3','What it\'s worth now',$m(P.value),(P.unvested?`+ ${$m(P.unvested)} locked shares (yours once they vest) · `:'')+(asOf?'prices from '+asOf:'add what you own below')],['t1','Money you put in',$m(P.contributed),P.loggedAll?'your own deposits, minus anything taken out':'deposits logged, or book cost where none are logged'],[mkt>=0?'t2':'t4','Market change',sgn(mkt)+(P.contributed?` (${mkt>=0?'+':''}${pct(mkt,P.contributed).toFixed(1)}%)`:''),P.contributed?`today ${sgn(P.day)}${(()=>{const w=mktSince(7,P),m=mktSince(30,P);return (w!=null?` · week ${sgn(w)}`:'')+(m!=null?` · month ${sgn(m)}`:'')})()}`:'log contributions to see this'],['t2','Employer match',$m(P.matched),P.penMatched?`${$m(P.planMatched)} share plans + ${$m(P.penMatched)} pensions, on top of your own`:P.matched?'free money from share plans, on top of your own':'none yet']].map(t=>`<div class="tile ${t[0]}"><div class="k">${esc(t[1])}</div><div class="v">${esc(t[2])}</div><div class="k" style="font-weight:500">${esc(t[3])}</div></div>`).join('');
  growthChart();gro.observe($('#gChart'));
  const A=Object.entries(P.acct).sort((a,b)=>b[1].value-a[1].value);
  /* each row: worth now (+ unvested), what you put in, and the gain = everything it holds − what you put in */
  $('#gAccts').innerHTML=A.map(([n,a])=>{const g=a.value+a.unv-a.basis;return `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><div class="row"><b>${esc(n)}</b><span class="num">${esc($m(a.value))} ${a.value+a.unv>0?`<span class="pill ${g>=0?'p-g':'p-r'}">${esc(sgn(g))}</span>`:`<span class="pill p-y">${esc($m(a.contrib))} cash to invest</span>`}</span></div>
    ${a.value+a.unv>0?`<div class="small muted">${(()=>{const e=(S.esop||[]).find(x=>n===esopAcct(x));if(!e||esopType(e)!=='match')return'';const f=esopSplitFrac(e).blend,pc=v=>Math.round(v*100)+'%';return `${[['RRSP',f.rr],['TFSA',f.tf],['EPSP',f.nr]].filter(x=>x[1]>.005).map(([l,v])=>l+' '+pc(v)).join(' · ')} · `})()}${a.unv?`+ ${esc($m(a.unv))} unvested · `:''}${a.logged?'you put in':'book cost'} ${esc($m(a.basis))}${a.matched?` · employer match ${esc($m(a.matched))}`:''}</div>${a.matched?(()=>{const g=a.value+a.unv-a.basis,mk=g-a.matched;return `<div class="small muted">Gain ${esc((g<0?'−':'+')+$m(Math.abs(g)))} = free money from the employer match ${esc('+'+$m(a.matched))} ${mk<0?'−':'+'} share-price change ${esc($m(Math.abs(mk)))}.${a.autoSince?` <b>Note:</b> ${esc($m(a.autoSince))} of payroll and match was logged automatically since ${esc(a.autoFrom)}. If your share count hasn't been updated since then, those shares aren't in the value yet, which makes the price change look worse than it is. Update the share count from EquatePlus to fix.`:''}</div>`})():''}`:''}</div>`}).join('')||'<p class="muted small">No accounts yet.</p>';
  /* long-term money only: FHSA is house money (spent when you buy), so it's left out; ESOP payroll keeps going in every month */
  const fhsa=S.holdings.filter(h=>/FHSA/i.test(h.account||'')).reduce((a,h)=>a+hVal(h),0),startV=P.value+P.unvested-fhsa;
  const planInv=+((S.settings?.plan||[]).find(x=>x.id==='invest')?.amount||0),clash=esopBudgetClash(),esopMo=esopTotalMonthly(),monthly=(clash?0:planInv)+esopMo,RY=(()=>{let c={};try{c=retCfg()}catch(e){}const Y=new Date().getFullYear();return [...new Set(PK().map((k,i)=>Y+(+(i?c.ret2:c.ret1)-+(i?c.age2:c.age1))))].sort((a,b)=>a-b)})(),yrs=yrsUntil(RY[0]),yrs2=yrsUntil(RY[RY.length-1]);
  $('#gProj').innerHTML=`<div class="small muted">Starting from ${esc($m(startV))}${fhsa?` (leaves out ${esc($m(fhsa))} in FHSAs, which is house money)`:''} and adding ${esc($m(monthly))} a month: ${esopMo?`${esc($m(esopMo))} through the share plan (you + match, every payday)`:''}${esopMo&&planInv&&!clash?' + ':''}${planInv&&!clash?`${esc($m(planInv))} from Budget setup → Investing`:''}${!monthly?'nothing yet (set it under Budget setup → Investing)':''}. Nobody knows the future, so we show three speeds of growth.</div>
   <div class="grid g3" style="margin-top:8px">${[[.04,'Slow: 4%'],[.06,'Medium: 6%'],[.08,'Fast: 8%']].map(([r,l])=>`<div class="card" style="padding:12px;box-shadow:none"><div class="small muted">${l} a year</div><div class="num" style="font-size:var(--fe,20px)">${esc($m(project(startV,monthly,r,yrs)))}</div><div class="small muted">by ${RY[0]}${RY.length>1?` · ${esc($m(project(startV,monthly,r,yrs2)))} by ${RY[RY.length-1]}`:''}</div></div>`).join('')}</div>
   <p class="small muted" style="margin:6px 0 0">A guess, not a promise: real growth goes up and down every year, and fees, taxes and rising prices aren't included.</p>`;
  // donut by asset type
  const H=S.holdings,tot=P.value+P.unvested,by={};H.forEach(h=>{by[h.cls||'Other']=(by[h.cls||'Other']||0)+hVal(h)});
  const ent=Object.entries(by).filter(e=>e[1]>0).sort((a,b)=>b[1]-a[1]);let acc=0;const rr=70,C=2*Math.PI*rr;
  $('#hDonut').innerHTML=`<circle cx="100" cy="100" r="${rr}" fill="none" stroke="var(--soft)" stroke-width="30"/>`+ent.map(([c,v])=>{const len=v/tot*C,s=`<circle cx="100" cy="100" r="${rr}" fill="none" stroke="${ACOL[c]||'#868e96'}" stroke-width="30" stroke-dasharray="${Math.max(0,len-1.5).toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-acc).toFixed(1)}" transform="rotate(-90 100 100)"/>`;acc+=len;return s}).join('')+`<text x="100" y="98" text-anchor="middle" font-family="Space Grotesk" font-weight="700" font-size="22" fill="currentColor">${esc($m(tot))}</text><text x="100" y="120" text-anchor="middle" font-size="12" fill="currentColor" opacity=".6">invested</text>`;
  $('#hLeg').innerHTML=ent.map(([c,v])=>`<div class="r"><span class="sw" style="background:${ACOL[c]||'#868e96'}"></span><span>${esc(c)}</span><span class="num">${(v/tot*100).toFixed(0)}%</span></div>`).join('')||'<p class="muted small">No holdings yet. Tap Add holding.</p>';
  const stockPct=tot?ent.filter(([c])=>/stocks|All-in-one/.test(c)).reduce((a,[,v])=>a+v,0)/tot*100:0;
  $('#hStats').innerHTML=tot?`<div class="tile t3"><div class="k">How much is in stocks</div><div class="v">${stockPct.toFixed(0)}%</div><div class="k">${p?`Your target for long-term money: about ${p.equity}%`:'<a href="#research" data-openacc="sumProfile" style="color:#fff;text-decoration:underline">Answer 4 quick questions</a> to get your target'}</div></div>`:'';
  renderHoldList();
  // contributions
  const cs=[...S.contribs].sort((a,b)=>a.date<b.date?1:-1);
  $('#cList').innerHTML=cs.length?`<table class="stack"><thead><tr><th>Date</th><th>Account</th><th>Type</th><th class="n">Amount</th><th></th></tr></thead><tbody>${cs.slice(0,SHOWALL.has('contribs')?100:5).map(c=>`<tr><td class="num">${esc(c.date)}</td><td>${esc(c.account)}</td><td>${esc({deposit:'Deposit',withdrawal:'Withdrawal',starting:'Starting balance',match:'Employer match'}[c.kind]||c.kind)}${c.note?`<div class="small muted">${esc(c.note)}</div>`:''}</td><td class="n num" style="color:${c.kind==='withdrawal'?'#e23c55':'inherit'}">${c.kind==='withdrawal'?'−':''}${esc($c(c.amount))}</td><td>${X('contribs/'+c.id,'contribution')}</td></tr>`).join('')}</tbody></table>${showAllBtn('contribs',5,Math.min(cs.length,100),'entries')}`:'<p class="muted small">Log each deposit into an investment account. For money you already had invested, add one "Starting balance" entry per account.</p>';
  autoPrices();if(autoTried&&!priceBusy)snapValue();
}
async function snapValue(){
  if(!db||!S.canWrite)return;const P=portfolio(),d=todayStr(),cur=S.valhist.find(v=>v.id===d);
  const data={value:Math.round(P.value),locked:Math.round(P.unvested),contributed:Math.round(P.contributed),matched:Math.round(P.matched||0)};
  if(cur&&cur.value===data.value&&cur.contributed===data.contributed&&cur.locked===data.locked&&cur.matched===data.matched)return;
  try{await write('valhist/'+d,data)}catch(e){}
}
let priceBusy=false,autoTried=false;
async function updatePrices(auto){
  const list=S.holdings.filter(h=>h.ticker&&h.cls!=='Cash / GIC / HISA');if(!list.length){if(!auto)toast('Add tickers first');snapValue();return}
  if(priceBusy)return;priceBusy=true;const chg=[];const b=$('#hPrices');b.disabled=true;b.textContent='Updating prices…';let n=0,missing=[];
  try{
    if(window.OMP?.prices){const r=await window.OMP.prices(list.map(h=>({ticker:h.ticker,market:h.market||'TSX'})));
      if(r.usdcad&&Math.abs(r.usdcad-fxRate())>.0001)await write('app/invest',{...S.invest,usdcad:r.usdcad});
      for(const h of list){const q=r.quotes?.[String(h.ticker).toUpperCase()];if(q){chg.push({label:`${h.ticker} (${h.account})`,from:+h.price||null,to:+q.price});await write('holdings/'+h.id,{price:+q.price,prevClose:q.prevClose??null,currency:q.currency||'',priceAsOf:q.asOf||todayStr()},true);n++}else missing.push(h)}}
    else missing=list;
    if(missing.length&&!auto&&sample){const res=await sample.json(`Look up the latest market price for each ticker (TSX unless marked US). Return ONLY JSON like {"XEQT":{"price":34.12,"currency":"CAD","asOf":"YYYY-MM-DD"}}. Tickers: ${missing.map(h=>h.ticker+(h.market==='US'?' (US)':'')).join(', ')}`,{web:true,maxSearches:Math.min(8,missing.length+2)});
      for(const h of missing){const q=res?.[h.ticker];if(q&&+q.price>0){await write('holdings/'+h.id,{price:+q.price,currency:q.currency||'',priceAsOf:q.asOf||todayStr()},true);n++}}}
    if(!auto){toast(n?`Updated ${n} price${n===1?'':'s'}: ${[...new Set(list.map(h=>h.ticker))].join(', ')}`:'No prices found. Check the tickers and market');if(chg.length)notify('Prices updated',`Latest delayed market prices for ${[...new Set(chg.map(c=>c.label.split(' ')[0]))].join(', ')}${window.OMP?.prices?' and the US-dollar rate':''}. Values and growth now use these.`,chg,'prices')}
  }catch(e){if(!auto)toast('Price update failed. Try again later')}
  priceBusy=false;b.disabled=false;b.textContent='Update prices';setTimeout(snapValue,500);
}
function autoPrices(){if(autoTried||!S.holdings.length)return;autoTried=true;const stale=S.holdings.some(h=>h.ticker&&h.cls!=='Cash / GIC / HISA'&&h.priceAsOf!==todayStr());if(stale&&window.OMP?.prices)updatePrices(true);else snapValue()}
$('#hPrices').addEventListener('click',()=>updatePrices(false));
$('#hAdd').addEventListener('click',()=>openHold(null));
/* ---------- holdings list: grouped by account; tap one to edit it in a pop-up ----------
   Share-plan rows come from the share plan card and are edited there. */
const holdMine=h=>{const c=hCost(h);if(h.mine!=null&&h.mine!==''&&c>0)return Math.min(c,+h.mine);if(!(c>0)||isCashH(h))return c;if(/-dp$/.test(String(h.id||''))||/DPSP/i.test(h.account||''))return 0;
  const m=/^esop-(.+)-(v|u)$/.exec(String(h.id||''));if(m){const e=(S.esop||[]).find(x=>x.id===m[1]),em=+e?.contribEmp||0,mt=+e?.contribMatch||0;if(em+mt>0)return Math.round(c*em/(em+mt)*100)/100}return c};
const holdPlan=h=>{const m=/^esop-(.+)-(v|u|rr|tf|dp)$/.exec(String(h.id||''));return m?(S.esop||[]).find(e=>e.id===m[1])||{id:m[1],missing:true}:null};
const holdMissing=h=>!isCashH(h)&&h.cls!=='Cash / GIC / HISA'&&(!(+h.units)||!(+h.price));
function renderHoldList(){const el=$('#hList');if(!el)return;const H=S.holdings||[];
  if(!H.length){el.innerHTML='<p class="muted small">Nothing here yet. Tap <b>Add holding</b>, or <b>Import from statement</b> and we fill it in for you.</p>';return}
  const G={};for(const h of H){const k=String(h.account||'Other').replace(/\s*\(unvested\)/i,'');(G[k]=G[k]||[]).push(h)}
  const groups=Object.entries(G).map(([k,L])=>[k,L.sort((a,b)=>hVal(b)-hVal(a)),L.reduce((a,h)=>a+hVal(h),0)]).sort((a,b)=>b[2]-a[2]);
  const n=v=>(+v||0).toLocaleString('en-CA',{maximumFractionDigits:4});
  const PP=portfolio(),gAll=H.filter(h=>!/\(unvested\)/i.test(h.account||'')&&!holdMissing(h)&&(isCashH(h)||hCost(h)>0)).reduce((a,h)=>a+hVal(h)-holdMine(h),0)+H.filter(h=>/\(unvested\)/i.test(h.account||'')&&!holdMissing(h)&&hCost(h)>0).reduce((a,h)=>a+hVal(h)-holdMine(h),0),wk=mktSince(7,PP),mo=mktSince(30,PP);
  const sumLine=`<div class="hsum"><span><b class="${gAll>=0?'pos':'neg'}">${esc(sgn(Math.round(gAll)))}</b> yours</span><span><b class="${PP.day>=0?'pos':'neg'}">${esc(sgn(Math.round(PP.day)))}</b> today</span>${wk!=null?`<span><b class="${wk>=0?'pos':'neg'}">${esc(sgn(wk))}</b> this week</span>`:''}${mo!=null?`<span><b class="${mo>=0?'pos':'neg'}">${esc(sgn(mo))}</b> this month</span>`:''}</div>`;
  el.innerHTML=sumLine+`<div class="hhead"><span>Holding</span><span>Units × price</span><span class="n">Value</span><span class="n">Gain</span></div>`+groups.map(([k,L,tot])=>`<div class="hgroup"><div class="hg-h"><b>${esc(k)}</b><span class="num">${esc($m(tot))}</span></div>${L.map(h=>{const v=hVal(h),g=v-hCost(h),pl=holdPlan(h),unv=/\(unvested\)/i.test(h.account||''),cash=isCashH(h)||h.cls==='Cash / GIC / HISA',miss=holdMissing(h);
    const qty=cash?`Cash ${esc($m(+h.units||+h.cost||0))}`:`${esc(n(h.units))} × ${esc(hCur(h)==='USD'?'US':'')}${esc($c(+h.price||0))}`,cost=hCost(h),known=!miss&&(cash||cost>0),avg=!cash&&cost>0&&+h.units>0?cost/(+h.units)/(hCur(h)==='USD'?fxRate():1):0,day=hDay(h),mine=holdMine(h),match=Math.max(0,cost-mine),dt=h.priceAsOf&&!cash?new Date(h.priceAsOf+'T12:00:00').toLocaleDateString('en-CA',{month:'short',day:'numeric'}):'';
    return `<div class="hrow" role="button" tabindex="0" ${pl?`data-hplan="${esc(pl.id)}"`:`data-hedit="${esc(h.id)}"`} aria-label="${pl?'Open the share plan for':'Edit'} ${esc(h.ticker||h.account)}">
     <div class="hr-name"><div><b>${esc(h.ticker||h.label||(cash?'Cash':'—'))}</b> <span class="small muted">${esc(h.cls||'')}</span></div>
      <div class="hr-tags">${pl?'<span class="pill p-v">from your share plan</span>':''}${unv?'<span class="pill">unvested</span>':''}${miss?'<span class="pill p-y">add units and price</span>':''}</div>
      <div class="small muted hr-sub">${qty}${cost?' · your cost '+esc($m(mine))+(avg&&!match?' (avg '+esc($c(avg))+')':''):''}${dt?' · '+esc(dt):''}</div></div>
     <div class="hr-qty small">${qty}${holdPendingHTML(h)}<div class="muted">${cost?'your cost '+esc($m(mine))+(avg&&!match?' · avg '+esc($c(avg)):''):pl?'cost on the share plan card':'add what you paid'}${dt?' · price '+esc(dt):''}</div></div>
     <div class="hr-val num">${esc($m(v))}</div>
     ${(()=>{const y=v-mine;return `<div class="hr-gain num ${known?(y>=0?'pos':'neg'):'muted'}" title="${known?(match?'Your gain on the money you put in. Your employer added '+esc($m(match))+', so the share price change is shown separately':'Your gain on the money you put in'):'Needs units, a price and what you paid'}">${known?esc(sgn(Math.round(y)))+' yours':'—'}${known&&day?`<small class="${day>=0?'pos':'neg'}">${esc(sgn(Math.round(day)))} today</small>`:''}${known&&match&&!cash?`<small class="muted dpsp-px">price ${esc(sgn(Math.round(g)))} since bought${mine>0?' · match '+esc($m(match)):''}</small>`:''}</div>`})()}</div>`}).join('')}</div>`).join('')}
let HEDIT=null;
/* a best guess at the holding type from the name the search returns; the person can always change it */
function guessCls(sym,name,type,mk){const n=String(name||'').toLowerCase(),t=String(type||'').toLowerCase(),s=String(sym||'').toUpperCase().replace(/\.[A-Z]+$/,'');
  if(/money market|high interest savings|cash management|savings etf|\bcash\b/.test(n))return 'Cash / GIC / HISA';
  if(/bond|treasury|fixed income|aggregate|income fund|gilt|t-bill|mortgage-backed/.test(n))return 'Bonds';
  if(['XEQT','VEQT','ZEQT','HEQT','XGRO','VGRO','ZGRO','XBAL','VBAL','ZBAL','XCNS','VCNS','XINC','VRIF','GEQT','TEQT'].includes(s)||/asset allocation|all-equity|equity etf portfolio|growth etf portfolio|balanced etf portfolio|conservative etf portfolio/.test(n))return 'All-in-one ETF';
  if(/international|eafe|developed|emerging|world ex|ex-us|ex north america|europe|japan|asia|global/.test(n))return 'International stocks';
  if(/s&p 500|s&p500|nasdaq|u\.s\.|us total|united states|dow jones|russell/.test(n))return 'US stocks';
  if(/s&p\/tsx|canadian|canada|tsx/.test(n))return 'Canadian stocks';
  if(/stock|equity/.test(t))return mk==='TSX'?'Canadian stocks':'US stocks';
  return ''}
const HOLDHELP={hfAcct:'Which account it sits in. This decides how it\'s taxed and which account total it adds to.',
  hfCls:'What kind of investment it is. It feeds the mix chart and the "how much is in stocks" check against your risk target.',
  hfTicker:'The short trading code, like XEQT or TLT. The app uses it to look up the price. Type a name and pick from the list.',
  hfMkt:'Where it trades. TSX is priced in Canadian dollars; US in US dollars, converted to Canadian for your totals. Other means no automatic price (mutual funds, GICs): type the price yourself.',
  hfUnits:'How many shares or units you own. This only changes when you edit it or import a statement, so update it when you buy or sell.',
  hfPaid:'Optional. What you paid for one unit. Fill it in and the app works out book cost for you (units × this). You can still add fees to book cost.',
  hfPrice:'What one unit is worth today, not what you paid. Update prices fills this in and keeps it current (delayed about 15 minutes). Type it yourself only if the app can\'t find a price.',
  hfCost:'What you paid in total, including fees. Statements call it book value or ACB. Your gain is today\'s value minus this. In Canadian dollars, like most statements show it.'};
function holdNote(){const c=$('#hfCls').value,cash=c==='Cash / GIC / HISA',usd=$('#hfMkt').value==='US'&&!cash,cur=usd?'US$':'$';
  const lt=(id,t)=>{const l=$('#'+id),x=l.querySelector('.ltx');if(x)x.textContent=t;else l.firstChild.textContent=t};
  lt('hfUnitsL',cash?'Amount $':'Units');$('#hfPriceL').hidden=cash;$('#hfPaidL').hidden=cash;lt('hfTickerL',cash?'Name (optional)':'Ticker or name');
  lt('hfPriceL',`Today's price ${cur} (filled in by Update prices)`);lt('hfPaidL',`Paid per unit ${cur} (optional)`);
  const u=+$('#hfUnits').value||0,p=+$('#hfPrice').value||0,fx=fxRate();
  $('#hfNote').innerHTML=esc(cash?`Worth ${$m(u||+$('#hfCost').value||0)}.`:u&&p?(usd?`Worth about US${$m(u*p)} ≈ ${$m(u*p*fx)} in Canadian dollars (at ${fx.toFixed(4)}).`:`Worth about ${$m(u*p)}.`)+(HEDIT?.name?' '+HEDIT.name+'.':''):'Add units, then tap Save. Update prices fills in today\'s price so this counts in your totals.')+(HEDIT?.typeNote?`<br><b>${esc(HEDIT.typeNote)}</b>`:'')}
function holdPaid(){const u=+$('#hfUnits').value||0,pp=+$('#hfPaid').value||0;if(!u||!pp)return;const usd=$('#hfMkt').value==='US';$('#hfCost').value=Math.round(u*pp*(usd?fxRate():1)*100)/100;HEDIT.costNote=usd?'Book cost worked out in Canadian dollars at today\'s exchange rate. Use your statement\'s book value if you have it.':''}
function holdHelpInit(){if($('#holdDlg').dataset.help)return;$('#holdDlg').dataset.help='1';for(const [id,t] of Object.entries(HOLDHELP)){const inp=$('#'+id),lab=inp?.closest('label');if(!lab)continue;
  const b=document.createElement('button');b.type='button';b.className='ib';b.dataset.info=id;b.setAttribute('aria-label','What does this mean?');b.setAttribute('aria-expanded','false');b.textContent='i';
  const t0=lab.firstChild,row=document.createElement('span'),tx=document.createElement('span');row.className='lt';tx.className='ltx';tx.textContent=t0.nodeType===3?t0.textContent:'';if(t0.nodeType===3)t0.remove();row.append(tx,b);lab.insertBefore(row,lab.firstChild);
  const d=document.createElement('div');d.className='ihelp';d.dataset.ihelp=id;d.hidden=true;d.textContent=t;inp.after(d)}}
function openHold(h){HEDIT=h?{...h}:{};holdHelpInit();const acc=[...new Set([...ACCTS().filter(a=>!/ESOP/.test(a)),...(S.holdings||[]).filter(x=>!holdPlan(x)).map(x=>x.account).filter(Boolean)])];
  $('#holdTitle').textContent=h?'Edit holding':'Add a holding';
  $('#hfAcct').innerHTML=acc.map(a=>`<option ${a===(h?.account||`${pname(A1)} TFSA`)?'selected':''}>${esc(a)}</option>`).join('');
  $('#hfMkt').innerHTML=MARKETS.map(m=>`<option ${m===(h?.market||'TSX')?'selected':''}>${m}</option>`).join('');
  $('#hfCls').innerHTML=ACLS.map(a=>`<option ${a===(h?.cls||'All-in-one ETF')?'selected':''}>${esc(a)}</option>`).join('');
  $('#hfTicker').value=h?.ticker||'';$('#hfUnits').value=h?.units||'';$('#hfPrice').value=h?.price||'';$('#hfPaid').value=h?.paid||'';$('#hfCost').value=h?.cost||'';$('#hfDel').hidden=!h;
  document.querySelectorAll('#holdDlg .ihelp').forEach(x=>x.hidden=true);holdNote();$('#holdDlg').showModal()}
let SAVING=false;
async function saveHold(){if(SAVING)return;const g=id=>$('#'+id).value,old=HEDIT||{},d={account:g('hfAcct'),ticker:g('hfTicker').toUpperCase().trim(),market:g('hfMkt'),cls:g('hfCls'),units:+g('hfUnits')||0,price:g('hfCls')==='Cash / GIC / HISA'?0:+g('hfPrice')||0,paid:+g('hfPaid')||null,cost:+g('hfCost')||0};if(d.market==='US'&&!old.currency)d.currency='USD';if(d.market==='TSX'&&old.market==='US'&&old.currency==='USD')d.currency='CAD';
  /* a name typed instead of a ticker: offer the right one before saving (Cancel keeps what was typed) */
  if(d.ticker&&d.ticker!==old.ticker&&d.cls!=='Cash / GIC / HISA'&&!/^[A-Z]{2,4}\d{3,}$/.test(d.ticker)&&!SAVING){SAVING=true;try{const b=tickBase(d.ticker),al=d.market==='US'?null:stockAlias(d.ticker);let m=al&&tickBase(al.symbol)!==b?al:null;
      if(!al&&window.OMP?.search){const r=await Promise.race([OMP.search(d.ticker),new Promise(z=>setTimeout(()=>z(null),4000))]),L=rankQuotes(d.ticker,r?.quotes);if(L.length&&!L.some(q=>tickBase(q.symbol)===b))m=L[0]}
      if(m&&confirm(`Did you mean ${m.name} (${m.symbol})?\n\nOK: use ${m.symbol}.\nCancel: keep ${d.ticker}.`)){d.ticker=m.symbol.replace(/\.(TO|V|NE|CN)$/,'');d.market=mktOf(m.symbol);d.currency=d.market==='US'?'USD':'CAD'}}catch(e){}finally{SAVING=false}}
  try{const id=old.id||uid();await write('holdings/'+id,d,!!old.id);$('#holdDlg').close();toast(old.id?'Holding saved':'Holding added');setTimeout(snapValue,300);if(d.ticker&&d.cls!=='Cash / GIC / HISA'&&(d.ticker!==old.ticker||!d.price))updatePrices(true)}catch(e){toast('Could not save. Try again')}}
document.addEventListener('click',async e=>{
  const r=e.target.closest('[data-hedit]');if(r){openHold(S.holdings.find(h=>h.id===r.dataset.hedit));return}
  const pl=e.target.closest('[data-hplan]');if(pl){const ep=(S.esop||[]).find(x=>x.id===pl.dataset.hplan);const c=$('#esopCard');if(c){c.open=true;if(ep){esopWho=ep.person;esopSel[ep.person]=ep.id;renderEsop()}c.scrollIntoView({behavior:'smooth',block:'start'})}return}
  if(e.target.closest('#hfSave')){e.preventDefault();saveHold();return}
  if(e.target.closest('#hfCancel')){$('#holdDlg').close();return}
  if(e.target.closest('#hfDel')&&HEDIT?.id){const h=S.holdings.find(x=>x.id===HEDIT.id);if(!h||!confirm(`Delete ${h.ticker||'this holding'} from ${h.account}?`))return;const {id,...data}=h;try{await db.doc('holdings/'+id).delete();$('#holdDlg').close();offerUndo('Holding deleted',()=>write('holdings/'+id,data))}catch(err){toast('Could not delete')}}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('.hrow')){e.preventDefault();e.target.click()}});
document.addEventListener('input',e=>{if(!e.target.closest?.('#holdDlg'))return;if(e.target.id==='hfPaid'||e.target.id==='hfUnits')holdPaid();holdNote()});
document.addEventListener('change',e=>{if(e.target.id==='hfCls'){if(HEDIT)HEDIT.typeNote='';holdNote()}if(e.target.id==='hfMkt'){holdPaid();holdNote()}});
/* ⓘ: tap to show what a field or rule means */
document.addEventListener('click',e=>{const b=e.target.closest('[data-info]');if(!b)return;e.preventDefault();e.stopPropagation();const h=document.querySelector(`[data-ihelp="${CSS.escape(b.dataset.info)}"]`);if(h){h.hidden=!h.hidden;b.setAttribute('aria-expanded',String(!h.hidden))}},true);
$('#cForm').addEventListener('submit',async e=>{e.preventDefault();const amt=+$('#cAmt').value;if(!(amt>0))return;
  const c={date:$('#cDate').value||todayStr(),account:$('#cAcct').value,kind:$('#cKind').value,amount:amt,note:$('#cNote').value.trim(),who:who()};
  try{await write('contribs/'+uid(),c);$('#cAmt').value='';$('#cNote').value='';toast(c.kind==='withdrawal'?'Withdrawal logged':'Contribution logged');if(c.kind==='deposit'){logEntry(`invested ${$m(amt)} in ${c.account}`);confetti()}setTimeout(snapValue,400)}catch(err){}});
$('#cAcct').innerHTML=ACCTS().map(a=>`<option>${esc(a)}</option>`).join('');$('#cDate').value=todayStr();

/* ---------- employee share plans (ESOP) ---------- */
S.esop=S.esop||[];
/* no employer templates: every plan's rules come from what the person enters or uploads at the time */
const ESOP_PRESETS={
  Custom:{employer:'',ticker:'',market:'TSX',rules:{minPct:1,maxMatchedPct:6,cap:999999,t1Amt:0,t1Rate:.5,t2Rate:.5,maxMatchPct:3,maxMatch:999999,vestYears:2,dpspBbrLimit:0},notes:''}
};
let esopWho='';
const esopType=e=>e?.type||'match';
const esopsOf=w=>(S.esop||[]).filter(e=>e.person===w).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0)||String(a.id).localeCompare(String(b.id)));
const esopOf=w=>esopsOf(w)[0];
const esopName=e=>e.employer||e.label||('Share plan '+(Math.max(0,esopsOf(e.person).indexOf(e))+1));
/* each plan has its own investment account name; a person's first plan (id = their key) keeps "<name> ESOP" */
const esopAcct=e=>e.acct||(e.id===String(e.person||'').toLowerCase()?pname(e.person)+' ESOP':`${pname(e.person)} ${esopName(e)} share plan`);
const esopForAcct=a=>(S.esop||[]).find(x=>a===esopAcct(x)||a===esopAcct(x)+' (unvested)'||ESOP_SUBS.some(k=>a===esopSubAcct(x,k)||a===esopSubAcct(x,k)+' (unvested)'))||(/ESOP|share plan/i.test(a)?(S.esop||[]).find(x=>a.startsWith(pname(x.person))):null);
function esopCalc(e,pct){
  const R=e.rules||{},base=Math.min(+e.bbr||0,+R.cap||0),emp=base*pct/100,matchedEmp=Math.min(emp,base*(+R.maxMatchedPct||0)/100);
  const raw=Math.min(matchedEmp,+R.t1Amt||0)*(+R.t1Rate||0)+Math.max(0,matchedEmp-(+R.t1Amt||0))*(+R.t2Rate||0);
  const match=Math.min(raw,base*(+R.maxMatchPct||0)/100,+R.maxMatch||Infinity);
  return {emp,match,rate:emp?match/emp:0};
}
function esopBest(e){let best=null;for(let p=+(e.rules?.minPct||1);p<=10;p++){const c=esopCalc(e,p);if(!best||c.match>best.c.match+0.5)best={p,c}}return best}
function esopPrice(e){const h=S.holdings.find(x=>(x.ticker||'').toUpperCase()===(e.ticker||'').toUpperCase()&&+x.price>0);return h?+h.price:(+e.lastPrice||0)}
function esopVestDate(e){if(!e.firstDeduction)return null;const d=new Date(e.firstDeduction+'T12:00:00');d.setFullYear(d.getFullYear()+(+e.rules?.vestYears||2));return d}
function esopInsights(e){
  const out=[],best=esopBest(e),cur=e.pct!=null&&e.pct!==''?esopCalc(e,+e.pct):null,P=portfolio(),val=(+e.sharesTotal||0)*esopPrice(e);
  if(cur&&best&&cur.match+1<best.c.match)out.push(['p-y',`You're at ${e.pct}%. Moving to ${best.p}% adds ${$m(best.c.match-cur.match)} a year of free money for about ${$m((best.c.emp-cur.emp)/12)} more a month.`]);
  if(cur&&best&&+e.pct>best.p){const ex=cur.emp-best.c.emp,sp=e.split||{},cut=+sp.EPSP>0?'EPSP':+sp.TFSA>0?'TFSA':'RRSP';out.push(['p-y',`${best.p}% already gets the full ${$m(best.c.match)} match. The extra ${$m(ex)} a year (${$m(ex/(+e.paysPerYear||26))} per paycheque) earns no match. Lowering the ${cut} portion frees it for 20% card debt; keep it only if you want automatic savings in ${e.employer||'employer'} shares.`])}
  if(e.pct==null||e.pct==='')out.push(['p-y',`Set your current contribution %. ${best?`${best.p}% gets the full ${$m(best.c.match)} match.`:''}`]);
  if(esopMonthly(e).match>0){const md=e.matchAcct||'same';out.push(['p-t',`${e.employer||'Your employer'}'s match (${$m(esopMonthly(e).match*12)}/yr) counts as taxable income on your T4.${md==='RRSP'?' Because it goes into your RRSP, the RRSP deduction cancels that tax.':md==='TFSA'?' It goes into your TFSA, so there\'s no deduction to offset it.':md==='EPSP'?' In the EPSP it\'s reported on a T4PS slip.':' The part that lands in your RRSP is offset by the RRSP deduction; the TFSA part isn\'t.'}`])}
  if(+e.split?.RRSP>0)out.push(['p-t',`${e.split.RRSP}% goes to your RRSP before tax, so it also lowers the tax taken off each paycheque. These count against your RRSP room: check it in My CRA (it updates once the 2024–2025 returns are filed) and include the RRSP slip your employer sends in February when you file.`]);
  if(+e.split?.EPSP>0||(!e.split&&(e.empAcct==='EPSP'||!e.empAcct)))out.push(['p-t','Directing your own contributions to the TFSA (after-tax) or RRSP (pre-tax) keeps future growth tax-sheltered, instead of the taxable EPSP.']);
  if((+e.bbr||0)>=(+e.rules?.dpspBbrLimit||Infinity))out.push(['p-t',`With a BBR of ${$m(e.bbr)} (at or above ${$m(e.rules.dpspBbrLimit)}), the employer's match goes to the non-sheltered EPSP and is taxed as income on your T4. Below that, it goes to the tax-sheltered DPSP.`]);
  const all=P.value+P.unvested,conc=all?val/all:0;if(conc>.1&&all>5000)out.push(['p-r',`${e.employer||'Employer'} shares are ${(conc*100).toFixed(0)}% of your investments. Your job and savings both depend on one company; many planners suggest keeping it near 10%.`]);
  const cards=S.debts.filter(d=>d.kind==='card'&&(+d.balance||0)>0).reduce((a,d)=>a+(+d.balance||0),0),vested=(+e.sharesVested||0)*esopPrice(e);
  if(cards>0&&vested>500)out.push(['p-g',`You have about ${$m(vested)} in vested shares and ${$m(cards)} of card debt at ~20%. Selling vested shares to pay a card is a guaranteed ~20% return; keep contributing to keep the match. Check the plan rules and any tax on the sale first.`]);
  return out;
}
/* ---------- ESOP payroll contributions: continuous, logged automatically every month until you leave ----------
   One deposit (your share) and one match entry per month, with fixed ids so both phones never log twice.
   Starts the month after "Your contributions so far" was entered (or the month auto-logging began).
   Stops after "Last payroll date" if you leave the company. */
const ym=d=>String(d).slice(0,7),ymAdd=(k,n)=>{const [y,m]=k.split('-').map(Number),d=new Date(y,m-1+n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
function esopMonthly(e){const t=esopType(e);
  if(t==='espp'){let emp=(+e.bbr||0)*(+e.pct||0)/100;if(+e.yearLimit)emp=Math.min(emp,+e.yearLimit);const d=Math.min(.5,Math.max(0,(+e.discount||0)/100));return {emp:emp/12,match:d?emp*d/(1-d)/12:0}}
  if(t!=='match')return {emp:0,match:0};const c=e&&e.pct!==''&&e.pct!=null?esopCalc(e,+e.pct):null;return c?{emp:c.emp/12,match:c.match/12}:{emp:0,match:0}}
function esopActive(e,k){k=k||ym(todayStr());if(e.endDate&&k>ym(e.endDate))return false;if(e.firstDeduction&&k<ym(e.firstDeduction))return false;return true}
const esopTotalMonthly=(who0)=>(S.esop||[]).filter(e=>!who0||e.person===who0).filter(e=>esopActive(e)).reduce((a,e)=>{const m=esopMonthly(e);return a+m.emp+m.match},0);
let esopAutoT=null;
function esopAutoLog(){clearTimeout(esopAutoT);esopAutoT=setTimeout(async()=>{if(!S.loaded||!S.canWrite||!db)return;const now=ym(todayStr());
  for(const e of S.esop||[]){if(e.payFreq&&esopType(e)==='match'){if(!esopPaySyncing){esopPaySyncing=true;try{await esopPayLog(e);await esopPriceFix(e)}finally{esopPaySyncing=false}}continue}const m=esopMonthly(e);if(!m.emp&&!m.match)continue;
    let from=e.autoFrom;if(!from){from=e.contribAsOf?ymAdd(ym(e.contribAsOf),1):now;try{await write('esop/'+e.id,{autoFrom:from},true)}catch(err){}}
    const acct=esopAcct(e);let k=from,n=0;
    while(k<=now&&n<36){n++;if(esopActive(e,k)){for(const [suf,kind,amt,note] of [['e','deposit',m.emp,'Share plan payroll (your share), logged automatically'],['m','match',m.match,esopType(e)==='espp'?'Purchase discount, logged automatically':'Employer match, logged automatically']]){const id=`esop-${e.id}-${k}-${suf}`;
        if(amt>0&&!S.contribs.some(c=>c.id===id)){try{await write('contribs/'+id,{date:k+'-15',account:acct,kind,amount:Math.round(amt*100)/100,note,auto:true,esopId:e.id,who:'App'})}catch(err){}}}}
      k=ymAdd(k,1)}}},2000)}
/* ---------- share plan paycheques: log each payday exactly, split into RRSP / TFSA / DPSP, estimate dividends ----------
   A plan with a pay frequency is logged per paycheque instead of monthly averages. The match follows the plan's tiers
   and yearly cap, counting from the first deduction, and resets each January (assumed unless the plan says otherwise).
   A statement snapshot (e.snap) holds the exact shares per account; paycheques and dividends after it add estimated
   shares until the next statement replaces them. */
const ESOP_SUBS=['RRSP','TFSA','DPSP'];
const esopSplitMode=e=>!!(e&&e.snap&&e.snap.shares);
const esopSubAcct=(e,k)=>`${esopAcct(e)} ${k}`;
const PAYN={weekly:52,biweekly:26,semimonthly:24,monthly:12},PAYLBL={biweekly:'Every 2 weeks',semimonthly:'Twice a month',monthly:'Monthly',weekly:'Weekly'};
const isoD=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const r2=v=>Math.round(v*100)/100;
function esopPayDays(e,to){const f=e.payFreq,a=e.firstDeduction||e.payAnchor;if(!PAYN[f]||!a)return[];const out=[],start=new Date(a+'T12:00:00');
  if(f==='weekly'||f==='biweekly'){const step=f==='weekly'?7:14;for(let d=new Date(start),i=0;isoD(d)<=to&&i<2000;i++,d.setDate(d.getDate()+step))out.push(isoD(d));return out}
  for(let y=start.getFullYear(),m=start.getMonth(),i=0;i<600;i++,m++){const yy=y+Math.floor(m/12),mm=m%12,last=new Date(yy,mm+1,0).getDate();
    const days=f==='semimonthly'?[15,last]:[Math.min(start.getDate(),last)];for(const dd of days){const s=isoD(new Date(yy,mm,dd));if(s>to)return out;if(s>=a)out.push(s)}}return out}
function esopPerPay(e){const n=PAYN[e.payFreq]||12,R=e.rules||{},base=Math.min(+e.bbr||0,+R.cap||Infinity),pct=+e.pct||0,exact=base*pct/100/n,matchable=base*Math.min(pct,+R.maxMatchedPct||pct)/100/n;
  const sp=e.split||{},sr=+sp.RRSP||0,st=+sp.TFSA||0,tot=(sr+st+(+sp.EPSP||0))||0,pp=e.perPay||{};
  const RRSP=pp.RRSP!=null&&pp.RRSP!==''?+pp.RRSP:tot?r2(exact*sr/tot):0,TFSA=pp.TFSA!=null&&pp.TFSA!==''?+pp.TFSA:tot?r2(exact*st/tot):0,other=tot?r2(exact*(+sp.EPSP||0)/tot):r2(exact);
  return {n,exact,matchable,RRSP,TFSA,other,total:r2(RRSP+TFSA+other)}}
/* every paycheque from the first deduction up to `to`, with the match worked out on the running total for that year */
function esopSchedule(e,to){const pp=esopPerPay(e),R=e.rules||{},base=Math.min(+e.bbr||0,+R.cap||Infinity),cap=Math.min(+R.maxMatch||Infinity,R.maxMatchPct?base*(+R.maxMatchPct)/100:Infinity),t1=+R.t1Amt||0;
  const out=[];let yr='',cE=0,cM=0;for(const d of esopPayDays(e,to)){if(e.endDate&&d>e.endDate)break;const y=d.slice(0,4);if(y!==yr){yr=y;cE=0;cM=0}
    const emp=pp.matchable,in1=Math.max(0,Math.min(emp,t1-cE));let m=r2(in1*(+R.t1Rate||0)+(emp-in1)*(+R.t2Rate||0));m=Math.max(0,Math.min(m,r2(cap-cM)));cE+=emp;cM=r2(cM+m);
    out.push({date:d,RRSP:pp.RRSP,TFSA:pp.TFSA,other:pp.other,emp:pp.total,match:m})}return out}
function esopYearPlan(e,y){const L=esopSchedule(e,y+'-12-31').filter(p=>p.date.startsWith(y));const phases=[];for(const p of L){const l=phases[phases.length-1];if(l&&Math.abs(l.amt-p.match)<.005){l.to=p.date;l.n++}else phases.push({from:p.date,to:p.date,amt:p.match,n:1})}
  return {pays:L.length,emp:r2(L.reduce((a,p)=>a+p.emp,0)),match:r2(L.reduce((a,p)=>a+p.match,0)),phases}}
const esopVestedOn=(e,d)=>{const v=esopVestDate(e);return !v||d>=isoD(v)};
function esopDivDates(e,from,to){const ms=e.divMonths||[2,5,8,11],day=+e.divDay||26,out=[];const y0=+String(from).slice(0,4);for(let y=y0;y<=+to.slice(0,4);y++)for(const m of ms){const d=`${y}-${String(m).padStart(2,'0')}-${String(day).padStart(2,'0')}`;if(d>from&&d<=to)out.push(d)}return out}
/* shares in each account: statement + estimated shares from paycheques and dividends since */
function esopSubShares(e,upTo){const s={...(e.snap?.shares||{})};for(const k of ESOP_SUBS)s[k]=+s[k]||0;const lp=e.snap?.lastPay||'';
  for(const c of S.contribs||[])if(c.esopId===e.id&&c.auto&&c.sub&&c.date>lp&&(!upTo||c.date<=upTo))s[c.sub]+=+c.shares||0;
  for(const [d,v] of Object.entries(e.divLog||{}))if(!upTo||d<=upTo)for(const k of ESOP_SUBS)s[k]+=+v[k]||0;return s}
function esopSubCost(e){const c={...(e.snap?.cost||{})};for(const k of ESOP_SUBS)c[k]=+c[k]||0;const lp=e.snap?.lastPay||'';for(const x of S.contribs||[])if(x.esopId===e.id&&x.auto&&x.sub&&x.date>lp)c[x.sub]+=+x.amount||0;return c}
/* ---------- share plan purchase timing ----------
   The plan buys shares a few business days after payday. Until then a payday's money is "pending purchase";
   once the purchase day has closed, its shares are priced at that day's close. The delay is learned from statements
   (contribution date vs trade date); 2 business days until then. */
const bizAdd=(d,n)=>{const x=new Date(d+'T12:00');let k=0;while(k<n){x.setDate(x.getDate()+1);const w=x.getDay();if(w&&w<6)k++}return isoD(x)};
const bizDiff=(a,b)=>{if(!a||!b||b<=a)return 0;let n=0;const x=new Date(a+'T12:00'),y=new Date(b+'T12:00');while(x<y){x.setDate(x.getDate()+1);const w=x.getDay();if(w&&w<6)n++}return n};
const esopLag=e=>e&&e.buyLag!=null&&e.buyLag!==''&&Number.isFinite(+e.buyLag)?+e.buyLag:2;
const esopBuyDay=(e,payday)=>bizAdd(payday,esopLag(e));
const esopMarket=e=>S.holdings.find(x=>(x.ticker||'').toUpperCase()===(e.ticker||'').toUpperCase())?.market||'';
/* payday money not bought yet, per account (RRSP/TFSA/DPSP) */
function esopPending(e){const today=todayStr(),lp=e.snap?.lastPay||'',out={};for(const c of S.contribs||[])if(c.esopId===e.id&&c.auto&&c.sub&&c.payday&&!c.priced&&c.date>lp&&esopBuyDay(e,c.date)>=today){const o=out[c.sub]||(out[c.sub]={amt:0,buy:'',from:''});o.amt=r2(o.amt+(+c.amount||0));o.buy=o.buy>esopBuyDay(e,c.date)?o.buy:esopBuyDay(e,c.date);o.from=o.from&&o.from<c.date?o.from:c.date}return out}
const ESOPDAILY={};
async function esopPriceFix(e){if(!window.OMP?.daily||!e?.ticker)return 0;const today=todayStr(),lp=e.snap?.lastPay||'';
  const todo=(S.contribs||[]).filter(c=>c.esopId===e.id&&c.auto&&c.sub&&c.payday&&!c.priced&&c.date>lp&&esopBuyDay(e,c.date)<today);if(!todo.length)return 0;
  let D=ESOPDAILY[e.ticker];if(!D){try{D=ESOPDAILY[e.ticker]=(await OMP.daily(e.ticker,esopMarket(e)))?.closes||[]}catch(err){return 0}}
  let n=0;for(const c of todo){const bd=esopBuyDay(e,c.date),hit=D.find(x=>x.d>=bd);if(!hit||hit.d>=today)continue;
    const sh=Math.round((+c.amount||0)/hit.c*1e6)/1e6;try{await write('contribs/'+c.id,{shares:sh,priced:hit.d,buyPrice:hit.c},true);c.shares=sh;c.priced=hit.d;c.buyPrice=hit.c;n++}catch(err){}}
  if(n){try{await esopSyncSubs(e,true)}catch(err){}}return n}
/* learn the plan's delay from statement purchases: [{contributionDate, tradeDate, price, shares, account}] */
/* the last payday a statement already includes: from its purchases, its last contribution date, or (a screenshot with
   neither) the last payday whose purchase day is before the statement date. Paydays after it stay pending. */
function esopSnapLastPay(ex,ep,hd){const asOf=ep.priceDate||hd||todayStr(),P=(Array.isArray(ep.purchases)?ep.purchases:[]).filter(p=>/^\d{4}-\d{2}-\d{2}$/.test(p?.contributionDate||'')&&(!p.tradeDate||p.tradeDate<=asOf));
  if(P.length)return P.map(p=>p.contributionDate).sort().pop();if(/^\d{4}-\d{2}-\d{2}$/.test(ep.lastContributionDate||''))return ep.lastContributionDate;
  if(ex?.payFreq){const t=todayStr(),L=esopPayDays(ex,asOf).filter(d=>{const b=esopBuyDay(ex,d);return asOf<t?b<=asOf:b<asOf});if(L.length)return L[L.length-1]}return asOf}
function esopLearnTiming(e,purchases,src){const L=(Array.isArray(purchases)?purchases:[]).filter(p=>/^\d{4}-\d{2}-\d{2}$/.test(p?.contributionDate||'')&&/^\d{4}-\d{2}-\d{2}$/.test(p?.tradeDate||'')&&p.tradeDate>=p.contributionDate);
  if(L.length<1)return null;const cnt={};for(const p of L){const d=bizDiff(p.contributionDate,p.tradeDate);if(d<=15)cnt[d]=(cnt[d]||0)+1}const best=Object.entries(cnt).sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0];if(!best)return null;
  return {buyLag:+best[0],buyLagN:L.length,buyLagSrc:src||'statement',buyLagAt:todayStr()}}
const ESOP_TX_PROMPT=`This is a document from an employee share purchase plan (for example EquatePlus, Computershare or Solium). List the share purchases it shows, newest first, up to 20.
Return JSON only: {"isSharePlan":true|false,"ticker":"","purchases":[{"contributionDate":"YYYY-MM-DD","tradeDate":"YYYY-MM-DD","account":"RRSP|TFSA|DPSP|other","source":"employee|company|dividend","shares":0,"price":0}]}
contributionDate = the payroll contribution date (often "Contribution date"); tradeDate = when the shares were bought ("Trade date", "Purchase date", "Allocation date"). Leave purchases empty if the document only shows totals.`;
/* once per plan: read saved share plan documents (free) to learn when the plan buys */
let ESOPTIMING=false;async function esopTimingReread(){if(ESOPTIMING||CORP||!S.canWrite||!window.OMP?.files||typeof sample!=='function'&&!sample?.json)return;ESOPTIMING=true;
  for(const e of S.esop||[]){if(!e.payFreq||e.buyLagN||e.timingChecked)continue;const w=e.person||A1;
    const kf=(S.files||[]).filter(f=>(f.kind==='Share plan'||f.kind==='Investment statements')&&(f.person||A1)===w).sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,3);if(!kf.length)continue;
    let all=[];for(const f of kf){try{const url=await OMP.files.url(f.path),bl=await (await fetch(url)).blob(),file=new File([bl],f.name,{type:bl.type||f.type||''});let r;
      if(/\.pdf$/i.test(file.name)||file.type==='application/pdf'){const txt=await pdfText(file);r=thinText(txt)?await sample.json(ESOP_TX_PROMPT,{images:await pdfPageImages(file,4),modelTier:'default',free:'reread'}):await sample.json(ESOP_TX_PROMPT+'\n\nDOCUMENT TEXT:\n'+txt.slice(0,30000),{modelTier:'default',free:'reread'})}
      else r=await sample.json(ESOP_TX_PROMPT,{images:await prepImages([file]),modelTier:'default',free:'reread'});r=Array.isArray(r)?r[0]:r;if(r?.isSharePlan&&Array.isArray(r.purchases))all=all.concat(r.purchases)}catch(err){}}
    const t=esopLearnTiming(e,all,'saved statements');try{await write('esop/'+e.id,{...(t||{}),timingChecked:todayStr()},true)}catch(err){}
    if(t)notify(`${pname(w)}'s share plan buys ${t.buyLag===0?'on payday':t.buyLag+' business day'+(t.buyLag===1?'':'s')+' after payday'}`,`Learned from ${t.buyLagN} purchase${t.buyLagN===1?'':'s'} in your saved statements. Each payday's shares are now priced on that day.`,[],'invest')}}
const fmtMD=d=>new Date(d+'T12:00').toLocaleDateString('en-CA',{month:'short',day:'numeric'});
function holdPendingHTML(h){const m=/^esop-(.+)-(rr|tf|dp)$/.exec(String(h.id||''));if(!m)return'';const e=(S.esop||[]).find(x=>x.id===m[1]);if(!e)return'';
  const k={rr:'RRSP',tf:'TFSA',dp:'DPSP'}[m[2]],p=esopPending(e)[k];if(!p||!p.amt)return'';
  return `<div class="small" style="color:var(--amber,#d9a400)" title="Payday money the plan hasn't used to buy shares yet. It's priced on the purchase day.">+ ${esc($m(p.amt))} from the ${esc(fmtMD(p.from))} payday, pending purchase (about ${esc(fmtMD(p.buy))})</div>`}
/* a light quarterly check: a share plan whose last statement is over 3 months old */
function esopCheckReminder(){if(CORP)return;const t=todayStr();for(const e of S.esop||[]){if(!e.payFreq||!e.snap?.asOf)continue;const age=(Date.parse(t)-Date.parse(e.snap.asOf))/864e5;if(age<92)continue;
  const k='omp-esopnudge-'+e.id;let last='';try{last=localStorage.getItem(k)||''}catch(err){}if(last&&(Date.parse(t)-Date.parse(last))/864e5<30)continue;try{localStorage.setItem(k,t)}catch(err){}
  notify(`Check ${pposs(e.person||A1)} share plan`,`The last statement is from ${fmtMD(e.snap.asOf)}. Take a screenshot of the plan's Overview page (EquatePlus or similar) and add it under Invest → Holdings → Import from statement. Takes 10 seconds and keeps the share count exact.`,[],'invest')}}
let esopPaySyncing=false;
async function esopPayLog(e){const today=todayStr(),lp=e.snap?.lastPay||e.contribAsOf||'',split=esopSplitMode(e),pr=esopPrice(e);if(!lp||!e.pct)return 0;let n=0;
  /* monthly averages logged before switching to paycheques would count twice */
  for(const c of S.contribs||[])if(c.esopId===e.id&&c.auto&&!c.sub&&!c.payday&&c.date>lp){try{await db.doc('contribs/'+c.id).delete();n++}catch(err){}}
  for(const p of esopSchedule(e,today))if(p.date>lp){const parts=split?[['r','deposit','RRSP',p.RRSP],['t','deposit','TFSA',p.TFSA],['m','match',e.matchAcct||'DPSP',p.match]]:[['e','deposit',null,p.emp],['m','match',null,p.match]];if(split)parts[2][2]=ESOP_SUBS.includes(e.matchAcct)?e.matchAcct:'DPSP';
    for(const [suf,kind,sub,amt] of parts){const id=`esop-${e.id}-${p.date}-${suf}`;if(!(amt>0)||S.contribs.some(c=>c.id===id))continue;
      try{await write('contribs/'+id,{date:p.date,account:sub?esopSubAcct(e,sub):esopAcct(e),kind,amount:amt,note:kind==='match'?'Employer match on this payday, logged automatically':'Payroll contribution on this payday, logged automatically',auto:true,payday:true,esopId:e.id,who:'App',...(sub?{sub,shares:pr?Math.round(amt/pr*1e6)/1e6:0}:{})});n++}catch(err){}}}
  if(split&&+e.divPerShare>0&&pr){const from=e.snap.asOf||lp,log={...(e.divLog||{})};let ch=false;for(const d of esopDivDates(e,from,today)){if(log[d])continue;const sh=esopSubShares({...e,divLog:log},d),v={perShare:+e.divPerShare,price:pr,est:true};for(const k of ESOP_SUBS)v[k]=Math.round(sh[k]*(+e.divPerShare)/pr*1e6)/1e6;log[d]=v;ch=true}
    if(ch){try{await write('esop/'+e.id,{divLog:log},true);e.divLog=log;n++}catch(err){}}}
  if(split){await esopSyncSubs(e);setTimeout(()=>rebuildGrowth(),400)}return n}
async function esopSyncSubs(e,force){const sh=esopSubShares(e),cost=esopSubCost(e),pr=esopPrice(e),today=todayStr(),vest=esopVestedOn(e,today);
  const rows={rr:['RRSP',esopSubAcct(e,'RRSP')],tf:['TFSA',esopSubAcct(e,'TFSA')],dp:['DPSP',esopSubAcct(e,'DPSP')+(vest?'':' (unvested)')]};
  for(const [suf,[k,acct]] of Object.entries(rows)){const id=`esop-${e.id}-${suf}`,h=S.holdings.find(x=>x.id===id),units=Math.round(sh[k]*1e6)/1e6,c=r2(cost[k]);
    if(force||!h||Math.abs((+h.units||0)-units)>1e-6||h.account!==acct||Math.abs((+h.cost||0)-c)>.005){try{await write('holdings/'+id,{account:acct,ticker:e.ticker,market:e.market||'TSX',cls:'Canadian stocks',units,price:+(h?.price)||pr,cost:c,note:k==='DPSP'?(vest?'Matched shares (yours)':'Matched shares, locked until '+isoD(esopVestDate(e))):'Your shares',...(h?.priceAsOf?{}:{priceAsOf:e.snap?.asOf||today})},true)}catch(err){}}}
  for(const suf of ['v','u']){const h=S.holdings.find(x=>x.id===`esop-${e.id}-${suf}`);if(h){try{await db.doc('holdings/'+h.id).delete()}catch(err){}}}
  const tot=Math.round((sh.RRSP+sh.TFSA+sh.DPSP)*1e6)/1e6,vd=Math.round((sh.RRSP+sh.TFSA+(vest?sh.DPSP:0))*1e6)/1e6;
  if(Math.abs((+e.sharesTotal||0)-tot)>1e-6||Math.abs((+e.sharesVested||0)-vd)>1e-6){try{await write('esop/'+e.id,{sharesTotal:tot,sharesVested:vd},true)}catch(err){}}}
function esopPayHTML(e){if(!e.payFreq)return '';const today=todayStr(),y=today.slice(0,4),ny=String(+y+1),next=esopSchedule(e,ny+'-12-31').find(p=>p.date>today),P=esopYearPlan(e,ny),fd=d=>new Date(d+'T12:00:00').toLocaleDateString('en-CA',{month:'short',day:'numeric'});
  const sh=esopSplitMode(e)?esopSubShares(e):null,pr=esopPrice(e),vd=esopVestDate(e);
  return `<div class="esop-pay"><h3 style="margin:0 0 6px">Paycheques</h3>
   ${next?`<p style="margin:0 0 8px">Next payday <b>${esc(fd(next.date))}</b>: you ${esc($c(next.emp))}${next.RRSP||next.TFSA?` (RRSP ${esc($c(next.RRSP))} · TFSA ${esc($c(next.TFSA))})`:''}, ${esc(e.employer||'employer')} ${esc($c(next.match))}.</p>`:''}
   ${subfold('esop-year-'+e.id,ny+' paycheque schedule',`
   <div class="small"><b>${esc(ny)}:</b> ${P.pays} paydays · you ${esc($m(P.emp))} · match ${esc($m(P.match))}</div>
   <ul class="small" style="margin:4px 0 0;padding-left:18px">${P.phases.map(f=>`<li>${esc(fd(f.from))}${f.n>1?' to '+esc(fd(f.to)):''}: match ${esc($c(f.amt))}${f.n>1?' a pay':''}${f.amt===0?' (yearly maximum reached)':''}</li>`).join('')}</ul>
   <p class="small muted" style="margin:6px 0 0">${e.resetConfirmed?'':'Assumes the $'+(+e.rules?.t1Amt||0).toLocaleString()+' at 100% and the yearly maximum restart every January. Your first statement of '+esc(ny)+' will confirm it. '}Each payday is logged automatically on the day.</p>`,P.pays+' paydays')}
   ${sh?`<div class="esop-subs">${ESOP_SUBS.map(k=>`<div><span class="small muted">${k==='DPSP'?'DPSP (matched)':k}</span><b>${(+sh[k]).toFixed(4)} sh</b><span class="small">${esc($m(sh[k]*pr))}${k==='DPSP'&&vd&&!esopVestedOn(e,today)?' · locked until '+esc(vd.toLocaleDateString('en-CA',{month:'short',day:'numeric',year:'numeric'})):''}</span></div>`).join('')}</div>
    <p class="small muted" style="margin:6px 0 0">From your ${esc(e.snap.asOf?new Date(e.snap.asOf+'T12:00:00').toLocaleDateString('en-CA',{month:'short',day:'numeric',year:'numeric'}):'')} statement${Object.keys(e.divLog||{}).length||S.contribs.some(c=>c.esopId===e.id&&c.sub&&c.date>(e.snap.lastPay||''))?', plus estimated shares from paydays and dividends since. Your next statement replaces the estimates':''}.</p>`:''}</div>`}
/* Budget setup "Investing" that just repeats the ESOP payroll deduction would take the money out twice */
function esopBudgetClash(){const inv=+((S.settings?.plan||[]).find(p=>p.id==='invest')?.amount||0);if(!inv)return null;
  for(const e of S.esop||[]){const m=esopMonthly(e);if(!m.emp)continue;if(Math.abs(inv-m.emp)<=15||Math.abs(inv-(m.emp+m.match))<=15)return {inv,emp:m.emp,person:e.person,employer:e.employer||'ESOP'}}return null}
/* everything paid in so far: the "so far" amounts plus every payday logged after them */
function esopPutIn(e){const since=e.snap?.lastPay||e.contribAsOf||'';return (+e.contribEmp||0)+(+e.contribMatch||0)+(S.contribs||[]).filter(c=>c.esopId===e.id&&c.auto&&(c.kind==='deposit'||c.kind==='match')&&(!since||c.date>since)).reduce((a,c)=>a+(+c.amount||0),0)}
function esopMatchHTML(e){
  const price=esopPrice(e),val=(+e.sharesTotal||0)*price,vest=(+e.sharesVested||0)*price,unv=val-vest,vd=esopVestDate(e),best=esopBest(e),cur=e.pct!=null&&e.pct!==''?esopCalc(e,+e.pct):null,P=portfolio();
  const f=(k,l,t='number',extra='')=>`<label>${l}<input type="${t}" ${t==='number'?'inputmode="decimal" step="any"':''} data-ek="${k}" value="${esc(e[k]??'')}" ${extra}></label>`;
  const sel=(k,l,opts)=>`<label>${l}<select data-ek="${k}">${opts.map(o=>`<option value="${esc(o[0])}" ${String(e[k]??'')===String(o[0])?'selected':''}>${esc(o[1])}</option>`).join('')}</select></label>`;
  const rows=[];for(let p=+(e.rules?.minPct||1);p<=Math.max(8,+(e.rules?.maxMatchedPct||6)+1);p++)rows.push([p,esopCalc(e,p)]);
  return `
  <div class="esop-top"><div class="k">Plan value</div><div class="num">${esc($m(val))}</div><p>${val>0?`${esc($m(vest))} is yours now${unv>0.5?` · ${esc($m(unv))} ${vd?'unlocks '+vd.toLocaleDateString('en-CA',{month:'short',day:'numeric',year:'numeric'}):'is still locked'}`:''}`:price?'Add your shares under Plan details.':'Add shares and update the price.'}</p>
   <p>${cur?`Your employer adds <b>${esc($m(cur.match))} a year</b> to your ${esc($m(cur.emp))}.${best&&+e.pct<best.p?` <b>${best.p}% of pay gets you the most.</b>`:''}`:'Set your % of pay under Plan details to see the employer match.'}</p>${esopPutIn(e)?`<p class="small muted">${val-esopPutIn(e)>=0?'Up':'Down'} ${esc($m(Math.abs(val-esopPutIn(e))))} on the ${esc($m(esopPutIn(e)))} put in so far</p>`:''}
   <button type="button" class="ghost" id="esopSync">Update with today's price</button></div>
  ${(()=>{const I=esopInsights(e);return I.length?subfold('esop-tips-'+e.id,'Tips for this plan',`<div class="list" style="margin:6px 0 10px">${I.map(([c,t])=>`<div class="banner" style="margin:0;border-left-color:${c==='p-r'?'#ff5d73':c==='p-g'?'#3fbf5f':c==='p-t'?'#00b8a9':'#ffb703'}">${esc(t)}</div>`).join('')}</div>`,I.length+' tip'+(I.length===1?'':'s')):''})()}
  ${subfold('esop-pct-'+e.id,'Which % gets the most free money',`<div class="scroll"><table class="compact esopt"><thead><tr><th>You</th><th class="n">You put in/yr</th><th class="n">/month</th><th class="n">Match/yr</th><th class="n">Total/yr</th><th class="n">Rate</th><th></th></tr></thead><tbody>${rows.map(([p,c])=>`<tr style="${best&&p===best.p?'background:rgba(63,191,95,.12)':''}"><td><b>${p}%</b>${best&&p===best.p?'<span class="pp pill p-g">Best</span>':''}${String(e.pct)===String(p)?'<span class="pp pill">Now</span>':''}</td><td class="n">${esc($m(c.emp))}</td><td class="n">${esc($m(c.emp/12))}</td><td class="n num">${esc($m(c.match))}</td><td class="n"><b>${esc($m(c.emp+c.match))}</b></td><td class="n">${(c.rate*100).toFixed(0)}%</td><td>${best&&p===best.p?'<span class="pill p-g">Best value</span>':''}${String(e.pct)===String(p)?' <span class="pill">Current</span>':''}</td></tr>`).join('')}</tbody></table></div>`,best?'most free money at '+best.p+'%':'')}
  ${subfold('esop-det-'+e.id,'Plan details',`<div class="form esop-form">${f('employer','Employer (optional)','text')}${f('label','Nickname (optional)','text')}${f('ticker','Share ticker','text','style="text-transform:uppercase"')}${['RRSP','TFSA','EPSP'].map(k=>`<label>% to ${k}${k==='EPSP'?' (taxable)':''}<input type="number" inputmode="numeric" min="0" max="100" step="1" data-esplit="${k}" value="${esc(e.split?.[k]??(k===e.empAcct?e.pct:0)??0)}"></label>`).join('')}<label>Employer match goes to<select data-ek="matchAcct">${[['same','Same split as mine'],['DPSP','DPSP: deferred profit sharing plan (locked, taxed like an RRSP)'],['RRSP','RRSP'],['TFSA','TFSA'],['EPSP','EPSP: employee profit sharing plan (taxable)']].map(([v,l])=>`<option value="${v}" ${(e.matchAcct||'same')===v?'selected':''}>${l}</option>`).join('')}</select></label>${f('bbr','Eligible earnings (BBR) $')}${f('firstDeduction','First payroll deduction','date')}<label>How often you're paid<select data-ek="payFreq"><option value="">Not set (log a monthly average)</option>${Object.entries(PAYLBL).map(([v,l])=>`<option value="${v}" ${e.payFreq===v?'selected':''}>${l}</option>`).join('')}</select></label>${e.payFreq?`<label>Each pay to RRSP $ (from a statement)<input type="number" step="any" inputmode="decimal" data-ek="pp.RRSP" value="${esc(e.perPay?.RRSP??'')}"></label><label>Each pay to TFSA $ (from a statement)<input type="number" step="any" inputmode="decimal" data-ek="pp.TFSA" value="${esc(e.perPay?.TFSA??'')}"></label>`:''}${esopSplitMode(e)?'':f('sharesTotal','Total shares')+f('sharesVested','Vested (available) shares')}${f('contribEmp','Your contributions so far $')}${f('contribMatch','Employer match so far $')}${f('endDate','Last payroll date (only if leaving)','date')}</div>`,'edit rules and percentages')}
  ${e.payFreq?esopPayHTML(e):''}
  ${subfold('esop-more-'+e.id,'About this plan',`<p class="small muted" style="margin:6px 0 0" ${e.payFreq?'hidden':''}>🔁 Contributions are logged automatically every month${e.autoFrom?' from '+esc(e.autoFrom):''}${e.endDate?' until '+esc(e.endDate):' until you leave'}: ${esc($m(esopMonthly(e).emp))} yours + ${esc($m(esopMonthly(e).match))} match. ${e.contribAsOf?`"So far" amounts are as of ${esc(e.contribAsOf)}.`:`Enter "Your contributions so far" from your plan portal so "Money you put in" is exact.`}</p>
  ${e.notes?`<p class="small muted" style="margin:8px 0">${esc(e.notes)}</p>`:''}<p class="small muted" style="margin:8px 0 0">Plan value is estimated from shares × the latest delayed price. Check your plan portal for exact vesting.</p>
  <div class="chips" style="margin-top:10px">${e.payFreq?'':`<button type="button" class="ghost" id="esopLog">Log this month now</button>`}<button type="button" class="ghost" id="esopDel" style="color:#c22c33">Remove plan</button></div>`,'how it is logged, notes, remove')}`;
}
/* ---------- share plans: ask first, then add any number of plans (matching, ESPP, RSUs, options) ----------
   "app/esopwho" remembers each person's answer (yes / no / unsure). A plan is added from documents, a chat with Warren,
   or by hand, and always shown for review before it's saved. */
const ESOP_TYPES={match:['Matching plan','Match','You put in a % of pay and your employer adds money on top'],espp:['Discount purchase plan (ESPP)','ESPP','You buy company shares at a discount through payroll'],rsu:['Restricted share units (RSUs)','RSUs','Your employer gives you shares that become yours over time'],options:['Stock options','Options','The right to buy company shares later at a fixed price']};
const ESOP_FIELDS={
 match:[['pct','You put in (% of pay)','num'],['bbr','Pay the % is based on ($/yr)','num'],['r.t1Rate','Employer adds per $1 you put in','num'],['r.t1Amt','…on your first ($/yr, 0 = all of it)','num'],['r.t2Rate','Then adds per $1 after that','num'],['r.maxMatchedPct','Only matches up to (% of pay)','num'],['r.maxMatch','Match limit ($/yr, blank = none)','num'],['r.cap','Pay counted is capped at ($/yr, blank = none)','num'],['r.vestYears','Matched shares become yours after (years)','num'],['firstDeduction','First payroll deduction','date'],['sharesTotal','Shares you hold now','num'],['sharesVested','Of those, already yours','num']],
 espp:[['pct','You put in (% of pay)','num'],['bbr','Pay the % is based on ($/yr)','num'],['discount','Discount on the share price (%)','num'],['lookback','Price is the lower of start or end of the period','sel',[['no','No'],['yes','Yes']]],['periodMonths','Buys shares every (months)','num'],['yearLimit','Most you can put in ($/yr, blank = none)','num'],['holdMonths','Must keep shares for (months, 0 = none)','num'],['firstDeduction','First payroll deduction','date'],['sharesTotal','Shares you hold now','num']],
 rsu:[['sharesTotal','Units you have (vested + unvested, not sold)','num'],['sharesVested','Of those, already vested','num'],['nextVest','Next vesting date','date'],['unitsPerVest','Units that vest each time','num'],['vestEvery','Vests every (months)','num']],
 options:[['optTotal','Options you have','num'],['optVested','Of those, vested','num'],['strike','Exercise (strike) price $','num'],['expiry','Expiry date','date'],['nextVest','Next vesting date','date'],['unitsPerVest','Options that vest each time','num'],['vestEvery','Vests every (months)','num'],['lastPrice','Share price now $','num']]};
const ESOP_COMMON=[['employer','Employer (optional)','text'],['label','Nickname (optional)','text'],['ticker','Share ticker (if listed)','text'],['market','Market','sel',[['TSX','TSX (Canada)'],['US','US']]]];
const ESOP_NUM=new Set(['pct','bbr','discount','periodMonths','yearLimit','holdMonths','sharesTotal','sharesVested','unitsPerVest','vestEvery','optTotal','optVested','strike','lastPrice']);
function esopValue(e){const p=esopPrice(e);return esopType(e)==='options'?Math.max(0,p-(+e.strike||0))*(+e.optVested||0):(+e.sharesTotal||0)*p}
let esopSel={};const ESOPADD={},ESOPSTUB={};
const esopCur=w=>{const L=esopsOf(w);return L.find(e=>e.id===esopSel[w])||L[0]};
const ESOP_JSON=`{"type":"match|espp|rsu|options","employer":"","ticker":"","market":"TSX|US","pct":null,"bbr":null,
"rules":{"t1Rate":null,"t1Amt":null,"t2Rate":null,"maxMatchedPct":null,"maxMatchPct":null,"maxMatch":null,"cap":null,"vestYears":null,"minPct":null},
"discount":null,"lookback":"yes|no|null","periodMonths":null,"yearLimit":null,"holdMonths":null,"firstDeduction":"YYYY-MM-DD|null",
"sharesTotal":null,"sharesVested":null,"nextVest":"YYYY-MM-DD|null","unitsPerVest":null,"vestEvery":null,"optTotal":null,"optVested":null,"strike":null,"expiry":"YYYY-MM-DD|null",
"summary":"2-3 plain sentences on how the plan works","missing":["anything important not known yet"]}`;
const ESOP_JSON_HELP=`Field meanings. match: pct = % of pay they put in; bbr = yearly pay the % is based on; rules.t1Rate = dollars the employer adds per $1 on the first rules.t1Amt dollars a year (0 if one flat rate), rules.t2Rate = per $1 after that (same as t1Rate if flat), rules.maxMatchedPct = employer only matches contributions up to this % of pay, rules.maxMatchPct = match can't exceed this % of pay, rules.maxMatch = yearly $ cap on the match, rules.cap = cap on pay counted, rules.vestYears = years until matched shares are theirs. espp: discount = % off the price, lookback = price is the lower of period start/end, periodMonths = how often shares are bought, yearLimit = $ cap a year, holdMonths = required holding period. rsu: sharesTotal = units held (vested+unvested), sharesVested, nextVest, unitsPerVest, vestEvery (months). options: optTotal, optVested, strike, expiry. Use null for anything not stated. Never include account numbers, employee IDs or SIN.`;
const ESOP_DOC_PROMPT=`Read this Canadian employee share plan document (plan booklet, enrolment confirmation, statement, grant letter or paystub). Return ONLY JSON:\n${ESOP_JSON}\n${ESOP_JSON_HELP}`;
const ESOP_STUB_PROMPT=`Read this Canadian paystub. Look for a deduction or line for an employee share plan (words like ESOP, ESPP, share purchase, stock purchase, share ownership, SPP, RSU, stock award, options). Return ONLY JSON:
{"found":true,"line":"exact name of the line","amountPerPay":0,"employer":"","payFrequency":"weekly|biweekly|semimonthly|monthly|unknown","typeGuess":"match|espp|rsu|options|unknown","why":"one plain sentence"}. If none, found=false. Never include account numbers, employee IDs or SIN.`;
const ESOP_CHAT_SYS=w=>`You are Warren, helping ${pname(w)} describe an employee share plan so the CTRL + Fin app can track it. Ask one or two short, friendly questions at a time, in plain words a teenager understands. Work out: the type (matching plan: they put in a % of pay and the employer adds money; discount purchase plan/ESPP: they buy shares at a discount; RSUs: shares granted that vest over time; stock options), the employer (optional: they can skip it), the share ticker (look it up if you know the employer), and the numbers for that type. If they don't know a number, say where to find it (plan booklet, benefits or plan portal, a statement or paystub) and move on. One plan at a time: if they have more, say they can add the next one after. When you have enough, give a 2-3 line summary and END your message with one line exactly like:\nPLAN_JSON: ${ESOP_JSON.replace(/\n/g,'')}\n${ESOP_JSON_HELP}`;
function esopDraftFrom(r,src){r=Array.isArray(r)?r[0]:r;if(!r)return null;const t=ESOP_TYPES[r.type]?r.type:'match',d={type:t,src,summary:r.summary||'',missing:Array.isArray(r.missing)?r.missing:[]};
  for(const k of ['employer','ticker','market','lookback','firstDeduction','nextVest','expiry'])if(r[k]&&r[k]!=='null'&&!/^YYYY/.test(r[k]))d[k]=String(r[k]);
  for(const k of ESOP_NUM)if(r[k]!=null&&r[k]!==''&&!isNaN(+r[k]))d[k]=+r[k];
  d.rules={};for(const[k,v]of Object.entries(r.rules||{}))if(v!=null&&v!==''&&!isNaN(+v))d.rules[k]=+v;
  if(d.ticker)d.ticker=d.ticker.toUpperCase().replace(/\.TO$/,'');if(!d.market)d.market=/\.TO$/i.test(r.ticker||'')||!d.ticker?'TSX':'US';return d}
function esopAskHTML(w){const st=(S.esopwho||{})[w],stub=ESOPSTUB[w];
  if(st==='no')return `<div class="esop-ask"><p style="margin:0 0 8px"><b>${SOLO()||w===S.me?'You are':esc(pname(w))+' is'} not in a share plan at work.</b> Share-plan tips are off.</p><button type="button" class="ghost" data-estat="yes">Actually, ${w===S.me?'I am':esc(pname(w))+' is'}</button></div>`;
  if(st==='unsure')return `<div class="esop-ask"><p style="margin:0 0 4px"><b>Not sure? Warren can check a paystub.</b></p><p class="small muted" style="margin:0 0 10px">A share plan usually shows up as a deduction called something like ESOP, ESPP, share purchase or stock plan.</p>
    <label class="upbtn">📄 Upload a recent paystub<input type="file" id="esopStub" accept=".pdf,image/*"></label>
    <p class="small" id="esopStubMsg" style="margin:10px 0 0">${stub?.busy?'Reading the paystub…':stub?.err?esc(stub.err):stub?(stub.found?`✅ Found <b>${esc(stub.line||'a share plan deduction')}</b>${stub.amountPerPay?` (${esc($m(stub.amountPerPay))} a pay)`:''}. ${esc(stub.why||'')}`:`No share-plan deduction on this paystub. ${esc(stub.why||'')}`):''}</p>
    <div class="chips" style="margin-top:10px">${stub&&!stub.busy?(stub.found?`<button type="button" class="pri" data-estat="yes">Add this plan</button><button type="button" class="ghost" data-estat="no">That's not a share plan</button>`:`<button type="button" class="pri" data-estat="no">Mark as no plan</button><button type="button" class="ghost" data-estat="yes">I'm still in one</button>`):`<button type="button" class="ghost" data-estat="">Back</button>`}</div></div>`;
  return `<div class="esop-ask"><p style="margin:0 0 4px;font-weight:700;font-size:var(--fc,17px)">Is ${esc(pname(w))} in a share plan at work?</p><p class="small muted" style="margin:0 0 12px">Some employers let you buy company shares through payroll and add money on top, sell shares at a discount, or give you RSUs or stock options.</p>
   <div class="chips"><button type="button" class="pri" data-estat="yes">Yes</button><button type="button" class="ghost" data-estat="no">No</button><button type="button" class="ghost" data-estat="unsure">Not sure</button></div></div>`}
function esopFieldHTML(def,val,attr){const [k,l,t,opts]=def,v=val??'';
  if(t==='sel')return `<label>${esc(l)}<select ${attr}="${k}">${opts.map(([o,ol])=>`<option value="${o}" ${String(v||opts[0][0])===o?'selected':''}>${esc(ol)}</option>`).join('')}</select></label>`;
  return `<label>${esc(l)}<input type="${t==='num'?'number':t}" ${t==='num'?'inputmode="decimal" step="any"':''} ${attr}="${k}" value="${esc(v)}" ${k==='ticker'?'style="text-transform:uppercase"':''}></label>`}
const draftVal=(d,k)=>k.startsWith('r.')?(d.rules||{})[k.slice(2)]:d[k];
function esopAddHTML(w,A){const back=`<button type="button" class="ghost" data-eaddcancel>Cancel</button>`,has=esopsOf(w).length;
  if(A.step==='how')return `<div class="esop-add"><p style="margin:0 0 10px;font-weight:700;font-size:var(--fc,17px)">Add ${has?'another':'a'} share plan for ${esc(pname(w))}</p>
   <div class="esop-ways"><button type="button" data-eway="upload"><span class="ew-i">📄</span><b>Upload plan documents</b><span>Plan booklet, enrolment confirmation, statement, grant letter or paystub. Warren reads them.</span></button>
   <button type="button" data-eway="chat"><span class="ew-i">💬</span><b>Chat with Warren</b><span>He asks a few simple questions about how the plan works.</span></button>
   <button type="button" data-eway="manual"><span class="ew-i">⌨️</span><b>Fill it in myself</b><span>Pick the plan type and type in the details.</span></button></div><div class="row" style="margin-top:10px">${back}</div></div>`;
  if(A.step==='upload')return `<div class="esop-add"><p style="margin:0 0 6px;font-weight:700">Upload ${esc(pname(w))}'s plan documents</p><p class="small muted" style="margin:0 0 10px">You can pick several files. They're also kept in Your documents.</p>
   <label class="upbtn">📄 Choose files<input type="file" id="esopDocs" accept=".pdf,image/*" multiple></label><p class="small" id="esopDocMsg" style="margin:10px 0 0">${esc(A.msg||'')}</p><div class="row" style="margin-top:10px"><button type="button" class="ghost" data-eway="back">Back</button>${back}</div></div>`;
  if(A.step==='chat'){const last=[...chatMsgsFor('esop-'+w)].reverse().find(m=>m.role==='assistant'),ready=last&&/PLAN_JSON:/.test(last.text);
   return `<div class="esop-add"><div id="esopChatHost"></div>${ready?`<div class="banner" style="margin:10px 0 0;border-left-color:#3fbf5f">Warren has enough to set up the plan. <button type="button" class="go" data-ereviewchat style="margin-left:6px">Review this plan</button></div>`:''}<div class="row" style="margin-top:10px"><button type="button" class="ghost" data-eway="back">Back</button>${back}</div></div>`}
  if(A.step==='type')return `<div class="esop-add"><p style="margin:0 0 10px;font-weight:700">What kind of plan is it?</p><div class="esop-ways">${Object.entries(ESOP_TYPES).map(([k,t])=>`<button type="button" data-etype="${k}"><b>${esc(t[0])}</b><span>${esc(t[2])}</span></button>`).join('')}</div><div class="row" style="margin-top:10px"><button type="button" class="ghost" data-eway="back">Back</button>${back}</div></div>`;
  const d=A.draft||{type:'match'};
  return `<div class="esop-add"><p style="margin:0 0 4px;font-weight:700;font-size:var(--fc,17px)">Check ${esc(pname(w))}'s plan before saving</p>
   <p class="small muted" style="margin:0 0 10px">${d.src==='document'?'Warren read this from your documents.':d.src==='warren'?'From your chat with Warren.':'Fill in what you know; you can change it any time.'} Fix anything that's wrong. Blank is fine if you don't know.</p>
   ${d.summary?`<div class="banner" style="margin:0 0 10px">${esc(d.summary)}</div>`:''}${(d.missing||[]).length?`<p class="small" style="margin:0 0 10px"><b>Still unknown:</b> ${esc(d.missing.join('; '))}</p>`:''}
   <div class="form esop-form"><label>Plan type<select data-dk="type">${Object.entries(ESOP_TYPES).map(([k,t])=>`<option value="${k}" ${d.type===k?'selected':''}>${esc(t[0])}</option>`).join('')}</select></label>
   ${ESOP_COMMON.map(f=>esopFieldHTML(f,d[f[0]],'data-dk')).join('')}${ESOP_FIELDS[d.type].map(f=>esopFieldHTML(f,draftVal(d,f[0]),'data-dk')).join('')}</div>
   <div class="row" style="margin-top:12px"><button type="button" class="go" data-esave>Save plan</button>${back}</div></div>`}
function esopOtherHTML(e){const t=esopType(e),p=esopPrice(e),val=esopValue(e),f=d=>esopFieldHTML(d,d[0].startsWith('r.')?(e.rules||{})[d[0].slice(2)]:e[d[0]],'data-ek'),fd=d=>d?new Date(d+'T12:00:00').toLocaleDateString('en-CA',{month:'short',day:'numeric',year:'numeric'}):'—',tips=[],P=portfolio(),all=P.value+P.unvested,nm=e.employer||'your employer';let tiles=[];
  if(t==='espp'){const m=esopMonthly(e),d=+e.discount||0;tiles=[['t3','Plan value',$m(val),p?`${(+e.sharesTotal||0).toFixed(2)} shares × ${$c(p)}`:'add shares and a ticker'],['t2','You put in',$m(m.emp*12)+'/yr',`${e.pct||0}% of ${$m(+e.bbr||0)}`],['t4','Discount bonus',$m(m.match*12)+'/yr',d?`${d}% off = ${(d/(100-d)*100).toFixed(1)}% instant return`:'add the discount'],['t1','Buys every',e.periodMonths?e.periodMonths+' months':'—',e.lookback==='yes'?'with a lookback price':'']];
    if(d)tips.push(['p-g',`Buying at ${d}% off is an instant ${(d/(100-d)*100).toFixed(1)}% return${e.lookback==='yes'?', more when the price rises during the period (lookback)':''}. If cash flow allows, putting in the most the plan lets you is usually worth it.`]);
    tips.push(['p-t','The discount counts as pay on your T4, so it\'s taxed like salary. When you sell, any rise above the price you paid (plus the taxed discount) is a capital gain.']);
    tips.push(['p-y',`Many people sell soon after each purchase${+e.holdMonths?` (once the ${e.holdMonths}-month hold ends)`:''} to lock in the discount and avoid holding too much of ${nm}.`])}
  if(t==='rsu'){const un=Math.max(0,(+e.sharesTotal||0)-(+e.sharesVested||0)),nv=(+e.unitsPerVest||0)*p;tiles=[['t3','Unvested',$m(un*p),`${un.toFixed(2)} units`],['t2','Vested (yours)',$m((+e.sharesVested||0)*p),`${(+e.sharesVested||0).toFixed(2)} units`],['t1','Next vest',fd(e.nextVest),nv?'about '+$m(nv):''],['t4','Share price',p?$c(p):'—',e.ticker||'add the ticker']];
    tips.push(['p-t',`When units vest, their value counts as pay on your T4 and is taxed like salary${nv?` (about ${$m(nv)} next time)`:''}. The tax held back is often too little at higher incomes, so set some aside for April.`]);
    tips.push(['p-y',`Keeping vested shares is like using a bonus to buy ${nm} stock. Many planners sell at vest and invest in a diversified fund.`])}
  if(t==='options'){const s=+e.strike||0,itm=Math.max(0,p-s),days=e.expiry?(new Date(e.expiry)-new Date())/864e5:null;tiles=[['t3','Vested options worth',$m(itm*(+e.optVested||0)),p?`(${$c(p)} − ${$c(s)}) × ${+e.optVested||0}`:'add the share price'],['t2','All options worth',$m(itm*(+e.optTotal||0)),`${+e.optTotal||0} options`],['t1','Next vest',fd(e.nextVest),e.unitsPerVest?e.unitsPerVest+' options':''],['t4','Expires',fd(e.expiry),days!=null?Math.max(0,Math.round(days))+' days left':'']];
    if(p&&p<=s)tips.push(['p-y',`The share price (${$c(p)}) is at or below the strike price (${$c(s)}), so the options are worth nothing to exercise right now.`]);
    if(days!=null&&days<180&&days>0&&itm>0)tips.push(['p-r',`These options expire in ${Math.round(days)} days. Options not exercised by then are lost.`]);
    tips.push(['p-t','When you exercise, the gain (price minus strike) is taxed as pay. Many employee options qualify for a deduction that halves that tax. Check with your accountant before exercising.'])}
  const conc=all?((t==='options'?0:val)/all):0;if(conc>.1&&all>5000)tips.push(['p-r',`${e.employer||'Employer'} shares are ${(conc*100).toFixed(0)}% of your investments. Your job and savings both depend on one company; many planners suggest keeping it near 10%.`]);
  return `<div class="esop-top"><div class="k">${esc(tiles[0][1])}</div><div class="num">${esc(tiles[0][2])}</div><p>${esc(tiles[0][3]||'')}</p>${tiles.slice(1).map(x=>`<div class="kv small"><span>${esc(x[1])}${x[3]?` <span class="muted">${esc(x[3])}</span>`:''}</span><b>${esc(x[2])}</b></div>`).join('')}</div>
   ${tips.length?subfold('esop-tips-'+e.id,'Tips for this plan',`<div class="list" style="margin:6px 0 10px">${tips.map(([c,x])=>`<div class="banner" style="margin:0;border-left-color:${c==='p-r'?'#ff5d73':c==='p-g'?'#3fbf5f':c==='p-t'?'#00b8a9':'#ffb703'}">${esc(x)}</div>`).join('')}</div>`,tips.length+' tip'+(tips.length===1?'':'s')):''}
   ${subfold('esop-det-'+e.id,'Plan details',`<div class="form esop-form">${ESOP_COMMON.map(f).join('')}${ESOP_FIELDS[t].map(f).join('')}</div>`,'edit the numbers')}
   ${t==='espp'?`<p class="small muted" style="margin:6px 0 0">🔁 Your contributions and the discount are logged automatically every month: ${esc($m(esopMonthly(e).emp))} + ${esc($m(esopMonthly(e).match))}.</p>`:''}
   <div class="chips" style="margin-top:14px">${t==='options'?'':`<button type="button" class="pri" id="esopSync">Copy shares to holdings &amp; get today's price</button>`}<button type="button" class="ghost" id="esopDel" style="color:#e23c55">Remove plan</button></div>`}
function renderEsop(){
  if(!isPerson(esopWho))esopWho=A1;$$('#esopWho button').forEach(b=>b.classList.toggle('pri',b.dataset.ew===esopWho));
  const w=esopWho,box=$('#esopBody'),L=esopsOf(w),A=ESOPADD[w],ae=document.activeElement;
  if(ae&&box.contains(ae)&&ae.matches('[data-ek],[data-dk],[data-esplit]'))return;
  if(A){box.innerHTML=esopAddHTML(w,A);if(A.step==='chat'){const h=box.querySelector('#esopChatHost');if(h)renderChat('esop',w,h)}return}
  if(!L.length){box.innerHTML=esopAskHTML(w);return}
  const e=esopCur(w);esopSel[w]=e.id;
  box.innerHTML=`<div class="esop-plans">${L.map(p=>`<button type="button" class="${p.id===e.id?'pri':'ghost'}" data-eplan="${esc(p.id)}">${esc(esopName(p))}<span>${esc(ESOP_TYPES[esopType(p)][1])}</span></button>`).join('')}<button type="button" class="ghost" data-eadd>+ Add another plan</button></div>`
    +(esopType(e)==='match'?esopMatchHTML(e):esopOtherHTML(e))}
async function esopSaveDraft(w){const A=ESOPADD[w],d=A?.draft;if(!d)return;const t=d.type,L=esopsOf(w),id=w.toLowerCase()+'-'+Date.now().toString(36);
  const doc={person:w,type:t,createdAt:Date.now(),src:d.src||'manual',employer:(d.employer||'').trim(),label:(d.label||'').trim(),ticker:(d.ticker||'').toUpperCase().trim(),market:d.market||'TSX'};
  for(const [k] of ESOP_FIELDS[t])if(!k.startsWith('r.')&&d[k]!=null&&d[k]!=='')doc[k]=d[k];
  if(t==='match'){const pr=ESOP_PRESETS.Custom,r={...pr.rules};for(const[k,v]of Object.entries(d.rules||{}))if(v!=null&&v!=='')r[k]=+v;if((d.rules?.t2Rate==null||d.rules?.t2Rate==='')&&d.rules?.t1Rate!=null)r.t2Rate=+d.rules.t1Rate;
    {if(!(d.rules?.cap>0))r.cap=999999;if(!(d.rules?.maxMatch>0))r.maxMatch=999999;if(d.rules?.maxMatchPct==null)r.maxMatchPct=(r.maxMatchedPct||100)*Math.max(r.t1Rate||0,r.t2Rate||0)}
    Object.assign(doc,{rules:r,preset:'Custom',notes:d.summary||'',pct:d.pct??'',sharesVested:d.sharesVested??0,sharesTotal:d.sharesTotal??0})}
  else if(d.summary)doc.notes=d.summary;
  doc.acct=`${pname(w)} ${doc.employer||doc.label||'Share plan '+(L.length+1)} share plan`;
  try{await write('esop/'+id,doc);if((S.esopwho||{})[w]!=='yes')await write('app/esopwho',{[w]:'yes'},true);delete ESOPADD[w];esopSel[w]=id;
    notify(`${pname(w)}'s share plan added`,`${ESOP_TYPES[t][0]}${doc.employer?' at '+doc.employer:''}. Saved by ${pname(who())}.`,[],'plan');toast('Plan saved');renderEsop()}catch(e){toast('Could not save. Try again')}}
async function esopReadDocs(w,files){const A=ESOPADD[w];if(!A||!files.length)return;if(!sample){A.msg='Warren can\'t read files right now.';renderEsop();return}
  let merged=null;let i=0;for(const file of files){i++;A.msg=`Reading ${file.name} (${i} of ${files.length})…`;renderEsop();
    try{keepOriginal(file,'Share plan',{person:w,year:String(new Date().getFullYear())}).catch(()=>{});let r;
      if(/\.pdf$/i.test(file.name)||file.type==='application/pdf'){const txt=await pdfText(file);r=thinText(txt)?await sample.json(ESOP_DOC_PROMPT,{images:await pdfPageImages(file,6),modelTier:'default'}):await sample.json(ESOP_DOC_PROMPT+'\n\nDOCUMENT TEXT:\n'+txt.slice(0,30000),{modelTier:'default'})}
      else r=await sample.json(ESOP_DOC_PROMPT,{images:await prepImages([file]),modelTier:'default'});
      const d=esopDraftFrom(r,'document');if(d){if(!merged)merged=d;else{for(const[k,v]of Object.entries(d))if(k!=='rules'&&(merged[k]==null||merged[k]===''))merged[k]=v;merged.rules={...d.rules,...merged.rules};if(d.summary&&!merged.summary)merged.summary=d.summary}}}
    catch(err){A.msg=`Could not read ${file.name}: ${err?.message||'error'}`;renderEsop();return}}
  if(!merged){A.msg='Nothing about a share plan was found in those files. Try another document, or chat with Warren.';renderEsop();return}
  A.draft=merged;A.step='review';renderEsop()}
async function esopCheckStub(w,file){if(!sample){ESOPSTUB[w]={err:'Warren can\'t read files right now.'};renderEsop();return}ESOPSTUB[w]={busy:true};renderEsop();
  try{let r;if(/\.pdf$/i.test(file.name)||file.type==='application/pdf'){const txt=await pdfText(file);r=thinText(txt)?await sample.json(ESOP_STUB_PROMPT,{images:await pdfPageImages(file,2),modelTier:'default'}):await sample.json(ESOP_STUB_PROMPT+'\n\nPAYSTUB TEXT:\n'+txt.slice(0,15000),{modelTier:'default'})}
    else r=await sample.json(ESOP_STUB_PROMPT,{images:await prepImages([file]),modelTier:'default'});r=Array.isArray(r)?r[0]:r;ESOPSTUB[w]={...(r||{}),found:!!r?.found}}
  catch(err){ESOPSTUB[w]={err:'Could not read the paystub: '+(err?.message||'error')}}renderEsop()}
$('#esopWho').addEventListener('click',e=>{const b=e.target.closest('[data-ew]');if(b){esopWho=b.dataset.ew;renderEsop()}});
$('#esopBody').addEventListener('click',async ev=>{
  const t=ev.target.closest('button');if(!t)return;const w=esopWho;
  if(t.dataset.estat!=null){const v=t.dataset.estat;if(v==='yes'){const stub=ESOPSTUB[w];ESOPADD[w]={step:'how',...(stub?.found?{hint:stub}:{})}}if(v!=='unsure')delete ESOPSTUB[w];
    try{await write('app/esopwho',{[w]:v},true);S.esopwho={...(S.esopwho||{}),[w]:v}}catch(e){}renderEsop();return}
  if(t.dataset.eadd!=null){ESOPADD[w]={step:'how'};renderEsop();return}
  if(t.dataset.eaddcancel!=null){delete ESOPADD[w];renderEsop();return}
  if(t.dataset.eway){const A=ESOPADD[w]||(ESOPADD[w]={});const hint=A.hint;if(t.dataset.eway==='back')A.step='how';else if(t.dataset.eway==='manual')A.step='type';else A.step=t.dataset.eway;
    if(A.step==='type'&&hint?.typeGuess&&ESOP_TYPES[hint.typeGuess]){A.draft={type:hint.typeGuess,src:'manual',employer:hint.employer||''};A.step='review'}renderEsop();return}
  if(t.dataset.etype){ESOPADD[w].draft={type:t.dataset.etype,src:'manual',employer:ESOPADD[w].hint?.employer||''};ESOPADD[w].step='review';renderEsop();return}
  if(t.dataset.ereviewchat!=null){const last=[...chatMsgsFor('esop-'+w)].reverse().find(m=>m.role==='assistant');const r=last&&parseAIJSON(last.text.split('PLAN_JSON:').pop());const d=esopDraftFrom(r,'warren');if(!d){toast('Could not read the plan from the chat. Ask Warren to summarize it again.');return}ESOPADD[w].draft=d;ESOPADD[w].step='review';renderEsop();return}
  if(t.dataset.esave!=null){await esopSaveDraft(w);return}
  if(t.dataset.eplan){esopSel[w]=t.dataset.eplan;renderEsop();return}
  const e=esopCur(w);if(!e)return;
  if(t.id==='esopDel'){if(!confirm(`Remove ${esopName(e)}? Its logged contributions and holdings stay.`))return;const {id,...data}=e;try{await db.doc('esop/'+e.id).delete();offerUndo('Plan removed',()=>write('esop/'+e.id,data))}catch(err){}return}
  if(t.id==='esopSync'&&esopSplitMode(e)){await esopSyncSubs(e,true);toast('Shares copied to your RRSP, TFSA and DPSP holdings; fetching the latest price');updatePrices(true);return}
  if(t.id==='esopSync'){const acct=esopAcct(e),vested=+e.sharesVested||0,unv=Math.max(0,(+e.sharesTotal||0)-vested),pr=esopPrice(e),tc=(+e.contribEmp||0)+(+e.contribMatch||0),tot=(+e.sharesTotal||0)||1,hv=S.holdings.find(h=>h.id==='esop-'+e.id+'-v'),hu=S.holdings.find(h=>h.id==='esop-'+e.id+'-u');
    try{await write('holdings/esop-'+e.id+'-v',{account:acct,ticker:e.ticker,market:e.market||'TSX',cls:'Canadian stocks',units:vested,price:pr,cost:tc?Math.round(tc*vested/tot*100)/100:+(hv?.cost||0),note:'Vested'});
      await write('holdings/esop-'+e.id+'-u',{account:acct+' (unvested)',ticker:e.ticker,market:e.market||'TSX',cls:'Canadian stocks',units:unv,price:pr,cost:tc?Math.round(tc*unv/tot*100)/100:+(hu?.cost||0),note:'Unvested'});
      notify(`${e.employer||'Share plan'} shares copied to your holdings`,`Copied the share counts from the plan details into the ${acct} holdings, then fetched the latest ${e.ticker} price.`,[{label:acct+': vested shares',from:hv?+hv.units:null,to:vested,fmt:'num'},{label:acct+' (unvested): shares',from:hu?+hu.units:null,to:unv,fmt:'num'},...(tc?[{label:'Book cost (your + employer contributions)',from:(+(hv?.cost||0))+(+(hu?.cost||0)),to:tc}]:[])],'prices');toast('Share counts copied to holdings; fetching the latest price');updatePrices(true)}catch(err){}return}
  if(t.id==='esopLog'){const c=e.pct!==''&&e.pct!=null?esopCalc(e,+e.pct):null;if(!c){toast('Set your contribution % first');return}
    const k=ym(todayStr()),acct=esopAcct(e);if(S.contribs.some(x=>x.id===`esop-${e.id}-${k}-e`)){toast('This month is already logged (it happens automatically)');return}
    try{await write(`contribs/esop-${e.id}-${k}-e`,{date:k+'-15',account:acct,kind:'deposit',amount:Math.round(c.emp/12*100)/100,note:'ESOP payroll (your share)',auto:true,esopId:e.id,who:who()});await write(`contribs/esop-${e.id}-${k}-m`,{date:k+'-15',account:acct,kind:'match',amount:Math.round(c.match/12*100)/100,note:'Employer match',auto:true,esopId:e.id,who:who()});toast(`Logged ${$m(c.emp/12)} + ${$m(c.match/12)} free match`);confetti()}catch(err){}}
});
$('#esopBody').addEventListener('change',async ev=>{const dk=ev.target.dataset.dk;if(dk){const A=ESOPADD[esopWho];if(!A?.draft)return;let v=ev.target.value;
    if(dk.startsWith('r.')){A.draft.rules={...(A.draft.rules||{}),[dk.slice(2)]:v===''?null:+v}}else{if(ESOP_NUM.has(dk))v=v===''?null:+v;if(dk==='ticker')v=String(v).toUpperCase().trim();A.draft[dk]=v}
    if(dk==='type'){ev.target.blur();renderEsop()}return}
  if(ev.target.id==='esopDocs'){const f=[...ev.target.files];ev.target.value='';esopReadDocs(esopWho,f);return}
  if(ev.target.id==='esopStub'){const f=ev.target.files[0];ev.target.value='';if(f)esopCheckStub(esopWho,f);return}
  ev.target.blur();if(['contribEmp','contribMatch'].includes(ev.target.dataset.ek)){const e=esopCur(esopWho);if(e){const t=todayStr();try{await write('esop/'+e.id,{[ev.target.dataset.ek]:+ev.target.value||0,contribAsOf:t,...(!e.autoFrom||e.autoFrom<=ym(t)?{autoFrom:ymAdd(ym(t),1)}:{})},true)}catch(err){}}return}const e0=esopCur(esopWho),sk=ev.target.dataset.esplit;if(sk&&e0){const split={RRSP:0,TFSA:0,EPSP:0,...(e0.split||{}),[sk]:Math.max(0,Math.round(+ev.target.value||0))};try{await write('esop/'+e0.id,{split},true)}catch(err){}return}
  const k=ev.target.dataset.ek,e=esopCur(esopWho);if(!k||!e)return;let v=ev.target.value;if(k.startsWith('pp.')){try{await write('esop/'+e.id,{perPay:{...(e.perPay||{}),[k.slice(3)]:v===''?null:+v}},true)}catch(err){}return}if(k==='payFreq'&&v&&!e.contribAsOf&&!e.snap){try{await write('esop/'+e.id,{payFreq:v,contribAsOf:todayStr()},true)}catch(err){}return}if(k.startsWith('r.')){try{await write('esop/'+e.id,{rules:{...(e.rules||{}),[k.slice(2)]:v===''?null:+v}},true)}catch(err){}return}if(ESOP_NUM.has(k))v=k==='pct'&&v===''?'':v===''?null:+v;if(k==='ticker')v=v.toUpperCase().trim();try{await write('esop/'+e.id,{[k]:v},true)}catch(err){}});

/* ---------- taxes ---------- */
S.slips=S.slips||[];S.taxstatus=S.taxstatus||{};
/* the corporation shows only for people who have one (or have papers for one) */
const hasCorp=()=>CORP||CORPIDS().length>0||!!SETUP()?.applies?.corp||!SETUP()||(S.slips||[]).some(s=>s.person==='Corporation')||Object.keys(S.taxstatus||{}).some(k=>k.startsWith('Corporation-'));
const TAXWHO=()=>[...PK(),...(hasCorp()?['Corporation']:[])];
/* returns still to file. A new household is only asked about them if it said it has some to catch up on. */
function lateReturns(){if(SETUP()&&!SETUP().applies?.taxes&&!Object.keys(S.taxstatus||{}).length)return [];const out=[];for(const w of TAXWHO())for(const y of ['2023','2024','2025'])if((S.taxstatus?.[w+'-'+y]||'Not started')==='Not started')out.push(pname(w)+' '+y);return out}
const TAXYEARS=['2023','2024','2025','2026'];
const TSTAT=['Not started','Gathering slips','With CPA','Filed','Assessed (NOA received)','Not required'];
const SLIPTYPES=['T4','T4A','T5','T3','T5008','T2202','RRSP receipt','FHSA (T4FHSA)','T4E','T4RSP','Student loan interest','Professional dues receipt','Donation receipt','Medical receipt','Childcare receipt','Other'];
const KEYBOX={T4:{'14':'Employment income','22':'Income tax deducted','16':'CPP contributions','18':'EI premiums','20':'RPP contributions','44':'Union / professional dues','52':'Pension adjustment'},T2202:{'23':'Tuition (eligible)','24':'Months part-time','25':'Months full-time'},T5:{'13':'Interest','24':'Eligible dividends','18':'Capital gains dividends'},'RRSP receipt':{amount:'Contribution'},'FHSA (T4FHSA)':{amount:'Contribution'}};
/* slips each person should collect: the usual ones, plus any kind they have had in another year (tuition, dues, donations…) */
const SLIPLABEL={T4:'T4 from each employer','RRSP receipt':'RRSP receipts, including any share-plan RRSP contributions',T5:'T5 for bank interest or dividends over $50','FHSA (T4FHSA)':'FHSA slip, from the year you open one',T2202:'T2202 tuition slips (unused credits carry forward)','Student loan interest':'Interest paid on government student loans (NSLSC / OSAP)','Professional dues receipt':'Professional dues receipts not already on the T4 (box 44)','Donation receipt':'Donation receipts','Medical receipt':'Medical receipts','Childcare receipt':'Childcare receipts',T4A:'T4A (fellowships, contract or other income)',T3:'T3 from investment funds',T5008:'T5008 for investments sold',T4E:'T4E for EI benefits',T4RSP:'T4RSP for RRSP withdrawals'};
const expectedFor=w=>{const base=['T4','RRSP receipt','T5','FHSA (T4FHSA)'],had=[...new Set((S.slips||[]).filter(x=>x.person===w).map(x=>x.type))].filter(t=>SLIPLABEL[t]&&!base.includes(t));return [...base,...had].map(t=>[t,SLIPLABEL[t]])};
const EXPECTED={ Corporation:[['Bank statements','Bank and credit card statements, every month of the year'],['Receipts','Receipts for expenses (keep 6 years)'],['Financial statements','Financial statements from your accountant (year-end)'],['T2','T2 corporate return and schedules'],['HST return','HST returns, if registered'],['T4/T5 summary','T4 or T5 summary for what the corporation paid you'],['CRA notice','CRA notices of assessment and letters'],['Minute book','Minute book: dividend and director resolutions'],['Shareholder loan','Shareholder loan record: money in and out']]};
let taxWho=CORP?'Corporation':'',taxYear=String(new Date().getFullYear()-1);
const slipKey=(w,y)=>w+'-'+y;
/* filing steps: only when a return is late or marked in progress */
const behindOnTaxes=()=>CORP||!!SETUP()?.applies?.taxes||Object.values(S.taxstatus||{}).some(v=>/Gathering|With CPA/.test(v))||S.debts.some(d=>d.kind==='tax'&&(+d.balance||0)>0)||(!SETUP()&&lateReturns().length>0);
/* red only once a return is really overdue */
const lateYear=(w,y)=>w==='Corporation'?todayStr()>`${+y+1}-06-30`:todayStr()>`${+y+1}-04-30`;
function renderTaxes(){{const n=$('#taxNext');if(n&&!CORP){const Y=+todayStr().slice(0,4),y=todayStr()<=`${Y}-04-30`?Y:Y+1,L=lateReturns();n.textContent=`Next deadline: April 30, ${y}, for ${y-1} returns.${L.length?` ${L.length} earlier return${L.length===1?' is':'s are'} not started.`:''}`}}
  {const ts=$('#taxStepsCard');if(ts)ts.style.display=behindOnTaxes()?'':'none'}
  
  if(!CORP&&!TAXWHO().includes(taxWho))taxWho=A1;
  $$('#taxWho button').forEach(b=>b.classList.toggle('pri',b.dataset.tw===taxWho));
  $('#taxYear').innerHTML=TAXYEARS.map(y=>`<option ${y===taxYear?'selected':''}>${y}</option>`).join('');
  // status matrix
  const due=w=>w==='Corporation'?'6 months after year-end':'Apr 30 (Jun 15 if self-employed; balance due Apr 30)';
  $('#taxMatrix').innerHTML=`<table class="stack"><thead><tr><th>Who</th>${TAXYEARS.slice(0,3).map(y=>`<th>${y}</th>`).join('')}<th>Deadline</th></tr></thead><tbody>${(CORP?['Corporation']:TAXWHO()).map(w=>`<tr><td><b>${esc(pname(w))}</b></td>${TAXYEARS.slice(0,3).map(y=>{const k=slipKey(w,y),v=S.taxstatus[k]||'Not started',c=/Filed|Assessed|Not required/.test(v)?'#3fbf5f':/CPA|Gathering/.test(v)?'#ffb703':lateYear(w,y)?'#ff5d73':'#9aa39a';return `<td><select data-ts="${esc(k)}" style="border-left:5px solid ${c};font-size:14px;min-height:38px">${TSTAT.map(s=>`<option value="${esc(s)}" ${s===v?'selected':''}>${esc(s==='With CPA'?'With the accountant':s)}</option>`).join('')}</select></td>`}).join('')}<td class="small muted">${esc(due(w))}</td></tr>`).join('')}</tbody></table>`;
  // slips for selected person/year
  const L=S.slips.filter(s=>s.person===taxWho&&String(s.year)===taxYear);
  const cp=Object.values(S.corpPayouts||{}).flat().filter(p=>String(p.date).startsWith(taxYear)),own=id=>profMeta(id).owner,fromCorp=Object.entries(S.corpPayouts||{}).flatMap(([id,L])=>own(id)===taxWho?L.filter(p=>String(p.date).startsWith(taxYear)):[]);
  const exp=[...(taxWho==='Corporation'?EXPECTED.Corporation:expectedFor(taxWho)),...(fromCorp.some(p=>p.type==='salary')?[['T4','T4 from your corporation (salary)']]:[]),...(fromCorp.some(p=>p.type==='dividend')?[['T5','T5 from your corporation (dividends)']]:[]),...((S.esop||[]).some(e=>e.person===taxWho&&(+e.split?.EPSP>0||e.matchAcct==='EPSP'))?[['T4PS','T4PS from the share plan (EPSP part)']]:[])];
  $('#slipExpected').innerHTML=exp.map(([t,label])=>{const ok=L.some(s=>s.type===t);return `<div class="task ${ok?'done':''}" style="cursor:default"><input type="checkbox" disabled ${ok?'checked':''} aria-label="${esc(label)}"><span>${esc(label)}</span></div>`}).join('');
  $('#slipList').innerHTML=L.length?L.map(s=>{const names=KEYBOX[s.type]||{};const rows=Object.entries(s.boxes||{}).slice(0,12).map(([b,v])=>`<div class="kv"><span>${esc(names[b]||(/^\d+$/.test(b)?'Box '+b:b))}</span><b>${typeof v==='number'?esc($c(v)):esc(String(v).slice(0,40))}</b></div>`).join('');
    return `<div class="drow" style="--k:#3157ff"><div class="drow-h"><div><b>${esc(s.type)}</b> <span class="muted small">${esc(s.issuer||'')}</span></div><div class="chips">${s.fileId&&S.files.some(f=>f.id===s.fileId)?`<button type="button" class="ghost" data-fopen="${esc(s.fileId)}">View original</button>`:''}${X('slips/'+s.id,'slip')}</div></div><div class="slipg">${rows||'<span class="muted small">No amounts read</span>'}</div>${s.summary?`<div class="small muted">${esc(s.summary)}</div>`:''}</div>`}).join(''):`<p class="muted small">${CORP?`No documents saved for ${esc(taxYear)} yet.`:`No ${esc(taxYear)} slips${SOLO()?'':` for ${esc(pname(taxWho))}`} yet.`}</p>`;
  const inc=L.filter(s=>s.type==='T4').reduce((a,s)=>a+(+s.boxes?.['14']||0),0),ded=L.filter(s=>s.type==='T4').reduce((a,s)=>a+(+s.boxes?.['22']||0),0),rrsp=L.filter(s=>s.type==='RRSP receipt').reduce((a,s)=>a+(+s.boxes?.amount||0),0);
  $('#slipTotals').innerHTML=L.length?[['t3','Employment income',$m(inc)],['t1','Tax already deducted',$m(ded)],['t2','RRSP contributions',$m(rrsp)]].map(t=>`<div class="tile ${t[0]}"><div class="k">${esc(t[1])} · ${esc(taxYear)}</div><div class="v">${esc(t[2])}</div></div>`).join(''):'';
  renderTaxCoach();try{renderTaxDocs()}catch(e){console.warn(e)}
}
$('#taxWho').addEventListener('click',e=>{const b=e.target.closest('[data-tw]');if(b){taxWho=b.dataset.tw;renderTaxes()}});
$('#taxYear').addEventListener('change',e=>{taxYear=e.target.value;renderTaxes()});
$('#taxMatrix').addEventListener('change',async e=>{const k=e.target.dataset.ts;if(!k)return;try{await write('app/taxstatus',{...S.taxstatus,[k]:e.target.value});toast('Saved');if(/Filed|Assessed/.test(e.target.value)){confetti();logEntry(`marked ${k.replace('-',' ')} taxes as ${e.target.value.toLowerCase()}`)}}catch(err){}});
const SLIP_PROMPT=(who,year)=>`Read this Canadian tax slip or receipt. Return ONLY JSON: {"type":"one of ${SLIPTYPES.join(' | ')}","year":"tax year","issuer":"payer or institution name","boxes":{"14":0},"summary":"one short sentence"}. For T-slips use the box numbers as keys with numeric dollar values (e.g. T4 boxes 14,16,17,18,20,22,24,26,44,46,52, and box 50 (pension plan registration number) as a string; T2202 boxes 23,24,25; T5 boxes 13,18,24,25). For receipts use {"amount":number}. NEVER include the Social Insurance Number, account numbers, addresses or dates of birth. The slip belongs to ${pname(who)}; the year selected in the app is ${year}.`;
async function readSlip(file){
  const msg=$('#slipMsg');if(!sample){msg.textContent='Warren can\'t read files right now.';return}
  msg.textContent='Reading '+file.name+'…';
  const kept=keepOriginal(file,'Tax slips',{person:taxWho,year:String(taxYear)});
  let res;
  try{if(/\.pdf$/i.test(file.name)||file.type==='application/pdf'){const txt=await pdfText(file);res=thinText(txt)?await sample.json(SLIP_PROMPT(taxWho,taxYear),{images:await pdfPageImages(file,3),modelTier:'default'}):await sample.json(SLIP_PROMPT(taxWho,taxYear)+'\n\nSLIP TEXT:\n'+txt.slice(0,15000),{modelTier:'default'})}
    else if(file.type.startsWith('image/')||/\.(heic|heif|jpe?g|png|webp)$/i.test(file.name))res=await sample.json(SLIP_PROMPT(taxWho,taxYear),{images:await prepImages([file]),modelTier:'default'});
    else{msg.textContent='Use a PDF or a photo of the slip.';return}}
  catch(e){msg.textContent='Could not read '+file.name+': '+(e?.message||'error');return}
  const one=Array.isArray(res)?res[0]:res;if(!one){msg.textContent='Nothing found on that slip.';return}
  const boxes={};for(const[k,v]of Object.entries(one.boxes||{})){if(/sin|social|account|address|birth/i.test(k))continue;const n=+String(v).replace(/[^0-9.-]/g,'');boxes[k]=isNaN(n)?String(v).slice(0,40):n}
  const slip={person:taxWho,year:String(one.year||taxYear).slice(0,4),type:SLIPTYPES.includes(one.type)?one.type:'Other',issuer:String(one.issuer||'').slice(0,60),boxes,summary:String(one.summary||'').slice(0,200),addedBy:who(),at:Date.now()};
  const fileId=await kept;if(fileId){slip.fileId=fileId;if(slip.year!==String(taxYear))write('files/'+fileId,{year:slip.year},true).catch(()=>{})}
  try{await write('slips/'+uid(),slip);taxYear=slip.year;msg.textContent=`Saved ${slip.type} from ${slip.issuer||'issuer'} (${slip.year}). Check the amounts below match the slip.`;renderTaxes()}catch(e){}
}
$('#slipIn').addEventListener('change',async e=>{for(const f of e.target.files)await readSlip(f);e.target.value=''});
const sdrop=$('#slipDrop');['dragenter','dragover'].forEach(t=>sdrop.addEventListener(t,e=>{e.preventDefault();sdrop.classList.add('hot')}));['dragleave','drop'].forEach(t=>sdrop.addEventListener(t,e=>{e.preventDefault();sdrop.classList.remove('hot')}));
sdrop.addEventListener('drop',async e=>{for(const f of e.dataTransfer.files)await readSlip(f)});
const TAXP={
 review:['Slip review','Review the tax slips we have saved, person by person and year by year: total income, tax already deducted, a rough estimate of refund or balance owing using current federal and Ontario rates (state it is an estimate), slips that look missing compared with our situation, and anything unusual. Use web search for the correct year\'s brackets and credits.'],
 strategies:['Ways to cut taxes','Using web search for current Canadian and Ontario rules, list the strategies that could reduce our taxable income or tax, ranked by estimated dollars saved for us: RRSP (including any share-plan RRSP) and FHSA deductions and when to claim them (a person whose income will rise can carry FHSA/RRSP deductions forward to higher-income years), spousal RRSP timing, tuition credit carry-forward, student loan interest credit, professional dues, moving expenses if anyone relocates for work, any corporation in DATA (salary vs dividends, expenses, whether to keep it), a future professional corporation if DATA mentions one, pension adjustment effects, charitable giving, and tax-efficient investing (what to hold in TFSA vs RRSP vs non-registered, capital gains vs interest). For each: who, how much, what to do, and when.'],
 steps:['Filing plan','Give us a numbered, step-by-step plan to get every overdue return filed (each person\'s personal return, any corporation\'s T2s and any HST), in the right order, with what to gather, where to get slips (CRA My Account Auto-fill), whether to use the Voluntary Disclosures Program, payment arrangements, and the 2026 deadlines. Mark which steps the CPA does and which we do.'],
 cpa:['Package for your accountant','Write a concise, well-organised summary to hand to our CPA: each person and year, filing status, slips we have with key amounts, slips still missing, our questions (ESOP RRSP/DPSP vs EPSP treatment, shareholder loan, VDP, tuition credits, FHSA), and relevant facts about our situation. Plain text, ready to email.']
};
function taxData(){return {today:todayStr(),...(CORP?{corporation:corpSnapshot().corporation,thisYearPaidToOwner:corpSnapshot().payoutsThisYear,shareholderLoan:shlStatus(),revenueLogged:(S.revenue||[]).length}:{}),filingStatus:S.taxstatus,slips:S.slips.map(s=>({person:s.person,year:s.year,type:s.type,issuer:s.issuer,boxes:s.boxes})),household:snapshot().household,incomes:S.settings?.income,employeeSharePlans:typeof esopSummary==='function'?esopSummary():[],debts:S.debts.filter(d=>d.kind==='tax').map(d=>({name:d.name,balance:d.balance,note:d.note})),goals:S.goals.map(g=>({name:g.name,current:g.current,target:g.target}))}}
const taxSys=()=>(CORP?'You are a careful Canadian small-business tax educator for an Ontario owner-managed corporation (DATA.corporation); focus on the corporation, and mention the owner\'s personal tax only where the two connect. ':'')+'You are a careful Canadian personal and small-business tax educator for an Ontario household. Use web search to confirm current-year rules and numbers. Be specific and practical, use their numbers, show estimates as estimates. Never ask for or repeat a SIN. You are not a CPA: end with one short line to confirm with their accountant.';
const TAXP_CORP={
 review:['Document review','Review the corporation\'s saved tax documents (financial statements, T2s, HST returns, T4/T5 summaries, CRA notices) year by year: what is filed, what looks missing compared with its filing status, anything unusual, and a rough estimate of corporate tax on its profit at the small-business rate (say it is an estimate). Use web search for current rules.'],
 strategies:['Ways to cut corporate tax','Using web search for current Canadian and Ontario rules, list the strategies that could reduce this corporation\'s tax and the owner\'s overall tax, ranked by estimated dollars saved: deductible expenses it may be missing (home office, phone, software, vehicle, training, meals at 50%), capital cost allowance on equipment, salary vs dividends for the owner (CPP and RRSP room), bonus accruals paid within 180 days of year-end, the HST quick method if registered, staying under the $50,000 passive-income limit, and any credits it might qualify for. Flag rules that trip owners up (shareholder loans, TOSI when paying family). Use our numbers.'],
 steps:['Corporate filing plan','Give a numbered, step-by-step plan to get every overdue corporate return filed and stay current: T2s by year, HST returns if registered, T4/T5 slips for what the corporation paid the owner, whether the Voluntary Disclosures Program fits, a CRA payment arrangement for the balance, and the corporation\'s upcoming deadlines from its year-end. Mark which steps the accountant does and which the owner does.'],
 cpa:['Package for the accountant','Write a concise, well-organised summary to hand to the corporation\'s accountant: the corporation (year-end, HST status, status), each year and its filing status, documents we have, documents missing, what it paid the owner and how, the shareholder-loan balance and dates, the CRA balance, and our questions. Plain text, ready to email.']};
let taxBusy=false;
async function runTax(key,detail){
  if(!sample||taxBusy)return;taxBusy=true;const [title,ask]=(CORP&&TAXP_CORP[key])||TAXP[key];
  $('#taxTitle').textContent=title;const _st=Date.now(),_ti=setInterval(()=>{$('#taxMeta').textContent='working… '+Math.round((Date.now()-_st)/1000)+'s'},1000);$('#taxMeta').textContent='working…';$('#taxOut').textContent='Reading your slips and researching current rules. This can take up to a minute…';$('#taxSrc').innerHTML='';
  $$('#taxBtns button').forEach(b=>b.disabled=true);
  const data=taxData();
  try{const r=await sample(ask+'\n\nOUR DATA:\n'+JSON.stringify(data),{system:(CORP?'You are a careful Canadian small-business tax educator for an Ontario owner-managed corporation (DATA.corporation); focus on the corporation, and mention the owner\'s personal tax only where the two connect. ':'')+'You are a careful Canadian personal and small-business tax educator for an Ontario household. Use web search to confirm current-year rules and numbers, and cite sources. Be specific and practical, use their numbers, show estimates as estimates. Never ask for or repeat a SIN. You are not a CPA: add one short line saying to confirm with their CPA before filing.'+styleFor(detail),web:true,maxSearches:6,maxTokens:3500});
    wShow('tax');$('#taxOut').innerHTML=mdLite(r.text);$('#taxMeta').textContent=pname(who())+' · just now';$('#taxSrc').innerHTML=(r.sources||[]).filter(s=>/^https:\/\//.test(s.url)).slice(0,8).map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener" class="pill" style="margin:4px 6px 0 0;text-decoration:none">${esc(String(s.title||s.url).slice(0,60))}</a>`).join('');
    if(db&&S.canWrite)write('app/taxcoach',{title,text:r.text,sources:r.sources||[],key,detail:!!detail,at:Date.now(),who:who()}).catch(()=>{});
  }catch(e){$('#taxOut').textContent='Something went wrong: '+(e?.message||'unknown error');$('#taxMeta').textContent=''}
  clearInterval(_ti);taxBusy=false;$$('#taxBtns button').forEach(b=>b.disabled=false);
}
$('#taxBtns').addEventListener('click',e=>{const b=e.target.closest('[data-tx2]');if(b)runTax(b.dataset.tx2)});
function renderTaxCoach(){try{if(!chatPend.tax)renderChat('tax')}catch(e){}const c=S.taxcoach;if(!c&&!taxBusy&&$('#taxMeta').textContent){$('#taxTitle').textContent='Latest tax note';$('#taxMeta').textContent='';$('#taxSrc').innerHTML='';$('#taxOut').innerHTML='<span class="muted">Note deleted.</span>'}if(c&&c.text&&!taxBusy){$('#taxTitle').textContent=c.title;$('#taxMeta').textContent=`${pname(c.who)} · ${new Date(c.at).toLocaleDateString('en-CA',{month:'short',day:'numeric'})}`;$('#taxOut').innerHTML=mdLite(c.text);$('#taxSrc').innerHTML=(c.sources||[]).filter(s=>/^https:\/\//.test(s.url)).slice(0,8).map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener" class="pill" style="margin:4px 6px 0 0;text-decoration:none">${esc(String(s.title||s.url).slice(0,60))}</a>`).join('')}}
$('#taxCopy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('#taxOut').innerText);toast('Copied')}catch(e){toast('Select the text and copy it')}});

/* ---------- import holdings from investment statements ---------- */
let HIMP=null,ESOPIMP=null;
function esopMatchFor(who,ep){const L=esopsOf(who),tk=String(ep?.ticker||'').toUpperCase().replace(/\.TO$/,''),em=String(ep?.employer||'').toLowerCase();
  return L.find(x=>tk&&String(x.ticker||'').toUpperCase()===tk)||L.find(x=>em&&x.employer&&(em.includes(x.employer.toLowerCase())||x.employer.toLowerCase().includes(em)))||(L.length===1?L[0]:null)}
function esopImportBox(){const ep=ESOPIMP;if(!ep)return'';const who=$('#hImpWho')?.value||A1,e=esopMatchFor(who,ep);
  const tot=+ep.sharesTotal||((+ep.sharesAvailable||0)+(+ep.sharesLocked||0)),vest=+ep.sharesAvailable||Math.max(0,tot-(+ep.sharesLocked||0));
  const rows=[['Total shares',e?.sharesTotal,tot,'num'],['Vested (available) shares',e?.sharesVested,vest,'num'],['Your contributions so far',e?.contribEmp,+ep.employeeContributionsTotal||null,'$'],['Employer match so far',e?.contribMatch,+ep.employerContributionsTotal||null,'$'],['Share price',e?esopPrice(e):null,+ep.price||null,'$']].filter(r=>r[2]!=null);
  const fm=(v,k)=>v==null||v===''?'—':k==='$'?$m(+v):(+v).toFixed(4);
  return `<div class="card" style="margin:10px 0;border:2px solid var(--teal,#00b8a9)"><b>This is an employee share plan statement${ep.employer?' ('+esc(ep.employer)+')':''}.</b>
  <p class="small muted" style="margin:4px 0 8px">Update ${esc(pname(who))}'s share plan instead of adding these as separate holdings, so the shares aren't counted twice.${ep.matchAccount&&ep.matchAccount!=='unknown'?` The match goes to the <b>${esc(ep.matchAccount)}</b>.`:''}${ep.lockedUntil?` Locked shares unlock from ${esc(ep.lockedUntil)}.`:''}${+ep.dividendsReinvested?` Dividends reinvested: ${esc($m(+ep.dividendsReinvested))}.`:''}</p>
  <div class="scroll"><table class="chg"><thead><tr><th>Field</th><th class="n">Share plan now</th><th class="n">From statement</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r[0])}</td><td class="n">${esc(fm(r[1],r[3]))}</td><td class="n"><b>${esc(fm(r[2],r[3]))}</b></td></tr>`).join('')}</tbody></table></div>
  <p class="small muted" style="margin:6px 0">Contribution totals cover this statement's period only. If your plan started earlier, add the earlier amounts before saving.</p>
  <div class="row"><button type="button" class="go" id="esopImpApply">${e?'Update '+esc(who)+"'s "+esc(esopName(e)):'Add as a new share plan for '+esc(who)}</button></div></div>`}
const IMP_PROMPT=()=>`Read this Canadian investment or brokerage statement (or screenshot). Return ONLY JSON:
{"statementDate":"YYYY-MM-DD","institution":"","accounts":[{"type":"TFSA|RRSP|FHSA|RESP|Non-registered|Corporate|DPSP|EPSP|LIRA|Other","owner":"${PPL().map(p=>p.name).join('|')}|unknown","positions":[{"ticker":"","name":"","units":0,"price":0,"marketValue":0,"bookCost":0,"currency":"CAD|USD","assetClass":"${ACLS.join('|')}"}],"cash":0}],"employeePlan":null}
If this is an employee share purchase plan statement (ESOP/ESPP, e.g. Computershare/EquatePlus, Solium, Shareworks), ALSO fill "employeePlan":{"employer":"","ticker":"","price":0,"priceDate":"YYYY-MM-DD","sharesTotal":0,"sharesAvailable":0,"sharesLocked":0,"lockedUntil":"YYYY-MM-DD","employeeContributionsTotal":0,"employerContributionsTotal":0,"dividendsReinvested":0,"matchAccount":"DPSP|EPSP|unknown","firstContributionDate":"YYYY-MM-DD","lastContributionDate":"YYYY-MM-DD","payFrequency":"weekly|biweekly|semimonthly|monthly|unknown","accounts":{"RRSP":{"shares":0,"value":0},"TFSA":{"shares":0,"value":0},"DPSP":{"shares":0,"value":0}},"employeeByAccount":{"RRSP":0,"TFSA":0},"latestPay":{"RRSP":0,"TFSA":0,"company":0},"dividendPerShare":0,"purchases":[{"contributionDate":"YYYY-MM-DD","tradeDate":"YYYY-MM-DD","account":"RRSP|TFSA|DPSP|other","shares":0,"price":0}]} where sharesAvailable = vested/available-for-trading shares, sharesLocked = unvested/locked matching shares, the contribution totals add up every purchase in the statement period by who paid (Participant vs Company/Employer), and lockedUntil is the earliest "available from" date of locked shares. accounts = shares and value in each plan account (participant RRSP, participant TFSA, matching/DPSP); employeeByAccount = participant contribution totals per account; latestPay = the amounts on the most recent contribution date (participant RRSP, participant TFSA, company); purchases = the individual purchases listed (newest first, up to 20), each with its contribution date and the trade/purchase date; empty if only totals are shown; lastContributionDate = that most recent contribution date (the "Contribution Date" column, not the trade date); payFrequency from the spacing of contribution dates; dividendPerShare = the per-share dividend rate shown (e.g. "at 1.71 CAD rate" → 1.71). Otherwise leave it null.
Rules: one entry per account on the statement. Use the exchange ticker without suffix (e.g. XEQT, VFV, AAPL); for mutual funds use the fund code; for GICs use "GIC" and put the principal in units with price 1. units and price as numbers. bookCost is the total book/ACB value for the position if shown, else 0. Classify all-in-one asset allocation ETFs (XEQT, VEQT, VGRO, XGRO, VBAL, ZEQT...) as "All-in-one ETF". NEVER include account numbers, SIN, addresses or dates of birth.`;
function mapAcct(type,owner){const k=namesIn(owner)[0]||($('#hImpWho')?.value||A1),o=pname(k);
  return {TFSA:o+' TFSA',RRSP:o+' RRSP',FHSA:o+' FHSA',DPSP:o+' ESOP',EPSP:o+' ESOP','Non-registered':'Non-registered',Corporate:'Corporation'}[type]||'Non-registered'}
async function readInvStatement(fileOrFiles){
  const files=Array.isArray(fileOrFiles)?fileOrFiles:[fileOrFiles];
  const msg=$('#hImpMsg');if(!sample){msg.textContent='Warren can\'t read files right now.';return}
  const label=files.length>1?files.length+' files':files[0].name;
  msg.textContent='Reading '+label+'… this can take 20–60 seconds.';
  files.forEach(f=>keepOriginal(f,'Investment statements',{person:$('#hImpWho')?.value||undefined}));
  let res;
  try{let text='',imgs=[];
    for(const f of files){
      if(/\.pdf$/i.test(f.name)||f.type==='application/pdf'){const t=await pdfText(f);if(thinText(t)){msg.textContent='Scanned PDF: reading the pages as pictures…';imgs=imgs.concat(await pdfPageImages(f))}else text+='\n'+t}
      else if(f.type.startsWith('image/')||/\.(heic|heif|jpe?g|png|webp)$/i.test(f.name)){msg.textContent='Sharpening '+f.name+'…';imgs=imgs.concat(await prepImages([f]))}
      else text+='\n'+await f.text()}
    imgs=imgs.slice(0,IMG_MAX);msg.textContent=`Warren is reading ${label}${imgs.length?` (${imgs.length} picture${imgs.length===1?'':'s'})`:''}… this can take 20–60 seconds.`;
    res=await sample.json(IMP_PROMPT()+(text?'\n\nSTATEMENT TEXT:\n'+text.slice(0,24000):'')+(imgs.length>1?'\n\nThe pictures are consecutive slices/pages of the same statement, in order, overlapping slightly: count each line once.':''),{modelTier:'default',...(imgs.length?{images:imgs}:{})})}
  catch(e){msg.textContent='Could not read '+label+': '+(e?.message||'error');return}
  const ep=res?.employeePlan;ESOPIMP=ep&&(+ep.sharesTotal||+ep.sharesAvailable||+ep.sharesLocked)?ep:null;
  const rows=[],date=parseDate(res?.statementDate||'')||todayStr();
  for(const a of res?.accounts||[]){const acct=mapAcct(a.type,a.owner);
    for(const p of a.positions||[]){const t=String(p.ticker||p.name||'').toUpperCase().replace(/\.(TO|NE|V|CN)$/,'').trim().slice(0,20);if(!t)continue;
      const units=+p.units||0,price=+p.price||(units?(+p.marketValue||0)/units:0);
      const ex=S.holdings.find(h=>h.account===acct&&(h.ticker||'').toUpperCase()===t);
      rows.push({use:true,account:acct,ticker:t,name:String(p.name||'').slice(0,60),units,price,cost:+p.bookCost||0,currency:(p.currency||'CAD').toUpperCase(),market:(p.currency||'').toUpperCase()==='USD'?'US':'TSX',cls:ACLS.includes(p.assetClass)?p.assetClass:'Other',exId:ex?.id||null})}
    if(+a.cash>0){const ex=S.holdings.find(h=>h.account===acct&&(h.ticker||'').toUpperCase()==='CASH');rows.push({use:true,account:acct,ticker:'CASH',name:'Cash',units:+a.cash,price:0,cost:+a.cash,currency:'CAD',market:'Other',cls:'Cash / GIC / HISA',exId:ex?.id||null})}}
  if(ESOPIMP)rows.forEach(r=>r.use=false);
  if(!rows.length&&!ESOPIMP){msg.textContent='No positions found. Try a clearer screenshot or the PDF statement.';return}
  HIMP={date,institution:String(res?.institution||'').slice(0,40),rows};msg.textContent='';drawInvImport();
}
function drawInvImport(){
  const o=$('#hImpOut');if(!HIMP){o.hidden=true;return}o.hidden=false;
  const tot=HIMP.rows.filter(r=>r.use).reduce((a,r)=>a+(r.price?r.units*r.price:r.units),0);
  o.innerHTML=esopImportBox()+`<div class="banner" style="margin:10px 0">${ESOPIMP?'Positions below are unticked because they are the same ESOP shares. ':''}Found ${HIMP.rows.length} position${HIMP.rows.length===1?'':'s'}${HIMP.institution?' at '+esc(HIMP.institution):''} as of ${esc(HIMP.date)} · about ${esc($m(tot))}. Check the account and numbers, then apply.</div>
  <div class="scroll"><table class="stack"><thead><tr><th></th><th>Account</th><th>Ticker</th><th class="n">Units</th><th class="n">Price</th><th class="n">Book cost</th><th>Will</th></tr></thead><tbody>${HIMP.rows.map((r,i)=>`<tr><td><input type="checkbox" data-hi="${i}" data-hk="use" ${r.use?'checked':''} style="width:20px;min-height:0" aria-label="Include ${esc(r.ticker)}"></td><td><select data-hi="${i}" data-hk="account">${ACCTS().map(a=>`<option ${a===r.account?'selected':''}>${esc(a)}</option>`).join('')}</select></td><td><b>${esc(r.ticker)}</b><div class="small muted">${esc(r.name)}</div></td><td class="n"><input type="number" step="any" data-hi="${i}" data-hk="units" value="${esc(r.units)}" style="max-width:100px;text-align:right"></td><td class="n"><input type="number" step="any" data-hi="${i}" data-hk="price" value="${esc(r.price)}" style="max-width:90px;text-align:right"><div class="small muted">${esc(r.currency)}</div></td><td class="n"><input type="number" step="any" data-hi="${i}" data-hk="cost" value="${esc(r.cost)}" style="max-width:100px;text-align:right"></td><td>${(()=>{const ex=S.holdings.find(h=>h.account===r.account&&(h.ticker||'').toUpperCase()===r.ticker);return ex?'<span class="pill">Update</span>':'<span class="pill p-g">Add</span>'})()}</td></tr>`).join('')}</tbody></table></div>
  <label style="display:flex;gap:8px;align-items:center;margin-top:10px;font-weight:500;color:var(--ink)"><input type="checkbox" id="hImpStart" checked style="width:20px;min-height:0"> For accounts with no contributions logged yet, record the book cost as a starting balance (so growth is measured correctly)</label>
  <div class="row" style="margin-top:12px"><button type="button" class="ghost" id="hImpCancel">Discard</button><button type="button" class="go" id="hImpApply">Apply to holdings</button></div>`;
}
$('#hImpIn').addEventListener('change',async e=>{const fs=[...e.target.files];if(fs.length)await readInvStatement(fs);e.target.value=''});
$('#hImpOut').addEventListener('change',e=>{const i=e.target.dataset.hi,k=e.target.dataset.hk;if(i==null||!HIMP)return;const r=HIMP.rows[+i];r[k]=k==='use'?e.target.checked:['units','price','cost'].includes(k)?(+e.target.value||0):e.target.value;if(k==='account')drawInvImport()});
$('#hImpOut').addEventListener('click',async e=>{
  if(e.target.id==='hImpCancel'){HIMP=null;ESOPIMP=null;drawInvImport();return}
  if(e.target.id==='esopImpApply'&&ESOPIMP){const ep=ESOPIMP,who=$('#hImpWho')?.value||A1,ex=esopMatchFor(who,ep),id=ex?ex.id:who.toLowerCase()+'-'+Date.now().toString(36);
    const tot=+ep.sharesTotal||((+ep.sharesAvailable||0)+(+ep.sharesLocked||0)),vest=+ep.sharesAvailable||Math.max(0,tot-(+ep.sharesLocked||0));
    const A=ep.accounts||{},hasSubs=['RRSP','TFSA','DPSP'].some(k=>+A[k]?.shares>0),EB=ep.employeeByAccount||{},LP=ep.latestPay||{};
    const lpSum=(+LP.RRSP||0)+(+LP.TFSA||0),payBase=ex?.bbr?Math.min(+ex.bbr,+ex.rules?.cap||Infinity)/(PAYN[ep.payFrequency]||26):0,pctGuess=lpSum&&payBase?Math.round(lpSum/payBase*100):0;
    const subs=hasSubs?{snap:{asOf:ep.priceDate||HIMP.date||todayStr(),lastPay:esopSnapLastPay(ex,ep,HIMP.date),price:+ep.price||0,shares:{RRSP:+A.RRSP?.shares||0,TFSA:+A.TFSA?.shares||0,DPSP:+A.DPSP?.shares||0},cost:{RRSP:+EB.RRSP||0,TFSA:+EB.TFSA||0,DPSP:+ep.employerContributionsTotal||0}},divLog:{},contribAsOf:esopSnapLastPay(ex,ep,HIMP.date),...(esopLearnTiming(ex,ep.purchases,'statement')||{}),
      ...(PAYN[ep.payFrequency]?{payFreq:ep.payFrequency}:{}),...(+LP.RRSP||+LP.TFSA?{perPay:{RRSP:+LP.RRSP||0,TFSA:+LP.TFSA||0}}:{}),...(+ep.dividendPerShare?{divPerShare:+ep.dividendPerShare}:{}),...(ep.matchAccount==='DPSP'?{matchAcct:'DPSP'}:{}),
      ...(pctGuess&&!(+ex?.pct)?{pct:pctGuess}:{}),...(lpSum&&(pctGuess||+ex?.pct)?{split:{RRSP:Math.round((pctGuess||+ex.pct)*(+LP.RRSP||0)/lpSum*10)/10,TFSA:Math.round((pctGuess||+ex.pct)*(+LP.TFSA||0)/lpSum*10)/10,EPSP:0}}:{})}:{};
    const data={...subs,sharesTotal:Math.round(tot*1e6)/1e6,sharesVested:Math.round(vest*1e6)/1e6,...(+ep.price?{lastPrice:+ep.price,lastPriceDate:ep.priceDate||HIMP.date}:{}),...(+ep.employeeContributionsTotal?{contribEmp:Math.round(+ep.employeeContributionsTotal*100)/100}:{}),...(+ep.employerContributionsTotal?{contribMatch:Math.round(+ep.employerContributionsTotal*100)/100}:{}),...(ep.firstContributionDate&&!ex?.firstDeduction?{firstDeduction:ep.firstContributionDate}:{})};
    if(hasSubs&&!data.firstDeduction&&!ex?.firstDeduction&&ep.firstContributionDate)data.firstDeduction=ep.firstContributionDate;
    const pred=ex&&hasSubs&&ex.snap?(()=>{const sh=esopSubShares(ex,data.snap.lastPay);return Math.round(ESOP_SUBS.reduce((a,k)=>a+(+sh[k]||0),0)*1e4)/1e4})():null,stmtTot=hasSubs?Math.round(ESOP_SUBS.reduce((a,k)=>a+(+data.snap.shares[k]||0),0)*1e4)/1e4:null;
    const prev=ex?{sharesTotal:ex.sharesTotal,sharesVested:ex.sharesVested,lastPrice:ex.lastPrice,contribEmp:ex.contribEmp,contribMatch:ex.contribMatch,snap:ex.snap||null,divLog:ex.divLog||null,payFreq:ex.payFreq||null,perPay:ex.perPay||null,contribAsOf:ex.contribAsOf||null}:null;
    try{if(!ex)await write('app/esopwho',{[who]:'yes'},true);if(ex)await write('esop/'+id,data,true);else{const pr=ESOP_PRESETS.Custom;await write('esop/'+id,{person:who,type:'match',createdAt:Date.now(),acct:`${pname(who)} ${ep.employer||pr.employer||'Share plan '+(esopsOf(who).length+1)} share plan`,preset:'Custom',employer:ep.employer||pr.employer,ticker:(ep.ticker||pr.ticker||'').toUpperCase(),market:pr.market,rules:pr.rules,notes:pr.notes,...data})}
      notify(`${pname(who)}'s share plan updated from a statement`,`Statement dated ${HIMP?.date||''}.`,[['Total shares',prev?.sharesTotal,data.sharesTotal,'num'],['Vested shares',prev?.sharesVested,data.sharesVested,'num'],['Your contributions',prev?.contribEmp,data.contribEmp],['Employer match',prev?.contribMatch,data.contribMatch],['Share price',prev?.lastPrice,data.lastPrice]].filter(r=>r[2]!=null).map(r=>({label:r[0],from:r[1]??null,to:r[2],...(r[3]?{fmt:r[3]}:{})})),'import');
      ESOPIMP=null;if(!HIMP.rows.some(r=>r.use))HIMP=null;drawInvImport();toast(pred!=null&&stmtTot!=null?(Math.abs(stmtTot-pred)<0.01?'Share plan updated. The app\'s estimate matched to within 0.01 shares.':`Share plan updated. The app's estimate was off by ${Math.abs(stmtTot-pred).toFixed(4)} shares; now exact.`):'Share plan updated');if(hasSubs){setTimeout(()=>{const e2=(S.esop||[]).find(x=>x.id===id);if(e2){if(e2.payFreq)esopPayLog(e2);else esopSyncSubs(e2,true)}},600)}if(prev)offerUndo('Share plan updated',()=>write('esop/'+id,prev,true))}catch(err){}
    return}
  if(e.target.id!=='hImpApply'||!HIMP)return;
  const b=e.target;b.disabled=true;let n=0;const startAccts={};const impChg=HIMP.rows.filter(r=>r.use).map(r=>{const ex=S.holdings.find(h=>h.account===r.account&&(h.ticker||'').toUpperCase()===r.ticker);return {label:`${r.ticker} (${r.account}) units`,from:ex?+ex.units:null,to:r.units,fmt:'num'}});
  try{for(const r of HIMP.rows.filter(r=>r.use)){const ex=S.holdings.find(h=>h.account===r.account&&(h.ticker||'').toUpperCase()===r.ticker);
      const data={account:r.account,ticker:r.ticker,market:r.market,cls:r.cls,units:r.units,price:r.price,cost:r.cost,currency:r.currency,priceAsOf:HIMP.date};
      if(ex)await write('holdings/'+ex.id,data,true);else await write('holdings/'+uid(),data);n++;
      startAccts[r.account]=(startAccts[r.account]||0)+(r.cost||(r.price?r.units*r.price:r.units))}
    if($('#hImpStart')?.checked)for(const[acct,amt]of Object.entries(startAccts)){if(!S.contribs.some(c=>c.account===acct)&&amt>0)await write('contribs/'+uid(),{date:HIMP.date,account:acct,kind:'starting',amount:Math.round(amt*100)/100,note:'From '+(HIMP.institution||'statement')+' (book cost)',who:who()})}
    notify(`Holdings updated from ${HIMP.institution||'a statement'}`,`Statement dated ${HIMP.date}. Units, prices and book costs below now match the statement.`,impChg,'import');
    toast(`Updated ${n} holding${n===1?'':'s'}`);logEntry(`imported ${n} holdings from ${HIMP.institution||'a statement'}`);HIMP=null;drawInvImport();setTimeout(()=>{snapValue();updatePrices(true)},600);
  }catch(err){b.disabled=false}
});

/* ---------- accordion summaries ---------- */
function accSums(){const set=(id,t)=>{const e=document.getElementById(id);if(e&&e.textContent!==t)e.textContent=t};
  try{
    const k=todayStr().slice(0,7),b=budgetNums();
    set('sumNext',S.tasks.filter(t=>!t.done).length+' open');
    const lf=S.log[0];set('sumFeed',lf?`${pname(lf.who)} ${String(lf.text||'').slice(0,38)}${String(lf.text||'').length>38?'…':''}`:'');
    set('sumBadges',$('#badgeCount')?.textContent||'');
    const cb=S.settings?.catBudgets||{},sp={};spendTx(k).forEach(t=>{sp[t.cat]=(sp[t.cat]||0)+(+t.amt||0)});const near=Object.entries(cb).filter(([c,L])=>L>0&&(sp[c]||0)>=.8*L).length;
    set('sumTx',monthTx(spMonth||k).length+' in '+mLabel(spMonth||k));
    const tm=(()=>{const m={},nm={};monthTx(spMonth||k).forEach(t=>{if(!spendable(t))return;const n=merchantKey(t.desc);m[n]=(m[n]||0)+(+t.amt||0);(nm[n]=nm[n]||[]).push(t)});const e=Object.entries(m).sort((a,b)=>b[1]-a[1])[0];return e?`top: ${merchantName(nm[e[0]])} ${$m(e[1])}`:''})();set('sumMerch',tm);
    if(typeof portfolio==='function'){const P=portfolio();set('sumHold',`${S.holdings.length} holding${S.holdings.length===1?'':'s'} · ${$m(P.value)}`);set('sumContrib',`${S.contribs.length} entr${S.contribs.length===1?'y':'ies'} · ${$m(P.contributed)} put in`)}
    if(typeof esopValue==='function'){const L=S.esop||[];set('sumEsop',L.length?`${L.length} plan${L.length>1?'s':''} · ${$m(L.reduce((a,e)=>a+esopValue(e),0))}`:'tell us if you have one')}
    if(typeof ladder==='function'){const L=ladder(),i=L.findIndex(x=>!x[2]);set('sumLadder',i<0?'all done':`Step ${i+1}: ${L[i][0]}`)}
    if(typeof riskProfile==='function'){const p=riskProfile();set('sumProfile',p?p.name+' · '+p.equity+'% stocks long-term':'take the 4-question quiz')}
    if(typeof REVIEW!=='undefined'){const r=Object.values(S.invest?.reviewed||{}).filter(Boolean).length,n=(CORP?REVIEW_CORP:REVIEW).reduce((a,x)=>a+x[1].length,0);set('sumReview',`${r} of ${n} checked`)}
    set('sumIncome',CORP?`${$m(b.income)}/mo revenue · ${$m(b.fixed)} costs`:`${$m(b.income)}/mo take-home · ${$m(b.fixed)} bills`);
    set('sumTransfers',b.useLimits?`${$m(b.plan)} of ${$m(Math.max(0,b.availGoals))} available`:`${$m(b.plan)}/mo · today ${$m(b.dailyStart)}`);
    set('sumCats',Object.keys(cb).length?`${Object.keys(cb).length} limits set`:'none set');
    set('sumHH',$('#hhEmail')?.textContent||'');
  }catch(e){console.error(e)}}

/* ---------- inbox: what changed, and why ---------- */
S.inbox=S.inbox||[];
const fmtV=(v,f)=>v==null||v===''?'—':f==='pct'?v+'%':f==='num'?String(v):typeof v==='number'?$c(v).replace('.00',''):String(v);
async function notify(title,body,changes,kind){
  if(!db||!S.canWrite)return;
  const ch=(changes||[]).filter(c=>c&&String(c.from)!==String(c.to)).slice(0,60).map(c=>({label:String(c.label).slice(0,80),from:c.from??null,to:c.to??null,...(c.fmt?{fmt:c.fmt}:{})}));
  try{await write('inbox/'+Date.now().toString(36)+uid().slice(0,4),{at:Date.now(),title:String(title).slice(0,120),body:String(body||'').slice(0,600),kind:kind||'info',changes:ch,by:who(),readBy:{}})}catch(e){}
}
const unreadInbox=()=>S.inbox.filter(n=>!(n.readBy||{})[who()]);
function renderBell(){const n=unreadInbox().length+(typeof ruleUnseen==='function'?ruleUnseen().length:0),b=$('#inboxCount');if(!b)return;b.textContent=n>9?'9+':String(n);b.hidden=!n}
function renderInbox(){
  const L=[...S.inbox].sort((a,b)=>b.at-a.at).slice(0,50),icon={plan:'#8b5cf6',budget:'#3157ff',import:'#00b8a9',prices:'#3fbf5f',debt:'#ff5d73',info:'#ffb703'};
  const RC=typeof ruleUnseen==='function'?S.rulechg.filter(c=>c.state==='new'&&ruleAffectsMe(c)):[];
  $('#inboxList').innerHTML=(RC.length?`<div class="small" style="margin:0 0 4px"><b>📜 Rule changes to review</b></div>${RC.map(c=>ruleCardHTML(c,true)).join('')}`:'')+(L.length?L.map(n=>{const unread=!(n.readBy||{})[who()];return `<div class="note ${unread?'unread':''}" style="--k:${icon[n.kind]||'#ffb703'}">
    <div class="drow-h"><div><b>${esc(n.title)}</b>${unread?' <span class="pill p-r">New</span>':''}<div class="small muted">${esc(pname(n.by))} · ${esc(new Date(n.at).toLocaleString('en-CA',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))}</div></div>${X('inbox/'+n.id,'notification')}</div>
    ${n.body?`<div class="small" style="margin:6px 0">${esc(n.body)}</div>`:''}
    ${(n.changes||[]).length?`<div class="scroll"><table class="chg"><thead><tr><th>What changed</th><th class="n">Before</th><th class="n">After</th></tr></thead><tbody>${n.changes.map(c=>`<tr><td>${esc(c.label)}</td><td class="n muted">${esc(fmtV(c.from,c.fmt))}</td><td class="n"><b>${esc(fmtV(c.to,c.fmt))}</b></td></tr>`).join('')}</tbody></table></div>`:''}</div>`}).join(''):RC.length?'':'<p class="muted">Nothing yet. When a plan, budget, statement or price update changes your numbers, it shows up here with exactly what changed.</p>');
  for(const c of RC)if(!(c.seenBy||{})[who()]&&RAWDB&&S.canWrite)RAWDB.doc('rulechg/'+c.id).update({seenBy:{...(c.seenBy||{}),[who()]:true}}).catch(()=>{});
}
$('#inboxBtn').addEventListener('click',()=>{renderInbox();$('#inboxDlg').showModal()});
$('#inboxClose').addEventListener('click',()=>$('#inboxDlg').close());
$('#inboxRead').addEventListener('click',async()=>{for(const n of unreadInbox()){try{await write('inbox/'+n.id,{readBy:{...(n.readBy||{}),[who()]:true}},true)}catch(e){}}renderInbox();renderBell()});
/* review-and-apply dialog for proposed field changes */
let PROPOSAL=null;
function propose(title,body,items,kind,onDone){
  PROPOSAL={title,body,items,kind,onDone};
  $('#chgTitle').textContent=title;$('#chgBody').textContent=body||'';
  $('#chgTable').innerHTML=`<thead><tr><th></th><th>Field</th><th class="n">Now</th><th class="n">New</th></tr></thead><tbody>${items.map((c,i)=>`<tr><td><input type="checkbox" data-ci="${i}" ${c.skip?'':'checked'} style="width:20px;min-height:0" aria-label="Apply ${esc(c.label)}"></td><td>${esc(c.label)}</td><td class="n muted">${esc(fmtV(c.from,c.fmt))}</td><td class="n"><b>${esc(fmtV(c.to,c.fmt))}</b></td></tr>`).join('')}</tbody>`;
  $('#chgDlg').showModal();
}
$('#chgCancel').addEventListener('click',()=>{$('#chgDlg').close();PROPOSAL=null});
$('#chgApply').addEventListener('click',async()=>{if(!PROPOSAL)return;const P=PROPOSAL,applied=[];
  for(const [i,c] of P.items.entries()){if(!$(`[data-ci="${i}"]`)?.checked)continue;try{if(c.apply)await c.apply();else await write(c.path,{[c.field]:c.to,...(c.field==='payment'&&String(c.path).startsWith('debts/')?{estPayment:false}:{})},true);applied.push(c)}catch(e){}}
  $('#chgDlg').close();PROPOSAL=null;
  if(applied.length){toast(`Updated ${applied.length} field${applied.length===1?'':'s'}`);notify(P.title.replace(/\?$/,'').replace(/^Update /,'Updated '),'You approved these changes.',applied,P.kind||'import');P.onDone&&P.onDone(applied)}});

/* ---------- debt strategies & forecasts ---------- */
let stratMethod=null;
const STRATS=[
 {key:'aggressive',name:'Aggressive',tag:'Fastest',col:'#ff5d73',spend:.8,split:{attack:.85,emergency:.15,house:0,invest:0},desc:'Tighten everyday spending by about 20% and throw almost everything at the cards and CRA. Fastest and cheapest, but the tightest month to month.'},
 {key:'balanced',name:'Balanced',tag:'Steady progress',col:'#3157ff',spend:.9,split:{attack:.6,emergency:.15,house:.15,invest:.1},desc:'Trim spending a little. Most extra money goes to debt, while the emergency fund, home fund and investing still grow.'},
 {key:'steady',name:'Gentle',tag:'Breathing room',col:'#00b8a9',spend:1,split:{attack:.4,emergency:.2,house:.25,invest:.15},desc:'Keep today\'s lifestyle. Debt still shrinks every month, more slowly, and more goes to savings.'}
];
const METHODS={avalanche:['Highest interest first','Saves the most money on interest.'],snowball:['Smallest balance first','Quick wins: each card disappears sooner, which keeps you motivated.']};
const curMethod=()=>stratMethod||S.settings?.strategy?.method||'avalanche';
/* Everyday spending baseline, per category: your own limit if you set one, otherwise your statement average. */
function spendingBaseline(){const cb=S.settings?.catBudgets||{},st=txStats();
  const parts=FLEXCATS.filter(c=>!NODBL.has(c)).map(c=>{const lim=cb[c]!=null&&cb[c]!=='';return {cat:c,amount:Math.round(lim?+cb[c]||0:(st.avg[c]||0)),source:lim?'your limit':'average'}}).filter(p=>p.amount>0).sort((a,b)=>b.amount-a.amount);
  return {total:parts.reduce((a,p)=>a+p.amount,0),parts,months:st.months}}
function baseSpend(){const t=spendingBaseline().total,b=budgetNums();return t>300?t:Math.max(0,b.flexBudget)}
/* the biggest "everyday" charges in the months used, to spot mis-categorised rent, transfers or one-offs */
function bigEveryday(n){const st=txStats(),out=[];for(const k of st.months)for(const t of monthTx(k))if(FLEX.has(t.cat)&&!NODBL.has(t.cat)&&+t.amt>0&&!needsReview(t)&&!t.oneOff)out.push({...t,k});return out.sort((a,b)=>b.amt-a.amt).slice(0,n||8)}
function strategyAmounts(sx){
  // Each plan aims for a share of today's spending, but never more than a share of what's actually left
  // after bills and minimums, so every plan still sends real money to the goals.
  const b=budgetNums(),pool=b.income-b.fixed-b.debt,base=baseSpend(),cap=Math.max(0,pool*({aggressive:.7,balanced:.8,steady:.9}[sx.key]||.9));
  /* with category limits set, the limits are the spending plan: every plan sends what's left after them to the goals and only differs in how it splits it */
  const want=b.useLimits?b.limits:base*sx.spend,spend=r10(b.useLimits?want:Math.min(want,cap)),capped=!b.useLimits&&want>cap+5,R=Math.max(0,pool-spend);
  const em=S.goals.find(g=>g.id==='emergency'),emFull=em&&(+em.current||0)>=(+em.target||0);
  const sp={...sx.split};if(emFull){sp.attack+=sp.emergency;sp.emergency=0}
  if(!attackDebts().length){sp.house+=sp.attack;sp.attack=0}
  return {spend,pool,base,capped,attack:r10(R*sp.attack),emergency:r10(R*sp.emergency),house:r10(R*sp.house),invest:r10(R*sp.invest)};
}
function currentAmounts(){const g=id=>+((S.settings?.plan||[]).find(p=>p.id===id)?.amount||0),b=budgetNums();return {spend:Math.max(0,b.flexBudget),pool:b.income-b.fixed-b.debt,attack:g('attack'),emergency:g('emergency'),house:g('house'),invest:g('invest')}}
function orderFn(method){return method==='snowball'?((a,b)=>(a.b-b.b)):((a,b)=>byAvalanche(a.d,b.d))}
function forecast(a,method){
  method=method||curMethod();
  const att=attackDebts().map(d=>({b:+d.balance||0,r:estRate(d)/1200,m:+d.payment||0,d,done:null}));
  const others=S.debts.filter(d=>d.group!=='attack'&&(+d.balance||0)>0).map(d=>({b:+d.balance||0,r:estRate(d)/1200,m:(+d.payment||0)+dCoPay(d),io:dPtype(d)==='interest-only',d}));
  const em=S.goals.find(g=>g.id==='emergency')||{current:0,target:0},house=S.goals.find(g=>g.id==='house')||{target:105000};
  let emBal=+em.current||0;const emT=+em.target||0;let hBal=homeParts().total;const hT=+house.target||105000;
  let inv=0,interest=0,emDone=emBal>=emT?0:null,hDone=hBal>=hT?0:null,attDone=att.length?null:0;const series=[];
  const mark=(x,m)=>{if(x.b<=0.5&&x.done==null)x.done=m};
  for(let m=1;m<=96;m++){
    // attack debts
    att.forEach(x=>{if(x.b>0){const i=x.b*x.r;x.b+=i;interest+=i}});
    let left=att.reduce((s,x)=>s+x.m,0)+a.attack,freed=0;
    att.forEach(x=>{if(x.b>0){const p=Math.min(x.b,x.m);x.b-=p;left-=p}});
    for(const x of att.filter(x=>x.b>0).sort(orderFn(method))){if(left<=0)break;const p=Math.min(x.b,left);x.b-=p;left-=p}
    att.forEach(x=>mark(x,m));if(attDone==null&&att.every(x=>x.b<=0.5))attDone=m;
    freed+=Math.max(0,left);
    // other debts (car, student, LOC)
    others.forEach(x=>{if(x.b<=0.5)return;const i=x.b*x.r;x.b+=i;const pay=Math.min(x.b,x.m);x.b-=pay;if(x.b<=0.5&&!x.io)x.freedOnce=true});
    const freedOthers=others.filter(x=>x.freedOnce&&!x.io).reduce((s,x)=>s+x.m,0);
    // savings
    let emAdd=a.emergency;if(emBal<emT){emBal+=emAdd;emAdd=0;if(emBal>=emT&&emDone==null)emDone=m}
    hBal+=a.house+emAdd+freed+freedOthers;if(hBal>=hT&&hDone==null)hDone=m;
    inv=inv*(1+.06/12)+a.invest;
    series.push(att.reduce((s,x)=>s+Math.max(0,x.b),0)+others.reduce((s,x)=>s+Math.max(0,x.b),0));
  }
  const kindDone=k=>{const L=att.filter(x=>x.d.kind===k);if(!L.length)return 0;return L.some(x=>x.done==null)?null:Math.max(...L.map(x=>x.done))};
  return {cards:kindDone('card'),cra:kindDone('tax'),attack:attDone,interest,emergency:emDone,home:hDone,series,inv:inv,debt12:series[11],debt36:series[35]};
}
const when=m=>m==null?'not within 8 years':m===0?'already done':addMonths(m);
/* goal dates: say plainly when nothing is going in, instead of "not within 8 years" */
const whenG=(m,inflow)=>m==null&&!inflow?'not funded ($0/mo going in)':when(m);
function renderStrategies(){
  const method=curMethod(),cur=currentAmounts(),cf=forecast(cur,method),chosen=S.settings?.strategy?.key;
  $('#stratMethod').innerHTML=Object.entries(METHODS).map(([k,[n,d]])=>`<button type="button" class="${k===method?'pri':'ghost'}" data-sm="${k}" title="${esc(d)}">${esc(n)}</button>`).join('')+`<span class="small muted" style="align-self:center">${esc(METHODS[method][1])}</span>`;
  const rows=STRATS.map(sx=>{const a=strategyAmounts(sx),f=forecast(a,method);return {sx,a,f}});
  const days=30.4;
  $('#stratCards').innerHTML=rows.map(({sx,a,f})=>{const goals=[['Cards paid off',f.cards,S.debts.some(d=>d.kind==='card'&&(+d.balance||0)>0)],['CRA cleared',f.cra,S.debts.some(d=>d.kind==='tax'&&(+d.balance||0)>0)],['Emergency fund full',f.emergency,S.goals.some(g=>g.id==='emergency'&&+g.target>0)],['Home fund ready',f.home,S.goals.some(g=>g.id==='house'&&+g.target>0)]].filter(g=>CORP||g[2]);
    const by27=goals.filter(g=>g[1]!=null&&g[1]<=13+0).map(g=>g[0]);
    return `<div class="strat ${chosen===sx.key?'chosen':''}" style="--k:${sx.col}">
    <div class="row"><div><b style="font-size:var(--fc,18px)">${esc(sx.name)}</b> <span class="pill" style="color:${sx.col}">${esc(sx.tag)}</span></div>${chosen===sx.key?'<span class="pill p-g">Your plan</span>':''}</div>
    <p class="small muted" style="margin:6px 0 10px">${esc(sx.desc)}</p>
    <div class="alloc">${[['Everyday spending',a.spend,`≈ ${$m(a.spend/days)}/day`],['Extra to '+ccr(),a.attack,''],['Emergency fund',a.emergency,''],['Home fund',a.house,''],['Investing',a.invest,'']].map(r=>`<div class="row small"><span>${esc(r[0])}${r[2]?` <span class="muted">${esc(r[2])}</span>`:''}</span><b class="num">${esc($m(r[1]))}/mo</b></div>`).join('')}</div>
    ${a.capped?`<div class="small" style="margin:6px 0;color:var(--coral)">Needs everyday spending cut to <b>${esc($m(a.spend))}/mo</b> (about ${esc($m(a.base))} now).</div>`:''}
    <div class="miles">${goals.map(([n,m])=>`<div class="row small"><span>${esc(n)}</span><b>${esc(when(m))}</b></div>`).join('')}<div class="row small"><span>Interest paid on ${ccr()}</span><b>${esc($m(f.interest))}</b></div></div>
    <div class="small" style="margin:8px 0 10px">${by27.length?`<b>Within a year:</b> ${esc(by27.join(', '))}.`:'<span class="muted">Big milestones take more than a year on this plan.</span>'}</div>
    <button type="button" class="${chosen===sx.key?'ghost':'pri'}" data-sapply="${sx.key}" style="width:100%">${chosen===sx.key?'Re-apply this plan':'Choose this plan'}</button></div>`}).join('');
  {const wo=$('#stratBase details[data-acck="whatspend"]');if(wo)wo.open?openAcc.add('whatspend'):openAcc.delete('whatspend');
    const bl=spendingBaseline(),b=budgetNums(),pool=b.income-b.fixed-b.debt,over=bl.total-pool,big=bigEveryday(6);
    const box=$('#stratBase');if(box)box.innerHTML=`<div class="banner" style="margin:0 0 10px;${over>0?'border-left-color:var(--coral)':''}"><b>Money to work with:</b> ${esc($m(b.income))} take-home − ${esc($m(b.fixed))} bills − ${esc($m(b.debt))} minimums = <b>${esc($m(pool))}/mo</b>.
      Everyday spending now: <b>${esc($m(bl.total))}/mo</b>${bl.months.length?` (${esc(bl.months.map(mLabel).join(', '))})`:''}.
      ${over>0?`<br><b style="color:var(--coral)">That's ${esc($m(over))}/mo more than you have.</b> Each plan below shows the spending cut it needs. If that number looks too high, check the biggest charges: rent, transfers or one-off purchases may be in the wrong category.`:''}
      <details data-acck="whatspend" ${openAcc.has('whatspend')?'open':''} style="margin-top:6px"><summary class="small">What's in everyday spending</summary><div class="small" style="margin-top:4px">${bl.parts.map(p=>`<div class="kv"><span>${esc(catName(p.cat))} <span class="muted">(${esc(p.source)})</span></span><b>${esc($m(p.amount))}</b></div>`).join('')}
      ${big.length?`<div style="margin-top:8px"><b>Biggest charges counted</b></div>${big.map(t=>`<div class="kv"><span>${esc(t.date)} · ${esc(String(t.desc).slice(0,28))} <span class="muted">(${esc(catName(t.cat))})</span> <a href="#spending" data-gotx="${esc(t.k)}|${esc(t.id)}" style="color:var(--blue)">fix</a></span><b>${esc($c(t.amt))}</b></div>`).join('')}`:''}</div></details>
      ${xferReviewHTML()}</div>`}
  $('#stratNow').innerHTML=`<b>Your current plan:</b> ${esc($m(cur.attack))}/mo extra to debt, ${esc($m(cur.emergency+cur.house+cur.invest))}/mo to savings → cards ${esc(when(cf.cards))}, CRA ${esc(when(cf.cra))}, home fund ${esc(when(cf.home))}.`;
  // forecast chart: total debt next 36 months
  const s=$('#stratChart');if(!s)return;const W=s.clientWidth||700,H=s.clientHeight||220,P={l:62,r:12,t:12,b:24};
  const lines=[...rows.map(r=>({c:r.sx.col,d:r.f.series.slice(0,36),n:r.sx.name})),{c:'#868e96',d:cf.series.slice(0,36),n:'Current',dash:1}];
  const mx=Math.max(...lines.flatMap(l=>l.d),1),mn=Math.min(...lines.flatMap(l=>l.d));
  const lo=Math.max(0,mn-(mx-mn)*.1),x=i=>P.l+i/35*(W-P.l-P.r),y=v=>P.t+(1-(v-lo)/(mx-lo||1))*(H-P.t-P.b);
  s.innerHTML=[0,.5,1].map(f=>{const v=lo+(mx-lo)*f;return `<line x1="${P.l}" x2="${W-P.r}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" opacity=".1"/><text x="${P.l-6}" y="${y(v)+4}" text-anchor="end" font-size="12" fill="currentColor" opacity=".6">${esc(W<520?'':$m(v))}</text>`}).join('')+
   lines.map(l=>`<path d="${l.d.map((v,i)=>`${i?'L':'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')}" fill="none" stroke="${l.c}" stroke-width="${l.dash?2:3}" ${l.dash?'stroke-dasharray="6 5"':''}/>`).join('')+
   `<text x="${P.l}" y="${H-6}" font-size="12" fill="currentColor" opacity=".6">${esc(addMonths(1))}</text><text x="${W-P.r}" y="${H-6}" text-anchor="end" font-size="12" fill="currentColor" opacity=".6">${esc(addMonths(36))}</text>`;
  $('#stratLegend').innerHTML=lines.map(l=>`<span><span class="sw" style="display:inline-block;vertical-align:middle;background:${l.c}"></span> ${esc(l.n)}</span>`).join('');
}
const stro=new ResizeObserver(()=>{if(location.hash==='#plan')renderStrategies()});
$('#stratMethod').addEventListener('click',e=>{const b=e.target.closest('[data-sm]');if(!b)return;stratMethod=b.dataset.sm;renderStrategies();renderPlan()});
$('#stratCards').addEventListener('click',async e=>{const b=e.target.closest('[data-sapply]');if(!b||!S.settings)return;
  const sx=STRATS.find(x=>x.key===b.dataset.sapply),a=strategyAmounts(sx),cur=currentAmounts(),method=curMethod(),f0=forecast(cur,method),f1=forecast(a,method);
  const names={attack:'Extra to '+ccr(),emergency:'Emergency fund top-up',house:'Home fund / FHSA',invest:'Investing (TFSA / RRSP / FHSA)'};
  let plan=[...(S.settings.plan||[])];for(const k of Object.keys(names)){if(!plan.some(p=>p.id===k))plan.push({id:k,name:names[k],amount:0})}
  plan=plan.map(p=>names[p.id]?{...p,amount:a[p.id]}:p);
  const b0=budgetNums();
  try{const w=await saveBudgetChange({plan},{strategy:{key:sx.key,method,at:Date.now()}});if(!w)return;
    const b1=w==='next'?previewNums({plan}):budgetNums();
    notify(`${w==='next'?'Scheduled for '+monthStartLabel(nextMonthKey())+': ':'New plan: '}${sx.name} (${METHODS[method][0].toLowerCase()})`,`${sx.desc}`,[
      ...Object.keys(names).map(k=>({label:names[k]+' / month',from:cur[k],to:a[k]})),
      {label:'Monthly spending budget',from:Math.round(b0.flexBudget),to:Math.round(b1.flexBudget)},
      {label:"Today's spending amount",from:Math.round(b0.dailyStart),to:Math.round(b1.dailyStart)},
      {label:'Cards paid off',from:when(f0.cards),to:when(f1.cards)},{label:'CRA cleared',from:when(f0.cra),to:when(f1.cra)},
      {label:'Emergency fund full',from:when(f0.emergency),to:when(f1.emergency)},{label:'Home fund ready',from:when(f0.home),to:when(f1.home)},
      {label:'Interest paid on '+ccr(),from:Math.round(f0.interest),to:Math.round(f1.interest)}],'plan');
    confetti();toast(`${sx.name} plan applied. See the inbox for what changed`);logEntry(`chose the ${sx.name} debt plan`);
  }catch(err){}});
function strategyTable(){const method=curMethod();return {method:METHODS[method][0],current:(()=>{const a=currentAmounts(),f=forecast(a,method);return {monthly:a,cardsPaidOff:when(f.cards),craCleared:when(f.cra),emergencyFull:when(f.emergency),homeFundReady:when(f.home),interestPaid:Math.round(f.interest)}})(),
  options:STRATS.map(sx=>{const a=strategyAmounts(sx),f=forecast(a,method);return {name:sx.name,description:sx.desc,monthly:a,cardsPaidOff:when(f.cards),craCleared:when(f.cra),emergencyFull:when(f.emergency),homeFundReady:when(f.home),interestPaid:Math.round(f.interest)}})}}
/* suggested payment per debt */
function suggestedPayments(){
  const method=curMethod(),out={},att=attackDebts().map(d=>({d,b:+d.balance||0,m:+d.payment||0}));
  let extra=planExtra();att.forEach(x=>out[x.d.id]={amt:Math.min(x.b,x.m),why:x.d.kind==='tax'?'no set payment':'minimum'});
  for(const x of att.sort(method==='snowball'?((a,b)=>a.b-b.b):((a,b)=>byAvalanche(a.d,b.d)))){if(extra<=0)break;const room=x.b-out[x.d.id].amt;if(room<=0)continue;const p=Math.min(room,extra);out[x.d.id]={amt:out[x.d.id].amt+p,why:(out[x.d.id].amt?'minimum + ':'')+'extra from your plan ('+METHODS[method][0].toLowerCase()+')'};extra-=p}
  S.debts.filter(d=>d.group!=='attack'&&(+d.balance||0)>0).forEach(d=>out[d.id]={amt:+d.payment||0,why:dPtype(d)==='interest-only'?'interest only (your share)':'required payment'});
  return out;
}
/* payments log */
S.payments=S.payments||[];
let payDebt=null;
function openPay(d){payDebt=d;const sp=suggestedPayments()[d.id];$('#payTitle').textContent='Log a payment: '+d.name;$('#payAmt').value=sp?Math.round(sp.amt*100)/100:'';$('#payDate').value=todayStr();$('#payNote').value='';$('#payReduce').checked=dPtype(d)!=='interest-only';$('#payFromSpend').checked=false;fillPayPickers();try{const f=$('#payFrom'),last=localStorage.getItem('omp-payfrom')||'';if(f&&!f.value&&last&&S.accounts.some(a=>a.id===last))f.value=last}catch(e){}$('#payHint').textContent=dPtype(d)==='interest-only'?'Interest-only payments mostly cover interest, so the balance is not reduced unless you tick the box.':'The balance goes down by this amount. Fine-tune it later from your statement.';$('#payDlg').showModal()}
$('#payCancel').addEventListener('click',()=>$('#payDlg').close());
$('#payForm').addEventListener('submit',async e=>{e.preventDefault();const d=payDebt;if(!d)return;const amt=+$('#payAmt').value;if(!(amt>0))return;
  const before=+d.balance||0,after=$('#payReduce').checked?Math.max(0,Math.round((before-amt)*100)/100):before;
  const pdate=$('#payDate').value||todayStr(),fromSpend=$('#payFromSpend').checked;let txnId=null;
  try{if(fromSpend){const k=mKey(pdate);txnId='p'+uid();const items=[...((S.months[k]?.items)||[]),{id:txnId,date:pdate,desc:'Extra payment: '+d.name,amt,cat:'Extra debt payment',acct:'Debt payment',who:who(),manual:true,keep:true}];await write('txns/'+k,{items})}
    const fromAcct=$('#payFrom')?.value||'';try{localStorage.setItem('omp-payfrom',fromAcct)}catch(e){}
    await write('payments/'+uid(),{debtId:d.id,debtName:d.name,amount:amt,date:pdate,note:$('#payNote').value.trim(),who:who(),balanceBefore:before,balanceAfter:after,at:Date.now(),fromSpend,txnId,fromAcct});
    if(after!==before)await write('debts/'+d.id,{balance:after},true);
    $('#payDlg').close();logEntry(`paid ${$m(amt)} on ${d.name}${$('#payFrom')?.value?' from '+pwName('a:'+$('#payFrom').value):''}`);{const w=$('#payFrom')?.value?balWarn('a:'+$('#payFrom').value):'';if(w){notify(w,`After paying ${$m(amt)} on ${d.name}.`,[],'budget');setTimeout(()=>toast(w),1600)}}toast(after<=0?d.name+' is paid off!':fromSpend?`Payment logged. ${$m(amt)} taken from this month's spending`:'Payment logged');if(after<=0||amt>=500)confetti()}catch(err){}});
function payHistory(d){const L=S.payments.filter(p=>p.debtId===d.id).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.at-a.at));
  if(!L.length)return '<p class="small muted" style="margin:4px 0">No payments logged yet.</p>';
  const tot=L.reduce((a,p)=>a+(+p.amount||0),0);
  return `<div class="small muted" style="margin:4px 0">${L.length} payment${L.length===1?'':'s'} · ${esc($m(tot))} total</div><table class="chg"><thead><tr><th>Date</th><th>By</th><th class="n">Paid</th><th class="n">Balance after</th><th></th></tr></thead><tbody>${L.slice(0,24).map(p=>`<tr><td>${esc(p.date)}</td><td>${esc(p.who||'')}${p.note?` <span class="muted">· ${esc(p.note)}</span>`:''}${p.fromSpend?' <span class="pill p-y">from spending</span>':''}</td><td class="n"><b>${esc($c(p.amount))}</b></td><td class="n">${esc($m(p.balanceAfter))}</td><td>${X('payments/'+p.id,'payment')}</td></tr>`).join('')}</tbody></table>`}

document.addEventListener('click',e=>{const a=e.target.closest('[data-openacc]');if(!a)return;e.preventDefault();const d=document.getElementById(a.dataset.openacc)?.closest('details');if(d){const h=a.getAttribute('href')||'';if(/^#[a-z]+$/.test(h)&&location.hash!==h)location.hash=h;d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'})}});
/* ---------- cash accounts & net worth ---------- */
S.accounts=S.accounts||[];S.nwhist=S.nwhist||[];
const ATYPES=[['chequing','Chequing','#3157ff'],['savings','Savings & high-interest','#00b8a9'],['other','Other cash','#868e96']];
const APURP={bills:'Bills & spending',emergency:'Emergency fund',home:'Home fund',general:'General savings'};
const cashTotal=()=>S.accounts.reduce((a,x)=>a+(+x.balance||0),0);
const cashBuffer=()=>S.settings?.cashBuffer!=null&&S.settings.cashBuffer!==''?+S.settings.cashBuffer:Math.round(budgetNums().fixed+debtPayments());
function idleCash(){
  const free=S.accounts.filter(a=>!a.linkGoal&&['bills','general'].includes(a.purpose||'general')&&(+a.rate||0)<1);
  const bal=free.reduce((s,a)=>s+(+a.balance||0),0);return {accounts:free,balance:bal,excess:Math.max(0,bal-cashBuffer())};
}
/* Net worth counts what's yours today. Unvested employee-plan shares are shown as a separate line (not added in) until they vest. */
function netWorth(){const P=typeof portfolio==='function'?portfolio():{value:0,unvested:0},cash=cashTotal(),debt=totalDebt();let inv=P.value+(typeof polCash==='function'?polCash():0),pen=0,dbYr=0;
  /* pensions you can take with you (DC, the DC part of a hybrid, a LIRA) count; a DB promise is shown beside it, not added */
  if(!CORP){let c0=null;try{c0=retCfg()}catch(e){}if(c0)for(const w of PK()){let Pn=null;try{Pn=pensionFor(w,c0)}catch(e){}if(!Pn)continue;
    if(Pn.dc){inv-=Pn.invBal||0;pen+=Pn.balance||0}if(Pn.db)dbYr+=Pn.annualFull||0}}
  inv=Math.max(0,inv);return {cash,inv,pen,dbYr,debt,unvested:P.unvested,nw:cash+inv+pen-debt}}
async function snapNW(){if(!db||!S.canWrite||!S.loaded)return;const n=netWorth(),d=todayStr(),cur=S.nwhist.find(v=>v.id===d),data={cash:Math.round(n.cash),inv:Math.round(n.inv),debt:Math.round(n.debt),nw:Math.round(n.nw)};
  if(cur&&cur.nw===data.nw&&cur.cash===data.cash)return;try{await write('nwhist/'+d,data)}catch(e){}}
function nwChart(svg,small){
  const pts=[...S.nwhist].sort((a,b)=>a.id<b.id?-1:1).slice(-365);if(!svg)return;
  if(pts.length<2){svg.innerHTML=`${small?'<text x="50%" y="55%" text-anchor="middle" fill="currentColor" opacity=".55" font-size="13">History starts tomorrow</text>':`<text x="50%" y="46%" text-anchor="middle" fill="currentColor" opacity=".55" font-size="13">${CORP?'Your corp equity line':'Your net worth line'}</text><text x="50%" y="62%" text-anchor="middle" fill="currentColor" opacity=".55" font-size="13">starts after your second day.</text>`}`;return}
  const W=svg.clientWidth||600,H=svg.clientHeight||(small?70:220),P=small?{l:4,r:4,t:6,b:6}:{l:70,r:12,t:12,b:24};
  const v=pts.map(p=>+p.nw||0),mx=Math.max(...v),mn=Math.min(...v),pad=(mx-mn)*.15||1000,lo=mn-pad,hi=mx+pad;
  const x=i=>P.l+i/(pts.length-1)*(W-P.l-P.r),y=val=>P.t+(1-(val-lo)/(hi-lo))*(H-P.t-P.b);
  const d=v.map((val,i)=>`${i?'L':'M'}${x(i).toFixed(1)},${y(val).toFixed(1)}`).join(''),up=v[v.length-1]>=v[0],col=up?'#3fbf5f':'#ff5d73';
  svg.innerHTML=(small?'':[lo+pad,(lo+hi)/2,hi-pad].map(t=>`<line x1="${P.l}" x2="${W-P.r}" y1="${y(t)}" y2="${y(t)}" stroke="currentColor" opacity=".1"/><text x="${P.l-6}" y="${y(t)+4}" text-anchor="end" font-size="12" fill="currentColor" opacity=".6">${esc(W<520?'':$m(t))}</text>`).join('')+`<text x="${P.l}" y="${H-6}" font-size="12" fill="currentColor" opacity=".6">${esc(pts[0].id)}</text><text x="${W-P.r}" y="${H-6}" text-anchor="end" font-size="12" fill="currentColor" opacity=".6">${esc(pts[pts.length-1].id)}</text>`)+
   `<path d="${d}" fill="none" stroke="${col}" stroke-width="${small?2.5:3}" stroke-linejoin="round"/>`;
}
const nwro=new ResizeObserver(()=>{nwChart($('#nwChart'));nwChart($('#nwSpark'),true)});
function acctRow(a){
  const col=(ATYPES.find(t=>t[0]===(a.type||'other'))||ATYPES[2])[2],earn=(+a.balance||0)*(+a.rate||0)/100,g=a.linkGoal?S.goals.find(x=>x.id===a.linkGoal):null;
  return `<div class="drow" style="--k:${col}"><div class="drow-h"><div><b>${esc(a.name)}</b> <span class="chips" style="display:inline-flex;gap:4px;vertical-align:middle"><span class="pill">${esc(a.owner||'Joint')}</span><span class="pill p-t">${esc(APURP[a.purpose||'general'])}</span>${g?`<span class="pill p-g">Counts toward: ${esc(g.name)}</span>`:''}</span></div>${X('accounts/'+a.id,'account')}</div>
   <div class="drow-g"><label>Balance<input type="number" step="any" inputmode="decimal" data-acct="${esc(a.id)}" value="${esc(a.balance)}" aria-label="Balance for ${esc(a.name)}">${pendNote(a,'a')}</label>
   <div class="kv"><span>Interest rate</span><b>${a.rate!=null&&a.rate!==''?esc(a.rate)+'%':'0%'}</b></div>
   <div class="kv"><span>Earns per year</span><b>${esc($m(earn))}</b></div>
   <div class="kv"><span>Updated</span><b>${esc(a.updated||'—')}</b></div></div>
   <div class="sugpay"><span class="muted">${esc(a.institution||'')}${a.note?' · '+esc(a.note):''}</span><button type="button" class="linkbtn" data-aedit="${esc(a.id)}">Details</button></div></div>`;
}
function renderAccounts(){
  const n=netWorth(),pts=[...S.nwhist].sort((a,b)=>a.id<b.id?-1:1),first=pts[0],ch=first?n.nw-(+first.nw||0):0;
  const ceq=CORP?corpEquity().eq:n.nw;$('#acTiles').innerHTML=(x=>[x[1],['t2',CORP?'Operating float':'Buffer',$m(cashBuffer()),S.settings?.cashBuffer?'the amount you set':CORP?'one month of costs':'one month of bills and minimum payments']])([[ceq>=0?'t2':'t4',CORP?'Corp equity':'Net worth',(ceq<0?'−':'')+$m(Math.abs(ceq)),CORP?'owns minus owes, incl. shareholder loan':first&&pts.length>1?`${ch>=0?'up':'down'} ${$m(Math.abs(ch))} since ${first.id}`:'what you own minus what you owe'],['t3','Cash in accounts',$m(n.cash),`${S.accounts.length} account${S.accounts.length===1?'':'s'}`],['t1','Investments',$m(n.inv),n.unvested?`+ ${$m(n.unvested)} unvested shares, not counted until they vest`:'from your investments'],...(n.pen||n.dbYr?[['t1','Pensions',$m(n.pen),n.dbYr?`plus a promised ${$m(n.dbYr)} a year (defined benefit), not added`:'workplace pensions you keep (DC, LIRA)']]:[]),['t4','Debts',$m(n.debt),'from Debts & goals']]).map(t=>`<div class="tile ${t[0]}"><div class="k">${esc(t[1])}</div><div class="v">${esc(t[2])}</div><div class="k" style="font-weight:500">${esc(t[3])}</div></div>`).join('');
  nwChart($('#nwChart'));nwro.observe($('#nwChart'));
  const ic=idleCash(),buf=cashBuffer(),cards=S.debts.filter(d=>(d.kind==='card'||(CORP&&d.kind==='tax'))&&(+d.balance||0)>0).sort(byAvalanche),cardBal=cards.reduce((s,d)=>s+(+d.balance||0),0);
  $('#idleBox').innerHTML=ic.excess>100?`<b>${esc($m(ic.excess))} is sitting idle</b> above your ${esc($m(buf))} buffer in accounts that pay little or no interest.<br>${cardBal?`Putting it on ${esc(cards[0].name)} (~${esc(String(estRate(cards[0])))}%) would save about <b>${esc($m(Math.min(ic.excess,cardBal)*estRate(cards[0])/100))} a year</b> in interest.`:`Moving it to a high-interest savings account (~2.5%) would earn about <b>${esc($m(ic.excess*.025))} a year</b>.`}`:S.accounts.length?`Your spending accounts hold about your ${esc($m(buf))} buffer, so no money is sitting idle.`:'Add an account to see your cash.';
  $('#idleBox').style.borderLeftColor=ic.excess>100?'#ffb703':'#3fbf5f';
  if(!(document.activeElement?.tagName==='INPUT'&&$('#acctList').contains(document.activeElement)))
  $('#acctList').innerHTML=ATYPES.map(([k,name,col])=>{const L=S.accounts.filter(a=>(a.type||'other')===k);if(!L.length)return'';const bal=L.reduce((s,a)=>s+(+a.balance||0),0);
    return `<details class="grp" data-acck="acct-${k}" ${openAcc.has('acct-'+k)?'open':''}><summary><span class="gdot" style="background:${col}"></span><span><b>${esc(name)}</b> <span class="muted small">${L.length}</span></span><span class="right"><b class="num">${esc($m(bal))}</b></span>${CHEV}</summary><div class="grp-b">${L.map(acctRow).join('')}</div></details>`}).join('')||'<p class="muted">No accounts yet. Tap <b>Add an account</b> for each chequing and savings account.</p>';
  if(document.activeElement!==$('#bufIn'))$('#bufIn').value=S.settings?.cashBuffer??'';$('#bufIn').placeholder=String(Math.round(budgetNums().fixed+debtPayments()));
  $('#sumBuf').textContent=$m(buf);$('#sumAcctList').textContent=`${S.accounts.length} account${S.accounts.length===1?'':'s'} · ${$m(n.cash)}`;
  setTimeout(snapNW,300);
}
/* Wealth: what you have now. One summary for each part; the detail is one tap further in. */
function renderWealth(){const el=$('#wealthBody');if(!el)return;const eq=CORP?corpEquity():null,n=netWorth(),P=[...S.nwhist].filter(p=>p.nw!=null).sort((a,b)=>a.id<b.id?-1:1),ms=todayStr().slice(0,8)+'01',D=d=>new Date(d+'T12:00').toLocaleDateString('en-CA',{month:'short',day:'numeric'});
  const has=S.accounts.length||S.holdings.length||S.debts.length||n.pen;let base=P.filter(p=>p.id<ms).pop();if(!base&&P[0]&&(new Date(todayStr())-new Date(P[0].id))/864e5>=7)base=P[0];
  const ch=base?Math.round(n.nw-(+base.nw||0)):null,neg=v=>(v<0?'−':'')+$m(Math.abs(v)),NW=eq?eq.eq:n.nw,NL=CORP?'Corp equity':'Net worth',pts=P.slice(-180).filter(p=>p.id!==todayStr()).map(p=>[p.id,+p.nw||0]).concat([[todayStr(),n.nw]]);
  let spark='';if(has&&pts.length>2){const v=pts.map(p=>p[1]),mx=Math.max(...v),mn=Math.min(...v),t0=+new Date(pts[0][0]),t1=+new Date(pts.at(-1)[0]),r=(mx-mn)||1;spark=`<svg viewBox="0 0 320 52" preserveAspectRatio="none" role="img" aria-label="Net worth from ${esc(D(pts[0][0]))} to today"><path d="${pts.map(([d,y],i)=>`${i?'L':'M'}${(3+(+new Date(d)-t0)/((t1-t0)||1)*314).toFixed(1)},${(46-(y-mn)/r*40).toFixed(1)}`).join('')}" fill="none" stroke="#c5fa54" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/></svg><div class="w-x"><span>${esc(D(pts[0][0]))}</span><span>Today</span></div>`}
  const ic=idleCash(),buf=cashBuffer(),nd=S.debts.filter(d=>(+d.balance||0)>0).length;
  const card=(h,t,v,s)=>`<a class="card w-c" href="${h}"><span class="w-t"><b>${t}</b><i aria-hidden="true">›</i></span><span class="num w-v">${v}</span><small>${s}</small></a>`,add=(t,s,id,l)=>`<div class="card w-c"><span class="w-t"><b>${t}</b></span><small>${s}</small><button type="button" class="ghost" data-wadd="${id}">${l}</button></div>`;
  el.innerHTML=`<div class="w-head">${!has?`<div>${NL}</div><div class="w-big">—</div><p>Add an account, an investment or a debt to see where ${CORP?'the corporation stands':'you stand'}.</p>`:ch==null?`<div>${NL}</div><div class="w-big">${esc(neg(NW))}</div><p>${CORP?'What the corporation owns minus what it owes':'What you own minus what you owe'}. The monthly change shows after a week.</p>`:
    `<div>${ch>0?'Up':ch<0?'Down':'No change'} ${base.id<ms?'this month':'since '+esc(D(base.id))}</div><div class="w-big${ch>0?' up':''}">${ch>0?'+':ch<0?'−':''}${esc($m(Math.abs(ch)))}</div><p>${NL}: <b>${esc(neg(NW))}</b>. Adding an account or a debt changes this too.</p>`}${spark}</div>
   <div class="w-grid">${S.accounts.length?card('#accounts','Cash',esc($m(n.cash)),`${S.accounts.length} account${S.accounts.length===1?'':'s'} · ${ic.excess>100?`${esc($m(ic.excess))} above your ${esc($m(buf))} buffer`:`${esc($m(buf))} buffer`}`):add('Cash',CORP?'The corporation\'s bank accounts':'Your bank accounts and savings','acctAdd','Add an account')}
   ${n.inv||S.holdings.length||S.esop.length?card('#invest','Investments',esc($m(n.inv)),`${S.holdings.length} holding${S.holdings.length===1?'':'s'}${n.unvested?` · ${esc($m(n.unvested))} more in shares not yours yet`:''}`):add('Investments',CORP?'Investments held inside the corporation':'A TFSA, RRSP, FHSA or shares from work','hAdd','Add an investment')}
   ${n.pen||n.dbYr?card('#retirement','Pension',esc(n.pen?$m(n.pen):$m(n.dbYr)+' a year'),n.pen?(n.dbYr?`plus a promised ${esc($m(n.dbYr))} a year`:'counted in your net worth'):'promised at retirement, not counted in net worth'):''}
   ${nd?card('#plan',CORP?'What it owes':'What you owe',esc($m(n.debt)),`${nd} debt${nd===1?'':'s'} · opens your payoff plan`):add(CORP?'What it owes':'What you owe',CORP?'CRA, loans and cards':'Cards, loans and lines of credit','acctAddDebt','Add a debt')}
   ${CORP?(()=>{const s=eq.sh;return card('#accounts','Shareholder loan',esc($m(s.youOwe||s.owedToYou||0)),s.youOwe?'you owe the corporation':s.owedToYou?'the corporation owes you':'nothing owing either way')})():''}</div>
   ${has?`<div class="w-add"><span class="small muted">Add</span>${S.accounts.length?'<button type="button" class="linkbtn" data-wadd="acctAdd">Account</button>':''}${n.inv||S.holdings.length?'<button type="button" class="linkbtn" data-wadd="hAdd">Investment</button>':''}${nd?'<button type="button" class="linkbtn" data-wadd="acctAddDebt">Debt</button>':''}</div>`:''}
   <a class="card linkrow" href="#research"><span><b>Research</b><span class="small muted">Check a stock or fund, ${CORP?'the investor profile':'your investor profile'}, top investors</span></span><span aria-hidden="true">›</span></a>`;
  setTimeout(snapNW,300)}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-wadd]');if(!b)return;const id=b.dataset.wadd;if(id==='hAdd')goTo('#invest','#holdCard',()=>setTimeout(()=>$('#hAdd')?.click(),50));else $('#'+id)?.click()});
function renderNWCard(){const n=netWorth();const e=$('#nwToday');if(!e)return;e.textContent=(n.nw<0?'−':'')+$m(Math.abs(n.nw));$('#nwTodaySub').textContent=`${$m(n.cash)} cash + ${$m(n.inv)} invested${n.pen?' + '+$m(n.pen)+' pensions':''} − ${$m(n.debt)} debt${n.unvested?` · plus ${$m(n.unvested)} unvested shares not counted yet`:''}`;nwChart($('#nwSpark'),true);nwro.observe($('#nwSpark'))}
/* account linked to a goal keeps the goal current */
async function syncGoalFromAccounts(goalId){if(!goalId)return;const g=S.goals.find(x=>x.id===goalId);if(!g)return;const sum=S.accounts.filter(a=>a.linkGoal===goalId).reduce((s,a)=>s+(+a.balance||0),0);if(Math.round(sum)!==Math.round(+g.current||0)){try{await write('goals/'+goalId,{current:Math.round(sum*100)/100},true)}catch(e){}}}
document.addEventListener('change',async e=>{const id=e.target.dataset?.acct;if(!id)return;const a=S.accounts.find(x=>x.id===id),v=+e.target.value;if(!a||isNaN(v)||v===+a.balance)return;
  try{await write('accounts/'+id,{balance:v,updated:todayStr()},true);toast('Saved');if(a.linkGoal)setTimeout(()=>syncGoalFromAccounts(a.linkGoal),300);setTimeout(snapNW,500)}catch(err){}});
let editingAcct=null;
function openAcct(a){editingAcct=a||null;const f=$('#acctForm');$('#afTitle').textContent=a?'Edit '+a.name:'Add an account';
  f.afName.value=a?.name||'';f.afOwner.value=a?.owner||'Joint';f.afType.value=a?.type||'chequing';f.afInst.value=a?.institution||'';f.afBal.value=a?.balance??'';f.afRate.value=a?.rate??'';f.afPurp.value=a?.purpose||'bills';
  $('#afLink').innerHTML='<option value="">No</option>'+S.goals.map(g=>`<option value="${esc(g.id)}" ${a?.linkGoal===g.id?'selected':''}>${esc(g.name)}</option>`).join('');f.afNote.value=a?.note||'';$('#acctDlg').showModal()}
$('#acctAdd').addEventListener('click',()=>openAcct(null));
$('#acctList').addEventListener('click',e=>{const b=e.target.closest('[data-aedit]');if(b)openAcct(S.accounts.find(a=>a.id===b.dataset.aedit))});
$('#afCancel').addEventListener('click',()=>$('#acctDlg').close());
$('#afPurp').addEventListener('change',e=>{const m={emergency:'emergency',home:'house'}[e.target.value];if(m&&S.goals.some(g=>g.id===m))$('#afLink').value=m});
$('#acctForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.target;
  const data={name:f.afName.value.trim()||'Account',owner:f.afOwner.value,type:f.afType.value,institution:f.afInst.value.trim(),balance:+f.afBal.value||0,rate:f.afRate.value===''?0:+f.afRate.value,purpose:f.afPurp.value,linkGoal:f.afLink.value,note:f.afNote.value.trim(),updated:todayStr()};
  try{const id=editingAcct?.id||uid();if(editingAcct)await write('accounts/'+id,data,true);else await write('accounts/'+id,data);$('#acctDlg').close();toast(editingAcct?'Saved':'Account added');
    if(!editingAcct)logEntry('added the '+data.name+' account');if(data.linkGoal)setTimeout(()=>syncGoalFromAccounts(data.linkGoal),400);if(editingAcct?.linkGoal&&editingAcct.linkGoal!==data.linkGoal)setTimeout(()=>syncGoalFromAccounts(editingAcct.linkGoal),600);setTimeout(snapNW,700)}catch(err){}});
$('#bufIn').addEventListener('change',async e=>{const v=e.target.value===''?null:+e.target.value;try{await write('app/settings',{cashBuffer:v},true);toast('Buffer saved')}catch(err){}});
/* first run: create the EQ emergency account the user described */
let acctSeeded=false;
async function seedAccounts(){if(acctSeeded||!db||!S.canWrite||!S.settings||S.settings.accountsSeeded)return;acctSeeded=true;
  if(!S.accounts.length){const em=S.goals.find(g=>g.id==='emergency');if(em&&/EQ/i.test(em.name||''))try{await write('accounts/eq-emergency',{name:'EQ Bank savings (10-day notice)',owner:'Joint',type:'savings',institution:'EQ Bank',balance:+em.current||0,rate:2.5,purpose:'emergency',linkGoal:'emergency',note:'10 days\' notice to withdraw',updated:todayStr()})}catch(e){}}
  try{await write('app/settings',{accountsSeeded:true},true)}catch(e){}}

const SYS_INV_HH='You are Warren, an investment education coach for a Canadian (Ontario) household. Use web search for current facts (index levels, interest rates, GIC/HISA rates, fund MERs, prices) and rely on them over memory. Be concrete: name specific funds and ETFs available to Canadians (ticker, MER, what it holds) as options with trade-offs, never as guarantees. Ground rules you always apply: credit cards (~20%) and CRA debt get paid before investing; money needed within ~3 years (the house) stays low-risk; long-term money follows their risk profile; favour low fees, broad diversification and account placement for tax efficiency; no market timing; past returns do not guarantee future returns; 13F data is delayed. Use their numbers. Add one short line at the very end: check with a fee-only licensed advisor before acting.\nPRODUCT RULES (the app scores every product you name with these, so only suggest products likely to pass): ETFs/funds with MER at or below 0.25% for core holdings (never above 0.75%), over $500M in assets, broad diversification (100+ holdings, not a sector/theme bet), never leveraged or inverse; for single stocks: growing revenue and earnings over 5 years, return on equity above 10%, positive free cash flow, moderate debt, dividend payout under 70%, no red flags in filings. Household limits: one stock at most 5% of their investments, all single stocks at most 10%, employer shares including any share plan at most 10%, and avoid adding exposure to the industry the household already works in (see DATA employeeSharePlans). Prefer broad index ETFs over single stocks. Never suggest crypto, options, penny stocks or leveraged products.\nAfter your closing line, add one final line exactly like "TICKERS: XEQT.TO, VFV.TO, AAPL" listing every specific ticker you named (add .TO for TSX listings, nothing for US), or "TICKERS: none".';
const SYS_INV_CORP='You are Warren, an investment education coach for an Ontario Canadian-controlled private corporation (an owner-managed IT consulting company, see DATA.corporation) investing its own retained earnings. OUR DATA describes the CORPORATION; DATA.household is only a short summary of the owners\' personal finances. Use web search for current facts (rates, MERs, prices) and rely on them over memory. Ground rules you always apply: the corporation\'s CRA balance is paid before it invests (CRA interest is not deductible); then an operating reserve of about 3 months of costs in a business HISA or cashable GIC; money for a business opportunity within ~3 years stays low-risk; only money the business will not need for 5+ years is invested for growth, following the owner\'s risk profile. Corporate tax facts: TFSAs, RRSPs and FHSAs do not exist inside a corporation; interest and foreign income earned in the corp are taxed at about 50% (part refundable when dividends are paid), Canadian eligible dividends and capital gains are taxed more gently, so favour broad equity ETFs, corporate-class or total-return (swap) ETFs where suitable, and avoid parking long-term money in interest-paying products; more than $50,000 a year of passive investment income shrinks the small-business rate. Also weigh the household: if DATA.household shows high-interest personal debt, compare paying the owner (salary or dividend, after personal tax) to clear that debt against investing inside the corporation, and say which wins. Favour low fees and broad diversification, no market timing; past returns do not guarantee future returns. Use the corporation\'s numbers. Add one short line at the very end: check with your accountant and a fee-only licensed advisor before acting.\nPRODUCT RULES (the app scores every product you name with these, so only suggest products likely to pass): ETFs/funds with MER at or below 0.25% for core holdings (never above 0.75%), over $500M in assets, broad diversification, never leveraged or inverse; single stocks only with strong 5-year growth, ROE above 10%, positive free cash flow and moderate debt; one stock at most 5% of investments, all single stocks at most 10%. Never suggest crypto, options, penny stocks or leveraged products.\nAfter your closing line, add one final line exactly like "TICKERS: XEQT.TO, VFV.TO" listing every specific ticker you named (add .TO for TSX listings), or "TICKERS: none".';
const SYS_INV=CORP?SYS_INV_CORP:SYS_INV_HH;
const INV_CORP={
 market:['Market review','Give this week\'s market review for the corporation. Search for current: S&P 500, TSX and Nasdaq year-to-date; Bank of Canada and Fed rates and next meetings; Canadian inflation; CAD/USD; the best Canadian BUSINESS savings account and 1-year cashable/non-cashable GIC rates for corporations. Then explain what it means for each of the corporation\'s goals: clearing its CRA balance, the operating reserve, the opportunity fund and long-term retained earnings.'],
 plan:['Corporate investment plan','Build the corporation\'s investment plan by bucket: 1) operating reserve (about 3 months of costs), 2) opportunity fund (money for a business idea within 1–3 years), 3) long-term retained earnings (5+ years). For each, compare 2–3 suitable options with current rates/MERs and their corporate tax treatment (interest vs dividends vs capital gains, corporate-class/total-return ETFs). Say which comes first given the CRA balance, how much a month fits the profit, and when each bucket is funded.'],
 next:['Best use of the corp\'s next $1,000','Rank the best use of the corporation\'s next $1,000 and its monthly spare money: the corporation\'s CRA balance and other business debt, the operating reserve, the opportunity fund, paying the owner (salary or dividend, after personal tax) so he can clear HIGH-INTEREST HOUSEHOLD debt from DATA.household, and investing inside the corporation. Show the after-tax math for each and give the ranked order.'],
 opps:['Opportunities right now','Search for opportunities the CORPORATION could use right now: best business savings and corporate GIC rates in Canada, business bank account or business credit card offers worth having, government programs, grants or tax credits an Ontario IT consulting corporation might qualify for, and upcoming corporate deadlines (its year-end, T2 filing and balance-due dates, T4/T5 slips, HST if registered; use DATA.corporation). Label each low-risk or speculative and say how much of the corporation\'s money (if any) it deserves given its CRA balance and reserve. Do not include personal products (FHSA, RRSP, TFSA, personal credit cards).'],
 review:['Review the corporation\'s holdings','Review the corporation\'s holdings: each fund\'s MER, diversification and overlap, the stock/bond mix vs the owner\'s risk profile, and corporate tax efficiency (interest-paying holdings that should be moved, eligible dividends, capital gains, passive-income limit). Give specific steps with dollar amounts. If there are no holdings, say what to set up first once the CRA balance is cleared and the reserve is full.']};
const INV={
 market:['Market review','Give this week\'s market review. Search for current: S&P 500, TSX and Nasdaq levels and year-to-date change; Bank of Canada and Fed policy rates and next meeting dates; Canadian inflation; CAD/USD; current best Canadian HISA and 1-yr/3-yr GIC rates; S&P 500 forward P/E vs its long-term average; the 2–3 biggest risks and upcoming events. Then explain what it means for each of our goals (house money, debt payoff, retirement money).'],
 plan:['Our investment plan','Build our investment plan account by account (each person\'s FHSA, TFSA and RRSP, non-registered, and any corporation in DATA) for each goal. For long-term money compare 2–3 low-cost approaches (all-in-one asset allocation ETFs vs a DIY 3-fund portfolio) with current MERs, and give an example allocation matching our risk profile. For the house fund compare HISA ETFs, GICs and money-market funds with current yields. Give monthly contribution amounts that fit our cash flow and the debt-payoff timeline, and a projection to each person\'s retirement year in DATA at 4%, 6% and 8% (state assumptions).'],
 next:['Best use of the next $1,000','Rank the best use of our next $1,000 and of our monthly surplus: each debt (use rates; unknown card rates ~20%), FHSA (deduction worth each person\'s marginal tax rate in DATA), RRSP, TFSA, line-of-credit prepayment at its rate, and investing. Show the after-tax math for each and give the ranked order.'],
 opps:['Opportunities right now','Search for opportunities we could use right now: best Canadian HISA and GIC rates, balance-transfer credit card offers, brokerage transfer or sign-up promotions, asset classes or regions that look cheap vs their history, and upcoming deadlines (FHSA Dec 31, RRSP deadline). Label each low-risk or speculative, and say how much of our money (if any) it deserves given our debts.'],
 review:['Review holdings','Review our current holdings: look up each fund\'s MER, check diversification, overlap and home-country bias, compare the stock/bond mix with our risk profile, and check account placement (e.g. US dividend funds in RRSP). Give specific rebalancing steps with dollar amounts. If there are no holdings, propose a starter portfolio for when the cards and CRA are cleared.']
};
function esopSummary(){return S.esop.map(e=>{if(esopType(e)!=='match')return {person:e.person,planType:ESOP_TYPES[esopType(e)][0],employer:e.employer||null,name:esopName(e),ticker:e.ticker,...Object.fromEntries(['pct','bbr','discount','lookback','periodMonths','yearLimit','holdMonths','sharesTotal','sharesVested','nextVest','unitsPerVest','vestEvery','optTotal','optVested','strike','expiry'].filter(k=>e[k]!=null&&e[k]!=='').map(k=>[k,e[k]])),value:Math.round(esopValue(e)),monthly:esopMonthly(e)};const c=e.pct!==''&&e.pct!=null?esopCalc(e,+e.pct):null,b=esopBest(e);return {person:e.person,planType:'Matching plan',name:esopName(e),employer:e.employer,ticker:e.ticker,currentPct:e.pct,yourContributionPerYear:c&&Math.round(c.emp),matchPerYear:c&&Math.round(c.match),bestPct:b?.p,maxMatchPerYear:b&&Math.round(b.c.match),yourContributionsGoTo:e.split?e.split:(e.empAcct||'unknown'),eligibleEarningsBBR:e.bbr,shares:e.sharesTotal,vestedShares:e.sharesVested,value:Math.round((+e.sharesTotal||0)*esopPrice(e)),notes:'Payroll deductions: take-home pay entered in the budget is assumed to already be after these deductions.'}})}
function invData(){if(CORP)return {...snapshot(),riskProfile:riskProfile(),holdings:S.holdings.map(h=>({account:h.account,ticker:h.ticker,type:h.cls,units:h.units,price:h.price,value:Math.round((+h.units||0)*(+h.price||0))})),corporateTax:{activeBusinessIncome:'about 11.2% (small-business rate, Ontario)',passiveInvestmentIncome:'about 50.2% on interest/foreign income, part refundable when dividends are paid; Canadian dividends and capital gains taxed more gently',passiveLimit:'over $50,000 a year of investment income shrinks the small-business rate'},owner:{name:pname(profMeta(PROFILE).owner),about:(PPL().find(p=>p.key===profMeta(PROFILE).owner)?.about)||null,marginalTaxRate:(()=>{try{const st=S.standing||{},g=Math.round((+(st.income||{})[profMeta(PROFILE).owner]||0)*12*1.35);if(!g)return 'unknown';return Math.round((personTax(g+1000,40).tax-personTax(g,40).tax)/10)+'% (estimated from take-home pay)'}catch(e){return 'unknown'}})()}};
  return {...snapshot(),employeeSharePlans:esopSummary(),riskProfile:riskProfile(),ladderStep:(()=>{const L=ladder();const i=L.findIndex(x=>!x[2]);return i<0?'all done':L[i][0]})(),holdings:S.holdings.map(h=>({account:h.account,ticker:h.ticker,type:h.cls,units:h.units,price:h.price,value:Math.round((+h.units||0)*(+h.price||0))})),marginalTaxRates:(()=>{try{const c=engCfg();return Object.fromEntries(PPL().map(p=>{const m=engMarg(c,p.key);return [p.name,m==null?'unknown (add income before tax on Today → Best next dollar)':Math.round(m*1000)/10+'%'+(c.grossEst[p.key]?' (estimated from take-home)':'')]}))}catch(e){return null}})()}}
let invBusy=false;
/* Warren lists the tickers it named on a last "TICKERS:" line; turn them into one-tap scorecard checks. */
function withTickerChips(t){const m=String(t||'').match(/\n?\s*TICKERS:\s*([^\n]*)\s*$/i);if(!m)return t;const list=m[1].split(/[,\s]+/).map(x=>x.trim().toUpperCase()).filter(x=>/^[A-Z][A-Z0-9.\-]{0,9}$/.test(x)&&x!=='NONE').slice(0,10);
  return t.slice(0,m.index).trimEnd()+(list.length?'\n\n<!--tickers:'+list.join(',')+'-->':'')}
const noTk=t=>String(t||'').replace(/<!--tickers:[^>]*-->/g,'').trimEnd();
function tickerChips(t){const m=String(t||'').match(/<!--tickers:([^>]*)-->/);if(!m)return'';const L=m[1].split(',').filter(Boolean);
  return `<div style="margin-top:12px"><div class="small muted" style="margin-bottom:4px">Run each through the scorecard before buying:</div><div class="chips">${L.map(x=>{const tsx=/\.TO$/.test(x),tk=x.replace(/\.(TO|NE|V)$/,'');return `<button type="button" data-chkt="${esc(tk)}" data-chkm="${tsx?'TSX':'US'}">🔎 Check ${esc(tk)}</button>`}).join('')}</div></div>`}
function showSources(src){$('#invSrc').innerHTML=(src||[]).filter(s=>/^https:\/\//.test(s.url)).slice(0,10).map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener" class="pill" style="margin:4px 6px 0 0;text-decoration:none">${esc(String(s.title||s.url).slice(0,60))}</a>`).join('')}
async function runInv(key,extra,detail){
  if(!sample||invBusy)return;invBusy=true;const [title,ask]=(CORP&&INV_CORP[key])||INV[key]||extra;
  $('#invTitle').textContent=title;const _st=Date.now(),_ti=setInterval(()=>{$('#invMeta').textContent='researching… '+Math.round((Date.now()-_st)/1000)+'s'},1000);$('#invMeta').textContent='researching…';$('#invOut').textContent='Searching the web and reading your numbers. This can take 30–60 seconds…';$('#invSrc').innerHTML='';
  $$('#invBtns button').forEach(b=>b.disabled=true);
  try{const r=await sample(ask+'\n\nOUR DATA:\n'+JSON.stringify(invData()),{system:SYS_INV+styleFor(detail),web:true,maxSearches:5,maxTokens:detail?3000:1200});
    r.text=withTickerChips(r.text);
    wShow('inv');$('#invOut').innerHTML=r.text.trim()?mdLite(noTk(r.text))+tickerChips(r.text):'<span class="muted">No answer came back. Please try again.</span>';showSources(r.sources);$('#invMeta').textContent=pname(who())+' · just now';
    if(db&&S.canWrite)write('app/invcoach',{title,text:r.text,sources:r.sources||[],key:INV[key]?key:null,detail:!!detail,at:Date.now(),who:who()}).catch(()=>{});
  }catch(e){$('#invOut').textContent=e?.code==='rate_limited'?warrenSays(e):(e?.message||'Something went wrong.');$('#invMeta').textContent=''}
  clearInterval(_ti);invBusy=false;$$('#invBtns button').forEach(b=>b.disabled=false);
}
$('#invBtns').addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;if(b.dataset.i==='whales')loadWhales(false,true);else runInv(b.dataset.i)});
let WH=null;
async function loadWhales(refresh,summarize){
  if(!window.OMP?.investors){toast('Not available');return}
  const out=$('#wOut');out.innerHTML='<p class="muted">Reading SEC filings… (first load can take a minute)</p>';$('#whales').scrollIntoView({behavior:'smooth'});
  try{WH=await window.OMP.investors(refresh)}catch(e){out.innerHTML=`<p class="muted">${esc(e?.message||'Could not load filings')}</p>`;return}
  const li=(arr,f)=>arr&&arr.length?arr.map(x=>`<li>${esc(x.name)}${f?f(x):''}</li>`).join(''):'<li class="muted">None</li>';
  out.innerHTML=WH.investors.map(v=>v.error?`<div class="card"><b>${esc(v.name)}</b><p class="small muted">${esc(v.error)}</p></div>`:`<div class="debt" style="--k:#8b5cf6"><div class="row"><b>${esc(v.name)}</b><span class="pill">Quarter ${esc(v.period||'')}</span></div><div class="small muted">Filed ${esc(v.filed)} · ${esc(v.positions)} positions</div>
   <div class="small"><b style="color:#2e9c4b">New buys</b><ul style="margin:2px 0 6px 18px;padding:0">${li(v.newBuys,x=>` <span class="muted">${x.pct}%</span>`)}</ul>
   <b style="color:#3157ff">Added to</b><ul style="margin:2px 0 6px 18px;padding:0">${li(v.added,x=>` <span class="muted">+${x.change}%</span>`)}</ul>
   <b style="color:#e23c55">Trimmed / sold</b><ul style="margin:2px 0 6px 18px;padding:0">${li([...(v.trimmed||[]),...(v.exited||[]).map(x=>({...x,out:1}))].slice(0,8),x=>x.out?' <span class="muted">sold out</span>':` <span class="muted">${x.change}%</span>`)}</ul>
   <b>Top holdings</b><div class="muted">${(v.top||[]).slice(0,5).map(t=>esc(t.name)+' '+t.pct+'%').join(' · ')}</div></div></div>`).join('')+`<p class="small muted" style="grid-column:1/-1">Source: SEC EDGAR 13F-HR filings${WH.cached?' (cached today)':''}. Long positions only; options excluded.</p>`;
  if(summarize){const slim=WH.investors.filter(v=>!v.error).map(v=>({name:v.name,quarter:v.period,newBuys:v.newBuys,added:v.added,trimmed:v.trimmed,exited:v.exited,top:v.top?.slice(0,5)}));
    runInv(null,['What top investors are buying','Here are well-known investors\' latest 13F changes:\n'+JSON.stringify(slim)+'\n\nSummarize the themes, which stocks more than one of them bought or sold, and anything notable. Use web search for what has happened to those stocks since the filing date. Remind us the data is delayed. Then explain how (and whether) we could get similar exposure as a small "satellite" slice of 5–10% around a low-cost core index portfolio, only after the cards and CRA are cleared.'])}
}
$('#wRefresh').addEventListener('click',()=>loadWhales(true,false));
function renderInvCoach(){try{if(!chatPend.inv)renderChat('inv')}catch(e){}const c=S.invcoach;if(c&&c.text&&!invBusy&&!$('#invOut').dataset.live){$('#invTitle').textContent=c.title;$('#invMeta').textContent=`${pname(c.who)} · ${new Date(c.at).toLocaleDateString('en-CA',{month:'short',day:'numeric'})}`;$('#invOut').innerHTML=mdLite(noTk(withTickerChips(c.text)))+tickerChips(withTickerChips(c.text));showSources(c.sources)}}


/* ---------- deleting entries ---------- */
const TRASH='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
/* text size, kept on this device */
const txtSize=()=>document.documentElement.dataset.txt||'compact';
function setTxt(v){const h=document.documentElement;if(v==='standard'||v==='large')h.dataset.txt=v;else delete h.dataset.txt;try{localStorage.setItem('omp-text',v)}catch(e){}markTxt();try{vsAll();if(S.loaded)renderTodo()}catch(e){}}
function markTxt(){$$('[data-tsz]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tsz===txtSize())))}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-tsz]');if(b)setTxt(b.dataset.tsz)});markTxt();
/* ---------- Goals card ---------- */
const goalTitle=g=>g.id==='retire'?'Retirement':isFhsaGoal(g)?`${pposs(PK().find(k=>g.id===fhsaId(k))||'')} FHSA room, ${fhsaYear(g)||todayStr().slice(0,4)}`:String(g.name||'').replace(/^Home fund: down payment \+ closing$/,'Home fund');
const goalOrder=()=>{const r=g=>g.id==='house'?0:g.id==='emergency'?1:g.id==='retire'?3:isFhsaGoal(g)?9:2;return [...S.goals].sort((a,b)=>r(a)-r(b)||(a.order||0)-(b.order||0))};
const goalBy=g=>{const d=String(g.due||'').trim(),m=d.match(/^(20\d\d)-(\d\d)-(\d\d)/);if(!d)return '';if(!m)return 'by '+d;return 'by '+(m[2]==='01'&&m[3]==='01'?m[1]:new Date(m[0]+'T12:00').toLocaleDateString('en-CA',{month:'short',day:'numeric',year:'numeric'}))};
const GCOL={house:'#4db6ac',emergency:'#5b7bff',retire:'#3fbf5f'},FHC='#8b63e8';
const goalBar=(L,t)=>`<span class="gl-bar" aria-hidden="true">${L.filter(x=>x[0]>0).map(([v,c])=>`<i style="width:${Math.max(.8,Math.min(100,t>0?v/t*100:0)).toFixed(1)}%;background:${c}"></i>`).join('')}</span>`;
const goalPct=(v,t)=>{const p=t>0?v/t*100:0;return p>=100?'Reached':p>0&&p<1?'Under 1%':Math.floor(p)+'%'};
function fhsaRow(k){const g=S.goals.find(x=>x.id===fhsaId(k)),Y=todayStr().slice(0,4);if(!g)return fhsaHeld(k).length?`<button type="button" class="gl-r" data-goal="fhsa:${esc(k)}"><span>${esc(pname(k))}</span><span class="small muted">Track this year's room</span><span class="go-c" aria-hidden="true">›</span></button>`:'';
  const v=+g.current||0,t=+g.target||0,left=t-v,n=dDiff(Y+'-12-31'),c=left<0?['bad',`Over by ${$m(-left)}`]:left<.5?['ok','Full']:n<=61?[n<=31?'bad':'soon',n===0?'Last day':n===1?'1 day left':n+' days left']:['',`${$m(left)} left`];
  return `<button type="button" class="gl-r" data-goal="fhsa:${esc(k)}"><span>${esc(pname(k))}</span><span><b>${esc($m(v))}</b> <span class="muted">of ${esc($m(t))}</span> <span class="gl-chip ${c[0]}">${esc(c[1])}</span></span><span class="go-c" aria-hidden="true">›</span></button>`}
function goalsHTML(){const L=goalOrder().filter(g=>!isFhsaGoal(g)),rows=CORP?'':PK().map(fhsaRow).join(''),Y=todayStr().slice(0,4),room=rows?`<div class="gl-room"><b>FHSA room used in ${Y}</b>${rows}</div>`:'';
  const one=g=>{const v=goalNow(g),t=+g.target||0,home=g.id==='house'&&!CORP,H=home?homeParts():null,by=goalBy(g),col=GCOL[g.id]||'#e08a00';
    return `<div class="gl"><button type="button" class="gl-b" data-goal="${esc(g.id)}"><span class="gl-t"><b>${esc(goalTitle(g))}</b><span class="go-c" aria-hidden="true">›</span></span><span class="gl-t"><span><b class="num${home?' gl-n':''}">${esc($m(v))}</b> <span class="muted">of ${t>0?esc($m(t)):'no target yet'}</span></span><span class="small muted">${t>0?esc(goalPct(v,t)):''}${by?`${t>0?' · ':''}${esc(by)}`:''}</span></span>${goalBar(home?[[H.fhsa,FHC],[H.other,GCOL.house]]:[[v,col]],t)}
     ${home&&H.fh.length?`<span class="small muted gl-k"><span><i style="background:${FHC}"></i>FHSAs ${esc($m(H.fhsa))}</span><span><i style="background:${GCOL.house}"></i>Other savings ${esc($m(H.other))}</span></span>`:''}</button>${home?room:''}</div>`};
  const has=L.some(g=>g.id==='house');return (!has&&room?`<div class="gl">${room}</div>`:'')+L.map(one).join('')||'<p class="muted">No goals yet.</p>'}
let GOALED=null;
function openGoal(ref){const fk=ref.startsWith('fhsa:')?ref.slice(5):null,g=S.goals.find(x=>x.id===(fk?fhsaId(fk):ref));if(ref==='retire'&&!CORP){goTo('#retirement');return}if(!g&&!fk)return;GOALED={ref,fk,id:fk?fhsaId(fk):ref};
  let d=$('#gsDlg');if(!d){d=document.createElement('dialog');d.id='gsDlg';d.className='sheet';d.setAttribute('aria-labelledby','gsT');document.body.append(d)}
  const Y=todayStr().slice(0,4),inp=(id,l,v,h='')=>`<label>${l}<input id="${id}" class="money" type="number" step="any" min="0" inputmode="decimal" value="${v??''}">${h?`<span class="small muted">${h}</span>`:''}</label>`,ln=(t,s,v)=>`<div class="gs-l"><span><b>${t}</b><span class="small muted">${s}</span></span><b class="num">${v}</b></div>`;
  let body='',title='',sub='';
  if(fk){const v=+g?.current||0,t=g?+g.target||0:8000,dep=fhsaDeposits(fk,Y),off=dep>0&&Math.abs(dep-v)>=1;title=`${esc(pposs(fk))} FHSA room, ${Y}`;sub='What you put in, not what it is worth.';
    body=`${ln('Deposits found',`In your statements since Jan 1`,dep>0?esc($m(dep)):'None')}${off?`<div class="gs-ask"><b>${v>0?`You entered ${esc($m(v))}.`:'Nothing entered yet.'}</b> We found ${esc($m(dep))}${v>0?'. Which is right?':'.'}<button type="button" class="ghost" data-gsuse="${dep}">Use ${esc($m(dep))}</button></div>`:''}
    ${v>t&&t>0?`<div class="gs-ask"><b>Over the room by ${esc($m(v-t))}.</b> The CRA charges 1% a month on the extra until it comes out. Check the amounts first.</div>`:''}
    ${inp('gsCur',`Put in during ${Y}`,g?v:'')}${inp('gsTgt','Room this year',t,'Check yours on CRA My Account. It has the final say.')}`;
  }else{const home=g.id==='house'&&!CORP,H=home?homeParts():null,v=goalNow(g),t=+g.target||0,link=S.accounts.filter(a=>a.linkGoal===g.id);title=esc(goalTitle(g));sub=t>0?`${esc($m(v))} of ${esc($m(t))}${v<t?` · ${esc($m(t-v))} to go`:' · Reached'}`:`${esc($m(v))} saved`;const yr=(String(g.due||'').match(/20\d\d/)||[])[0]||'';
    body=`${home?H.fh.map(x=>ln(x.k?`${esc(pposs(x.k))} FHSA`:'FHSA',x.held?'From your holdings, at today’s value':x.value>0?'What was put in. Add it to Holdings to see its value':'Nothing in holdings yet',esc($m(x.value)))).join(''):''}
    ${link.length?ln(home?'Other savings':'Saved so far',`From ${link.map(a=>esc(a.name)).join(', ')}`,esc($m(+g.current||0))):inp('gsCur',home&&H.fh.length?'Other savings':'Saved so far',+g.current||0,home&&H.fh.length?'Money for the home that is not in an FHSA.':'')}
    ${inp('gsTgt','Target',t||'')}<label>By (year)<input id="gsYr" type="number" inputmode="numeric" min="${Y}" max="2100" value="${esc(yr)}" placeholder="No date"></label>`}
  d.innerHTML=`<div class="dlg"><div class="row" style="flex-wrap:nowrap"><h2 id="gsT" tabindex="-1">${title}</h2><button type="button" class="linkbtn" data-gsx>Close</button></div><p class="small muted" style="margin:2px 0 6px">${sub}</p><form id="gsForm">${body}<button type="submit" class="pri">Save</button></form>
   ${fk?`<p class="small muted" style="margin:10px 0 0">On January 1 this starts again for ${+Y+1}. Up to $8,000 of unused room carries over.</p>`:''}
   <div class="row dd-f">${!fk&&g.id==='house'&&!CORP&&homeParts().fh.some(x=>x.held)?'<a class="linkbtn" href="#invest" data-gsx>Open holdings</a>':'<span></span>'}${g?'<button type="button" class="linkbtn dd-rm" data-gsrm>Remove goal</button>':''}</div></div>`;
  if(!d.open)d.showModal();$('#gsT').focus()}
document.addEventListener('submit',async e=>{if(e.target.id!=='gsForm'||!GOALED)return;e.preventDefault();const {fk,id}=GOALED,g=S.goals.find(x=>x.id===id),n=q=>{const x=$(q);return x&&x.value!==''&&isFinite(+x.value)?Math.max(0,+x.value):null},f={},Y=+todayStr().slice(0,4);
  const c=n('#gsCur'),t=n('#gsTgt');if($('#gsCur'))f.current=c??0;f.target=t??0;
  if(fk){f.year=Y;if(!g)Object.assign(f,{name:`${pname(fk)} FHSA – ${Y} room`,due:`Dec 31, ${Y}`})}else{const y=String($('#gsYr').value||'').trim(),old=(String(g.due||'').match(/20\d\d/)||[])[0]||'';if(y!==old)f.due=y}
  $('#gsDlg').close();try{await write('goals/'+id,f,!!g);toast('Saved');if((f.current??0)>(+g?.current||0))logEntry(`updated ${fk?`${pposs(fk)} FHSA`:goalTitle(g)}`).catch(()=>{})}catch(x){}});
document.addEventListener('click',async e=>{const T=e.target,b=T.closest?.('[data-goal]');if(b){openGoal(b.dataset.goal);return}if(T.id==='gsDlg'||T.closest?.('[data-gsx]')){$('#gsDlg')?.close();return}
  const u=T.closest?.('[data-gsuse]');if(u){$('#gsCur').value=u.dataset.gsuse;$('#gsCur').focus();return}
  if(T.closest?.('[data-gsrm]')){const g=S.goals.find(x=>x.id===GOALED.id);$('#gsDlg').close();if(!g||!db||!S.canWrite)return;const {id,...rest}=g;try{await db.doc('goals/'+id).delete();offerUndo('Goal removed',()=>write('goals/'+id,rest))}catch(x){toast('Could not remove it')}}});
const X=(path,label)=>`<button type="button" class="x" data-del="${esc(path)}" aria-label="Delete ${esc(label)}" title="Delete">${TRASH}</button>`;
let undoFn=null,undoT=null;
function offerUndo(text,fn){undoFn=fn;$('#undoTxt').textContent=text;$('#undo').classList.add('on');clearTimeout(undoT);undoT=setTimeout(()=>{$('#undo').classList.remove('on');undoFn=null},8000)}
$('#undoBtn').addEventListener('click',async()=>{const f=undoFn;undoFn=null;$('#undo').classList.remove('on');if(f){try{await f();toast('Restored')}catch(e){}}});
const DELCOL={revenue:'revenue',shloans:'shloans',policies:'policies',checks:'checks',tasks:'tasks',log:'log',goals:'goals',holdings:'holdings',debts:'debts',contribs:'contribs',slips:'slips',payments:'payments',inbox:'inbox',accounts:'accounts'};
const DELNAME={policies:'Policy',checks:'Check',tasks:'Task',log:'Update',goals:'Goal',holdings:'Holding',contribs:'Contribution',slips:'Slip',payments:'Payment',inbox:'Notification',accounts:'Account'};
function openDebtDel(item,data){
  const d=$('#delDlg');$('#delTitle').textContent='Delete '+item.name+'?';
  $('#delTxt').textContent=`Balance ${$m(item.balance)}. If it's paid off, the amount stays in your debt-free progress. If it was added by mistake, it's removed from your starting total too.`;
  const done=()=>d.close();
  $('#delCancel').onclick=done;
  $('#delPaid').onclick=async()=>{done();try{await db.doc('debts/'+item.id).delete();if((+item.balance||0)>0)logEntry('paid off and removed '+item.name);confetti();offerUndo(item.name+' deleted',()=>write('debts/'+item.id,data))}catch(e){toast('Could not delete')}};
  $('#delMistake').onclick=async()=>{done();const sd=+S.settings?.startDebt||0,bal=+item.balance||0;try{await db.doc('debts/'+item.id).delete();if(S.settings)await write('app/settings',{startDebt:Math.max(0,sd-bal)},true);offerUndo(item.name+' removed',async()=>{await write('debts/'+item.id,data);if(S.settings)await write('app/settings',{startDebt:sd},true)})}catch(e){toast('Could not delete')}};
  d.showModal();
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-del],[data-txdel],[data-pvdel],[data-notedel]');if(!b)return;
  e.preventDefault();e.stopPropagation();b.blur();
  if(b.dataset.pvdel!=null){PV.splice(+b.dataset.pvdel,1);drawPreview();return}
  if(!db||!S.canWrite){toast('You have view-only access');return}
  if(b.dataset.txdel){const k=b.dataset.m,id=b.dataset.txdel,m=S.months[k];if(!m)return;const t=m.items.find(x=>x.id===id);if(!t)return;
    try{await write('txns/'+k,{items:m.items.filter(x=>x.id!==id)});rememberDel(t,true);offerUndo('Transaction deleted',async()=>{await write('txns/'+k,{items:[...monthTx(k),t]});rememberDel(t,false)})}catch(err){}return}
  if(b.dataset.notedel){const p=b.dataset.notedel,NOTE={'app/coach':['coach','#coachOut'],'app/invcoach':['invcoach','#invOut'],'app/taxcoach':['taxcoach','#taxOut'],'app/inscoach':['inscoach','#insOut']}[p];if(!NOTE)return;const prev=S[NOTE[0]];b.blur();if(!prev){toast('No note to delete');return}
    try{await db.doc(p).delete();S[NOTE[0]]=null;$(NOTE[1]).innerHTML='<span class="muted">Note deleted.</span>';if(p==='app/taxcoach'){$('#taxTitle').textContent='Latest tax note';$('#taxMeta').textContent='';$('#taxSrc').innerHTML=''}if(p==='app/inscoach'){const ib=$('#insBar');if(ib)ib.hidden=true}offerUndo('Note deleted',()=>write(p,{...prev}))}catch(err){toast('Could not delete')}return}
  const path=b.dataset.del,[col,id]=path.split('/'),item=(S[DELCOL[col]]||[]).find(x=>x.id===id);if(!item)return;
  const {id:_omit,...data}=item;
  if(col==='checks'&&CHK?.id===id){CHK=null;drawCheck(null)}
  if(col==='debts'){openDebtDel(item,data);return}
  if(col==='payments'){const d=S.debts.find(x=>x.id===item.debtId);try{await db.doc(path).delete();if(item.txnId){const k=mKey(item.date);const m=S.months[k];if(m)await write('txns/'+k,{items:(m.items||[]).filter(t=>t.id!==item.txnId)})}if(d&&item.balanceAfter!==item.balanceBefore)await write('debts/'+d.id,{balance:Math.round(((+d.balance||0)+(+item.amount||0))*100)/100},true);offerUndo('Payment removed'+(d?' and balance restored':''),async()=>{await write(path,data);if(d&&item.balanceAfter!==item.balanceBefore)await write('debts/'+d.id,{balance:+d.balance||0},true)})}catch(err){toast('Could not delete')}return}
  try{await db.doc(path).delete();offerUndo((DELNAME[col]||'Entry')+' deleted',()=>write(path,data))}catch(err){toast('Could not delete')}
});

document.addEventListener('click',e=>{const b=e.target.closest('[data-edit]');if(!b)return;const t=b.dataset.edit?document.getElementById(b.dataset.edit):b.closest('.card');if(!t)return;const on=t.classList.toggle('editing');b.classList.toggle('on',on);b.textContent=on?'Done':'Edit';b.setAttribute('aria-pressed',on)});

/* ---------- Check an investment: rule-based scorecard ----------
   Numbers are computed here in code (not by the AI) so the same product always scores the same way.
   Sources: Yahoo (5 years of monthly prices), SEC EDGAR (company financials and filing red flags),
   and Warren's web research only for facts with no free data feed (ETF fees/size, Canadian-only filings). */
S.checks=S.checks||[];
const RULES_VERSION='2026-12b';
const LIMITS={single:5,stocks:10,employer:10};   // % of everything you have invested
const BANKS=/^(BMO|RY|TD|BNS|CM|NA|CWB|LB|EQB|JPM|BAC|WFC|C|GS|MS|USB|PNC|HSBC)$/i;
const P_=1,C_=.5,F_=0;
const rule=(group,name,status,detail,why)=>({group,name,status,detail,why});
const pctf=(v,d=1)=>v==null||!isFinite(v)?'—':(v>=0?'':'−')+Math.abs(v).toFixed(d)+'%';
const nfmt=v=>v==null||!isFinite(v)?'—':Math.abs(v)>=1e9?(v/1e9).toFixed(1)+'B':Math.abs(v)>=1e6?(v/1e6).toFixed(0)+'M':Math.round(v).toLocaleString('en-CA');
function parseAIJSON(text){const s=String(text||'').replace(/```(?:json)?/g,''),o=s.indexOf('{'),a=s.indexOf('[');
  const tryP=(i,c)=>{const j=s.lastIndexOf(c);if(i<0||j<i)return undefined;try{return JSON.parse(s.slice(i,j+1))}catch(e){return undefined}};
  const r=a>=0&&(o<0||a<o)?tryP(a,']'):undefined;if(r!==undefined)return r;const r2=tryP(o,'}');return r2===undefined?null:r2}

/* --- price history math --- */
function perfStats(h){
  const m=(h.monthly||[]).filter(x=>x.a>0);if(m.length<3)return null;
  const yrs=(Date.parse(m[m.length-1].d)-Date.parse(m[0].d))/(365.25*864e5);
  const cagr=yrs>0?(Math.pow(m[m.length-1].a/m[0].a,1/yrs)-1)*100:null;
  let peak=m[0].a,dd=0;for(const x of m){peak=Math.max(peak,x.a);dd=Math.min(dd,x.a/peak-1)}
  const rets=m.slice(1).map((x,i)=>x.a/m[i].a-1),mean=rets.reduce((a,b)=>a+b,0)/rets.length;
  const vol=Math.sqrt(rets.reduce((a,b)=>a+(b-mean)**2,0)/Math.max(1,rets.length-1))*Math.sqrt(12)*100;
  const yAgo=m.find(x=>Date.parse(x.d)>=Date.parse(m[m.length-1].d)-365*864e5),r1=yAgo?(m[m.length-1].a/yAgo.a-1)*100:null;
  const cut=Date.now()-365*864e5,div12=(h.dividends||[]).filter(d=>Date.parse(d.d)>=cut).reduce((a,d)=>a+(+d.amt||0),0);
  const byYear={};for(const x of m){const y=x.d.slice(0,4);byYear[y]=byYear[y]||{first:null,last:null};if(!byYear[y].first)byYear[y].first=x;byYear[y].last=x}
  return {years:yrs,cagr,maxDD:dd*100,vol,r1,yieldPct:h.price?div12/h.price*100:null,start:m[0].d,end:m[m.length-1].d,byYear}}
function benchAligned(h){const b=h.benchmark?.monthly;if(!b?.length)return null;const start=h.monthly?.[0]?.d;return perfStats({monthly:b.filter(x=>x.d>=start),dividends:[],price:null})}
function calYearReturns(h){const m=(h.monthly||[]).filter(x=>x.a>0),out={};for(let i=1;i<m.length;i++){const y=m[i].d.slice(0,4),py=m[i-1].d.slice(0,4);if(y!==py)out[py]=out[py]||null}
  const years=[...new Set(m.map(x=>x.d.slice(0,4)))];
  years.forEach((y,i)=>{const lastPrev=i?m.filter(x=>x.d.slice(0,4)===years[i-1]).pop():null,last=m.filter(x=>x.d.slice(0,4)===y).pop();if(lastPrev&&last)out[y]=(last.a/lastPrev.a-1)*100});
  return out}

/* --- household fit (applies to every product) --- */
function holdingValue(ticker){const t=ticker.toUpperCase();let v=S.holdings.filter(h=>(h.ticker||'').toUpperCase()===t).reduce((a,h)=>a+hVal(h),0);
  if(!S.holdings.some(h=>String(h.id||'').startsWith('esop-')))for(const e of S.esop||[])if((e.ticker||'').toUpperCase()===t)v+=(+e.sharesTotal||0)*esopPrice(e);
  return v}
function fitRules(ctx){
  const out=[],{kind,amount,goal,ticker,name,assetClass}=ctx,isStock=kind==='stock',equity=isStock||!['Bonds','Cash / GIC / HISA'].includes(assetClass);
  const hi=S.debts.filter(d=>['card','tax'].includes(d.kind)&&(+d.balance||0)>0),hiBal=hi.reduce((a,d)=>a+(+d.balance||0),0);
  if(hi.length){const amt=amount||1000,rate=hi.reduce((a,d)=>a+estRate(d)*(+d.balance||0),0)/hiBal;
    out.push(rule('fit','High-interest debt first','fail',`${$m(hiBal)} on cards and CRA at about ${rate.toFixed(1)}%`,`Putting ${$m(amt)} on that debt instead saves about ${$m(amt*rate/100)} a year in interest, a guaranteed return no investment can promise. You asked to see the scorecard anyway: treat this as research for later.`))}
  else out.push(rule('fit','High-interest debt first','pass','No card or CRA balances','Nothing at 20% is competing with this money.'));
  const ef=S.goals.find(g=>g.id==='emergency');
  if(ef&&(+ef.current||0)<(+ef.target||0))out.push(rule('fit','Emergency fund','caution',`${$m(ef.current)} of ${$m(ef.target)}`,'Top up the emergency fund before taking investment risk, so a surprise bill never forces you to sell at a loss.'));
  else if(ef)out.push(rule('fit','Emergency fund','pass','Full','You have a cushion, so this money can stay invested through bad years.'));
  if(goal==='house'&&equity)out.push(rule('fit','Timeline','fail','House money (needed within ~3 years)',`${isStock?'A single stock':'A stock fund'} can drop 30%+ in a year and take years to recover. House money belongs in a HISA, GIC or money-market fund inside the FHSA.`));
  else if(goal==='mid'&&equity)out.push(rule('fit','Timeline','caution','Needed in 3–5 years','Stocks need 5+ years to ride out a downturn. Use a balanced or bond-heavy mix for this money.'));
  else out.push(rule('fit','Timeline','pass',goal==='long'?'5+ years (retirement)':'Short-term money, low-risk product','The timeline suits this kind of product.'));
  const usListed=ctx.currency==='USD';
  if(CORP)out.push(rule('fit','Best account','pass','Inside the corporation','Held in the corporation there is no TFSA or RRSP. Interest is taxed at about 50% and counts toward the $50,000 passive-income limit; Canadian dividends and capital gains are taxed more gently, so broad stock ETFs usually beat bonds and GICs for long-term corporate money.'));
  else out.push(rule('fit','Best account','pass',goal==='house'?'FHSA':usListed?'RRSP':'TFSA, then RRSP',
    goal==='house'?'The FHSA gives a tax deduction now and tax-free withdrawal for a first home.':usListed?'US-listed products in an RRSP avoid the 15% US tax on dividends that a TFSA can\'t recover. Your RRSP room depends on your returns being filed.':'Growth is tax-free in a TFSA. Use the RRSP when you need the tax deduction, ideally for whoever is in the higher tax bracket.'+(()=>{const y=new Date().getFullYear(),L=PK().map(w=>{const e=retEsopFor(w,y);return e.total?`${pname(w)}'s share plan already puts about ${$m(e.tf)}/yr into the TFSA and ${$m(e.rr)}/yr into the RRSP`:''}).filter(Boolean);return L.length?' '+L.join('; ')+': leave room for it (check room in My CRA).':''})()));
  const rp=riskProfile();
  if(!rp)out.push(rule('fit','Matches your risk profile','caution','Quiz not taken','Take the investor quiz on this page so the app can check this.'));
  else if(isStock&&rp.equity<60)out.push(rule('fit','Matches your risk profile','caution',`${rp.name} (${rp.equity}% stocks)`,'Single stocks swing more than your profile is built for. A broad ETF fits better.'));
  else if(equity&&rp.equity<40)out.push(rule('fit','Matches your risk profile','caution',`${rp.name} (${rp.equity}% stocks)`,'This is mostly stocks; your profile leans conservative.'));
  else out.push(rule('fit','Matches your risk profile','pass',`${rp.name} (${rp.equity}% stocks)`,'Fits the risk level from your quiz.'));
  const total=portfolio().value+portfolio().unvested+(amount||0);
  if(isStock){const pos=holdingValue(ticker)+(amount||0),share=total?pos/total*100:100;
    out.push(rule('fit',`One stock ≤ ${LIMITS.single}% of investments`,share<=LIMITS.single?'pass':'fail',`${$m(pos)} of ${$m(total)} = ${share.toFixed(1)}%`,share<=LIMITS.single?'Small enough that one bad company can\'t sink your plan.':`Keep it to about ${$m(total*LIMITS.single/100)} or less.${total<20000?' With a small portfolio this limit is tight; it loosens as you invest more.':''}`));
    const singles=new Set([ticker.toUpperCase(),...(S.esop||[]).map(e=>(e.ticker||'').toUpperCase()),...S.checks.filter(c=>c.kind==='stock').map(c=>c.ticker)]);
    const stocksVal=[...singles].reduce((a,t)=>a+(t===ticker.toUpperCase()?pos:holdingValue(t)),0),sShare=total?stocksVal/total*100:100;
    out.push(rule('fit',`All single stocks ≤ ${LIMITS.stocks}%`,sShare<=LIMITS.stocks?'pass':'fail',`${$m(stocksVal)} = ${sShare.toFixed(1)}% (includes ESOP shares)`,sShare<=LIMITS.stocks?'Most of your money stays in diversified funds.':'Too much would ride on a few companies. Use a broad ETF for the rest.'))}
  const emp=(S.esop||[]).map(e=>(e.ticker||'').toUpperCase()).filter(Boolean);
  if(emp.includes(ticker.toUpperCase())){const v=holdingValue(ticker)+(amount||0),sh=total?v/total*100:100;
    out.push(rule('fit',`Employer shares ≤ ${LIMITS.employer}%`,sh<=LIMITS.employer?'pass':'fail',`${$m(v)} = ${sh.toFixed(1)}%`,'Your paycheque already depends on this company. If it struggles, your job and savings could fall together.'))}
  else if((S.esop||[]).some(e=>BANKS.test(e.ticker||'')||/\bbank|banque|bancorp\b/i.test(e.employer||''))&&(BANKS.test(ticker)||/\bbank|banque|bancorp\b/i.test(name||'')))out.push(rule('fit','Bank exposure','caution','Another bank',`You already own ${empText()} through a share plan and work there. A second bank adds to the same risk.`));
  return out}

/* --- ETF / fund rules --- */
function fundRules(ctx,f,perf,bench){
  const out=[];if(!f){out.push(rule('product','Fund facts','caution','Could not look up the fund\'s fees and size','Try again later, or check the issuer\'s fund page.'));return out}
  if(f.leveraged||f.inverse)out.push(rule('product','Leveraged or inverse','fail',f.leveraged?'Leveraged':'Inverse','Built for day-trading: they lose value over time even when the market goes your way. Never suggested.'));
  const mer=+f.mer;if(isFinite(mer)&&f.mer!=null)out.push(rule('product','Fee (MER)',mer<=.25?'pass':mer<=.75?'caution':'fail',mer.toFixed(2)+'% a year',mer<=.25?'Low cost: more of the return stays with you.':`On $10,000 that's ${$m(mer*100)} a year. ${mer>.75?'Cheaper index ETFs do the same job for ~0.2%.':'Fine for a specialty fund; for a core holding look for ≤0.25%.'}`));
  else out.push(rule('product','Fee (MER)','caution','Not found','Check the fee on the issuer\'s page before buying.'));
  const aum=+f.aumMillions;if(f.aumMillions!=null&&isFinite(aum))out.push(rule('product','Fund size',aum>=500?'pass':aum>=100?'caution':'fail',`${aum>=1000?(aum/1000).toFixed(1)+'B':Math.round(aum)+'M'} ${f.aumCurrency||''}`,aum>=500?'Big and established: unlikely to close.':'Small funds are more likely to close or trade with wide price gaps.'));
  const idx=f.index5yAnnualizedPct;
  if(perf&&perf.years<4.5)out.push(rule('product','Tracks its index','caution',`Only ${perf.years.toFixed(1)} years of history`,'Too new to judge how well it follows its index.'));
  else if(idx!=null&&isFinite(+idx)&&perf?.cagr!=null){const gap=+idx-perf.cagr;out.push(rule('product','Tracks its index',gap<=.5?'pass':gap<=1.5?'caution':'fail',`${pctf(perf.cagr)}/yr vs index ${pctf(+idx)}/yr`,gap<=.5?'Follows its index closely, as it should.':`Lags its index by ${gap.toFixed(1)}% a year, mostly fees and costs.`))}
  const hc=+f.holdingsCount,t10=+f.top10WeightPct,theme=f.sectorOrThemeFocus&&!/^none$/i.test(f.sectorOrThemeFocus);
  if(theme)out.push(rule('product','Diversification','fail',`Focused on ${f.sectorOrThemeFocus}`,'A sector or theme bet. Fine as a small extra, not as a core holding.'));
  else if(hc>=100&&(!t10||t10<=40))out.push(rule('product','Diversification','pass',`${nfmt(hc)} holdings${t10?`, top 10 = ${t10.toFixed(0)}%`:''}`,'Spread across many companies.'));
  else if(f.holdingsCount!=null)out.push(rule('product','Diversification','caution',`${nfmt(hc)} holdings${t10?`, top 10 = ${t10.toFixed(0)}%`:''}`,'Concentrated in a few holdings.'));
  const same=S.holdings.filter(h=>(h.ticker||'').toUpperCase()===ctx.ticker.toUpperCase()),simi=S.holdings.filter(h=>h.cls&&h.cls===f.assetClass&&f.assetClass==='All-in-one ETF'&&(h.ticker||'').toUpperCase()!==ctx.ticker.toUpperCase());
  out.push(rule('product','Overlap with what you own',same.length?'caution':simi.length?'caution':'pass',same.length?'You already own it':simi.length?`Similar to ${simi.map(h=>h.ticker).join(', ')}`:'No overlap found',same.length?'Adding more is fine; just know it isn\'t new diversification.':simi.length?'Two all-in-one ETFs mostly own the same things. Pick one.':'Adds something you don\'t already have.'));
  if(perf)out.push(perfRule(perf,bench,true));
  return out}
function perfRule(perf,bench,isFund){
  const b=bench?.cagr,gap=b!=null&&perf.cagr!=null?perf.cagr-b:null;
  const st=perf.maxDD<-50?'caution':gap!=null&&gap<-5?'caution':'pass';
  return rule('product','5-year price history (reality check)',st,`${pctf(perf.cagr)}/yr${b!=null?` vs ${pctf(b)}/yr for the market`:''} · worst drop ${pctf(perf.maxDD,0)}`,
    `${perf.maxDD<-50?'It once lost more than half its value: be ready for that. ':''}${gap!=null&&gap<-5?'It trailed the market by a lot. ':''}Past returns don't predict future ones, so this never counts in a product's favour; it only flags extreme risk.`)}

/* --- single-stock rules --- */
/* ---------- since the last annual report ----------
   Same months this year vs last year. Caution: revenue or profit down over 5%, or debt up over 10%.
   Fail: profit down over 25%, or it started losing money. Nothing recent found: shown, but left out of the grade. */
const RCUT={down:-5,debt:10,bad:-25};
const okISO=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')&&!isNaN(Date.parse(d));
const isNum=v=>v!=null&&v!==''&&isFinite(+v);
const bigM=v=>{const a=Math.abs(v),sg=v<0?'−':'';return sg+'$'+(a>=1e9?(a/1e9).toFixed(a>=1e11?0:1)+'B':a>=1e6?(a/1e6).toFixed(0)+'M':Math.round(a).toLocaleString('en-CA'))};
const chgPct=p=>p&&isNum(p.now)&&isNum(p.prior)&&+p.prior>0?(p.now-p.prior)/p.prior*100:null;
const monYr=d=>new Date(d+'T12:00').toLocaleDateString('en-CA',{month:'short',year:'numeric'});
/* recent results: the company's filings first, then web research. Must be after the annual report and not in the future */
function recentResults(fin,web,annualEnd){const good=r=>r&&okISO(r.end)&&r.end>annualEnd&&r.end<=todayStr()&&r.netIncome&&isNum(r.netIncome.now)&&isNum(r.netIncome.prior);
  if(good(fin?.recent))return {...fin.recent,src:'company filings'};
  const w=web?.recent;if(!w)return null;const pr=(a,b)=>isNum(a)&&isNum(b)?{now:+a,prior:+b}:null;
  const r={end:w.periodEnd,months:+w.months||null,revenue:pr(w.revenue,w.revenuePrior),netIncome:pr(w.netIncome,w.netIncomePrior),debt:pr(w.debt,w.debtPrior),ttm:isNum(w.epsLast12Months)?{end:w.periodEnd,eps:+w.epsLast12Months,netIncome:null,dividends:null}:null,currency:w.currency||'',src:'web research'};return good(r)?r:null}
function recentRules(fin,web,annualEnd,bank,rec){const out=[],nm='Since the last annual report',age=Math.round((Date.parse(todayStr())-Date.parse(annualEnd))/864e5);
  if(!rec)out.push(rule('product',nm,'info',age<=135?'Annual report is recent':'Not checked',age<=135?`The annual report runs to ${monYr(annualEnd)}, so newer results may not be out yet. This isn't counted for or against the grade.`:`No quarterly results found. The scores rest on the ${monYr(annualEnd)} annual report, which is about ${Math.round(age/30.4)} months old. This isn't counted for or against the grade.`));
  else{const n=rec.netIncome,rv=chgPct(rec.revenue),ni=chgPct(n),de=bank?null:chgPct(rec.debt),started=+n.now<0&&+n.prior>=0,still=+n.now<0&&+n.prior<0,back=+n.now>=0&&+n.prior<0;
    const bad=started||(ni!=null&&ni<RCUT.bad),warn=still||(rv!=null&&rv<RCUT.down)||(ni!=null&&ni<RCUT.down)||(de!=null&&de>RCUT.debt);
    const pt=started?'started losing money':still?'still losing money':back?'back to making a profit':ni==null?'':`profit ${ni>=0?'up':'down'} ${Math.abs(ni).toFixed(0)}%`;
    const bits=[rv==null?'':`revenue ${rv>=0?'up':'down'} ${Math.abs(rv).toFixed(0)}%`,pt,de!=null&&de>RCUT.debt?`debt up ${de.toFixed(0)}%`:''].filter(Boolean).join(', ');
    const r=rule('product',nm,bad?'fail':warn?'caution':'pass',bits.charAt(0).toUpperCase()+bits.slice(1),`${bad?'Results have dropped sharply since the annual report, so the yearly scores look better than things are now.':warn?'Something has slipped since the annual report.':'Holding steady or growing since the annual report.'} From: ${rec.src}, to ${monYr(rec.end)}.${bank?' Debt is skipped for banks and insurers.':''}`);
    r.table={head:[rec.months?`First ${rec.months} months`:'Year to date','Year before','Latest','Change'],rows:[['Revenue',rec.revenue],['Profit',n],...(bank?[]:[['Debt',rec.debt]])].filter(x=>x[1]).map(([k,p])=>{const c=chgPct(p);return [k,bigM(+p.prior),bigM(+p.now),c==null?'—':pctf(c,0),c==null?0:(k==='Debt'?-c:c)]})};out.push(r)}
  /* announcements: dated after the annual report; a link only when it's a page the search really returned (or the SEC) */
  const urls=new Set((web?._urls||[])),ev=[...(fin?.events||[]).map(e=>({...e,sec:true})),...(Array.isArray(web?.announcements)?web.announcements:[])].filter(e=>e&&e.text&&okISO(e.date)&&e.date>annualEnd&&e.date<=todayStr())
    .map(e=>({date:e.date,text:String(e.text).slice(0,160),neg:e.impact==='negative',url:e.sec||urls.has(e.url)?e.url||'':''})).sort((a,b)=>a.date<b.date?1:-1).slice(0,6);
  if(ev.length||web){const neg=ev.filter(e=>e.neg).length,r=rule('product','Announcements since then',neg?'caution':ev.length?'pass':'info',neg?`${neg} to look at`:ev.length?'Nothing negative':'None found',ev.length?'Major news since the annual report. Only negative news (a dividend cut, a lowered forecast, a major lawsuit) affects the grade.':'Warren\'s search found no major announcements since the annual report. This isn\'t counted for or against the grade.');r.events=ev;out.push(r)}
  return out}
/* the red flags line says what was really checked for this company */
function flagsWhy(fin,web){const a=[];if(fin)a.push(fin.domestic===false?'US filings for late or amended reports':'US filings for late or amended reports, restatements and auditor changes');if(web)a.push('the web for restatements, auditor changes and regulator action');
  return a.length?`Checked ${a.join(', and ')}${web?'':'. The web search didn\'t finish, so run it again to be sure'}.`:'Nothing could be checked this time. Run it again.'}
function stockRules(ctx,fin,web,perf,bench,h){
  const out=[],Y=(fin?.years?.length?fin.years:(web?.years||[])).filter(y=>y&&y.end).sort((a,b)=>a.end<b.end?-1:1).slice(-6),src=fin?.years?.length?'SEC filings':'web research';
  const bank=!!web?.isBank||/\b(bank|banque|bancorp|financial|insurance|assurance|trust)\b/i.test(ctx.name||'')||BANKS.test(ctx.ticker);
  const ups=k=>{let up=0,n=0;for(let i=1;i<Y.length;i++){const a=Y[i-1][k],b=Y[i][k];if(a==null||b==null)continue;n++;if(b>a)up++}return {up,n}};
  const growth=(k,label)=>{const g=ups(k);if(g.n<2)return rule('product',label,'caution','Not enough years found',`Couldn't find ${label.toLowerCase()} for enough years (${src}).`);
    const ok=g.up>=Math.ceil(g.n*.75),mid=g.up>=Math.ceil(g.n*.5);return rule('product',label,ok?'pass':mid?'caution':'fail',`Up in ${g.up} of ${g.n} years`,ok?'Grew steadily.':mid?'Grew some years, shrank others.':'Mostly shrinking.')};
  if(!Y.length){out.push(rule('product','Company results','caution','No financial data found','The scorecard can\'t judge the business. Check its annual report before buying.'))}
  else{
    out.push(growth('revenue','Revenue growth'));out.push(growth(Y.some(y=>y.eps!=null)?'eps':'netIncome','Earnings growth'));
    const L=Y[Y.length-1],roe=L.equity?L.netIncome/L.equity*100:null;
    if(roe!=null)out.push(rule('product','Profitability (return on equity)',roe>=10?'pass':roe>=5?'caution':'fail',pctf(roe),roe>=10?'Earns a good return on shareholders\' money.':'Weak return on the money invested in the business.'));
    if(!bank){
      const f=Y.filter(y=>y.fcf!=null),pos=f.filter(y=>y.fcf>0).length;
      if(f.length>=3)out.push(rule('product','Free cash flow',pos>=f.length-1?'pass':pos>=f.length-2?'caution':'fail',`Positive in ${pos} of ${f.length} years`,'Cash left after running and investing in the business, which pays dividends and debt.'));
      const sf=f.reduce((a,y)=>a+y.fcf,0),sn=f.reduce((a,y)=>a+(y.netIncome||0),0);
      if(f.length>=3&&sn>0){const q=sf/sn;out.push(rule('product','Cash backs up profits',q>=.8?'pass':q>=.5?'caution':'fail',`Cash = ${(q*100).toFixed(0)}% of profits`,q>=.8?'Reported profits turn into real cash.':'Profits aren\'t turning into cash. That can be an accounting warning sign.'))}
      if(L.debt!=null&&L.equity){const de=L.debt/L.equity;out.push(rule('product','Debt level',de<=1?'pass':de<=2?'caution':'fail',`Debt/equity ${de.toFixed(2)}`,de<=1?'Manageable debt.':'Heavy borrowing makes bad years worse.'))}
      const op=L.opIncome??(L.netIncome!=null&&L.interest!=null?L.netIncome+L.interest:null);
      if(op!=null&&L.interest){const cov=op/Math.abs(L.interest);out.push(rule('product','Interest covered',cov>=5?'pass':cov>=2?'caution':'fail',`${cov.toFixed(1)}× earnings`,cov>=5?'Easily pays its interest.':'Interest eats a big part of earnings.'))}
    } else out.push(rule('product','Cash flow & debt tests','pass','Skipped for banks and insurers','Their cash flow and debt work differently (deposits are their raw material), so these tests don\'t apply.'));
    const rec=recentResults(fin,web,L.end),finCur=fin?.years?.length?fin.currency:web?.currency;out.push(...recentRules(fin,web,L.end,bank,rec));
    const curOk=!finCur||!h.currency||finCur===h.currency,ttm=rec?.ttm&&(!rec.currency||!finCur||rec.currency===finCur)?rec.ttm:null,eps=ttm&&isNum(ttm.eps)?+ttm.eps:L.eps,epsTo=eps!==L.eps||ttm&&isNum(ttm.eps)?`Uses the last 12 months to ${monYr(rec.end)}${L.eps>0&&h.price&&curOk?` (${(h.price/L.eps).toFixed(1)} on the annual report)`:''}. `:`Uses the annual report to ${monYr(L.end)}. `;
    if(eps!=null&&h.price&&curOk){
      if(eps<=0)out.push(rule('product','Price vs earnings (P/E)','fail','Losing money',epsTo+'No earnings to pay for: a bet on a turnaround.'));
      else{const pe=h.price/eps,hist=Y.filter(y=>y.eps>0).map(y=>{const mm=(h.monthly||[]).filter(x=>x.d<=y.end).pop();return mm?mm.c/y.eps:null}).filter(x=>x&&isFinite(x)),avg=hist.length?hist.reduce((a,b)=>a+b,0)/hist.length:null,r=avg?pe/avg:null;
        out.push(rule('product','Price vs earnings (P/E)',r==null?(pe<=25?'pass':'caution'):r<=1.1?'pass':r<=1.4?'caution':'fail',`P/E ${pe.toFixed(1)}${avg?` vs its ${hist.length}-yr avg ${avg.toFixed(1)}`:''}`,epsTo+(r==null?'No history to compare with.':r<=1.1?'Not expensive compared with its own history.':'Priced well above its usual level: expectations are high.')))}}
    else if(eps!=null)out.push(rule('product','Price vs earnings (P/E)','caution','Not compared','The filings and the share price are in different currencies.'));
    const dps=perf?.yieldPct&&h.price?perf.yieldPct/100*h.price:null,tPay=ttm&&isNum(ttm.dividends)&&+ttm.dividends&&+ttm.netIncome>0,payTo=tPay?`Last 12 months to ${monYr(rec.end)}. `:'',payout=tPay?Math.abs(ttm.dividends)/ttm.netIncome*100:L.dividends&&L.netIncome>0?Math.abs(L.dividends)/L.netIncome*100:dps&&eps>0&&curOk?dps/eps*100:null;
    if(payout!=null)out.push(rule('product','Dividend safety',payout<70?'pass':payout<=100?'caution':'fail',`Pays out ${payout.toFixed(0)}% of profits`,payTo+(payout<70?'Room to keep paying, even in a soft year.':'Little room: the dividend could be cut if profits dip.')));
    else out.push(rule('product','Dividend safety','pass','No dividend','Not a dividend payer, so nothing to cut.'));
    const sh=Y.filter(y=>y.shares>0);if(sh.length>=3){const yrs=(Date.parse(sh[sh.length-1].end)-Date.parse(sh[0].end))/(365.25*864e5),g=yrs>0?(Math.pow(sh[sh.length-1].shares/sh[0].shares,1/yrs)-1)*100:0;
      out.push(rule('product','Share count',g<=2?'pass':g<=5?'caution':'fail',`${g>=0?'+':''}${g.toFixed(1)}% a year`,g<=0?'Buying back shares: your slice grows.':g<=2?'Barely changing.':'Issuing lots of new shares shrinks your slice.'))}
  }
  const flags=[...(fin?.flags||[]),...((web?.redFlags||[]).filter(f=>f&&f.text))];if(web?.goingConcern)flags.push({level:'fail',text:'Auditor raised a going-concern doubt'});
  const fl=flags.some(f=>f.level==='fail')?'fail':flags.length?'caution':'pass';
  out.push(rule('product','Red flags in filings',fl,flags.length?flags.slice(0,3).map(f=>f.text+(f.date?` (${f.date})`:'')).join('; '):fin?'None in the last 3 years':'None found',fl==='pass'?flagsWhy(fin,web)+(web?.insiderNet6mo&&web.insiderNet6mo!=='unknown'?` Insiders, last 6 months: ${web.insiderNet6mo}.`:''):'Serious warning signs. Read the filings before going further.'));
  if(web?.insiderNet6mo==='selling')out.push(rule('product','Insider selling','caution','Insiders mostly selling (6 months)','Not always bad (taxes, diversification), but worth a look.'));
  if(h.price!=null&&h.price<1)out.push(rule('product','Penny stock','fail',`Price $${h.price}`,'Under $1: easy to manipulate and very risky. Never suggested.'));
  if(perf)out.push(perfRule(perf,bench,false));
  return out}

/* --- verdict --- */
function grade(rules){
  const prod=rules.filter(r=>r.group==='product'&&r.status!=='info'),fit=rules.filter(r=>r.group==='fit'),val={pass:P_,caution:C_,fail:F_};
  const hard=prod.some(r=>r.status==='fail'&&/Leveraged|Penny|Red flags|Crypto/.test(r.name));
  const score=prod.length?Math.round(prod.reduce((a,r)=>a+val[r.status],0)/prod.length*100):0;
  const product=hard?'Weak':score>=75?'Strong':score>=55?'Mixed':'Weak';
  const verdict=fit.some(r=>r.status==='fail')||product==='Weak'?'Doesn\'t fit now':fit.some(r=>r.status==='caution')||product==='Mixed'?'Fits with caution':'Fits';
  return {score,product,verdict}}

/* ---------- plain-language guide for every scorecard factor: what it is, why it matters, what good looks like ---------- */
const FACTOR_HELP={
 'High-interest debt first':['Whether you still owe money at a high rate (cards, CRA).','Paying off a 20% card is a guaranteed 20% "return". No investment reliably beats that, so debt comes first.','Good: no card or CRA balances.'],
 'Emergency fund':['Cash set aside for surprises like a job loss or a big repair.','Without it, a surprise could force you to sell investments when prices are down and lock in a loss.','Good: 3–6 months of costs saved.'],
 'Timeline':['When you\'ll need this money back.','Stocks can fall 30% and take years to recover. Money needed soon shouldn\'t be in something that swings a lot.','Good: stocks only for 5+ years; GICs or savings for money needed sooner.'],
 'Best account':['Which account to buy it in: TFSA, RRSP, FHSA or a regular account.','The same investment can cost you thousands more in tax if it sits in the wrong account.','Good: TFSA for tax-free growth, RRSP for the deduction, FHSA for the house.'],
 'Matches your risk profile':['Whether it suits how much ups and downs you said you can live with (investor quiz).','People who buy something too bumpy for them often panic-sell at the bottom, the most expensive mistake in investing.','Good: matches your quiz result.'],
 'One stock':['How much of all your investments would be in this one company.','Any single company can collapse. Keeping each one small means one bad pick can\'t sink your plan.','Good: 5% or less in any one stock.'],
 'All single stocks':['How much of everything you own is in individual companies (not funds).','Funds spread risk over hundreds of companies; single stocks don\'t. Too many makes your results a gamble.','Good: 10% or less in total.'],
 'Employer shares':['How much you own of the company you work for.','If your employer struggles, your job and your savings get hit at the same time.','Good: 10% or less of your investments.'],
 'Bank exposure':['Whether this adds another bank to what you already own.','If you work at a bank and own its shares, another bank moves in the same direction, so it doesn\'t add real variety.','Good: something from a different industry.'],
 'Product type':['What kind of investment this is.','Different products need different checks. Some (crypto, leveraged funds) have nothing solid to judge.','Good: a stock, ETF, fund, GIC or bond the app can check.'],
 'Crypto':['A digital currency, not a company or a loan.','It has no profits, cash flow or interest to measure, and it can drop 70% or more.','Good: only money you can fully afford to lose, if any.'],
 '5-year price history (reality check)':['How it actually did over the last 5 years, including its worst drop.','Seeing the real ride, not just the average, shows whether you could stomach holding it.','Good: steady growth close to or above the market, with drops you could live with.'],
 'Company results':['Whether sales and profits have grown over the last few years.','A company that grows its profits usually grows its share price over time.','Good: profits up in most years.'],
 'Cash backs up profits':['Whether the profits show up as real cash in the bank.','Profits on paper can be dressed up; cash is much harder to fake.','Good: cash from operations about the same as, or more than, profit.'],
 'Free cash flow':['Cash left after the company pays to run and grow the business.','This is the money that pays dividends, pays down debt and survives hard times.','Good: positive most years.'],
 'Cash flow & debt tests':['Combined checks on cash and borrowing.','Companies rarely fail from low profits; they fail when they can\'t pay what they owe.','Good: passes both.'],
 'Debt level':['How much the company owes compared with what it owns.','Heavy debt is fine in good times and deadly in bad ones, especially when interest rates rise.','Good: debt less than about 1–1.5× shareholders\' equity (banks and utilities are different).'],
 'Interest covered':['How many times profits cover the interest bill.','If profits barely cover interest, one bad year can push the company into trouble.','Good: 4× or more.'],
 'Dividend safety':['Whether the dividend is paid out of real earnings and cash.','A dividend paid from borrowed money tends to get cut, and the share price usually falls with it.','Good: pays out less than about 70% of earnings.'],
 'Price vs earnings (P/E)':['How many dollars you pay for each $1 the company earns in a year.','A high number means you\'re paying for growth that hasn\'t happened yet. If it doesn\'t come, the price can fall a lot.','Good: under about 25 for most companies.'],
 'Profitability (return on equity)':['How much profit the company makes on the owners\' money.','High returns mean a strong business that can grow without borrowing much.','Good: 12–15% a year or more.'],
 'Share count':['Whether the company keeps creating new shares.','New shares shrink your slice of the company, like more people sharing the same pizza.','Good: flat or shrinking.'],
 'Insider selling':['Whether the company\'s own executives have been buying or selling its shares.','Insiders know the business best. Heavy selling can be a warning sign (though they sell for personal reasons too).','Good: buying, or little selling.'],
 'Red flags in filings':['Serious problems in official reports: doubts it can keep operating, restated numbers, regulator action.','These often come before big losses.','Good: none found.'],
 'Since the last annual report':['How the newest quarters compare with the same months a year earlier.','A yearly report can be almost a year old. This shows whether things have changed since.','Good: revenue and profit steady or growing, and debt not climbing fast.'],
 'Announcements since then':['Major news since the annual report, such as a dividend cut, a lowered forecast or a takeover.','Big news can change the story before the next yearly numbers show it.','Good: nothing negative.'],
 'Penny stock':['A very cheap share in a very small company.','They\'re easy to manipulate, hard to sell and often lose most of their value.','Good: avoid.'],
 'Fee (MER)':['What the fund charges you every year, taken quietly from your money.','1% vs 0.2% sounds small, but over 20 years it can eat about 15% of your savings.','Good: under 0.30% for an index ETF; watch anything over 1%.'],
 'Cheaper ETF available':['Whether a low-fee ETF does the same job.','Paying more for the same thing is a sure loss every single year.','Good: you\'re already in the cheaper option.'],
 'Fund size':['How much money is invested in the fund.','Tiny funds can be shut down, forcing a sale at a bad time, and are harder to trade.','Good: $100 million or more.'],
 'Fund facts':['Basic facts from the fund company (holdings, index, age).','Missing or odd facts mean you can\'t be sure what you\'re buying.','Good: clear, published facts.'],
 'Diversification':['How many companies the fund holds and how much is in its top 10.','Spreading across many companies means one failure barely matters.','Good: hundreds of holdings, top 10 under about 30%.'],
 'Tracks its index':['Whether the fund keeps up with the index it copies.','An index fund that falls behind its index is costing you more than it should.','Good: within about its fee of the index.'],
 'Leveraged or inverse':['Funds that use borrowing to double or flip daily moves.','They\'re built for one-day trading and lose value over time, even when the market goes your way.','Good: avoid for long-term money.'],
 'Overlap with what you own':['Whether you already own the same thing through another fund.','Buying the same companies twice adds risk, not variety.','Good: adds something you don\'t already have.'],
 'Rate vs inflation':['The interest rate minus the rise in prices (about 2.5% a year).','If the rate is below inflation, your money buys less each year even though the balance grows.','Good: at least 1% above inflation.'],
 'Deposit insurance':['Whether the government-backed insurer protects this deposit if the bank fails.','CDIC covers up to $100,000 per category (TFSA, RRSP, FHSA and regular accounts are separate) at each member bank; Ontario credit unions are covered by FSRA.','Good: your amount is within the coverage.'],
 'Money locked in':['Whether you can take the money out before the term ends.','Non-redeemable GICs pay more but you can\'t touch the money, so they shouldn\'t hold your emergency cushion.','Good: cashable if you might need it; locked only if you won\'t.'],
 'Term matches your timeline':['Whether it matures around when you\'ll need the money.','Locking money past the date you need it means penalties or no access.','Good: matures on or before you need it.'],
 'Credit rating':['A grade from rating agencies on how likely the issuer is to pay you back.','Lower grades pay more because there\'s a real chance of not getting paid.','Good: A or better; below BBB is "high yield" (junk).'],
 'Interest-rate sensitivity':['How much the bond\'s price changes when interest rates move.','Long bonds can lose 10% or more if rates rise; that only matters if you sell before maturity.','Good: maturity that matches when you need the money.'],
 'Yield vs a GIC':['What the bond pays per year if held to maturity, compared with an insured GIC.','If an insured GIC pays about the same, the extra risk isn\'t worth it.','Good: clearly more than a GIC of the same length.'],
 'Advisor commission (trailer)':['Part of the fee paid every year to the advisor who sold the fund.','You pay it whether or not you get advice, and it often doubles the cost.','Good: 0% (F-series or an ETF) unless you value the advice.'],
 'Sales charge to leave (DSC)':['A penalty for selling within a set number of years.','It traps your money in a fund even if it\'s doing badly. New DSC sales are banned in Canada since 2022.','Good: none.'],
 'Risk rating':['The fund company\'s own risk label (low to high).','A quick check that it matches what the money is for.','Good: matches your timeline and quiz.']};
function factorHelp(name){const k=Object.keys(FACTOR_HELP).find(k=>name===k||name.startsWith(k));return k?FACTOR_HELP[k]:null}
function helpBox(name){const h=factorHelp(name);return h?`<div class="fhelp small"><div><b>What it is:</b> ${esc(h[0])}</div><div><b>Why it matters:</b> ${esc(h[1])}</div><div class="muted">${esc(h[2])}</div></div>`:''}

/* ---------- non-listed products: GICs and savings, bonds, mutual fund codes ---------- */
const INFL=2.5;
function gicRules(o,ctx){const out=[],rate=+o.rate||0,real=rate-INFL,amt=+ctx.amount||0,term=+o.term||12;
  out.push(rule('product','Rate vs inflation',real>=1?'pass':real>=0?'caution':'fail',`${rate.toFixed(2)}% vs ~${INFL}% inflation`,real>=1?`About ${real.toFixed(1)}% a year more than prices rise.`:real>=0?'Just keeps up with rising prices; compare a few banks for a better rate.':'Your money would buy less every year. Look for a higher rate.'));
  const ins=o.insurer||'cdic',lim=ins==='cdic'?100000:ins==='fsra'?250000:0;
  out.push(rule('product','Deposit insurance',!lim?'caution':amt<=lim?'pass':'caution',ins==='cdic'?'CDIC member (up to $100,000 per category)':ins==='fsra'?'Ontario credit union (FSRA)':'Not sure',!lim?'Check that the bank is a CDIC member (cdic.ca) or an Ontario credit union before depositing.':amt<=lim?'Your amount is fully protected if the institution fails.':`${$m(amt)} is more than the ${$m(lim)} covered here. Split it across banks or account types.`));
  const locked=o.kind==='locked',ef=S.goals.find(g=>g.id==='emergency'),efShort=ef&&(+ef.current||0)<(+ef.target||0);
  out.push(rule('product','Money locked in',o.kind==='hisa'?'pass':locked&&efShort?'caution':'pass',o.kind==='hisa'?'Savings account: take it out anytime':locked?`Locked for ${term} months`:'Cashable',locked&&efShort?'Your emergency fund isn\'t full yet. Keep emergency money in a savings account or a cashable GIC.':'Fine for what this money is for.'));
  if(o.kind!=='hisa'){const goalM=ctx.goal==='house'?36:ctx.goal==='mid'?48:120;out.push(rule('product','Term matches your timeline',term<=goalM?'pass':'caution',`${term} months`,term<=goalM?'It matures before you\'re likely to need the money.':'It may still be locked when you need the money. Pick a shorter term, or build a ladder (several GICs ending in different years).'))}
  return out}
function bondRules(o,ctx){const out=[],y=+o.yield||0,yrs=o.maturity?Math.max(0,(Date.parse(o.maturity)-Date.now())/3.156e10):+o.years||5,rt=String(o.rating||'').toUpperCase(),gov=o.issuerType==='gov';
  const grade=gov&&!rt?'AAA':rt,gi=['AAA','AA','A','BBB','BB','B','CCC'].findIndex(g=>grade.startsWith(g));
  out.push(rule('product','Credit rating',gi<0?'caution':gi<=2?'pass':gi===3?'caution':'fail',gi<0?'Unknown':grade+(gov?' (government)':''),gi<0?'Find the rating before buying (DBRS Morningstar, S&P or Moody\'s).':gi<=2?'Very likely to pay you back.':gi===3?'Investment grade, but the lowest step. Keep it to a small part of your money.':'High yield ("junk"): a real chance of not being paid back.'));
  const sens=Math.round(yrs*.85);out.push(rule('product','Interest-rate sensitivity',yrs<=5?'pass':yrs<=10?'caution':'fail',`About ${yrs.toFixed(1)} years to maturity`,`If rates rise 1%, its price could drop about ${sens}%. That only matters if you sell before ${o.maturity||'maturity'}.`));
  const gic=3.5;out.push(rule('product','Yield vs a GIC',y>=gic+1?'pass':y>=gic?'caution':'fail',`${y.toFixed(2)}% vs ~${gic}% for an insured GIC`,y>=gic+1?'Pays clearly more than an insured GIC.':y>=gic?'Only a little more than a GIC that\'s insured. Is the extra risk worth it?':'An insured GIC pays about the same or more, with less risk.'));
  const goalY=ctx.goal==='house'?3:ctx.goal==='mid'?5:30;out.push(rule('product','Term matches your timeline',yrs<=goalY?'pass':'caution',`Matures in ~${yrs.toFixed(1)} years`,yrs<=goalY?'Matures before you need the money.':'You may need to sell before it matures, possibly at a loss.'));
  return out}
function codeRules(f,ctx){const out=[],mer=+f?.mer,tr=+f?.trailerPct;
  if(!f){out.push(rule('product','Fund facts','caution','Not found','Warren couldn\'t find this fund code. Check the code on the fund company\'s site.'));return out}
  out.push(rule('product','Fee (MER)',isNaN(mer)?'caution':mer<=.5?'pass':mer<=1.5?'caution':'fail',isNaN(mer)?'Unknown':mer.toFixed(2)+'%',isNaN(mer)?'Find the MER in the Fund Facts document.':mer<=.5?'Low cost.':`On $10,000 that's about ${$m(mer*100)} a year. A similar index ETF costs about $20–25.`));
  if(!isNaN(tr))out.push(rule('product','Advisor commission (trailer)',tr<=0?'pass':tr<1?'caution':'fail',tr.toFixed(2)+'% a year',tr<=0?'No commission built in.':'Part of the fee goes to the seller every year. An F-series or ETF version avoids it.'));
  out.push(rule('product','Sales charge to leave (DSC)',f.dsc?'fail':'pass',f.dsc?'Yes':'No',f.dsc?'You\'d pay a penalty to sell in the first years. Avoid.':'No penalty for selling.'));
  if(f.riskRating)out.push(rule('product','Risk rating','pass',f.riskRating,'Compare it with the timeline and your quiz above.'));
  if(!isNaN(mer)&&mer>1)out.push(rule('product','Cheaper ETF available','caution',`MER ${mer.toFixed(2)}%`,`A broad index ETF does a similar job for about 0.2%. On $10,000 that's about ${$m((mer-.2)*100)} a year saved.`));
  return out}
async function runOtherCheck(type,opts){const msg=$('#chkMsg'),g=id=>$('#'+id)?.value?.trim()||'';let rules=[],name='',ticker='',kind=type,sources=[],extra={};
  const ctx={goal:opts.goal||'long',amount:+opts.amount||0,kind:'cash',ticker:'',name:'',currency:'CAD',assetClass:type==='bond'?'Bonds':'Cash / GIC / HISA'};
  if(type==='gic'){const o={rate:g('ckRate'),term:g('ckTerm'),kind:g('ckKind'),insurer:g('ckIns')};name=(g('ckIssuer')||'GIC')+` · ${o.kind==='hisa'?'savings':o.term+' mo'}`;ticker=o.kind==='hisa'?'HISA':'GIC';rules=gicRules(o,ctx);extra={rate:+o.rate}}
  else if(type==='bond'){const o={yield:g('ckYield'),maturity:g('ckMat'),rating:g('ckRating'),issuerType:g('ckIssType')};name=(g('ckIssuer')||'Bond')+(o.maturity?' · '+o.maturity:'');ticker='BOND';rules=bondRules(o,ctx)}
  else{const code=g('chkTicker').toUpperCase().replace(/\s+/g,'');if(!code){msg.textContent='Type the fund code first (e.g. TDB902).';return}ticker=code;
    if(!sample){msg.textContent='Looking up fund codes needs Warren.';return}msg.textContent='Looking up the fund on its company\'s site…';
    let f=null;try{const r=await sample(`Look up the Canadian mutual fund with FundSERV code ${code} on the fund company's website or Fund Facts. Return ONLY JSON:
{"name":"","company":"","series":"","mer":0,"trailerPct":0,"dsc":false,"riskRating":"low|low to medium|medium|medium to high|high","assetClass":"","fiveYearReturnPct":null}
mer and trailerPct in % (1.25 means 1.25%). null when unknown.`,{web:true,maxSearches:3,maxTokens:900,system:'You are a careful fund data researcher. Report only facts you found; use null when unsure.'});f=parseAIJSON(r.text);(r.sources||[]).slice(0,5).forEach(s=>sources.push(s))}catch(e){f=null}
    name=f?.name?`${f.name}${f.series?' ('+f.series+')':''}`:code;rules=codeRules(f,ctx);kind='fund';ctx.kind='fund'}
  const fitAll=fitRules({...ctx,ticker:'',name}).filter(r=>['High-interest debt first','Emergency fund','Timeline','Matches your risk profile'].includes(r.name)||(type==='code'&&r.name==='Best account'));
  rules=[...fitAll,...rules];const gr=grade(rules);
  CHK={ticker,symbol:ticker,name,exchange:{gic:'Deposit',bond:'Bond',code:'Mutual fund (FundSERV)'}[type],kind:type==='code'?'fund':type,currency:'CAD',price:null,asOf:todayStr(),goal:ctx.goal,amount:ctx.amount,person:opts.who||who(),perf:null,bench:null,yearly:{},benchYearly:{},spark:[],benchSpark:[],rules,...gr,sources:sources.filter(s=>/^https:\/\//.test(s.url||'')),at:Date.now(),by:who(),rulesVersion:RULES_VERSION,warrenNote:'',...extra};
  drawCheck(CHK);msg.textContent='';saveCheck()}
function chkTypeUI(){const t=$('#chkType')?.value||'listed';$('#ckExtra').innerHTML=t==='gic'?`<div class="form"><label>Bank or credit union<input id="ckIssuer" placeholder="e.g. EQ Bank"></label><label>Type<select id="ckKind"><option value="locked">GIC (locked in)</option><option value="cashable">Cashable GIC</option><option value="hisa">High-interest savings</option></select></label><label>Rate %<input id="ckRate" type="number" step="any" inputmode="decimal" placeholder="e.g. 3.75"></label><label>Term (months)<input id="ckTerm" type="number" inputmode="numeric" value="12"></label><label>Insured by<select id="ckIns"><option value="cdic">CDIC (banks)</option><option value="fsra">FSRA (Ontario credit union)</option><option value="unknown">Not sure</option></select></label></div>`
  :t==='bond'?`<div class="form"><label>Issuer<input id="ckIssuer" placeholder="e.g. Government of Canada"></label><label>Issued by<select id="ckIssType"><option value="gov">Government</option><option value="corp">Company</option></select></label><label>Yield to maturity %<input id="ckYield" type="number" step="any" inputmode="decimal"></label><label>Matures<input id="ckMat" type="date"></label><label>Credit rating<input id="ckRating" placeholder="e.g. AA, BBB (optional)"></label></div>`:'';
  const tk=$('#chkTicker');if(tk){tk.closest('label').hidden=t==='gic'||t==='bond';tk.placeholder=t==='code'?'e.g. TDB902, RBF556':'Company name or ticker, e.g. Enbridge, XEQT';tk.closest('label').firstChild.textContent=t==='code'?'Fund code':'Name or ticker'}
  const mk=$('#chkMkt');if(mk)mk.closest('label').hidden=t!=='listed'}
document.addEventListener('change',e=>{if(e.target.id==='chkType')chkTypeUI()});

/* ---------- search by company name ---------- */
/* everyday names whose ticker isn't the name (CIBC trades as CM). Toronto listing, Canadian dollars. */
const STOCK_NAMES=[['CM.TO','Canadian Imperial Bank of Commerce','cibc|canadian imperial|canadian imperial bank'],['BNS.TO','Bank of Nova Scotia','scotiabank|scotia bank|scotia'],['RY.TO','Royal Bank of Canada','rbc|royal bank'],
 ['TD.TO','Toronto-Dominion Bank','td bank|toronto dominion'],['BMO.TO','Bank of Montreal','bmo|bmo bank'],['NA.TO','National Bank of Canada','national bank'],['MFC.TO','Manulife Financial','manulife'],['SLF.TO','Sun Life Financial','sun life|sunlife'],
 ['GWO.TO','Great-West Lifeco','canada life|great west life|great west'],['IFC.TO','Intact Financial','intact|intact insurance'],['CNR.TO','Canadian National Railway','cn rail|cn railway|canadian national'],['CP.TO','Canadian Pacific Kansas City','cp rail|cpkc|canadian pacific'],
 ['BCE.TO','BCE Inc. (Bell Canada)','bell|bell canada'],['T.TO','TELUS Corporation','telus'],['RCI-B.TO','Rogers Communications','rogers'],['ATD.TO','Alimentation Couche-Tard','couche tard|circle k'],['L.TO','Loblaw Companies','loblaws|loblaw'],
 ['QSR.TO','Restaurant Brands International','tim hortons|burger king'],['CTC-A.TO','Canadian Tire','canadian tire'],['AC.TO','Air Canada','air canada'],['SHOP.TO','Shopify','shopify'],['ENB.TO','Enbridge','enbridge'],['SU.TO','Suncor Energy','suncor|petro canada'],['CNQ.TO','Canadian Natural Resources','cnrl|canadian natural']];
const nameKey=t=>String(t||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const tickBase=t=>String(t||'').toUpperCase().trim().replace(/\.(TO|V|NE|CN)$/,'').replace(/-(CAD|USD)$/,'').replace(/[.\-\s]/g,'');
function stockAlias(q,part){const k=nameKey(q);if(!k)return null;const h=STOCK_NAMES.find(x=>x[2].split('|').includes(k))||(part&&k.length>=4?STOCK_NAMES.find(x=>x[2].split('|').some(a=>a.startsWith(k))):null);return h?{symbol:h[0],name:h[1],exchange:'Toronto',type:'Stock'}:null}
/* order results: the everyday-name match, an exact ticker, then the company's own stock ahead of funds that only mention the name */
function rankQuotes(q,list){const a=stockAlias(q,true),b=tickBase(q),w=nameKey(q).split(' ').filter(Boolean),L=(list||[]).filter(x=>!a||x.symbol!==a.symbol);
  const sc=x=>tickBase(x.symbol)===b?0:x.type==='Stock'&&w.every(y=>nameKey(x.name).split(' ').some(n=>n.startsWith(y)))?1:2;
  const S2=L.map((x,i)=>[sc(x),i,x]).sort((m,n)=>m[0]-n[0]||m[1]-n[1]).map(x=>x[2]);return a?[a,...S2]:S2}
const mktOf=sym=>/\.(TO|V|NE|CN)$/.test(sym)?'TSX':'US';
/* "Did you mean…" under the checker: never picks for you */
function didYouMean(list,typed,lead){const m=$('#chkMsg');if(!m||!list?.length)return false;
  m.innerHTML=`${lead?esc(lead)+' ':''}Did you mean: ${list.slice(0,3).map(q=>`<button type="button" class="lbtn" data-dym="${esc(q.symbol)}">${esc(q.name||q.symbol)} (${esc(q.symbol)})</button>`).join(' ')}${typed?` <button type="button" class="lbtn" data-dymno="${esc(typed)}">No, check ${esc(typed)}</button>`:''}`;return true}
document.addEventListener('click',e=>{const y=e.target.closest?.('[data-dym]'),n=e.target.closest?.('[data-dymno]');if(!y&&!n)return;const t=y?y.dataset.dym:n.dataset.dymno;$('#chkTicker').value=t;if(y)$('#chkMkt').value=mktOf(t);
  runCheck({ticker:t,market:$('#chkMkt').value,goal:$('#chkGoal').value,amount:$('#chkAmt').value,who:$('#chkWho').value,sure:true})});
let sugT=null,sugSeq=0;
const SUGIN={chkTicker:['chkSug','chkMkt'],hfTicker:['hfSug','hfMkt']};
function showTickerSug(list,inId='chkTicker'){const [bid]=SUGIN[inId];let box=$('#'+bid);if(!box){box=document.createElement('div');box.id=bid;box.className='sugbox';box.dataset.for=inId;$('#'+inId).closest('label').appendChild(box)}
  if(!list?.length){box.hidden=true;box.innerHTML='';return}box.hidden=false;
  const code=sym=>/^0P[0-9A-Z]+/.test(sym)?'Fund code '+sym.replace(/\.[A-Z]+$/,''):sym;
  box.innerHTML=list.slice(0,8).map(q=>`<button type="button" data-pick="${esc(q.symbol)}" data-pmk="${/\.(TO|V|NE|CN)$/.test(q.symbol)?'TSX':'US'}" data-pty="${esc(q.type||'')}" data-pnm="${esc(q.name||'')}"><span class="sg-n">${esc(q.name||q.symbol)}</span><span class="sg-m"><b>${esc(code(q.symbol))}</b>${[q.exchange,q.type].filter(Boolean).map(x=>' · '+esc(x)).join('')}</span></button>`).join('')}
document.addEventListener('input',e=>{const id=e.target.id;if(!SUGIN[id]||(id==='chkTicker'&&($('#chkType')?.value||'listed')!=='listed'))return;const q=e.target.value.trim();clearTimeout(sugT);if(q.length<2||!window.OMP?.search){showTickerSug([],id);return}
  const my=++sugSeq;sugT=setTimeout(async()=>{try{const r=await OMP.search(q);if(my===sugSeq)showTickerSug(rankQuotes(q,r?.quotes),id)}catch(err){if(my===sugSeq)showTickerSug(rankQuotes(q,[]),id)}},300)});
document.addEventListener('click',e=>{const p=e.target.closest('[data-pick]');if(p){e.preventDefault();const inId=p.closest('.sugbox')?.dataset.for||'chkTicker',[,mk]=SUGIN[inId];
    if(inId==='hfTicker'){$('#hfTicker').value=p.dataset.pick.replace(/\.(TO|V|NE|CN)$/,'');$('#hfMkt').value=p.dataset.pmk;HEDIT.name=p.dataset.pnm||'';const g=guessCls(p.dataset.pick,p.dataset.pnm,p.dataset.pty,p.dataset.pmk);if(g&&g!==$('#hfCls').value){$('#hfCls').value=g;HEDIT.typeNote=`Type set to ${g} from the fund's name. Change it if that's wrong.`}else HEDIT.typeNote='';holdNote()}else{$('#'+inId).value=p.dataset.pick;$('#'+mk).value=p.dataset.pmk}showTickerSug([],inId);return}
  for(const [inId,[bid]] of Object.entries(SUGIN))if(!e.target.closest('#'+bid)&&e.target.id!==inId){const b=$('#'+bid);if(b)b.hidden=true}});

/* --- run a check --- */
let chkBusy=false,CHK=null;
async function runCheck(opts){
  if(chkBusy)return;const msg=$('#chkMsg'),ptype=$('#chkType')?.value||'listed';
  if(ptype!=='listed'){chkBusy=true;$('#chkGo').disabled=true;try{await runOtherCheck(ptype,opts)}catch(e){msg.textContent=e?.message||'Could not check that'}finally{chkBusy=false;$('#chkGo').disabled=false}return}
  const raw=String(opts.ticker||'').trim();let ticker=raw.toUpperCase().replace(/\s+/g,'');if(!ticker){msg.textContent='Type a company name or ticker first.';return}
  /* a company name (has spaces or lowercase, or isn't ticker-like): look it up and use the best match */
  /* a short name like CIBC or RBC that isn't that company's ticker: ask first (RBC is a different company in New York) */
  if(!opts.sure&&!/\s/.test(raw)&&opts.market!=='US'){const al=stockAlias(raw);if(al&&tickBase(al.symbol)!==tickBase(raw)){showTickerSug([],'chkTicker');didYouMean([al],ticker);return}}
  if(!opts.sure&&(/\s/.test(raw)||/[a-z]/.test(raw)&&raw.length>5||ticker.length>7)&&window.OMP?.search){try{const r=await OMP.search(raw),q=rankQuotes(raw,r?.quotes)[0];if(q){ticker=q.symbol.toUpperCase();opts.market=/\.(TO|V|NE|CN)$/.test(ticker)?'TSX':'US';$('#chkTicker').value=ticker;msg.textContent='Checking '+ticker+' ('+(q.name||'')+')…'}}catch(e){}}
  if(!window.OMP?.history){msg.textContent='Checking needs the online version of the app.';return}
  chkBusy=true;$('#chkGo').disabled=true;const st=Date.now(),tick=setInterval(()=>{msg.textContent=msg.dataset.step+' '+Math.round((Date.now()-st)/1000)+'s'},1000);const step=t=>{msg.dataset.step=t;msg.textContent=t};
  try{
    step('Getting 5 years of prices…');
    const h=await OMP.history(ticker,opts.market||'');
    const type=String(h.type||'').toUpperCase(),kind=type==='EQUITY'?'stock':type==='ETF'?'etf':type==='MUTUALFUND'?'fund':type==='CRYPTOCURRENCY'?'crypto':'other';
    const perf=perfStats(h),bench=benchAligned(h);
    let fin=null,web=null,sources=[{title:'Yahoo Finance price history',url:`https://finance.yahoo.com/quote/${encodeURIComponent(h.symbol)}`}];
    if(kind==='stock'){
      step('Reading company filings…');try{fin=await OMP.fundamentals(ticker);if(fin?.url)sources.push({title:fin.source,url:fin.url})}catch(e){fin=null}
      const needYears=!(fin?.years?.length>=3),lastFY=fin?.years?.length?fin.years[fin.years.length-1].end:'';
      if(sample){step(needYears?'Researching annual reports (no SEC filings)…':'Checking recent results and news…');
        try{const r=await sample(`For the stock ${ticker} (${h.name}, ${h.exchange}), research ${needYears?'its last 5 fiscal years of annual results from its annual reports/SEDAR+ or reliable financial data sites, and ':''}any going-concern doubts, restatements, regulatory actions or late filings in the last 3 years, and whether insiders were net buying or selling in the last 6 months. Also find ${fin?.recent?'':`its latest quarterly (interim) results published since the annual report${lastFY?' for the year ended '+lastFY:''}, compared with the same months a year earlier, and `}major announcements since ${lastFY||'its last annual report'}: dividend cuts or increases, lowered or raised forecasts, takeovers, major lawsuits, a new CEO. Return ONLY JSON:
{"isBank":false,"sector":""${needYears?',"currency":"CAD","years":[{"end":"YYYY-MM-DD","revenue":0,"netIncome":0,"opIncome":0,"ocf":0,"capex":0,"equity":0,"debt":0,"interest":0,"eps":0,"shares":0,"dividends":0}]':''},"goingConcern":false,"redFlags":[{"level":"fail|caution","text":"","date":"YYYY-MM-DD"}],"insiderNet6mo":"buying|selling|mixed|unknown"${fin?.recent?'':`,"recent":{"periodEnd":"YYYY-MM-DD","months":9,"currency":"${fin?.currency||'CAD'}","revenue":0,"revenuePrior":0,"netIncome":0,"netIncomePrior":0,"debt":0,"debtPrior":0,"epsLast12Months":0}`},"announcements":[{"date":"YYYY-MM-DD","text":"","impact":"negative|neutral|positive","url":""}]}
${fin?.recent?'':'recent = year-to-date results for the latest quarter published; the Prior fields are the same months one year earlier; recent is null if you found no quarterly results. '}announcements: at most 5, newest first, only real ones you found, each with the page it came from.
${needYears?'Amounts in full currency units (not millions); capex and dividends as positive numbers; null when unknown. ':'Amounts in full currency units (not millions). '}Only list real, sourced red flags; an empty list is fine.`,{web:true,maxSearches:6,maxTokens:2600,system:'You are a careful financial data researcher. Report only facts you found; use null when unsure.'});
          web=parseAIJSON(r.text);if(web)web._urls=(r.sources||[]).map(x=>x.url);(r.sources||[]).slice(0,6).forEach(s=>sources.push(s))}catch(e){web=null}}
    }else if((kind==='etf'||kind==='fund')&&sample){
      step('Looking up the fund\'s fees, size and holdings…');
      try{const r=await sample(`Look up the ${kind==='etf'?'ETF':'mutual fund'} ${ticker} (${h.name}, ${h.exchange}) on the issuer's website or a reliable fund data site. Return ONLY JSON:
{"issuer":"","mer":0.2,"aumMillions":0,"aumCurrency":"CAD","holdingsCount":0,"top10WeightPct":0,"indexName":"","index5yAnnualizedPct":null,"leveraged":false,"inverse":false,"sectorOrThemeFocus":"none","assetClass":"${ACLS.join('|')}","distributionYieldPct":0,"inceptionDate":"YYYY-MM-DD"}
mer is the management expense ratio in % (0.20 means 0.20%). index5yAnnualizedPct is the 5-year annualized total return of the index it tracks, if published. sectorOrThemeFocus is "none" for broad-market funds. null when unknown.`,{web:true,maxSearches:3,maxTokens:1200,system:'You are a careful fund data researcher. Report only facts you found; use null when unsure.'});
        web=parseAIJSON(r.text);(r.sources||[]).slice(0,6).forEach(s=>sources.push(s))}catch(e){web=null}}
    step('Scoring…');
    const ctx={ticker,name:h.name,kind,currency:h.currency,amount:+opts.amount||0,goal:opts.goal||'long',assetClass:web?.assetClass||(kind==='stock'?(h.currency==='USD'?'US stocks':'Canadian stocks'):'Other')};
    let rules=[];
    if(kind==='crypto')rules.push(rule('product','Crypto','fail','Cryptocurrency','No earnings, cash flow or fees to judge, and extreme swings. Never suggested.'));
    else if(kind==='stock')rules=stockRules(ctx,fin,web,perf,bench,h);
    else if(kind==='etf'||kind==='fund')rules=fundRules(ctx,web,perf,bench);
    else{rules.push(rule('product','Product type','caution',type||'Unknown','The scorecard covers stocks, ETFs and mutual funds.'));if(perf)rules.push(perfRule(perf,bench,true))}
    if(kind==='fund'&&web?.mer!=null&&+web.mer>1)rules.push(rule('product','Cheaper ETF available','caution',`MER ${(+web.mer).toFixed(2)}%`,`A broad index ETF does a similar job for about 0.2%. On $10,000 that's about ${$m((+web.mer-.2)*100)} a year saved.`));
    rules=[...fitRules(ctx),...rules];
    const g=grade(rules);
    CHK={ticker,symbol:h.symbol,name:h.name,exchange:h.exchange,kind,currency:h.currency,price:h.price,asOf:h.asOf,goal:ctx.goal,amount:ctx.amount,person:opts.who||who(),
      perf:perf?{cagr:perf.cagr,maxDD:perf.maxDD,vol:perf.vol,r1:perf.r1,yieldPct:perf.yieldPct,years:perf.years,start:perf.start}:null,bench:bench?{name:h.benchmark?.name,cagr:bench.cagr,maxDD:bench.maxDD}:null,
      yearly:calYearReturns(h),benchYearly:h.benchmark?calYearReturns({monthly:h.benchmark.monthly.filter(x=>x.d>=h.monthly[0].d)}):{},
      spark:(h.monthly||[]).map(x=>x.a),benchSpark:h.benchmark?h.benchmark.monthly.filter(x=>x.d>=h.monthly[0].d).map(x=>x.a):[],
      rules,...g,sources:sources.filter(s=>/^https:\/\//.test(s.url||'')).slice(0,10),at:Date.now(),by:who(),rulesVersion:RULES_VERSION,warrenNote:''};
    drawCheck(CHK);msg.textContent='';
    saveCheck()
  }catch(e){
    if(/No price history|No daily|not found/i.test(e?.message||'')&&window.OMP?.search){try{const r=await OMP.search(raw),L=rankQuotes(raw,r?.quotes).filter(q=>tickBase(q.symbol)!==tickBase(ticker));if(didYouMean(L,'',`No stock or fund trades as ${ticker}.`))return}catch(err){}}
    msg.textContent=(e?.message||'Could not check that ticker')+(/No price history/.test(e?.message||'')?'':'. Try again, or pick the market (TSX or US).')}
  finally{clearInterval(tick);chkBusy=false;$('#chkGo').disabled=false}}

/* --- drawing --- */
const VCOL={'Fits':'p-g','Fits with caution':'p-y','Doesn\'t fit now':'p-r'},SICON={pass:'✅',caution:'⚠️',fail:'❌',info:'➖'};
function sparkSVG(a,b){if(!a?.length)return'';const W=300,H=70,n=a.length,norm=s=>s.map(v=>v/s[0]*10000),A=norm(a),B=b?.length?norm(b):[],all=[...A,...B],mx=Math.max(...all),mn=Math.min(...all);
  const path=s=>s.map((v,i)=>`${i?'L':'M'}${(i/(s.length-1)*W).toFixed(1)},${(H-4-(v-mn)/(mx-mn||1)*(H-8)).toFixed(1)}`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:70px">${B.length?`<path d="${path(B)}" fill="none" stroke="currentColor" opacity=".35" stroke-width="1.5"/>`:''}<path d="${path(A)}" fill="none" stroke="#3157ff" stroke-width="2.5"/></svg>`}
/* plain reasons behind the verdict and the product grade */
function whyVerdict(c){const prod=c.rules.filter(r=>r.group==='product'),fit=c.rules.filter(r=>r.group==='fit'),L=[];
  const hard=prod.filter(r=>r.status==='fail'&&/Leveraged|Penny|Red flags|Crypto/.test(r.name));
  if(c.product==='Weak'&&hard.length)L.push(`Product is <b>Weak</b> even though it scored ${c.score}/100, because <b>${hard.map(r=>esc(r.name)).join(', ')}</b> failed. That one is a deal-breaker, so it overrides the score.`);
  else if(c.product==='Weak')L.push(`Product is <b>Weak</b>: it scored ${c.score}/100 (Strong is 75+, Mixed is 55–74).`);
  else if(c.product==='Mixed')L.push(`Product is <b>Mixed</b>: ${c.score}/100 (Strong needs 75+). Weak spots: ${prod.filter(r=>r.status!=='pass'&&r.status!=='info').map(r=>esc(r.name)).join(', ')||'none'}.`);
  else L.push(`Product is <b>Strong</b>: ${c.score}/100.`);
  const ff=fit.filter(r=>r.status==='fail'),fc=fit.filter(r=>r.status==='caution');
  if(ff.length)L.push(`<b>Doesn't fit now</b> because of: ${ff.map(r=>esc(r.name)).join(', ')}. These are about your situation, not the product, and can change.`);
  else if(fc.length)L.push(`Watch-outs for you: ${fc.map(r=>esc(r.name)).join(', ')}.`);
  return `<div class="fhelp small" style="margin-top:10px"><b>Why this result</b>${L.map(x=>`<div style="margin-top:4px">${x}</div>`).join('')}</div>`}
const monDay=d=>new Date(d+'T12:00').toLocaleDateString('en-CA',{month:'short',day:'numeric',...(d.slice(0,4)===todayStr().slice(0,4)?{}:{year:'numeric'})});
function drawCheck(c){const el=$('#chkOut');if(!c){el.innerHTML='';return}
  const fit=c.rules.filter(r=>r.group==='fit'),prod=c.rules.filter(r=>r.group==='product'),hiDebt=fit.find(r=>r.name==='High-interest debt first'&&r.status==='fail');
  const extra=r=>(r.table?.rows?.length?`<table class="chg rtab"><thead><tr>${r.table.head.map((x,i)=>`<th${i?' class="n"':''}>${esc(x)}</th>`).join('')}</tr></thead><tbody>${r.table.rows.map(x=>`<tr><td>${esc(x[0])}</td><td class="n">${esc(x[1])}</td><td class="n">${esc(x[2])}</td><td class="n ${x[4]>0?'pos':x[4]<0?'neg':''}">${esc(x[3])}</td></tr>`).join('')}</tbody></table>`:'')
    +(r.events?.length?r.events.map(e=>`<div class="small rev"><span class="muted">${esc(monDay(e.date))}</span><span>${e.neg?'⚠️ ':''}${esc(e.text)}${/^https:\/\//.test(e.url||'')?` <a href="${esc(e.url)}" target="_blank" rel="noopener">Source</a>`:''}</span></div>`).join(''):'');
  const rows=L=>L.map(r=>`<details class="rrow"${r.table||r.events?.length?' open':''}><summary><span>${SICON[r.status]} <b>${esc(r.name)}</b>${factorHelp(r.name)?' <span class="muted" aria-hidden="true">ⓘ</span>':''}</span><span class="small muted" style="text-align:right">${esc(r.detail)}</span></summary>${extra(r)}<p class="small" style="margin:6px 0 4px">${esc(r.why)}</p>${helpBox(r.name)}</details>`).join('');
  const yrs=Object.keys(c.yearly||{}).sort().slice(-5);
  el.innerHTML=`<div class="card" style="margin-top:12px">
   <div class="sc-head"><div style="min-width:0"><h3 style="margin:0">${esc(c.ticker)} <span class="muted small">${esc(c.name||'')}</span></h3><div class="small muted">${esc({stock:'Stock',etf:'ETF',fund:'Mutual fund',crypto:'Crypto',gic:'GIC / savings',bond:'Bond',other:'Other'}[c.kind]||c.kind)}${c.exchange?' · '+esc(c.exchange):''}${c.price!=null?' · '+esc((c.currency==='USD'?'US':'')+$c(c.price))+(c.asOf?' on '+esc(c.asOf):''):''}</div></div>
   <button type="button" class="ghost sc-close" id="chkClose" aria-label="Close this scorecard" title="Close">✕</button></div>
   <div class="sc-verdict"><span class="pill ${VCOL[c.verdict]||''}">${esc(c.verdict)}</span><span class="small muted">Product: <b>${esc(c.product)}</b> (${c.score}/100)</span></div>
   ${hiDebt?`<div class="banner" style="margin:10px 0;font-size:var(--fs,14.5px)">⚠️ You still have ${esc(hiDebt.detail)}. This scorecard is for research: paying that debt first is a guaranteed return that beats any investment here.</div>`:''}
   ${c.perf?`<div class="grid g2" style="margin-top:10px;align-items:center"><div>${sparkSVG(c.spark,c.benchSpark)}<div class="small muted">Growth of $10,000 since ${esc(c.perf.start)} <span style="color:#3157ff">●</span> ${esc(c.ticker)} <span style="opacity:.5">●</span> ${esc(c.bench?.name||'market')}</div></div>
     <div class="small sc-stats"><div class="kv"><span>5-yr return / yr</span><b>${esc(pctf(c.perf.cagr))}${c.bench?` <span class="muted">vs ${esc(pctf(c.bench.cagr))}</span>`:''}</b></div><div class="kv"><span>Last 12 months</span><b>${esc(pctf(c.perf.r1))}</b></div><div class="kv"><span>Worst drop</span><b>${esc(pctf(c.perf.maxDD,0))}</b></div><div class="kv"><span>Ups and downs (volatility)</span><b>${esc(pctf(c.perf.vol,0))}/yr</b></div>${c.perf.yieldPct?`<div class="kv"><span>Dividend / distribution yield</span><b>${esc(pctf(c.perf.yieldPct,2))}</b></div>`:''}</div></div>
     ${yrs.length?`<div class="scroll" style="margin-top:8px"><table class="chg"><thead><tr><th>Year</th>${yrs.map(y=>`<th class="n">${y}</th>`).join('')}</tr></thead><tbody><tr><td>${esc(c.ticker)}</td>${yrs.map(y=>`<td class="n">${esc(pctf(c.yearly[y],0))}</td>`).join('')}</tr>${Object.keys(c.benchYearly||{}).length?`<tr><td class="muted">${esc(c.bench?.name||'Market')}</td>${yrs.map(y=>`<td class="n muted">${esc(pctf(c.benchYearly[y],0))}</td>`).join('')}</tr>`:''}</tbody></table></div>`:''}`:''}
   ${whyVerdict(c)}
   <div class="sc-help"><span class="small muted">Tap any line (ⓘ) to see what it is and why it matters.</span><button type="button" class="ghost" id="chkExpand" style="min-height:32px;padding:2px 12px;font-size:var(--fm,13px)">Show all explanations</button></div>
   <h4 style="margin:10px 0 4px">Does it fit your plan?</h4>${rows(fit)}
   <h4 style="margin:14px 0 4px">Is it a good product?</h4>${rows(prod)}
   ${c.warrenNote?`<div class="ai" data-wkey="chk" style="margin-top:12px">${mdLite(c.warrenNote)}</div>${wbar('chk','data-chknotedel')}`:''}
   <div class="row" style="margin-top:12px"><button type="button" class="ghost" id="chkWarren">${c.warrenNote?'Ask Warren again':'Ask Warren to explain'}</button></div>
   <div style="margin-top:8px">${(c.sources||[]).map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener" class="pill" style="margin:4px 6px 0 0;text-decoration:none">${esc(String(s.title||s.url).slice(0,50))}</a>`).join('')}</div>
   <p class="small muted" style="margin:8px 0 0">Rules version ${esc(c.rulesVersion||'')}. Data from Yahoo Finance (delayed), SEC EDGAR and web research on ${esc(new Date(c.at).toLocaleDateString('en-CA'))}. Education, not financial advice. Past performance does not predict future returns.</p></div>`}
/* one saved check per investment: re-checking replaces the old one */
function chkKey(c){return 'c-'+String(c.kind||'x').toLowerCase()+'-'+String(c.ticker||c.name||'').toUpperCase().replace(/[^A-Z0-9.]+/g,'-').slice(0,40)}
function saveCheck(){if(!db||!S.canWrite||!CHK)return;const id=chkKey(CHK),old=(S.checks||[]).filter(x=>x.id!==id&&chkKey(x)===id);
  write('checks/'+id,(({id:_i,...d})=>d)(CHK)).then(async()=>{CHK.id=id;for(const o of old){try{await db.doc('checks/'+o.id).delete()}catch(e){}}renderChecks()}).catch(()=>{})}
function renderChecks(){const el=$('#chkList');if(!el)return;const LA=[...S.checks].sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,30),L=SHOWALL.has('checks')?LA:LA.slice(0,5);
  const cr=$('#chkClearRow');if(cr)cr.hidden=!S.checks.length;
  $('#sumChk').textContent=LA.length?`${LA.length} saved check${LA.length===1?'':'s'}`:'Scorecard for any stock, ETF or fund';
  el.innerHTML=L.length?L.map(c=>`<div class="drow" style="--k:${c.verdict==='Fits'?'#3fbf5f':c.verdict==='Fits with caution'?'#ffb703':'#ff5d73'}"><div class="drow-h"><div><b>${esc(c.ticker)}</b> <span class="pill ${VCOL[c.verdict]||''}">${esc(c.verdict)}</span><div class="small muted">${esc(c.name||'')} · ${esc(new Date(c.at||0).toLocaleDateString('en-CA',{month:'short',day:'numeric'}))}${c.by?' · '+esc(pname(c.by)):''}</div></div><div class="chips"><button type="button" data-chkopen="${esc(c.id)}" aria-expanded="${CHK?.id===c.id}">${CHK?.id===c.id?'Close':'Open'}</button>${X('checks/'+c.id,'check')}</div></div></div>`).join('')+showAllBtn('checks',5,LA.length,'checks'):'<p class="muted small">No checks yet.</p>'}
document.addEventListener('click',async e=>{
  const o=e.target.closest('[data-chkopen]');if(o){o.blur();if(CHK?.id===o.dataset.chkopen){CHK=null;drawCheck(null);renderChecks();return}
    const c=S.checks.find(x=>x.id===o.dataset.chkopen);if(c){CHK=c;drawCheck(c);renderChecks();$('#chkOut').scrollIntoView({behavior:'smooth',block:'start'})}return}
  if(e.target.closest('#chkClear')){if(!S.canWrite){toast('You have view-only access');return}const all=[...S.checks];if(!all.length)return;if(!confirm(`Delete all ${all.length} saved checks? You'll have a few seconds to undo.`))return;
    CHK=null;drawCheck(null);for(const c of all){try{await db.doc('checks/'+c.id).delete()}catch(err){}}
    offerUndo(`${all.length} checks deleted`,async()=>{for(const {id,...d} of all)await write('checks/'+id,d)});return}
  if(e.target.closest('#chkExpand')){const b=e.target.closest('#chkExpand'),open=b.dataset.open!=='1';$$('#chkOut details.rrow').forEach(d=>d.open=open);b.dataset.open=open?'1':'';b.textContent=open?'Hide explanations':'Show all explanations';return}
  if(e.target.closest('#chkClose')){CHK=null;drawCheck(null);renderChecks();$('#chkList')?.scrollIntoView({behavior:'smooth',block:'nearest'});return}
  const t=e.target.closest('[data-chkt]');if(t){const card=$('#chkCard');if(card)card.open=true;$('#chkTicker').value=t.dataset.chkt;$('#chkMkt').value=t.dataset.chkm||'';card?.scrollIntoView({behavior:'smooth',block:'start'});runCheck({ticker:t.dataset.chkt,market:t.dataset.chkm||'',goal:$('#chkGoal').value,amount:$('#chkAmt').value,who:$('#chkWho').value});return}
  if(e.target.id==='chkGo'){e.target.blur();runCheck({ticker:$('#chkTicker').value,market:$('#chkMkt').value,goal:$('#chkGoal').value,amount:$('#chkAmt').value,who:$('#chkWho').value});return}
  if(e.target.id==='chkWarren'&&CHK&&sample){const b=e.target;b.disabled=true;b.textContent='Warren is thinking…';
    try{const r=await sample(`Explain this investment scorecard ${CORP?'for a corporation investing its retained earnings (no TFSA/RRSP inside a corporation; interest is taxed at about 50% there)':'to an Ontario household'}: what the product is, the 2-3 most important results and why they matter, and what they could do instead if it doesn't fit. Don't add new numbers; use only the scorecard. Add that it's education, not advice.${KID_STYLE}\n\nSCORECARD:\n${JSON.stringify({ticker:CHK.ticker,name:CHK.name,kind:CHK.kind,verdict:CHK.verdict,product:CHK.product,score:CHK.score,goal:CHK.goal,perf:CHK.perf,bench:CHK.bench,rules:CHK.rules.map(r=>({group:r.group,name:r.name,status:r.status,detail:r.detail}))})}`,{maxTokens:900});
      CHK.warrenNote=r.text;drawCheck(CHK);if(CHK.id&&db&&S.canWrite)write('checks/'+CHK.id,{warrenNote:r.text},true).catch(()=>{})}
    catch(err){b.disabled=false;b.textContent='Ask Warren to explain';toast(err?.message||'Warren could not answer')}}
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='chkTicker'){e.preventDefault();$('#chkGo').click()}});

/* ---------- original documents ---------- */
S.files=S.files||[];
const fsize=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
async function keepOriginal(file,kind,extra){
  if(!window.OMP?.files||!db||!S.canWrite)return null;
  try{const hash=await fileHash(file),same=hash&&(S.files||[]).find(f=>f.hash===hash);
    if(same){toast(`${file.name} is already in Your documents (${same.name}), so it wasn't saved again`);return same.id}
    const path=await OMP.files.upload(file),id=uid();
    await write('files/'+id,{name:String(file.name||'document').slice(0,120),kind,size:file.size||0,type:file.type||'',path,hash,by:who(),at:Date.now(),...(extra||{})});return id}
  catch(e){toast('Read the file, but could not keep a copy: '+(e?.message||'upload failed'));return null}}
/* ---------- Clean up documents: exact copies, the same statement in two formats, files nothing was read from ---------- */
async function fileHash(file){try{const b=await file.arrayBuffer(),h=await crypto.subtle.digest('SHA-256',b);return [...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return ''}}
const baseName=n=>String(n||'').toLowerCase().replace(/\.[a-z0-9]{2,5}$/,'').replace(/[\s_\-()]+/g,'');
/* document titles: your own name for a file, used everywhere it appears; the original file name is kept underneath */
function docTitle(f){if(!f)return'';if(f.title)return f.title;if(f.kind==='Tax slips'||f.kind==='CRA papers'){const s=S.slips.find(x=>x.fileId===f.id);if(s)return `${s.type}${s.issuer?' · '+s.issuer:''}`;if(f.docType)return f.docType}return f.name}
const srcTitles=src=>String(src||'').split(', ').map(n=>{const f=(S.files||[]).find(x=>x.name===n);return f?docTitle(f):n}).join(', ');
const dlName=f=>f.title?String(f.title).replace(/[\\/:*?"<>|]+/g,' ').trim()+(String(f.name).match(/\.[a-z0-9]{2,5}$/i)?.[0]||''):f.name;
let renId=null;
function openRename(id){const f=S.files.find(x=>x.id===id);if(!f)return;renId=id;$('#renIn').value=docTitle(f);$('#renOrig').textContent='Original file: '+f.name;$('#renDlg').showModal();setTimeout(()=>{$('#renIn').focus();$('#renIn').select()},50)}
async function saveRename(){const f=S.files.find(x=>x.id===renId);if(!f)return;const t=$('#renIn').value.trim().slice(0,120);
  try{await write('files/'+f.id,{title:t&&t!==f.name?t:''},true);$('#renDlg').close();toast('Renamed');if(S.loaded){renderDocs();try{renderTaxDocs()}catch(e){}}}catch(e){toast('Could not rename')}}
document.addEventListener('click',e=>{const r=e.target.closest('[data-fren]');if(r){e.preventDefault();openRename(r.dataset.fren);return}
  if(e.target.closest('#renSave')){e.preventDefault();saveRename();return}if(e.target.closest('#renCancel')){$('#renDlg').close();return}});
document.addEventListener('keydown',e=>{if(e.target.id==='renIn'&&e.key==='Enter'){e.preventDefault();saveRename()}});
const srcMonths=name=>{const out=new Set();for(const [k,m] of Object.entries(S.months||{}))for(const t of m.items||[])if(t.src&&String(t.src).split(', ').includes(name))out.add(k);return out};
function docGroups(){const F=S.files||[],ok=S.settings?.docOk||{},groups=[],used=new Set();
  const add=(list,why,kind)=>{const ids=list.map(f=>f.id).sort(),key=ids.join('~');if(ok[key]||list.length<2&&kind!=='empty')return;if(kind!=='empty'&&list.every(f=>used.has(f.id)))return;list.forEach(f=>used.add(f.id));groups.push({key,why,kind,files:list})};
  // 1. exact copies
  const by={};for(const f of F){const k=f.hash||`${String(f.name).toLowerCase()}|${f.size}`;(by[k]=by[k]||[]).push(f)}
  Object.values(by).filter(l=>l.length>1).forEach(l=>add(l,'Exact copies: the same file uploaded more than once','exact'));
  // 2. the same statement in two formats (e.g. CSV and PDF)
  const st=F.filter(f=>f.kind==='Bank & card statements');const sb={};
  for(const f of st){const months=[...srcMonths(f.name)].sort().join(',');const k=(f.account||'').toLowerCase()+'|'+(months||baseName(f.name));(sb[k]=sb[k]||[]).push(f)}
  Object.values(sb).filter(l=>l.length>1&&new Set(l.map(f=>f.hash||f.name+f.size)).size>1).forEach(l=>add(l,`The same ${l[0].account||'account'} statement in ${new Set(l.map(f=>(String(f.name).split('.').pop()||'').toUpperCase())).size>1?'different formats':'more than one upload'}: keep one so charges aren't counted twice`,'format'));
  // 3. statements nothing was read from (only files uploaded since the app started tracking sources)
  /* a file counts as read if its charges are in the app, a statement log names it, or it was uploaded in the same batch as one that was read
     (before Dec 3, 2026 the app cut long lists of file names short, so files later in a batch weren't credited) */
  const readF=f=>srcMonths(f.name).size>0||(S.stmtlog||[]).some(l=>(l.files||[]).includes(f.name));
  const batchRead=f=>(f.at||0)<Date.parse('2026-12-03T17:00:00Z')&&st.some(g=>g.id!==f.id&&Math.abs((g.at||0)-(f.at||0))<=3*60e3&&(g.by||'')===(f.by||'')&&(g.account||'')===(f.account||'')&&readF(g));
  st.filter(f=>f.hash&&!used.has(f.id)&&!readF(f)&&!batchRead(f)&&Date.now()-(f.at||0)>5*60e3).forEach(f=>add([f],'Nothing new came from this statement: its charges were already in the app, or nothing could be read','empty'));
  return groups}
function docCleanHTML(){const G=docGroups();if(!G.length)return'';const fd=t=>new Date(t||0).toLocaleDateString('en-CA',{month:'short',day:'numeric'});
  const pref=g=>g.kind==='format'?([...g.files].sort((a,b)=>(/\.pdf$/i.test(b.name)-/\.pdf$/i.test(a.name))||(b.at||0)-(a.at||0))[0].id):[...g.files].sort((a,b)=>(a.at||0)-(b.at||0))[0].id;
  return `<div class="banner" style="margin:0 0 10px"><b>🧹 ${G.length} thing${G.length===1?'':'s'} to clean up.</b> Duplicate documents make it unclear which statement is right, and the same statement twice counts its charges twice.</div>
  ${G.map(g=>{const keep=pref(g);return `<div class="drow" style="--k:#ffb703" data-dgroup="${esc(g.key)}"><div style="min-width:0"><b class="small">${esc(g.why)}</b>
    ${g.files.map(f=>`<label class="small" style="display:flex;gap:8px;align-items:flex-start;margin-top:6px">${g.kind==='empty'?'':`<input type="radio" name="keep-${esc(g.key)}" value="${esc(f.id)}" ${f.id===keep?'checked':''} style="width:18px;min-height:0;margin-top:3px">`}<span><b style="word-break:break-all">${esc(f.name)}</b><br><span class="muted">${esc([f.account,f.person,f.year].filter(Boolean).join(' · '))} · added ${esc(fd(f.at))}${f.by?' by '+esc(pname(f.by)):''} · ${esc(fsize(+f.size||0))}${srcMonths(f.name).size?' · '+[...srcMonths(f.name)].sort().map(mLabel).join(', '):''}</span> <button type="button" class="ghost" data-fopen="${esc(f.id)}" style="min-height:26px;padding:0 8px;font-size:12px">Open</button></span></label>`).join('')}
    ${g.kind==='format'?`<label class="small" style="display:flex;gap:8px;margin-top:6px"><input type="checkbox" data-dcharges checked style="width:18px;min-height:0">Also remove the duplicate charges the deleted file added</label>`:''}
    <div class="chips" style="margin-top:8px"><button type="button" class="go" data-dclean="${esc(g.key)}">${g.kind==='empty'?'Delete it':'Keep the selected one, delete the rest'}</button><button type="button" class="ghost" data-dok="${esc(g.key)}">${g.kind==='empty'?'Keep it':'Not duplicates'}</button></div></div></div>`}).join('')}`}
async function deleteFiles(list){const restore=[];for(const f of list){const {id,...data}=f;try{await db.doc('files/'+id).delete();restore.push([id,data,f.path]);const t=setTimeout(async()=>{pendingDel.delete(id);try{await OMP.files.remove(f.path)}catch(e){}},9000);pendingDel.set(id,t)}catch(e){}}
  return async()=>{for(const [id,data] of restore){clearTimeout(pendingDel.get(id));pendingDel.delete(id);await write('files/'+id,data)}}}
async function removeChargesFrom(names){let n=0;const backup={};
  for(const d of findDuplicates()){const inDel=x=>x.src&&names.some(nm=>String(x.src).split(', ').includes(nm));const victim=inDel(d.b)&&!inDel(d.a)?d.b:inDel(d.a)&&!inDel(d.b)?d.a:null;if(!victim)continue;
    const m=S.months[victim.k];if(!m)continue;const {k:_k,...orig}=(m.items.find(x=>x.id===victim.id)||victim);(backup[victim.k]=backup[victim.k]||[]).push(orig);m.items=m.items.filter(x=>x.id!==victim.id);n++}
  for(const k of Object.keys(backup))await write('txns/'+k,{items:S.months[k].items});return {n,undo:async()=>{for(const [k,list] of Object.entries(backup)){const cur=monthTx(k),have=new Set(cur.map(x=>x.id));await write('txns/'+k,{items:[...cur,...list.filter(x=>!have.has(x.id))]})}}}}
document.addEventListener('click',async e=>{
  const c=e.target.closest('[data-dclean]');if(c){const g=docGroups().find(x=>x.key===c.dataset.dclean);if(!g)return;const box=c.closest('[data-dgroup]');
    const keep=box.querySelector('input[type=radio]:checked')?.value,del=g.kind==='empty'?g.files:g.files.filter(f=>f.id!==keep);if(!del.length)return;c.disabled=true;
    try{let ch={n:0,undo:async()=>{}};if(box.querySelector('[data-dcharges]')?.checked)ch=await removeChargesFrom(del.map(f=>f.name));const undoF=await deleteFiles(del);
      toast(`Deleted ${del.length} document${del.length===1?'':'s'}${ch.n?` and ${ch.n} duplicate charge${ch.n===1?'':'s'}`:''}`);offerUndo('Clean-up done',async()=>{await undoF();await ch.undo()})}catch(err){c.disabled=false;toast('Could not delete')}return}
  const o=e.target.closest('[data-dok]');if(o){try{await write('app/settings',{docOk:{...(S.settings?.docOk||{}),[o.dataset.dok]:true}},true);toast('Kept')}catch(err){}return}
});

let docKind='All';
/* statements must say which account or card they belong to, and have a title */
const linkObj=v=>{const [t,id]=String(v||'').split(':');return t==='a'?S.accounts.find(a=>a.id===id):t==='d'?S.debts.find(d=>d.id===id):null};
const ownerOf=o=>o&&isPerson(o.owner)?o.owner:'Joint';
function linkOptionsHTML(sel){const A=S.accounts.filter(a=>!/invest|tfsa|rrsp|fhsa|resp/i.test(a.type||'')),D=S.debts.filter(d=>d.kind!=='tax');const o=(v,n,w)=>`<option value="${v}" ${v===sel?'selected':''}>${esc(n)}${!CORP&&w?` · ${esc(pname(w))}`:''}</option>`;
  return `<option value="">Choose…</option>${A.length?`<optgroup label="Bank accounts">${A.map(a=>o('a:'+a.id,a.name,ownerOf(a))).join('')}</optgroup>`:''}${D.length?`<optgroup label="Cards & loans">${D.map(d=>o('d:'+d.id,d.name,ownerOf(d))).join('')}</optgroup>`:''}<option value="new">➕ Not listed: add it first</option>`}
const monName=d=>new Date(d+'T12:00').toLocaleDateString('en-CA',{month:'short',year:'numeric'});
function suggestLink(f){if(f.ref&&linkObj(f.ref))return f.ref;const n=f.account||f.name||'';try{const d=matchDebt(n);if(d)return 'd:'+d.id;const a=matchAcct(n);if(a)return 'a:'+a.id}catch(e){}return ''}
function suggestTitle(f,ref){const o=linkObj(ref),ms=[...srcMonths(f.name)].sort();const per=ms.length?(ms.length>1?monName(ms[0]+'-01').split(' ')[0]+'–'+monName(ms[ms.length-1]+'-01'):monName(ms[0]+'-01')):'';
  if(f.title)return f.title;const base=o?o.name:(f.account||'Statement');return per?`${base} · ${per}`:`${base} · ${String(f.name).replace(/\.[a-z0-9]+$/i,'').replace(/[:_]/g,' ').slice(0,40)}`}
const needsLink=f=>f.kind==='Bank & card statements'&&(!f.title||!linkObj(f.ref));
const docOwner=f=>{if(isPerson(f.person))return f.person;const o=linkObj(f.ref);return o?ownerOf(o):'Joint'};
function fillImpLink(){const s=$('#impLink');if(!s)return;const v=s.value;s.innerHTML=linkOptionsHTML(v)}
document.addEventListener('change',e=>{if(e.target.id!=='impLink')return;const v=e.target.value;if(v==='new'){e.target.value='';toast('Add the account under Accounts, or the card under Plan → Debts, then come back');return}
  const o=linkObj(v);$('#impAcct').value=o?o.name:'';if(o&&!CORP){const w=$('#impWho');if(w)w.value=ownerOf(o)}const t=$('#impTitle');if(o&&t&&(!t.value||t.dataset.auto==='1')){const d=new Date();d.setMonth(d.getMonth()-1);t.value=`${o.name} · ${d.toLocaleDateString('en-CA',{month:'short',year:'numeric'})}`;t.dataset.auto='1'}});
document.addEventListener('input',e=>{if(e.target.id==='impTitle')e.target.dataset.auto=''});
let lkQueue=[],lkId=null;
function openLink(id,queue){const f=S.files.find(x=>x.id===id);if(!f)return;lkId=id;if(queue)lkQueue=queue;const ref=suggestLink(f);
  $('#lkOrig').textContent='File: '+f.name+(f.by?' · added by '+pname(f.by):'');$('#lkRef').innerHTML=linkOptionsHTML(ref);$('#lkTitle').value=suggestTitle(f,ref);
  const left=lkQueue.filter(x=>x!==id).length;$('#lkLeft').textContent=left?`${left} more to do after this one.`:'';$('#linkDlg').showModal();setTimeout(()=>$('#lkTitle').focus(),50)}
async function saveLink(){const f=S.files.find(x=>x.id===lkId);if(!f)return;const t=$('#lkTitle').value.trim().slice(0,80),ref=$('#lkRef').value,o=linkObj(ref);
  if(!t){toast('Give it a title');$('#lkTitle').focus();return}if(!o){toast('Pick the account or card it belongs to');$('#lkRef').focus();return}
  try{await write('files/'+f.id,{title:t,ref,account:o.name,person:CORP?(f.person||''):ownerOf(o)},true);lkQueue=lkQueue.filter(x=>x!==f.id);const next=lkQueue.find(x=>{const g=S.files.find(y=>y.id===x);return g&&needsLink(g)});
    if(next)openLink(next);else{$('#linkDlg').close();toast('Saved')}}catch(e){toast('Could not save')}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-flink]');if(b){e.preventDefault();openLink(b.dataset.flink);return}
  if(e.target.closest('#docFixAll')){const q=(S.files||[]).filter(needsLink).sort((a,b)=>(b.at||0)-(a.at||0)).map(f=>f.id);if(q.length)openLink(q[0],q);return}
  if(e.target.closest('#lkSave')){e.preventDefault();saveLink();return}if(e.target.closest('#lkLater')){lkQueue=[];$('#linkDlg').close();return}
  if(e.target.closest('#lkRef')&&$('#lkRef').value==='new'){}});
document.addEventListener('change',e=>{if(e.target.id==='lkRef'&&e.target.value==='new'){e.target.value='';toast('Add it under Accounts or Plan → Debts first, then link this statement')}
  if(e.target.id==='lkRef'){const f=S.files.find(x=>x.id===lkId),t=$('#lkTitle');if(f&&t&&!f.title){const o=linkObj(e.target.value);if(o)t.value=suggestTitle({...f,account:o.name},e.target.value)}}});
function renderDocs(){const el=$('#docList');if(!el)return;fillImpLink();
  const kinds=['All',...new Set(S.files.map(f=>f.kind))];if(!kinds.includes(docKind))docKind='All';
  $('#docFilter').innerHTML=kinds.length>2?kinds.map(k=>`<button type="button" class="${k===docKind?'on':''}" data-dk="${esc(k)}">${esc(k)}${k==='All'?'':' · '+S.files.filter(f=>f.kind===k).length}</button>`).join(''):'';
  const q=($('#docSearch')?.value||'').toLowerCase().trim();
  const L=[...S.files].filter(f=>docKind==='All'||f.kind===docKind).filter(f=>!q||[f.title,docTitle(f),f.name,f.kind,f.account,f.person,f.year,f.by,f.institution].join(' ').toLowerCase().includes(q)).sort((a,b)=>(b.at||0)-(a.at||0));
  const cg=docGroups();$('#sumDocs').textContent=S.files.length?`${S.files.length} file${S.files.length===1?'':'s'}${cg.length?` · 🧹 ${cg.length} to clean up`:''}`:'Every file you upload';
  {const cl=$('#docClean');if(cl)cl.innerHTML=docCleanHTML()}
  const row=f=>{const nl=needsLink(f),o=linkObj(f.ref);return `<div class="drow doc" style="--k:${nl?'#ffb703':'#3157ff'}"><div style="min-width:0"><b style="word-break:break-word">${esc(docTitle(f))}</b>${docTitle(f)!==f.name?`<div class="small muted" style="word-break:break-all">${esc(f.name)}</div>`:''}<div class="small muted">${esc([f.kind,o?'🔗 '+o.name:f.account,f.year?'tax year '+f.year:'',f.institution].filter(Boolean).join(' · '))}</div><div class="small muted">Added ${esc(new Date(f.at||0).toLocaleDateString('en-CA',{year:'numeric',month:'short',day:'numeric'}))}${f.by?' by '+esc(pname(f.by)):''} · ${esc(fsize(+f.size||0))}</div>
    ${nl?`<button type="button" class="pri small" data-flink="${esc(f.id)}" style="margin-top:6px;min-height:30px">🔗 Add title & account</button>`:''}</div>
    <div class="chips doc-acts" style="margin-top:6px"><button type="button" data-fopen="${esc(f.id)}">Open</button><button type="button" class="ghost" data-fdl="${esc(f.id)}" aria-label="Download">⬇</button><button type="button" class="lbtn" data-fren="${esc(f.id)}" aria-label="Rename">Rename</button>${f.kind==='Bank & card statements'&&!nl?`<button type="button" class="ghost" data-flink="${esc(f.id)}" aria-label="Change account">🔗</button>`:''}<button type="button" class="ghost" data-fdel="${esc(f.id)}" aria-label="Delete ${esc(f.name)}">🗑</button></div></div>`};
  const nlc=(S.files||[]).filter(needsLink).length,fix=nlc?`<div class="banner" style="margin:0 0 10px;border-left-color:#ffb703">🔗 <b>${nlc} statement${nlc===1?'':'s'}</b> still need${nlc===1?'s':''} a title and the account or card ${nlc===1?'it belongs':'they belong'} to. <button type="button" class="pri small" id="docFixAll" style="min-height:30px;margin-left:6px">Fix ${nlc===1?'it':'them'} now</button></div>`:'';
  if(!L.length){el.innerHTML=fix+`<p class="muted small">${S.files.length?'No documents match.':'No documents yet. Files you upload on this page, in Taxes or Investments will appear here.'}</p>`;return}
  if(CORP){el.innerHTML=fix+L.map(row).join('');return}
  const col=p=>{const R=L.filter(f=>docOwner(f)===p);return `<div class="dc-col"><div class="row" style="margin-bottom:4px"><h4 style="margin:0">${esc(pname(p))}</h4><span class="pill" style="font-size:12px">${R.length}</span></div>${R.map(row).join('')||'<p class="small muted">No documents.</p>'}</div>`};
  const J=L.filter(f=>docOwner(f)==='Joint');
  el.innerHTML=fix+`<div class="dc-cols${SOLO()?' one':''}">${PK().map(col).join('')}</div>${J.length?`<h4 style="margin:14px 0 6px">Shared</h4>${J.map(row).join('')}`:''}`}
async function openDoc(id,download){const f=S.files.find(x=>x.id===id);if(!f)return;
  const w=download?null:window.open('','_blank');
  try{const url=await OMP.files.url(f.path,download?dlName(f):undefined);if(w)w.location.href=url;else{const a=document.createElement('a');a.href=url;a.rel='noopener';if(download)a.download=dlName(f);else a.target='_blank';document.body.appendChild(a);a.click();a.remove()}}
  catch(e){if(w)w.close();toast('Could not open: '+(e?.message||'error'))}}
const pendingDel=new Map();
document.addEventListener('click',async e=>{const b=e.target.closest('[data-fopen],[data-fdl],[data-fdel],[data-dk]');if(!b)return;
  if(b.dataset.dk){docKind=b.dataset.dk;renderDocs();return}
  if(b.dataset.fopen){openDoc(b.dataset.fopen);return}
  if(b.dataset.fdl){openDoc(b.dataset.fdl,true);return}
  const f=S.files.find(x=>x.id===b.dataset.fdel);if(!f)return;const {id,...data}=f;b.blur();
  try{await db.doc('files/'+id).delete();
    const t=setTimeout(async()=>{pendingDel.delete(id);try{await OMP.files.remove(f.path)}catch(err){}},9000);pendingDel.set(id,t);
    offerUndo(docTitle(f)+' deleted',async()=>{clearTimeout(pendingDel.get(id));pendingDel.delete(id);await write('files/'+id,data)})}catch(err){toast('Could not delete')}});
document.addEventListener('input',e=>{if(e.target.id==='docSearch')renderDocs()});

/* ---------- Tax documents: slips + CRA papers, by year and person (same files as "Your documents", just filtered) ---------- */
const CRATYPES=['Notice of assessment','Notice of reassessment','CRA statement of account','CRA letter','Instalment reminder','Payment arrangement','T1 return (filed copy)','T2 return (corporation)','Corporation notice of assessment','GST/HST notice','Payroll (PD7A) statement','Other CRA paper'];
const isTaxDoc=f=>f.kind==='Tax slips'||f.kind==='CRA papers';
let tdOpen=null;
function taxDocLabel(f){return docTitle(f)}
function taxDocList(year){return S.files.filter(isTaxDoc).filter(f=>year==null||String(f.year||'')===String(year))}
function taxMissing(y){const out=[],prev=String(+y-1),P=TAXWHO();
  for(const p of P){const had=S.slips.filter(s=>String(s.year)===prev&&s.person===p),now=S.slips.filter(s=>String(s.year)===String(y)&&s.person===p);
    for(const s of had){const iss=(s.issuer||'').toLowerCase().split(/\s+/)[0]||'';if(!now.some(n=>n.type===s.type&&(!iss||(n.issuer||'').toLowerCase().includes(iss))))out.push(`${p==='Corporation'?'The corporation’s':pposs(p)} ${s.type}${s.issuer?' from '+s.issuer:''} (you had one for ${prev})`)}
    const docs=taxDocList(y).filter(f=>(f.person||'')===p),hasSlips=now.length||docs.some(f=>f.kind==='Tax slips');
    const assessed=/Assessed/.test(S.taxstatus?.[p+'-'+y]||'');
    if((hasSlips||assessed)&&!docs.some(f=>/notice of (re)?assessment/i.test(f.docType||'')))if(assessed||p!=='Corporation')out.push(`${p==='Corporation'?'The corporation’s':pposs(p)} notice of assessment for ${y}${assessed?' (marked assessed)':''}`)}
  return [...new Set(out)]}
function renderTaxDocs(){const el=$('#taxDocs');if(!el)return;const all=S.files.filter(isTaxDoc),Y0=new Date().getFullYear();
  const years=[...new Set([...all.map(f=>String(f.year||'')),...S.slips.map(s=>String(s.year))].filter(Boolean))].sort().reverse();
  if(!years.includes(String(Y0-1)))years.unshift(String(Y0-1));years.sort().reverse();
  $('#sumTaxDocs').textContent=`${all.length} file${all.length===1?'':'s'}`;
  const sel=$('#tdYear'),pers=$('#tdWho'),typ=$('#tdType');
  if(sel&&document.activeElement!==sel){const v=sel.value||String(taxYear);sel.innerHTML=[...new Set([String(Y0),...years,String(Y0-2)])].sort().reverse().map(y=>`<option ${y===v?'selected':''}>${y}</option>`).join('')}
  if(typ&&!typ.options.length)typ.innerHTML=CRATYPES.map(t=>`<option>${esc(t)}</option>`).join('');
  if(pers&&document.activeElement!==pers&&!pers.dataset.touched)pers.value=taxWho;
  const row=f=>`<div class="drow doc" style="--k:${f.kind==='CRA papers'?'#8b5cf6':'#3157ff'}"><div class="${CORP?'drow-h':''}"><div style="min-width:0"><b>${esc(taxDocLabel(f))}</b><div class="small muted" style="word-break:break-all">${esc(f.name)} · ${esc(fsize(+f.size||0))} · added ${esc(new Date(f.at||0).toLocaleDateString('en-CA',{month:'short',day:'numeric',year:'numeric'}))}</div></div>
    <div class="chips"><button type="button" class="ghost" data-fopen="${esc(f.id)}" style="min-height:32px">Open</button><button type="button" class="ghost" data-fdl="${esc(f.id)}" style="min-height:32px">⬇</button><button type="button" class="lbtn" data-fren="${esc(f.id)}" aria-label="Rename ${esc(docTitle(f))}">Rename</button><button type="button" class="ghost" data-fdel="${esc(f.id)}" aria-label="Delete ${esc(f.name)}" style="min-height:32px">🗑</button></div></div></div>`;
  if(!tdOpen){tdOpen=years.find(x=>taxDocList(x).length)||years[0];openAcc.add('td-'+tdOpen)}
  el.innerHTML=years.map(y=>{const L=taxDocList(y),miss=taxMissing(y);
    const by=p=>L.filter(f=>(f.person||'')===p).sort((a,b)=>taxDocLabel(a).localeCompare(taxDocLabel(b)));const other=L.filter(f=>!TAXWHO().includes(f.person||''));
    return `<details class="grp" data-acck="td-${y}" ${openAcc.has('td-'+y)?'open':''}><summary><span class="gdot" style="background:#8b5cf6"></span><span style="white-space:nowrap"><b>${y}</b> <span class="muted small">${L.length} file${L.length===1?'':'s'}</span></span><span class="right">${miss.length?`<span class="pill p-y">${miss.length} missing</span>`:''}</span>${CHEV}</summary><div class="grp-b">
      ${(()=>{const M=CORP?miss:miss.filter(m=>!new RegExp(`^(${pplRe()})['’]s`).test(m));return M.length?`<div class="small" style="margin:4px 0 10px;padding:8px 10px;border-radius:10px;background:var(--soft)"><b>Possibly missing:</b><br>${M.map(m=>'• '+esc(m)).join('<br>')}</div>`:''})()}
      ${CORP?([...TAXWHO().map(p=>[p,by(p)]),['Not set',other]].filter(([,l])=>l.length).map(([p,l])=>`<h4 style="margin:10px 0 4px">${esc(pname(p))}</h4>${l.map(row).join('')}`).join('')||'<p class="muted small">No tax documents for this year yet.</p>')
       :`<div class="dc-cols${SOLO()?' one':''}">${PK().map(p=>`<div class="dc-col"><div class="row" style="margin-bottom:4px"><h4 style="margin:0">${esc(pname(p))}</h4><span class="pill" style="font-size:12px">${by(p).length}</span></div>${miss.filter(m=>m.startsWith(p+"'s")).length?`<div class="small" style="margin:0 0 6px;padding:6px 8px;border-radius:10px;background:var(--soft)"><b>Possibly missing:</b>${miss.filter(m=>m.startsWith(p+"'s")).map(m=>'<br>• '+esc(m.slice(p.length+3))).join('')}</div>`:''}${by(p).map(row).join('')||'<p class="small muted">No documents for this year.</p>'}</div>`).join('')}</div>
        ${[['Corporation',by('Corporation')],['Not set',other]].filter(([,l])=>l.length).map(([p,l])=>`<h4 style="margin:12px 0 4px">${esc(pname(p))}</h4>${l.map(row).join('')}`).join('')}`}
      ${L.length?`<button type="button" class="ghost" data-tdsend="${y}" style="margin-top:8px">📨 Send to accountant: ${y} list</button>`:''}</div></details>`}).join('')}
async function keepCRA(file){const p=$('#tdWho').value,y=$('#tdYear').value,t=$('#tdType').value,msg=$('#tdMsg');msg.textContent='Saving '+file.name+'…';
  const id=await keepOriginal(file,'CRA papers',{person:p,year:y,docType:t});msg.textContent=id?`Saved ${t} for ${pname(p)} (${y}).`:'Could not save '+file.name;renderTaxDocs()}
function accountantList(y){const L=taxDocList(y),out=[`Tax documents for ${y}`,''];for(const p of TAXWHO()){const l=L.filter(f=>f.person===p);if(!l.length)continue;out.push(pname(p)+':');l.forEach(f=>out.push(`  • ${taxDocLabel(f)} (${f.name})`));out.push('')}
  const o=L.filter(f=>!TAXWHO().includes(f.person||''));if(o.length){out.push('Other:');o.forEach(f=>out.push(`  • ${taxDocLabel(f)} (${f.name})`))}
  const m=taxMissing(y);if(m.length){out.push('','Still to come:');m.forEach(x=>out.push('  • '+x))}return out.join('\n').trim()}
function openSendList(y){const d=$('#tdSendDlg'),L=taxDocList(y);$('#tdSendTitle').textContent=`Send to accountant: ${y}`;
  $('#tdSendBody').innerHTML=`<p class="small muted" style="margin:0 0 8px">Download the files and attach them to your own email, or share them in your accountant's portal. Nothing is sent from the app.</p>
   ${L.map(f=>`<div class="kv" style="padding:6px 0;border-bottom:1px solid var(--line)"><span>${esc(f.person||'')} · ${esc(taxDocLabel(f))}</span><button type="button" class="ghost" data-fdl="${esc(f.id)}" style="min-height:30px">⬇ Download</button></div>`).join('')}
   <textarea id="tdSendText" readonly rows="8" style="width:100%;margin-top:10px;font-size:13px">${esc(accountantList(y))}</textarea>`;
  d.dataset.y=y;d.showModal()}
document.addEventListener('click',async e=>{
  const s=e.target.closest('[data-tdsend]');if(s){openSendList(s.dataset.tdsend);return}
  if(e.target.closest('#tdClose')){$('#tdSendDlg').close();return}
  if(e.target.closest('#tdCopy')){const t=HIDE?maskMoney($('#tdSendText').value):$('#tdSendText').value;try{await navigator.clipboard.writeText(t);toast('List copied: paste it into your email')}catch(err){$('#tdSendText').select();toast('Select and copy the list')}return}
  if(e.target.closest('#tdAll')){const L=taxDocList($('#tdSendDlg').dataset.y);toast(`Downloading ${L.length} file${L.length===1?'':'s'}…`);for(const f of L){await openDoc(f.id,true);await new Promise(r=>setTimeout(r,700))}return}
});
document.addEventListener('change',async e=>{if(e.target.id==='tdIn'){for(const f of e.target.files)await keepCRA(f);e.target.value=''}if(e.target.id==='tdWho')e.target.dataset.touched='1'});

/* ---------- budget history & scheduled changes ---------- */
S.budgets=S.budgets||{};
const BKEYS=['income','fixed','plan','catBudgets'];
const curMonth=()=>todayStr().slice(0,7);
const nextMonthKey=(k=curMonth())=>{const[y,m]=k.split('-').map(Number);return m===12?`${y+1}-01`:`${y}-${String(m+1).padStart(2,'0')}`};
const monthStartLabel=k=>new Date(+k.slice(0,4),+k.slice(5,7)-1,1).toLocaleDateString('en-CA',{month:'long',day:'numeric'});
const clone=o=>JSON.parse(JSON.stringify(o??null));
function pickBudget(o){const r={};BKEYS.forEach(k=>{if(o&&o[k]!==undefined&&o[k]!==null)r[k]=clone(o[k])});return r}
const planAmts=pl=>{const g=id=>+((pl||[]).find(x=>x.id===id)?.amount||0);return {attack:g('attack'),emergency:g('emergency'),house:g('house'),invest:g('invest')}};
/* the budget that applied to month k: live settings for this month, the saved snapshot for past months */
function budgetFor(k){if(k===curMonth())return S.settings?{...pickBudget(S.settings),debt:debtPayments()}:null;return S.budgets[k]||null}
/* a month's everyday budget, same rule as budgetNums: category limits when any are set, otherwise what's left after bills, debt and goal transfers */
function flexOf(b){if(!b)return null;const cb=b.catBudgets||{},lim=Object.entries(cb).filter(([c,v])=>FLEX.has(c)&&!NODBL.has(c)&&(+v||0)>0).reduce((a,[,v])=>a+(+v||0),0);if(lim>0)return lim;
  const inc=incSum(b),fx=(b.fixed||[]).reduce((a,f)=>a+(+f.amount||0),0),pl=(b.plan||[]).reduce((a,x)=>a+(+x.amount||0),0);return inc-fx-(+b.debt||0)-pl}
let snapT=null;
function syncBudgetSnap(){clearTimeout(snapT);snapT=setTimeout(async()=>{if(!db||!S.canWrite||!S.loaded||!S.settings)return;const k=curMonth(),want={...pickBudget(S.settings),debt:Math.round(debtPayments())},have=S.budgets[k];
  if(have&&JSON.stringify(pickBudget(have))===JSON.stringify(pickBudget(want))&&Math.round(+have.debt||0)===want.debt)return;try{await write('budgets/'+k,{...want,at:Date.now()})}catch(e){}},1500)}
let applyingPending=false;
async function applyPendingIfDue(){const pd=S.settings?.pending;if(!pd||!pd.from||pd.from>curMonth()||applyingPending||!S.canWrite)return;applyingPending=true;
  const before=pickBudget(S.settings),fields=pickBudget(pd);
  try{await write('app/settings',{...fields,...(pd.strategy?{strategy:pd.strategy}:{}),pending:null},true);
    notify('Scheduled budget change started',`The budget change ${pd.by?pname(pd.by)+' ':''}scheduled for ${monthStartLabel(pd.from)} is now active.`,budgetDiff(before,{...before,...fields}),'budget')}catch(e){}finally{applyingPending=false}}
function budgetDiff(a,b){const ch=[],inc=o=>incSum(o);
  if(inc(a)!==inc(b))ch.push({label:'Take-home pay / month',from:inc(a),to:inc(b)});
  const names=new Set([...(a.fixed||[]),...(b.fixed||[])].map(f=>f.name));names.forEach(n=>{const x=(a.fixed||[]).find(f=>f.name===n),y=(b.fixed||[]).find(f=>f.name===n);if(+(x?.amount)!==+(y?.amount))ch.push({label:'Bill: '+n,from:x?+x.amount:null,to:y?+y.amount:null})});
  const ids=new Set([...(a.plan||[]),...(b.plan||[])].map(p=>p.id));ids.forEach(id=>{const x=(a.plan||[]).find(p=>p.id===id),y=(b.plan||[]).find(p=>p.id===id);if(+(x?.amount||0)!==+(y?.amount||0))ch.push({label:(y||x).name+' / month',from:+(x?.amount||0),to:+(y?.amount||0)})});
  const cs=new Set([...Object.keys(a.catBudgets||{}),...Object.keys(b.catBudgets||{})]);cs.forEach(c=>{const x=a.catBudgets?.[c],y=b.catBudgets?.[c];if(x!==y)ch.push({label:'Spending limit: '+catName(c),from:x??null,to:y??null})});
  return ch}
function previewNums(fields){const keep=S.settings;S.settings={...(S.savedSettings||keep),...clone(fields)};try{return budgetNums()}finally{S.settings=keep}}
/* ask when a budget change should start; resolves 'now' | 'next' | null */
function askWhen(fields){if(SETUP()&&!SETUP().done&&!gsSteps().every(x=>x.done))return Promise.resolve('now');return new Promise(res=>{const d=$('#whenDlg'),nk=nextMonthKey(),b0=previewNums({}),b1=previewNums(fields),pd=S.settings?.pending;
  $('#whenNowSub').textContent=`Counts for all of ${mLabel(curMonth())}, including what's already spent. Today's amount: ${$m(b0.todayLeft)} → ${$m(b1.todayLeft)}. Goal dates update right away.`;
  /* only removing bills: usually a bill that was never real, so say Now is the way to drop it */
  {const base=S.savedSettings||S.settings||{},ch=budgetDiff(pickBudget(base),pickBudget({...base,...fields})),n=$('#whenNote');
   const rm=ch.length&&ch.every(c=>/^Bill: /.test(c.label)&&c.to==null)?ch.map(c=>c.label.slice(6)):null;
   if(n){n.hidden=!rm;n.textContent=rm?`Removing ${rm.join(', ')}. If ${rm.length>1?'these were':'it was'} never a real bill (or ${rm.length>1?'are':'is'} already in another one, like rent), choose Now so ${rm.length>1?'they come':'it comes'} out of ${mLabel(curMonth())} too.`:''}}
  $('#whenNextTitle').textContent='Start on '+monthStartLabel(nk);
  $('#whenNextSub').textContent=`${mLabel(curMonth())} stays as it is. Nothing changes until then; you'll get an Inbox note when it starts.${pd&&pd.from===nk?' It will be added to the change already scheduled.':''}`;
  const done=v=>{d.close();res(v)};$('#whenNow').onclick=()=>done('now');$('#whenNext').onclick=()=>done('next');$('#whenCancel').onclick=()=>done(null);d.oncancel=()=>res(null);d.showModal()})}
async function saveBudgetChange(fields,extra){if(!S.settings)return null;const w=await askWhen(fields);if(!w)return null;
  if(w==='now'){await write('app/settings',{...clone(fields),...(extra||{})},true);return 'now'}
  const from=nextMonthKey(),prev=S.settings.pending&&S.settings.pending.from===from?S.settings.pending:{};
  await write('app/settings',{pending:{...prev,...pickBudget(fields),...(extra?.strategy?{strategy:extra.strategy}:{}),from,by:who(),at:Date.now()}},true);
  toast('Scheduled for '+monthStartLabel(from));setTimeout(()=>{if(location.hash==='#budget')renderBudget()},60);return 'next'}
function renderPending(){const el=$('#pendingCard');if(!el)return;const pd=S.settings?.pending;if(!pd||!pd.from){el.hidden=true;el.innerHTML='';return}
  const cur=pickBudget(S.settings),after={...cur,...pickBudget(pd)},ch=budgetDiff(cur,after);
  const f0=forecast(planAmts(cur.plan)),f1=forecast(planAmts(after.plan)),fl0=flexOf({...cur,debt:debtPayments()}),fl1=flexOf({...after,debt:debtPayments()});
  const dd=(x,y)=>x==null||y==null||x===y?'':y<x?` <span class="pill p-g">${x-y} mo sooner</span>`:` <span class="pill p-r">${y-x} mo later</span>`;
  const rows=ch.map(c=>`<tr><td>${esc(c.label)}</td><td class="n">${c.from==null?'—':esc($m(c.from))}</td><td class="n"><b>${c.to==null?'removed':esc($m(c.to))}</b></td></tr>`).join('');
  const goals=[['Cards paid off',f0.cards,f1.cards],['CRA cleared',f0.cra,f1.cra],['Emergency fund full',f0.emergency,f1.emergency],['Home fund ready',f0.home,f1.home]].map(r=>`<tr><td>${r[0]}</td><td class="n">${esc(when(r[1]))}</td><td class="n"><b>${esc(when(r[2]))}</b>${dd(r[1],r[2])}</td></tr>`).join('');
  el.hidden=false;el.innerHTML=`<details class="acc" data-acck="pending" ${openAcc.has('pending')?'open':''}><summary><b>📅 Scheduled for ${esc(monthStartLabel(pd.from))}</b> <span class="muted small">${pd.by?'set by '+esc(pname(pd.by)):''}</span></summary>
  <p class="small muted" style="margin:6px 0">Your current budget runs until then. Goal dates elsewhere in the app show the current budget until this starts.</p>
  <div class="scroll"><table class="chg"><thead><tr><th>Change</th><th class="n">Now</th><th class="n">From ${esc(monthStartLabel(pd.from))}</th></tr></thead><tbody>${rows||'<tr><td colspan="3" class="muted">No differences</td></tr>'}<tr><td>Monthly spending money</td><td class="n">${esc($m(fl0))}</td><td class="n"><b>${esc($m(fl1))}</b></td></tr></tbody></table></div>
  <h4 style="margin:12px 0 6px">Effect on goals</h4><div class="scroll"><table class="chg"><thead><tr><th>Goal</th><th class="n">Current budget</th><th class="n">With this change</th></tr></thead><tbody>${goals}</tbody></table></div>
  <div class="row" style="margin-top:10px"><button class="ghost" type="button" id="pdCancel">Cancel scheduled change</button><button class="go" type="button" id="pdNow">Start it now instead</button></div></details>`;
  $('#pdCancel').onclick=async()=>{const keep=clone(pd);try{await write('app/settings',{pending:null},true);offerUndo('Scheduled change cancelled',()=>write('app/settings',{pending:keep},true))}catch(e){}};
  $('#pdNow').onclick=async()=>{const before=pickBudget(S.settings);try{await write('app/settings',{...pickBudget(pd),...(pd.strategy?{strategy:pd.strategy}:{}),pending:null},true);notify('Budget change started early','Started the scheduled budget change now.',budgetDiff(before,{...before,...pickBudget(pd)}),'budget');toast('Started now')}catch(e){}};
}

/* ---------- budget suggestions & category limits ---------- */
/* already counted elsewhere (debt minimums / logged payments) — never part of averages, fixed bills or limits */
const NODBL=new Set(['Debt payments','Extra debt payment']);
const DISC=new Set(['Eating out','Shopping','Entertainment','Subscriptions','Travel','Personal care','Other']);
const r10=v=>Math.round((+v||0)/10)*10;
/* ---------- Large e-Transfers: confirm before they count as spending ----------
   A big e-Transfer can be rent, a move to your own savings, money passed on for someone else,
   or real spending. Until you say which, it is left out of averages, budgets and debt plans. */
const XFER_RE=/e-?\s?transfer|etransfer|e-tfr|send money|wire (out|transfer)/i  /* not plain "Interac": an Interac purchase is a debit-card purchase */,XFER_MIN=1000;
const xferKey=d=>'x:'+String(d||'').toLowerCase().replace(/[0-9#*]+/g,' ').replace(/[^a-z& ]/g,' ').replace(/\b(e|transfer|etransfer|interac|sent|send|to|tfr|money|fulfilled|request|autodeposit)\b/g,' ').replace(/\s+/g,' ').trim();
/* every e-Transfer you send is asked about once per recipient (the answer is remembered for future ones).
   Large ones (XFER_MIN+) are left out of spending until answered; smaller ones keep counting meanwhile. */
const askXfer=t=>!t.reviewed&&+t.amt>0&&FLEX.has(t.cat)&&!NODBL.has(t.cat)&&XFER_RE.test(String(t.desc||''))&&!S.settings?.xferRules?.[xferKey(t.desc)];
const needsReview=t=>askXfer(t)&&+t.amt>=XFER_MIN;
const XFER_OPTS=[['own','Transfer to my own account','Transfers'],['notours','Not my money (passing it on)','Transfers'],['rent','Rent','Rent & housing'],['family','Family support','Family'],['giving','Gift or donation','Giving'],['spend','My spending (count it)',null],['oneoff','One-time (don\'t count in monthly average)',null]];
function xferSuggest(desc){const d=String(desc||'').toLowerCase();if(/\brent\b/.test(d))return 'rent';if(/sav(in|ing)s?\b|tfsa|rrsp|fhsa|own acc|to self|my account/.test(d))return 'own';return ''}
function xferGroups(){const g={};for(const [k,m] of Object.entries(S.months||{}))for(const t of m.items||[]){if(!askXfer(t))continue;const key=xferKey(t.desc);
  const e=g[key]=g[key]||{key,name:String(t.desc).replace(/\s{2,}/g,' ').slice(0,40),items:[],total:0,suggest:xferSuggest(t.desc)};e.items.push({k,id:t.id,date:t.date,amt:+t.amt,acct:t.acct||''});e.total+=+t.amt}
  return Object.values(g).sort((a,b)=>b.total-a.total)}
function xferReviewHTML(){const G=xferGroups();if(!G.length)return'';
  return `<div class="xfer"><p class="small" style="margin:0 0 6px"><b>⚠️ ${G.length} e-Transfer${G.length===1?'':'s'} to confirm.</b> ${G.some(g=>g.items.some(i=>i.amt>=XFER_MIN))?`Ones over ${$m(XFER_MIN)} are left out of your spending, budget and debt plans until you say what they are; smaller ones count as spending meanwhile.`:'They count as spending until you say otherwise.'}</p>
  ${G.map(g=>`<div class="drow" style="--k:#ffb703"><div style="min-width:0"><b>${esc(g.name)}</b> <span class="num">${esc($c(g.total))}</span><div class="small muted">${g.items.map(i=>`${esc(i.date)} ${esc($c(i.amt))}`).join(' · ')}${g.items[0].acct?' · '+esc(g.items[0].acct):''}</div>
    <div class="chips" style="margin-top:6px"><select data-xsel="${esc(g.key)}" aria-label="What is ${esc(g.name)}" style="width:auto"><option value="">What is this?</option>${XFER_OPTS.map(([v,l])=>`<option value="${v}" ${g.suggest===v?'selected':''}>${esc(l)}${g.suggest===v?' (suggested)':''}</option>`).join('')}</select><button type="button" class="go" data-xsave="${esc(g.key)}" style="min-height:36px">Save</button></div></div></div>`).join('')}
  ${G.some(g=>g.suggest)?`<div class="row" style="margin-top:6px"><button type="button" class="ghost" data-xall="1">Apply all suggestions</button></div>`:''}
  <p class="small muted" style="margin:6px 0 0">Your answer applies to every e-Transfer to that person or account, now and in future statements.</p></div>`}
async function applyXfer(key,opt){const o=XFER_OPTS.find(x=>x[0]===opt);if(!o)return 0;let n=0;
  for(const [k,m] of Object.entries(S.months||{})){let ch=false;const items=(m.items||[]).map(t=>{if(xferKey(t.desc)!==key||!XFER_RE.test(String(t.desc||'')))return t;ch=true;n++;
      const x={...t,reviewed:true,xfer:opt};if(o[2])x.cat=o[2];if(opt==='oneoff')x.oneOff=true;else delete x.oneOff;return x});
    if(ch)await write('txns/'+k,{items})}
  if(S.settings)await write('app/settings',{xferRules:{...(S.settings.xferRules||{}),[key]:opt}},true);
  return n}
document.addEventListener('click',async e=>{
  const sv=e.target.closest('[data-xsave]');if(sv){const key=sv.dataset.xsave,opt=sv.parentElement.querySelector('[data-xsel]').value;if(!opt){toast('Choose what it is first');return}sv.disabled=true;
    try{const n=await applyXfer(key,opt);toast(`Saved for ${n} transfer${n===1?'':'s'}`)}catch(err){sv.disabled=false;toast('Could not save')}return}
  if(e.target.closest('[data-xall]')){const b=e.target.closest('[data-xall]');b.disabled=true;let n=0;try{for(const g of xferGroups())if(g.suggest)n+=await applyXfer(g.key,g.suggest);toast(`Saved ${n} transfer${n===1?'':'s'}`)}catch(err){b.disabled=false}return}
  const gt=e.target.closest('[data-gotx]');if(gt){e.preventDefault();const [k,id]=gt.dataset.gotx.split('|');const t=monthTx(k).find(x=>x.id===id);spMonth=k;location.hash='#spending';
    setTimeout(()=>{const d=$('#txTable')?.closest('details');if(d)d.open=true;if(t)$('#txSearch').value=String(t.desc).slice(0,20);renderSpending();setTimeout(()=>{const r=$('#txTable tbody tr');if(r){r.scrollIntoView({behavior:'smooth',block:'center'});r.style.outline='3px solid var(--sun)'}},150)},250);return}
});

/* ---------- Retirement planner ----------
   Yearly projection in today's dollars (inflation applied), two retirement dates, CPP/OAS, taxes, optional downsizing.
   Defaults come from your data; every number is adjustable and saved for both of you. */
const CPP_MAX65=1507.65,OAS_MAX65=762.50; /* monthly, Canada.ca: CPP Jan 2026, OAS Oct–Dec 2026 */
/* Retirement settings. v2: "saving now" no longer includes the share plan (it's added separately and keeps going every
   payday until you retire or leave), and "same income" is worked out live from today's budget. */
function retDefaults(){const st=S.settings||{},rp=riskProfile(),eq=rp?rp.equity:80;
  const inv=esopBudgetClash()?0:+((st.plan||[]).find(p=>p.id==='invest')?.amount||0);
  const pa=k=>{const b=+PPL().find(p=>p.key===k)?.born;return b>1900?new Date().getFullYear()-b:35};
  return {v:4,age1:pa(A1),age2:pa(A2),ret1:65,ret2:65,lifeTo:95,mode:'income',custom:null,
    returnPct:7,safePct:3,followProfile:true,eqCustom:eq,glide:true,glideDrop:20,inflation:2.5,taxPct:22,cppAge:65,oasAge:65,cpp1:Math.round(CPP_MAX65*.7),cpp2:Math.round(CPP_MAX65*.7),oas:OAS_MAX65,
    saveMonthly:Math.round(inv),saveTo:'split',strategy:'standard',meltTo:58000,meltDelay:true,afterDebt:true,raiseYear:new Date().getFullYear()+3,raiseExtra:0,downsize:false,downAge:65,downAmount:300000}}
/* saved settings from before people were data used each person's name inside the key (e.g. "<name>Age", "cpp<Name>");
   map them onto person slots 1 and 2 by matching each person's own key, so nothing here names anyone */
function retLegacy(st){if(st.v>=4)return st;const o={...st};PK().forEach((k,i)=>{const n=i+1,sl=pslug(k),take=(from,to)=>{if(from in o){if(!(to in o))o[to]=o[from];delete o[from]}};
    for(const f of Object.keys(o)){const lf=f.toLowerCase();if(lf===sl+'age')take(f,'age'+n);else if(lf===sl+'retire')take(f,'ret'+n);else if(lf==='cpp'+sl)take(f,'cpp'+n);else if(lf===sl+'staffyear')take(f,'raiseYear');else if(lf===sl+'staffextra')take(f,'raiseExtra')}});
  return o}
/* Pension details (from statements, pay stubs or typed in) live in their own settings field, apart from the
   retirement what-ifs, so moving a slider, "Back to your own numbers" or the other phone can't overwrite them.
   Older households kept them inside retire.pension: that copy is read until the first save moves it over. */
const penStore=()=>S.settings?.pension||S.settings?.retire?.pension||{};
/* A person can have several pension plans: the first ("main", stored on the person) plus any others in .others[] */
const penOthers=w=>{const o=penStore()[w]?.others;return Array.isArray(o)?o:[]};
const penCfg=(w,pid)=>!pid||pid==='main'?(penStore()[w]||{}):(penOthers(w).find(o=>o.id===pid)||{});
const penName=(w,pid)=>{const c=penCfg(w,pid);return c.planName||c.name||(pid==='main'?'':'Pension plan')};
/* the plan a pay stub feeds: the first one still active */
const penActive=w=>{const m=penStore()[w]||{};if(m.status!=='left')return 'main';const o=penOthers(w).find(x=>x.status!=='left'&&!x.off);return o?o.id:'main'};
async function savePlan(w,pid,patch){if(!pid||pid==='main')return savePension(w,patch);const P={...penStore()},m={...(P[w]||{})};m.others=(Array.isArray(m.others)?m.others:[]).map(o=>o.id===pid?{...o,...patch}:o);P[w]=m;S.settings={...(S.settings||{}),pension:P};await write('app/settings',{pension:P},true)}
async function addPlan(w,plan){const P={...penStore()},m={...(P[w]||{})},id=plan.id||uid();m.others=[...(Array.isArray(m.others)?m.others:[]),{...plan,id}];P[w]=m;S.settings={...(S.settings||{}),pension:P};await write('app/settings',{pension:P},true);return id}
async function savePension(w,patch){const P={...penStore()};P[w]={...(P[w]||{}),...patch};await write('app/settings',{pension:P},true)}
/* one-time: move older households' pension details out of the retirement what-ifs */
let PENMOVED=false;function penMove(){if(PENMOVED||!S.settings||!S.canWrite)return;PENMOVED=true;if(!S.settings.pension&&S.settings.retire?.pension&&Object.keys(S.settings.retire.pension).length)write('app/settings',{pension:S.settings.retire.pension},true).catch(()=>{PENMOVED=false})}
/* read a kept pension document again (e.g. after details were lost) */
async function reReadPension(id){const f=(S.files||[]).find(x=>x.id===id);if(!f||!window.OMP?.files)return;const msg=$('#penMsg');if(msg)msg.textContent='Reading '+f.name+' again…';
  try{const url=await OMP.files.url(f.path),bl=await (await fetch(url)).blob(),file=new File([bl],f.name,{type:bl.type||f.type||''});await readPensionDoc(file,f.person||A1,true)}catch(e){if(msg)msg.textContent='Could not read it again: '+(e?.message||'error')}}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-penreread]');if(b)reReadPension(b.dataset.penreread)});
/* add / remove a pension plan */
document.addEventListener('click',async e=>{const a=e.target.closest?.('[data-penadd]');if(a){const f=document.querySelector(`[data-penaddf="${CSS.escape(a.dataset.penadd)}"]`);if(f){f.hidden=!f.hidden;f.querySelector('[data-pnew=name]')?.focus()}return}
  const x=e.target.closest?.('[data-penaddx]');if(x){const f=document.querySelector(`[data-penaddf="${CSS.escape(x.dataset.penaddx)}"]`);if(f)f.hidden=true;return}
  const g=e.target.closest?.('[data-penaddgo]');if(g){const w=g.dataset.penaddgo,f=document.querySelector(`[data-penaddf="${CSS.escape(w)}"]`),v=k=>f?.querySelector(`[data-pnew=${k}]`)?.value||'';
    const nm=v('name').trim().slice(0,60);if(!nm){toast('Give the plan a name');return}const st=v('status')==='left'?'left':'active',ly=+v('leftYear')||null;
    g.disabled=true;try{await addPlan(w,{name:nm,planName:nm,type:v('type')||'db',status:st,...(st==='left'&&ly?{leftYear:ly}:{})});toast(`${nm} added`);logEntry(`added the pension plan ${nm}`).catch(()=>{});renderRetire()}catch(err){g.disabled=false;toast('Could not add it. Try again.')}return}
  const r=e.target.closest?.('[data-penrm]');if(r){const [w,pid]=r.dataset.penrm.split('~'),o=penOthers(w).find(x=>x.id===pid);if(!o)return;
    const hs=penHold(w,pid).map(h=>({...h}));if(!confirm(`Remove ${o.planName||o.name||'this plan'} from ${pposs(w)} pensions?${hs.length?` Its ${hs.length} fund${hs.length===1?'':'s'} in Investments go too.`:''}`))return;
    try{const P={...penStore()},m={...(P[w]||{})};m.others=penOthers(w).filter(x=>x.id!==pid);P[w]=m;await write('app/settings',{pension:P},true);for(const h of hs)await db.doc('holdings/'+h.id).delete();renderRetire();
      offerUndo(`${o.planName||o.name||'Plan'} removed`,async()=>{const P2={...penStore()},m2={...(P2[w]||{})};m2.others=[...penOthers(w),o];P2[w]=m2;await write('app/settings',{pension:P2},true);for(const h of hs){const {id,...d}=h;await write('holdings/'+id,d)}renderRetire()})}catch(err){toast('Could not remove it. Try again.')}}});
/* once: a DC/hybrid pension with no funds in Investments but a saved pension document gets its latest documents
   read again (free), in case they list funds. Remembered per person, so it's tried once. */
let PENRR=false;async function penReread(){if(PENRR||CORP||!S.canWrite||!window.OMP?.files||typeof sample!=='function')return;PENRR=true;
  try{const c=retCfg();for(const w of PK()){const P=pensionFor(w,c),cfg=(c.pension||{})[w]||{};if(!P?.dc||P.type==='lira'||penHold(w).length||cfg.fundsChecked)continue;
    const kf=(S.files||[]).filter(f=>f.kind==='Pension & pay'&&(f.person||A1)===w).sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,2);if(!kf.length)continue;
    let res='none';for(const f of kf){try{const url=await OMP.files.url(f.path),bl=await (await fetch(url)).blob();res=await readPensionDoc(new File([bl],f.name,{type:bl.type||f.type||''}),w,true,true)}catch(e){res='error'}if(res==='offered'||res==='no-funds')break}
    if(res!=='error')await savePension(w,{fundsChecked:kf[0].id});if(res==='offered')break}}catch(e){}}
const retCur=()=>retDraft?{...retDraft,pension:penStore()}:retCfg();
function retCfg(){let st={...(S.settings?.retire||{}),pension:penStore()};const ver=+st.v||0;if(ver<2){delete st.saveMonthly;delete st.income}if(ver<3){delete st.returnPct}st=retLegacy(st);st.v=4;return {...retDefaults(),...st}}
/* stock share for new savings: your investor profile unless you set your own */
const retProfEq=()=>{const rp=riskProfile();return rp?rp.equity:80};
const retEq=c=>c.followProfile!==false?retProfEq():Math.max(0,Math.min(100,+(c.eqCustom??retProfEq())));
const retBlend=(c,eq=retEq(c))=>Math.round((eq/100*(+c.returnPct||7)+(1-eq/100)*(+(c.safePct??3)))*10)/10;
/* good / poor years: wider for more stock-heavy profiles (about ±1% at 40% stocks up to ±2.5% at 95%) */
const retRange=c=>Math.round((1+1.5*Math.max(0,Math.min(1,(retEq(c)-40)/55)))*10)/10;
/* what you actually hold vs your profile (share-plan shares count as stocks) */
function retMixCheck(c){const P=retPools(),t=P.grow+P.safe;if(!t)return null;const hold=Math.round(P.grow/t*100),prof=retEq(c),rp=riskProfile();
  return {hold,prof,profName:c.followProfile!==false?(rp?rp.name+' profile':'default (take the quiz)'):'your setting',bmoPct:Math.round(P.bmo/t*100),diff:hold-prof}}
/* what you live on today: take-home − debt payments − money set aside (goal transfers, extra debt). Share-plan pay deductions are already out of take-home. */
function retLivingNow(){const b=budgetNums(),cl=esopBudgetClash();return Math.max(0,Math.round((b.income-b.debt-b.plan+(cl?cl.inv:0))*12/1000)*1000)}
function retLifestyle(){const b=budgetNums();return Math.round(((b.fixed||0)+baseSpend())*12/1000)*1000}
function retTarget(c){return c.mode==='lifestyle'?retLifestyle():c.mode==='custom'&&c.custom?+c.custom:retLivingNow()}
/* ---------- Canadian income tax, 2026 federal + Ontario (Canada.ca / Ontario 2026 tables) ----------
   Used in today's dollars: brackets rise with inflation each year, so real-dollar amounts keep the same brackets. */
const TAX26={fed:[[58523,.14],[117045,.205],[181440,.26],[258482,.29],[Infinity,.33]],fedBPA:16452,fedAge:9208,fedAgeThr:46432,fedPen:2000,
  on:[[53891,.0505],[107785,.0915],[150000,.1116],[220000,.1216],[Infinity,.1316]],onBPA:12989,onAge:6462,onAgeThr:48107,onPen:1796,sur1:5818,sur2:7446,oasThr:95323};
function bracketTax(inc,br){let t=0,lo=0;for(const [hi,r] of br){if(inc<=lo)break;t+=(Math.min(inc,hi)-lo)*r;lo=hi}return t}
function onHealthPremium(i){if(i<=20000)return 0;if(i<=36000)return Math.min(300,(i-20000)*.06);if(i<=48000)return Math.min(450,300+(i-36000)*.06);if(i<=72000)return Math.min(600,450+(i-48000)*.25);if(i<=200000)return Math.min(750,600+(i-72000)*.25);return Math.min(900,750+(i-200000)*.25)}
/* one person's tax for a year. penElig = income that qualifies for the pension credit; oas = OAS received (for the 15% recovery tax) */
/* emp = the part of inc that is employment pay. It brings the credits every employee gets: CPP base contributions and EI
   premiums (federal 14%, Ontario 5.05%), the Canada employment amount ($1,501), and the enhanced CPP/CPP2 part as a deduction.
   Also: the federal basic personal amount shrinks from $16,452 to $14,829 between $181,440 and $258,482 of income,
   and Ontario's low-income tax reduction (2 x $300, less Ontario tax) applies to everyone. 2026 figures (CRA, Ontario). */
const PAY26={ympe:74600,yampe:85000,exempt:3500,cppRate:.0595,cppBase:.0495,cpp2Rate:.04,eiMie:68900,eiRate:.0163,empAmt:1501,fedBPAmin:14829,onRed:300};
function empCredits(emp){if(!(emp>0))return {cred:0,ded:0,empAmt:0};const r=(k,d)=>{try{const v=rv(k);return v>0?v:d}catch(e){return d}};
  const ym=r('cpp.ympe',PAY26.ympe),ya=r('cpp.yampe',PAY26.yampe),rate=r('cpp.rate',PAY26.cppRate),pens=Math.max(0,Math.min(emp,ym)-PAY26.exempt);
  const base=pens*PAY26.cppBase,enh=pens*Math.max(0,rate-PAY26.cppBase)+Math.max(0,Math.min(emp,ya)-ym)*r('cpp2.rate',PAY26.cpp2Rate),ei=Math.min(emp,r('ei.mie',PAY26.eiMie))*r('ei.rate',PAY26.eiRate);
  return {cred:base+ei,ded:enh,empAmt:Math.min(PAY26.empAmt,emp)}}
function personTax(inc,age,penElig=0,oas=0,emp=0){if(inc<=0)return {tax:0,claw:0};const T=typeof TAXT==='function'?TAXT():TAX26,old=age>=65;
  const E=empCredits(Math.min(emp,inc));inc=Math.max(0,inc-E.ded);
  const claw=old&&oas>0?Math.min(oas,Math.max(0,(inc-T.oasThr)*.15)):0;
  const b4=T.fed[2]?.[0]||181440,b5=T.fed[3]?.[0]||258482,bpa=inc<=b4?T.fedBPA:T.fedBPA-(T.fedBPA-PAY26.fedBPAmin)*Math.min(1,(inc-b4)/(b5-b4));
  let fc=bpa;if(old){fc+=Math.max(0,T.fedAge-.15*Math.max(0,inc-T.fedAgeThr))}fc+=Math.min(T.fedPen,penElig)+E.cred+E.empAmt;
  const fed=Math.max(0,bracketTax(inc,T.fed)-fc*.14);
  let oc=T.onBPA;if(old){oc+=Math.max(0,T.onAge-.15*Math.max(0,inc-T.onAgeThr))}oc+=Math.min(T.onPen,penElig)+E.cred;
  let on=Math.max(0,bracketTax(inc,T.on)-oc*.0505);on+=Math.max(0,on-T.sur1)*.2+Math.max(0,on-T.sur2)*.36;
  on=Math.max(0,on-Math.max(0,2*PAY26.onRed-on));on+=onHealthPremium(inc);
  return {tax:fed+on+claw,claw}}
/* household tax with pension income splitting (up to half of eligible pension income moves to the lower-income spouse) */
function householdTax(P){if(P.length===2){const [a,b]=P[0].inc>=P[1].inc?[P[0],P[1]]:[P[1],P[0]],t=Math.max(0,Math.min((a.inc-b.inc)/2,.5*(a.split||0)));
    if(t>0){const A={...a,inc:a.inc-t,elig:Math.max(0,a.elig-t)},B={...b,inc:b.inc+t,elig:b.elig+t};const x=personTax(A.inc,A.age,A.elig,A.oas),y=personTax(B.inc,B.age,B.elig,B.oas);return {tax:x.tax+y.tax,claw:x.claw+y.claw}}}
  let tax=0,claw=0;for(const p of P){const r=personTax(p.inc,p.age,p.elig,p.oas);tax+=r.tax;claw+=r.claw}return {tax,claw}}
const RRIF_F={71:.0528,72:.054,73:.0553,74:.0567,75:.0582,76:.0598,77:.0617,78:.0636,79:.0658,80:.0682,81:.0708,82:.0738,83:.0771,84:.0808,85:.0851,86:.0899,87:.0955,88:.1021,89:.1099,90:.1192,91:.1306,92:.1449,93:.1634,94:.1879};
const rrifMin=age=>age<72?0:(age-1>=95?.2:RRIF_F[age-1]||.2); /* RRSP becomes a RRIF by the end of 71; minimums start the next year, using age at the start of that year */

/* ---------- where the retirement money sits: RRSP (incl. DC pensions), TFSA, non-registered, per person ----------
   FHSA (house money), the "Savings (HISA)" account and corporations are left out. Share plans are split by where each
   contribution goes (Invest → share plan). Joint accounts are split evenly. */
function esopSplitFrac(e){if(esopType(e)!=='match'){const z={rr:0,tf:0,nr:1};return {own:z,match:z,blend:z}}const sp=e.split||{},r=+sp.RRSP||0,t=+sp.TFSA||0,n=+sp.EPSP||0,tot=r+t+n,emp=esopMonthly(e).emp,mat=esopMonthly(e).match;
  const own=tot?{rr:r/tot,tf:t/tot,nr:n/tot}:{rr:0,tf:0,nr:1},md=e.matchAcct||'same',mo=md==='RRSP'?{rr:1,tf:0,nr:0}:md==='TFSA'?{rr:0,tf:1,nr:0}:md==='EPSP'?{rr:0,tf:0,nr:1}:own;
  const w=emp+mat||1;return {own,match:mo,blend:{rr:(own.rr*emp+mo.rr*mat)/w,tf:(own.tf*emp+mo.tf*mat)/w,nr:(own.nr*emp+mo.nr*mat)/w}}}
function acctKind(a){return /RRSP|RRIF|LIRA|LIF\b|RPP|DPSP|\bDC\b|pension/i.test(a)?'rr':/TFSA/i.test(a)?'tf':'nr'}
function retPools(){const z=()=>({rr:{g:0,s:0},tf:{g:0,s:0},nr:{g:0,s:0}}),B={[A1]:z(),[A2]:z()};let grow=0,safe=0,unv=0,bmo=0;
  const add=(who,k,v,isSafe)=>{const ws=who===A1||who===A2?[[who,1]]:SOLO()?[[A1,1]]:[[A1,.5],[A2,.5]];for(const [w,f] of ws)B[w][k][isSafe?'s':'g']+=v*f};
  const penSkip=new Set();{const c0=retCfg();for(const w of PK()){const P=pensionFor(w,c0);for(const pt of P?.parts||[])if(pt.dc&&pt.type!=='lira')penHold(w,pt.pid).forEach(h=>penSkip.add(h.id))}}
  for(const h of S.holdings){const a=h.account||'';if(penSkip.has(h.id))continue;if(/FHSA/i.test(a)||/^Savings \(HISA\)/i.test(a)||/corporation|holdco|corp\b/i.test(a))continue;const v=hVal(h),isSafe=h.cls==='Cash / GIC / HISA',who=acctOwner(a);
    if(isSafe)safe+=v;else grow+=v;if(/\(unvested\)/i.test(a))unv+=v;
    const e=esopForAcct(a);
    if(e&&!esopSplitMode(e)){bmo+=v;const f=esopSplitFrac(e).blend;for(const k of ['rr','tf','nr'])add(who,k,v*f[k],isSafe)}else{if(e)bmo+=v;add(who,acctKind(a),v,isSafe)}}
  if(!S.holdings.some(h=>String(h.id||'').startsWith('esop-')))for(const e of S.esop||[]){const v=(+e.sharesTotal||0)*esopPrice(e),f=esopSplitFrac(e).blend;grow+=v;bmo+=v;for(const k of ['rr','tf','nr'])add(e.person,k,v*f[k],false)}
  const sum=k=>Math.round(B[A1][k].g+B[A1][k].s+B[A2][k].g+B[A2][k].s),total=grow+safe;
  return {B,grow:Math.round(grow),safe:Math.round(safe),total:Math.round(total),unvested:Math.round(unv),bmo:Math.round(bmo),rr:sum('rr'),tf:sum('tf'),nr:sum('nr'),tfsaShare:total?sum('tf')/total:0}}
function retSavingsNow(){return retPools().total}
function retDebtFreeYear(){try{const f=forecast(currentAmounts());const m=Math.max(f.cards??0,f.cra??0);return new Date().getFullYear()+Math.ceil(m/12)}catch(e){return new Date().getFullYear()+3}}
function retEsopFor(w,y){/* yearly share-plan money (you + match) for person w in year y by account type, today's dollars; stops after the last payroll date */
  const out={rr:0,tf:0,nr:0,total:0};for(const e of S.esop||[]){if(e.person!==w)continue;if(e.endDate&&y>+String(e.endDate).slice(0,4))continue;const m=esopMonthly(e),f=esopSplitFrac(e);
    for(const k of ['rr','tf','nr'])out[k]+=(m.emp*f.own[k]+m.match*f.match[k])*12;out.total+=(m.emp+m.match)*12}return out}

/* ---------- the year-by-year plan, in today's dollars ----------
   Working years: share plan, other saving (to RRSP/TFSA as set), DC pensions and growth.
   Retired years: spend the target after tax. CPP, OAS and pensions come first; RRIF minimums from 72;
   then non-registered, then RRSP/RRIF, TFSA last. Taxes use 2026 federal + Ontario rules with pension splitting
   from 65 and the OAS recovery tax. "RRSP meltdown" also draws RRSPs early up to a target income each year
   (moving any extra into TFSAs) and, by default, starts CPP and OAS at 70. */
function retSim(c,{rOff=0,extra=0,start=null,attack:attackO=null,dfy:dfyO=null,strategy=null,cppAgeO=null}={}){
  if(SOLO())c={...c,age2:c.age1,ret2:c.ret1};
  const now=new Date(),Y0=now.getFullYear(),i=+c.inflation/100,rG=(1+(+c.returnPct+rOff)/100)/(1+i)-1,rS=(1+(+(c.safePct??3))/100)/(1+i)-1;
  const strat=strategy||c.strategy||'standard',melt=strat==='meltdown',cppAge=cppAgeO??(melt&&c.meltDelay!==false?70:+c.cppAge),oasAge=cppAgeO&&!melt?+c.oasAge:(melt&&c.meltDelay!==false?70:+c.oasAge),meltTo=+(c.meltTo||58000);
  const ry1=Y0+(+c.ret1-+c.age1),ry2=Y0+(+c.ret2-+c.age2),eq0=retEq(c)/100,drop=c.glide!==false?(+c.glideDrop||0)/100:0,
    eqAt=(w,y)=>{const ry=w===A1?ry1:ry2,gs=ry-10;return Math.max(0,y<gs?eq0:y<ry?eq0-drop*(y-gs)/10:eq0-drop)},glideOn=(w,y)=>drop>0&&y>=(w===A1?ry1:ry2)-10,
    end=Math.max(Y0+(+c.lifeTo-+c.age1),Y0+(+c.lifeTo-+c.age2)),dfy=dfyO??retDebtFreeYear();
  const st=S.settings||{},inc1=+st.income?.[A1]||0,inc2=+st.income?.[A2]||0,attack=attackO??+((st.plan||[]).find(p=>p.id==='attack')?.amount||0);
  const T=retTarget(c),adjC=a=>1+(a<65?-.072:.084)*Math.abs(a-65),adjO=a=>1+.072*Math.max(0,Math.min(70,a)-65);
  const PN={[A1]:pensionFor(A1,c),[A2]:pensionFor(A2,c)};if(start!=null)for(const w of [A1,A2])if(PN[w]?.dc)PN[w]=PN[w].db?{...PN[w],dc:false}:null;
  const pools=start!=null?null:retPools(),W=SOLO()?[A1]:[A1,A2],K=['rr','tf','nr'];
  const mixOk=c.__mix&&W.some(w=>K.some(k=>c.__mix[w]?.[k]>0)),B={};
  for(const w of W){B[w]={};for(const k of K)B[w][k]=start!=null?{g:start*(mixOk?(c.__mix[w][k]||0):(k==='rr'?.5:0)),s:0}:{...pools.B[w][k]}}
  for(const w of W)if(PN[w]?.dc)B[w].rr.g+=PN[w].poolBal||0;
  const bal=(w,k)=>B[w][k].g+B[w][k].s,tot=()=>W.reduce((a,w)=>a+K.reduce((b,k)=>b+bal(w,k),0),0);
  const take=(w,k,amt)=>{const o=B[w][k];const a1=Math.min(o.g,amt);o.g-=a1;const a2=Math.min(o.s,amt-a1);o.s-=a2;return a1+a2};
  const takeAll=(k,amt)=>{const tb=W.reduce((a,w)=>a+bal(w,k),0);if(tb<=0)return {[A1]:0,[A2]:0};const r={};for(const w of W)r[w]=take(w,k,amt*bal(w,k)/tb);return r};
  let out=[],runOut=null,atRetire=null,mix=null,taxSum=0,clawSum=0,clawYears=0,firstWdRate=null,rows=[],maxTaxable=0;
  for(let y=Y0;y<=end;y++){const age={[A1]:+c.age1+(y-Y0),[A2]:+c.age2+(y-Y0)},wk={[A1]:y<ry1,[A2]:y<ry2},fr=start==null&&y===Y0?(12-now.getMonth())/12:1;
    /* growth */
    for(const w of W)for(const k of K){B[w][k].g*=Math.pow(1+rG,fr);B[w][k].s*=Math.pow(1+rS,fr)}
    /* glide path: from 10 years before each person retires, rebalance toward the safer retirement mix, then hold it */
    for(const w of W)if(glideOn(w,y)||(start!=null&&drop===0&&y===Y0)){const e=eqAt(w,y);for(const k of K){const o=B[w][k],t=o.g+o.s;o.g=t*e;o.s=t*(1-e)}}
    if(c.downsize&&age[A1]===+c.downAge){const e=eqAt(A1,y);B[A1].nr.g+=+c.downAmount*e;B[A1].nr.s+=+c.downAmount*(1-e)} /* home sale proceeds are tax-free; invested outside registered accounts */
    /* saving while working */
    if(start==null){for(const w of W){if(!wk[w])continue;const e=retEsopFor(w,y);for(const k of K)B[w][k].g+=e[k]*fr;if(PN[w]?.dc&&PN[w].annual){const e=eqAt(w,y);B[w].rr.g+=PN[w].annual*fr*e;B[w].rr.s+=PN[w].annual*fr*(1-e)}}
      if(wk[A1]||wk[A2]){let m=(+c.saveMonthly+extra)*12;if(c.afterDebt&&y>=dfy)m+=attack*12;if(y>=+c.raiseYear)m+=+c.raiseExtra*12;m*=fr;
        const sh=wk[A1]&&wk[A2]?{[A1]:inc1/((inc1+inc2)||1),[A2]:inc2/((inc1+inc2)||1)}:wk[A1]?{[A1]:1,[A2]:0}:{[A1]:0,[A2]:1},to=c.saveTo||'split';
        for(const w of W){const a=m*sh[w],e=eqAt(w,y),put=(k,x)=>{B[w][k].g+=x*e;B[w][k].s+=x*(1-e)};if(to==='rrsp')put('rr',a);else if(to==='tfsa')put('tf',a);else{put('rr',a/2);put('tf',a/2)}}}}
    /* spending once anyone is retired */
    let need=0;if(!wk[A1]||!wk[A2]){need=T;if(wk[A2])need=Math.max(0,T-inc2*12);if(wk[A1])need=Math.max(0,T-inc1*12)}
    need*=fr;
    if(need>0||W.some(w=>!wk[w]&&bal(w,'rr')>0&&(rrifMin(age[w])>0||melt))){
      const inc={},oas={},elig={},split={};
      for(const w of W){if(wk[w]){inc[w]=0;oas[w]=0;elig[w]=0;split[w]=0;continue}const ry=w===A1?ry1:ry2,P=PN[w];
        const cpp=age[w]>=cppAge?(w===A1?+c.cpp1:+c.cpp2)*12*adjC(cppAge):0,o=age[w]>=oasAge?+c.oas*12*adjO(oasAge):0,db=P?.db&&P.annualAt?P.annualAt*(P.indexed?1:Math.pow(1+i,-(y-ry))):0;
        inc[w]=(cpp+o+db)*fr;oas[w]=o*fr;elig[w]=db*fr;split[w]=db*fr}
      const drawn={[A1]:{rr:0,tf:0,nr:0},[A2]:{rr:0,tf:0,nr:0}};
      /* RRIF minimums and meltdown draws */
      for(const w of W){if(wk[w])continue;let d=bal(w,'rr')*rrifMin(age[w]);if(melt&&age[w]<72){const room=Math.max(0,meltTo*fr-inc[w]);d=Math.max(d,room)}
        d=take(w,'rr',Math.min(d,bal(w,'rr')));drawn[w].rr+=d;inc[w]+=d;if(age[w]>=65){elig[w]+=d;split[w]+=d}}
      const taxNow=()=>householdTax(W.filter(w=>!wk[w]).map(w=>({inc:inc[w]+.2*drawn[w].nr,age:age[w],elig:elig[w],oas:oas[w],split:split[w]})));
      const cashNow=()=>W.reduce((a,w)=>a+inc[w]+drawn[w].nr+drawn[w].tf,0)-taxNow().tax;
      let short=need-cashNow();
      /* top up from non-registered, then RRSP/RRIF, then TFSA (solving for the tax on each extra dollar) */
      for(const k of ['nr','rr','tf']){if(short<=.5)break;const avail=W.reduce((a,w)=>a+bal(w,k),0);if(avail<=0)continue;
        const tryDraw=g=>{const tb=avail,add={};for(const w of W)add[w]=g*bal(w,k)/tb;const save={inc:{...inc},elig:{...elig},split:{...split},dr:W.map(w=>({...drawn[w]}))};
          for(const w of W){drawn[w][k]+=add[w];if(k==='rr'){inc[w]+=add[w];if(age[w]>=65){elig[w]+=add[w];split[w]+=add[w]}}}const cash=cashNow();
          Object.assign(inc,save.inc);Object.assign(elig,save.elig);Object.assign(split,save.split);W.forEach((w,j)=>drawn[w]=save.dr[j]);return cash};
        const base0=cashNow();let g;if(tryDraw(avail)-base0<short)g=avail;else{let lo=0,hi=avail;for(let n=0;n<28;n++){const m=(lo+hi)/2;tryDraw(m)-base0>=short?hi=m:lo=m}g=hi}
        const got=takeAll(k,g);for(const w of W){drawn[w][k]+=got[w];if(k==='rr'){inc[w]+=got[w];if(age[w]>=65){elig[w]+=got[w];split[w]+=got[w]}}}
        short=need-cashNow()}
      const tx=taxNow();taxSum+=tx.tax;clawSum+=tx.claw;if(tx.claw>1)clawYears++;
      for(const w of W)if(!wk[w])maxTaxable=Math.max(maxTaxable,inc[w]+.2*drawn[w].nr);
      const cash=cashNow(),surplus=cash-need;
      if(surplus>1){/* extra from RRIF minimums or meltdown: into TFSAs (up to $7,000 each a year), the rest stays invested */let left=surplus;for(const w of W){const a=Math.min(left,rv('tfsa.limit')*fr);B[w].tf.g+=a;left-=a}if(left>0)B[A1].nr.g+=left}
      if(short>1&&runOut==null&&need>0)runOut=age[A1];
      const wdTot=W.reduce((a,w)=>a+drawn[w].rr+drawn[w].nr+drawn[w].tf,0);
      if(firstWdRate==null&&need>0&&!wk[A1]){const t0=tot()+wdTot;firstWdRate=t0>0?wdTot/t0:null}
      rows.push({y,a1:age[A1],need,tax:tx.tax,claw:tx.claw,rr:drawn[A1].rr+drawn[A2].rr,nr:drawn[A1].nr+drawn[A2].nr,tf:drawn[A1].tf+drawn[A2].tf,gov:W.reduce((a,w)=>a+(wk[w]?0:inc[w]-drawn[w].rr),0)})}
    const t=tot();
    if(y===ry1-1||(y===Y0&&ry1<=Y0)){atRetire=t;const m={};for(const w of W){m[w]={};for(const k of K)m[w][k]=t>0?bal(w,k)/t:0}mix=m}
    out.push({y,a1:age[A1],real:Math.max(0,t),rr:W.reduce((a,w)=>a+bal(w,'rr'),0),tf:W.reduce((a,w)=>a+bal(w,'tf'),0),nr:W.reduce((a,w)=>a+bal(w,'nr'),0)})}
  const last=out[out.length-1]||{rr:0,tf:0,nr:0},estate=Math.max(0,last.tf+last.nr+last.rr-personTax(last.rr,95).tax);
  return {points:out,atRetire:atRetire??out[0]?.real??0,runOut,ry1,ry2,dfy,T,pools:pools||{total:start,grow:start,safe:0,unvested:0},mix,taxSum,clawSum,clawYears,firstWdRate,rows,estate,maxTaxable,cppAge,oasAge,strategy:strat}}
function retNeeded(c){/* smallest savings at person 1's retirement (today's $) that pay the target to the end, with expected returns and today's account mix */
  const mix=retSim(c).mix;let lo=0,hi=40e6;
  const lasts=x=>{const cc={...c,age1:+c.ret1,age2:+c.age2+(+c.ret1-+c.age1),__age0:{[A1]:+c.age1,[A2]:+c.age2},__mix:mix};return retSim({...cc,saveMonthly:0,raiseExtra:0,afterDebt:false},{start:x}).runOut==null};
  for(let k=0;k<32;k++){const m=(lo+hi)/2;lasts(m)?hi=m:lo=m}return Math.round(hi/1000)*1000}
function retExtraNeeded(c,need){if(retSim(c).atRetire>=need)return 0;let lo=0,hi=50000;for(let k=0;k<30;k++){const m=(lo+hi)/2;retSim(c,{extra:m}).atRetire>=need?hi=m:lo=m}return Math.ceil(hi/10)*10}
function retWorkingAge(c){for(let a=+c.ret1;a<=72;a++){const cc={...c,ret1:a,ret2:+c.ret2+(a-+c.ret1)};if(retSim(cc).runOut==null)return a}return null}
let retSaveT=null,retDraft=null;
let retLiveT=null;
function retSet(k,v){if(k==='pension'){write('app/settings',{pension:v},true).catch(()=>{});return}retDraft={...(retDraft||retCfg()),[k]:v,v:3};delete retDraft.pension;if(k==='eqCustom')retDraft.followProfile=false;clearTimeout(retLiveT);retLiveT=setTimeout(()=>renderRetire(true),90);clearTimeout(retSaveT);retSaveT=setTimeout(async()=>{const {pension:_p,...d}=retDraft||{};retDraft=null;try{await write('app/settings',{retire:d},true)}catch(e){}},700)}
/* red flags, account mix, withdrawal plan comparison, CPP timing and checkpoints */
function retExtras(c,base,lo,need){const W=c.ret1,yrs=Math.max(0,W-c.age1),pc=v=>Math.round(v*100)+'%';
  const std=c.strategy==='meltdown'?retSim(c,{strategy:'standard'}):base,mel=c.strategy==='meltdown'?base:retSim(c,{strategy:'meltdown'});
  /* red flags */
  const F=[];const P=base.pools,ar=base.points.find(p=>p.y===base.ry1-1)||base.points[0];
  if(base.firstWdRate!=null&&base.firstWdRate>.045)F.push(['p-r',`In the first year of retirement you'd take out ${(base.firstWdRate*100).toFixed(1)}% of your savings. About 4% or less is the usual sustainable level.`]);
  if(lo.runOut!=null&&lo.runOut-W<20)F.push(['p-y',`If markets are poor, money runs out at ${lo.runOut}. The first years after retiring matter most: plan to hold 1–2 years of spending in cash at ${W}.`]);
  if(base.clawYears)F.push(['p-y',`OAS clawback in ${base.clawYears} year${base.clawYears===1?'':'s'} (about ${$m(base.clawSum)} in total) because income passes $${TAX26.oasThr.toLocaleString('en-CA')}.${c.strategy!=='meltdown'?' The RRSP meltdown below can lower it.':''}`]);
  if(P.total>10000&&P.bmo/P.total>.2)F.push(['p-y',`${pc(P.bmo/P.total)} of your retirement money is in ${[...new Set((S.esop||[]).map(e=>e.employer||'employer'))].join(' and ')} shares. One company doing badly would hurt both your job and your savings.`]);
  if(ar&&ar.real>500000&&ar.rr/ar.real>.7)F.push(['p-y',`About ${pc(ar.rr/ar.real)} of savings at ${W} would be in RRSPs, which are fully taxed when you take money out. Consider TFSA for new saving, or the RRSP meltdown.`]);
  const fl=F.map(([cl,t])=>`<div class="small" style="margin-top:6px"><span class="pill ${cl}" style="font-size:12px">${cl==='p-r'?'Fix':'Watch'}</span> ${esc(t)}</div>`);
  const flags=fl.length?`<div class="ret-flags">${fl[0]}${fl.length>1?`<details class="acc" data-acck="retflags" ${openAcc.has('retflags')?'open':''}><summary><b>${fl.length-1} more to watch</b></summary>${fl.slice(1).join('')}</details>`:''}</div>`:base.runOut!=null?'':'<p class="small" style="margin:10px 0"><b>No red flags.</b> <span class="muted">Withdrawal rate, OAS clawback, employer shares and poor markets all look fine.</span></p>';
  /* where the money is */
  const kinds=[['rr','RRSP / RRIF','fully taxed when taken out'],['tf','TFSA','tax-free'],['nr','Non-registered','only gains are taxed']],now=k=>P[k]||0;
  const esopNote=(S.esop||[]).filter(e=>esopMonthly(e).emp).map(e=>{const f=esopSplitFrac(e);return `${pname(e.person)}'s share plan: ${pc(f.own.rr)} RRSP, ${pc(f.own.tf)} TFSA${f.own.nr?`, ${pc(f.own.nr)} non-registered`:''} (yours); match ${e.matchAcct&&e.matchAcct!=='same'?'to '+e.matchAcct:'split the same way'}`}).join('. ');
  const where=`<details class="acc" data-acck="retwhere" ${openAcc.has('retwhere')?'open':''} style="margin-top:8px"><summary><b>Where the money is</b> <span class="small muted">RRSP ${shortM(now('rr'))} · TFSA ${shortM(now('tf'))} · other ${shortM(now('nr'))}</span></summary>
    <table class="chg"><thead><tr><th>Account type</th><th class="n">Today</th><th class="n">At ${W}</th></tr></thead><tbody>${kinds.map(([k,l,d])=>`<tr><td>${l}<div class="small muted">${d}</div></td><td class="n">${esc($m(now(k)))}</td><td class="n"><b>${esc($m(ar?.[k]||0))}</b></td></tr>`).join('')}</tbody></table>
    <p class="small muted" style="margin:6px 0 0">${esopNote?esc(esopNote)+'. ':''}FHSA (house money) and short-term savings are left out. New "other saving" goes to: ${c.saveTo==='rrsp'?'RRSP':c.saveTo==='tfsa'?'TFSA':'half RRSP, half TFSA'} (change it under Ages, saving and returns).</p></details>`;
  /* withdrawal plan */
  const cmp=(l,a,b,f,better)=>{const d=better(a,b);return `<tr><td>${l}</td><td class="n" data-l="Standard">${esc(f(a))}</td><td class="n" data-l="RRSP meltdown"><b>${esc(f(b))}</b>${d===1?' <span class="pill p-g">better</span>':d===-1?' <span class="pill p-r">worse</span>':''}</td></tr>`};
  const lastsF=s=>s.runOut!=null?'to '+s.runOut:'past '+c.lifeTo,lastsB=(a,b)=>{const x=a.runOut??999,y=b.runOut??999;return y>x?1:y<x?-1:0},lowB=(a,b)=>b<a-500?1:b>a+500?-1:0,highB=(a,b)=>b>a+500?1:b<a-500?-1:0;
  const plan=`<details class="acc" data-acck="retplan" ${openAcc.has('retplan')?'open':''} style="margin-top:8px"><summary><b>Withdrawal plan</b> <span class="small muted">${c.strategy==='meltdown'?'RRSP meltdown':'Standard order'}</span></summary>
    <div class="seg" style="margin:6px 0">${[['standard','Standard'],['meltdown','RRSP meltdown']].map(([k,l])=>`<a href="#" data-rstrat="${k}" class="${(c.strategy||'standard')===k?'on':''}">${l}</a>`).join('')}</div>
    <p class="small muted" style="margin:0 0 6px">${c.strategy==='meltdown'?`From ${W} until 71, each of you takes RRSP money up to <b>${$m(c.meltTo||58000)}</b> of taxable income a year (the low tax brackets), moving anything not spent into TFSAs. ${c.meltDelay!==false?'CPP and OAS start at 70 for bigger cheques for life (CPP +42%, OAS +36%).':''}`:'CPP, OAS and pensions first; RRIF minimums from 72; then non-registered money, then RRSP/RRIF, and TFSA last.'}</p>
    <table class="chg impact"><thead><tr><th></th><th class="n">Standard</th><th class="n">RRSP meltdown</th></tr></thead><tbody>
      ${cmp('Money lasts',std,mel,lastsF,lastsB)}${cmp('Tax over retirement',std.taxSum,mel.taxSum,$m,lowB)}${cmp('OAS clawed back',std.clawSum,mel.clawSum,$m,lowB)}${cmp(`Left at ${c.lifeTo}, after tax`,std.estate,mel.estate,$m,highB)}</tbody></table>
    ${c.strategy==='meltdown'?`<label class="small" style="display:block;margin:8px 0">Take RRSP money up to this taxable income a year: <b data-rv="meltTo">${$m(c.meltTo||58000)}</b><input type="range" min="30000" max="120000" step="1000" value="${c.meltTo||58000}" data-rk="meltTo" style="width:100%;min-height:28px"></label><label class="small" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-rk="meltDelay" ${c.meltDelay!==false?'checked':''} style="width:18px;min-height:0">Start CPP and OAS at 70</label>`:''}
    <p class="small muted" style="margin:6px 0 0">Amounts in today's dollars. Estimates with 2026 tax rules, not advice: a fee-only planner can confirm the best order.</p></details>`;
  /* CPP timing */
  const adj=a=>1+(a<65?-.072:.084)*Math.abs(a-65),be=(a,b)=>{const x=adj(a),y=adj(b);return y===x?null:(b*y-a*x)/(y-x)};
  const cppRows=[60,65,70].map(a=>({a,s:retSim(c,{cppAgeO:a})}));
  const cppT=`<details class="acc" data-acck="retcpp" ${openAcc.has('retcpp')?'open':''} style="margin-top:8px"><summary><b>When to start CPP</b> <span class="small muted">now: ${c.cppAge}</span></summary>
    <table class="chg"><thead><tr><th>Start at</th><th class="n">${esc(PPL().map(p=>p.name).join(' / '))} a month</th><th class="n">Money lasts · left at ${c.lifeTo}</th></tr></thead><tbody>${cppRows.map(({a,s})=>`<tr><td><b>${a}</b>${a===+c.cppAge?' <span class="pill">yours</span>':''}</td><td class="n">${esc($m(c.cpp1*adj(a)))} / ${esc($m(c.cpp2*adj(a)))}</td><td class="n">${esc(lastsF(s))} · ${esc(shortM(s.estate))}</td></tr>`).join('')}</tbody></table>
    <p class="small muted" style="margin:6px 0 0">Waiting from 65 to 70 pays off if you live past about <b>${Math.round(be(65,70))}</b>; starting at 60 instead of 65 comes out ahead only if you live to about <b>${Math.round(be(60,65))}</b> or less. Delaying usually suits a couple retiring with good savings: spend savings first, then get bigger inflation-protected cheques.</p></details>`;
  /* checkpoints */
  const ex=retExtraNeeded(c,need),track=ex?retSim(c,{extra:ex}):base,ages=[40,45,50,W].filter((a,j,A)=>a>+c.age1&&a<=W&&A.indexOf(a)===j);
  const chk=`<details class="acc" data-acck="retchk" ${openAcc.has('retchk')?'open':''} style="margin-top:8px"><summary><b>Checkpoints</b> <span class="small muted">savings to have along the way</span></summary>
    <table class="chg impact"><thead><tr><th>${esc(pposs(A1))} age</th><th class="n">On track needs</th><th class="n">Your plan</th></tr></thead><tbody>${ages.map(a=>{const t=track.points.find(p=>p.a1===a-1)||track.points.find(p=>p.a1===a),b=base.points.find(p=>p.a1===a-1)||base.points.find(p=>p.a1===a);const ok=b&&t&&b.real>=t.real*.98;
      return `<tr><td><b>${a}</b> <span class="small muted">(${b?.y+1||''})</span></td><td class="n" data-l="On track needs">${esc(shortM(t?.real||0))}</td><td class="n" data-l="Your plan"><b>${esc(shortM(b?.real||0))}</b> <span class="pill ${ok?'p-g':'p-y'}">${ok?'on track':'behind'}</span></td></tr>`}).join('')}</tbody></table>
    <p class="small muted" style="margin:6px 0 0">"On track" is the path that reaches ${shortM(need)} by ${W}${ex?` (your plan + ${$m(ex)}/month)`:''}. The app checks this every quarter.</p></details>`;
  return {flags,detail:where+plan+cppT+chk}}
function renderRetire(live){const el=$('#retBody');if(!el)return;if(!live&&$('#retTiles')&&document.activeElement?.closest?.('#retBody input'))live=true;const c=retCur(),base=retSim(c),RW=retRange(c),lo=retSim(c,{rOff:-RW}),hi=retSim(c,{rOff:RW}),need=retNeeded(c),pct=need?Math.round(base.atRetire/need*100):100;
  const X=retExtras(c,base,lo,need);
  const extra=retExtraNeeded(c,need),age=base.runOut!=null?retWorkingAge(c):null,T=base.T;
  if(!(budgetNums().income>0)&&!(base.pools.total>0)&&!(need>0)&&!live){$('#sumRet').textContent='add your pay to start';el.innerHTML='<p style="margin:0 0 6px"><b>Add your pay and savings to see if you\'re on track.</b></p><p class="small muted" style="margin:0 0 12px">The plan needs what you bring home and anything you\'ve already saved. It takes about two minutes.</p><div class="chips"><a class="btn pri" href="#budget">Add your pay</a><a class="btn" href="#invest">Add savings or a pension</a></div>';return}
  $('#sumRet').textContent=`${Math.min(pct,999)}% on track · ${pname(A1)} ${c.ret1} in ${base.ry1}`;
  const short=base.runOut!=null,yrsIn=short?base.runOut-+c.ret1:null;
  const tiles=[['t1',`You'll have at ${c.ret1}`,shortM(base.atRetire),`share plan ${$m(esopTotalMonthly())}/mo${+c.saveMonthly?` + ${$m(c.saveMonthly)}/mo other saving`:''}${c.afterDebt&&planExtra()?` + ${$m(planExtra())}/mo from ${base.dfy}`:''}, plus growth`],
    ['t2',`You need at ${c.ret1}`,shortM(need),`to spend ${shortM(T)} a year after tax until ${c.lifeTo}, with CPP, OAS and pensions`],
    [short?'t4':'t3',short?'Money runs out at':'Money lasts',short?'Age '+base.runOut:'Past '+c.lifeTo,short?`only ${yrsIn} year${yrsIn===1?'':'s'} after ${pname(A1)} retires`:'with expected returns']];
  const tip=pct>=100?`You're on track. Keep the share plan going${+c.saveMonthly?` and saving ${$m(c.saveMonthly)}/month`:''}${c.afterDebt?(S.debts.some(d=>(+d.balance||0)>0)?', plus your debt payments once those debts are gone ('+base.dfy+')':''):''}.`:`To stay on track: save about <b>${$m(extra)}/month more</b>${age?`, or retire at <b>${age}</b> instead of ${c.ret1}`:''}${c.mode==='income'?', or plan to spend less in retirement':''}.`;
  const sl=(k,label,min,max,step,fmt)=>`<label class="small" style="display:block;margin:8px 0">${label}: <b data-rv="${k}">${fmt(c[k])}</b><input type="range" min="${min}" max="${max}" step="${step}" value="${c[k]}" data-rk="${k}" style="width:100%;min-height:28px"></label>`;
  const money=v=>$m(v),yrs=v=>v,pctf2=v=>v+'%';
  if(live&&$('#retTiles')){if($('#retHead'))$('#retHead').outerHTML=`<div class="phead" id="retHead"><div class="v">${pct>=100?'On track':Math.min(pct,999)+'% on track'}</div><div class="meter" style="height:8px;margin-top:8px"><i style="width:${Math.min(100,pct)}%;background:#0f766e"></i></div></div>`;$('#retTiles').innerHTML=tiles.map(t=>`<div><b>${esc(t[2])}</b><small>${esc(t[1])}</small></div>`).join('');$('#retTip').innerHTML=tip;if($('#retExtras'))$('#retExtras').innerHTML=X.detail;if($('#retFlags'))$('#retFlags').innerHTML=X.flags;Object.keys(c).forEach(k=>{const b=document.querySelector(`[data-rv="${k}"]`);if(b)b.textContent=({ret1:yrs,ret2:yrs,lifeTo:yrs,cppAge:yrs,oasAge:yrs,downAge:yrs,returnPct:pctf2,safePct:pctf2,inflation:pctf2,taxPct:pctf2,meltTo:money}[k]||money)(c[k])});retChart(lo,base,hi,need,c);return}
  const hd=`<div class="phead" id="retHead"><div class="v">${pct>=100?'On track':Math.min(pct,999)+'% on track'}</div><div class="meter" style="height:8px;margin-top:8px"><i style="width:${Math.min(100,pct)}%;background:#0f766e"></i></div></div>`;
  el.innerHTML=`${hd}<p style="margin:10px 0 14px" id="retTip">${tip}</p><div class="ct3" id="retTiles">${tiles.map(t=>`<div><b>${esc(t[2])}</b><small>${esc(t[1])}</small></div>`).join('')}</div>
   <div class="fig" style="min-height:220px"><svg id="retChart" aria-label="Retirement savings by age"></svg></div>
   <div class="chips small" style="margin:6px 0 12px"><span><span class="sw" style="display:inline-block;background:#3157ff;vertical-align:middle"></span> Expected</span><span><span class="sw" style="display:inline-block;background:#3fbf5f;vertical-align:middle"></span> Good years (+${RW}%)</span><span><span class="sw" style="display:inline-block;background:#ff5d73;vertical-align:middle"></span> Poor years (−${RW}%)</span><span><span class="sw" style="display:inline-block;background:#ffb703;vertical-align:middle"></span> Needed at ${c.ret1}</span></div>
   <div id="retFlags">${X.flags}</div>
   <h3 class="ret-h">Change the plan</h3>
   ${subfold('ret-spend','What you\'ll spend each year',`<div style="margin-top:8px"><div class="seg" style="margin:0 0 6px">${[['income','Live on now'],['lifestyle','Actual spending'],['custom','Custom']].map(([k,l])=>`<a href="#" data-rmode="${k}" class="${c.mode===k?'on':''}">${l}</a>`).join('')}</div><p class="small muted" style="margin:0 0 6px">${c.mode==='income'?(()=>{const b=budgetNums();return `Take-home today minus what goes to debt payments and savings: ${$m(b.income*12)} − ${$m(b.debt*12)} debt − ${$m((b.plan-(esopBudgetClash()?.inv||0))*12)} savings & extra debt = <b>${$m(retLivingNow())}/yr</b> after tax, kept up with inflation. Those payments stop once debts are gone, so you won't need them in retirement.`})():c.mode==='lifestyle'?`What you spend today on bills and everyday life, ${$m(retLifestyle())}/yr (includes rent: once a home is paid off this drops).`:'Pick your own yearly amount (after tax, today\'s dollars).'}</p>${c.mode==='custom'?sl('custom','Yearly spending in retirement',40000,400000,5000,money):''}</div>`,`${shortM(T)} · ${c.mode==='income'?'live on now':c.mode==='lifestyle'?'actual spending':'custom'}`)}
   <details class="acc" data-acck="retvars" ${openAcc.has('retvars')?'open':''}><summary><b>Ages, saving and returns</b></summary><div class="grid g2" style="margin-top:6px"><div>
     ${sl('ret1',`${pname(A1)} retires at`,45,70,1,yrs)}${SOLO()?'':sl('ret2',`${pname(A2)} retires at`,45,70,1,yrs)}${sl('lifeTo','Plan until age',85,100,1,yrs)}
     <p class="small" style="margin:6px 0">🔁 Share plan: <b>${$m(esopTotalMonthly())}/month</b> (you + match), every payday until you retire or leave. Set in Wealth → Investments.</p>${sl('saveMonthly','Other retirement saving now, a month (RRSP, TFSA…)',0,15000,50,money)}<label class="small" style="display:block;margin:8px 0">Other saving goes to<select data-rk="saveTo" style="margin-top:2px">${[['split','Half RRSP, half TFSA'],['rrsp','RRSP (tax refund now, taxed later)'],['tfsa','TFSA (tax-free later)']].map(([v,l])=>`<option value="${v}" ${(c.saveTo||'split')===v?'selected':''}>${l}</option>`).join('')}</select></label>${sl('raiseExtra',`Extra saving after an expected raise (from ${c.raiseYear}), a month`,0,20000,100,money)}
     <label class="small" style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" data-rk="afterDebt" ${c.afterDebt?'checked':''} style="width:18px;min-height:0">Move today's debt payments to retirement saving once the cards and CRA are paid off (${base.dfy})</label>
   </div><div>
     ${(()=>{const eq=retEq(c),fp=c.followProfile!==false,rp=riskProfile();c.eqCustom=eq;return `<div class="fhelp small" style="margin:0 0 6px"><b>Mix for new savings: ${eq}% stocks</b> · ${fp?(rp?`from your ${esc(rp.name)} profile`:'default 80% until you take the 4-question quiz in Wealth → Research'):`you changed this <button type="button" class="ghost small" id="retUseProf" style="min-height:26px;padding:0 10px">Use my profile (${retProfEq()}%)</button>`}<br>Overall that's about <b>${retBlend(c)}% a year</b>${c.glide!==false&&+c.glideDrop?`, shifting to ${Math.max(0,eq-(+c.glideDrop))}% stocks (${retBlend(c,Math.max(0,eq-(+c.glideDrop)))}% a year) over the 10 years before you retire`:''}.</div>`})()}
     ${sl('eqCustom','Stocks in new savings',0,100,5,v=>v+'%')}
     <label class="small" style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" data-rk="glide" ${c.glide!==false?'checked':''} style="width:18px;min-height:0">Shift to safer investments in the 10 years before retiring</label>
     ${c.glide!==false?sl('glideDrop','Fewer stocks by retirement',0,40,5,v=>v+' points'):''}
     ${sl('returnPct','Stocks & funds return',4,10,0.1,pctf2)}${sl('safePct','Savings, bonds & GICs return',0,6,0.1,pctf2)}${sl('inflation','Inflation',1,5,0.1,pctf2)}<p class="small muted" style="margin:6px 0">Tax is worked out each year with 2026 federal + Ontario rates, pension splitting from 65 and the OAS clawback.</p>
     ${sl('cppAge','Canada Pension Plan (CPP) starts at',60,70,1,yrs)}${sl('oasAge','Old Age Security (OAS) starts at',65,70,1,yrs)}
     ${sl('cpp1',`${pposs(A1)} CPP at 65 (a month, today's $)`,0,Math.round(CPP_MAX65),10,money)}${SOLO()?'':sl('cpp2',`${pposs(A2)} CPP at 65 (a month)`,0,Math.round(CPP_MAX65),10,money)}
     <label class="small" style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" data-rk="downsize" ${c.downsize?'checked':''} style="width:18px;min-height:0">Downsize the home later</label>
     ${c.downsize?sl('downAge',`Downsize at ${pposs(A1)} age`,55,85,1,yrs)+sl('downAmount','Money freed up (today\'s $)',0,1500000,25000,money):''}
   </div></div>
   <p class="small muted">CPP maximum at 65 is $${CPP_MAX65.toLocaleString('en-CA')}/month and OAS up to $${OAS_MAX65}/month (Canada.ca, 2026). CPP shrinks 7.2% a year if taken before 65 and grows 8.4% a year after; OAS grows 7.2% a year if delayed. With high retirement income, part of OAS may be clawed back. Estimates only, not advice.</p></details>
   ${pensionHTML(c)}
   <h3 class="ret-h">Look closer</h3>
   <div id="retExtras">${X.detail}</div>
   ${(()=>{const M=retMixCheck(c);if(!M)return '';const col=Math.abs(M.diff)<=10?'#3fbf5f':'#ffb703';return `<details class="acc" id="retMix" data-acck="retmix" ${openAcc.has('retmix')?'open':''}><summary><b>Your mix of investments</b> <span class="small muted">${M.hold}% stocks${Math.abs(M.diff)<=10?'':M.diff>10?', more than your profile':', less than your profile'}</span></summary><p class="small" style="margin:6px 0 0"> ${esc(M.profName)} ${M.prof}% stocks · you hold <b>${M.hold}%</b>${M.bmoPct?` (${M.bmoPct}% is ${esc(empText())} shares, one company, counted as stocks)`:''}.<br><span class="small">${M.diff>10?`More stocks than your profile: bigger ups and downs. The projection keeps what you hold today, puts new money in at ${M.prof}%, and shifts everything safer in the 10 years before retiring.`:M.diff<-10?`Fewer stocks than your profile: steadier, but slower growth. New money goes in at ${M.prof}% in the projection.`:'Close to your profile. Nothing to change.'}${M.bmoPct>=20?' Having a fifth or more in one company is a risk on its own: if that company has a bad stretch, so does this plan.':''}</span></p></details>`})()}
   <details class="subfold" data-sf="ret-how" ${SUBF.has('ret-how')?'open':''}><summary>How this is worked out</summary><p class="small muted" style="margin:8px 0 0">${tiles.map(t=>`<b>${esc(t[1])}:</b> ${esc(t[3])}.`).join(' ')}</p><p class="small muted" style="margin:6px 0 0">All amounts are in today's money (what they'd buy now). Today's investments: <b>${$m(base.pools.total)}</b>${base.pools.safe?` (${$m(base.pools.grow)} in stocks/funds at ${c.returnPct}%, ${$m(base.pools.safe)} in savings/GICs at ${c.safePct??3}%)`:` (all in stocks/funds at ${c.returnPct}% a year)`}${base.pools.unvested?`, incl. ${$m(base.pools.unvested)} unvested shares`:''}; FHSA (house money) is left out. On their own they'd be about <b>${shortM(base.pools.grow*Math.pow(1+c.returnPct/100,Math.max(0,c.ret1-c.age1))/Math.pow(1+c.inflation/100,Math.max(0,c.ret1-c.age1))*1+base.pools.safe*Math.pow((1+(c.safePct??3)/100)/(1+c.inflation/100),Math.max(0,c.ret1-c.age1)))}</b> by ${c.ret1} from growth alone. Tap the chart to see any year.</p></details>
   <div class="row" style="margin-top:10px"><button type="button" class="ghost" id="retReset">Reset to my data</button></div>`;
  retChart(lo,base,hi,need,c);retSyncGoal(need,c,base)}
const shortM=v=>v>=1e6?'$'+(v/1e6).toFixed(v>=1e7?0:1)+'M':v>=1e3?'$'+Math.round(v/1e3)+'k':'$'+Math.round(v);
function retChart(lo,base,hi,need,c){const s=$('#retChart');if(!s)return;const W=s.clientWidth||640,H=s.clientHeight||240,P={l:58,r:12,t:16,b:26};
  const n=base.points.length,mx=Math.max(need,...[lo,base,hi].flatMap(d=>d.points.map(p=>p.real)),1)*1.08;
  const x=i=>P.l+i/Math.max(1,n-1)*(W-P.l-P.r),y=v=>P.t+(1-v/mx)*(H-P.t-P.b),ri=base.points.findIndex(p=>p.y===base.ry1),oi=base.points.findIndex(p=>p.y===base.ry2);
  const path=d=>d.points.map((p,i)=>`${i?'L':'M'}${x(i).toFixed(1)},${y(p.real).toFixed(1)}`).join('');
  const band=hi.points.map((p,i)=>`${i?'L':'M'}${x(i).toFixed(1)},${y(p.real).toFixed(1)}`).join('')+lo.points.map((p,i)=>[i,p]).reverse().map(([i,p])=>`L${x(i).toFixed(1)},${y(p.real).toFixed(1)}`).join('')+'Z';
  const area=path(base)+`L${x(n-1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z`;
  s.innerHTML=`<defs><linearGradient id="rgA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3157ff" stop-opacity=".45"/><stop offset="1" stop-color="#8b5cf6" stop-opacity="0"/></linearGradient>
     <linearGradient id="rgL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#00b8a9"/><stop offset=".5" stop-color="#3157ff"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient>
     <linearGradient id="rgB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fbf5f" stop-opacity=".22"/><stop offset="1" stop-color="#ff5d73" stop-opacity=".22"/></linearGradient></defs>`+
   (ri>=0?`<rect x="${x(ri)}" y="${P.t}" width="${W-P.r-x(ri)}" height="${H-P.t-P.b}" fill="#ffb703" opacity=".07"/>${W>=560?`<text x="${W-P.r-6}" y="${P.t+12}" text-anchor="end" font-size="12" fill="#ffb703" opacity=".9">Retired: living on savings</text>`:''}`:'')+
   [0,.5,1].map(f=>`<line x1="${P.l}" x2="${W-P.r}" y1="${y(mx/1.08*f)}" y2="${y(mx/1.08*f)}" stroke="currentColor" opacity=".1"/><text x="${P.l-6}" y="${y(mx/1.08*f)+4}" text-anchor="end" font-size="12" fill="currentColor" opacity=".6">${esc(shortM(mx/1.08*f))}</text>`).join('')+
   (ri>=0?`<line x1="${x(ri)}" x2="${x(ri)}" y1="${P.t}" y2="${H-P.b}" stroke="#ffb703" opacity=".7" stroke-dasharray="4 4"/><text x="${x(ri)-4}" y="${H-P.b-6}" text-anchor="end" font-size="12" font-weight="700" fill="#ffb703">${esc(pname(A1))} ${c.ret1}</text>`:'')+
   (oi>=0&&oi!==ri?`<line x1="${x(oi)}" x2="${x(oi)}" y1="${P.t}" y2="${H-P.b}" stroke="#ff5dbb" opacity=".6" stroke-dasharray="2 4"/><text x="${x(oi)+4}" y="${H-P.b-6}" font-size="12" font-weight="700" fill="#ff5dbb">${esc(pname(A2))} ${c.ret2}</text>`:'')+
   `<path d="${band}" fill="url(#rgB)"/><path d="${area}" fill="url(#rgA)"/>
   <path d="${path(hi)}" fill="none" stroke="#3fbf5f" stroke-width="2.2" stroke-linejoin="round"/><path d="${path(lo)}" fill="none" stroke="#ff5d73" stroke-width="2.2" stroke-linejoin="round"/>
   <path d="${path(base)}" fill="none" stroke="url(#rgL)" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>`+
   (ri>=0?`<line x1="${x(ri)-18}" x2="${x(ri)+18}" y1="${y(need)}" y2="${y(need)}" stroke="#ffb703" stroke-width="3"/><circle cx="${x(ri)}" cy="${y(need)}" r="7" fill="#ffb703" stroke="#fff" stroke-width="2"/><text x="${x(ri)+12}" y="${y(need)+4}" font-size="12" font-weight="700" fill="#ffb703">Need ${esc(shortM(need))}</text>`:'')+
   `<text x="${P.l}" y="${H-6}" font-size="12" fill="currentColor" opacity=".6">${esc(pname(A1))} ${base.points[0]?.a1} (${base.points[0]?.y})</text><text x="${W-P.r}" y="${H-6}" text-anchor="end" font-size="12" fill="currentColor" opacity=".6">${esc(pname(A1))} ${base.points[n-1]?.a1}</text>`;
  chartHover(s,{xs:base.points.map((p,i)=>x(i)),top:P.t,bottom:H-P.b,label:i=>{const p=base.points[i];return `${p.y} · ${pname(A1)} ${p.a1}${SOLO()?'':`, ${pname(A2)} ${p.a1-(+c.age1-+c.age2)}`}`},
    series:[{name:'Good years',color:'#3fbf5f',vals:hi.points.map(p=>p.real),y},{name:'Expected',color:'#3157ff',vals:base.points.map(p=>p.real),y},{name:'Poor years',color:'#ff5d73',vals:lo.points.map(p=>p.real),y}]})}
let retGoalT=null;
function retSyncGoal(need,c,base){clearTimeout(retGoalT);retGoalT=setTimeout(async()=>{if(!S.canWrite||!db)return;const g=S.goals.find(x=>x.id==='retire'),now=retSavingsNow(),want={name:`Retirement (${pname(A1)} ${c.ret1} in ${base.ry1}${SOLO()?'':`, ${pname(A2)} ${c.ret2} in ${base.ry2}`})`,target:need,current:now,due:`${base.ry1}-01-01`,kind:'retirement',note:'Target in today\'s dollars, from the retirement planner'};
  if(g&&g.name===want.name&&Math.abs((+g.target||0)-need)<Math.max(1000,need*.01)&&Math.abs((+g.current||0)-now)<500)return;try{await write('goals/retire',want)}catch(e){}},1500)}
document.addEventListener('input',e=>{const k=e.target.dataset?.rk;if(!k||e.target.type!=='range')return;retSet(k,+e.target.value)});
document.addEventListener('change',e=>{const k=e.target.dataset?.rk;if(e.target.type==='range'&&['eqCustom','glideDrop','returnPct','safePct'].includes(k))setTimeout(()=>{if(!document.activeElement?.closest?.('#retBody input[type=range]'))renderRetire()},800)});
document.addEventListener('change',e=>{const k=e.target.dataset?.rk;if(!k)return;if(e.target.type==='checkbox'){retSet(k,e.target.checked);setTimeout(()=>renderRetire(),20)}else if(e.target.tagName==='SELECT'){retSet(k,e.target.value);setTimeout(()=>renderRetire(),20)}});
document.addEventListener('click',e=>{const m=e.target.closest('[data-rstrat]');if(!m)return;e.preventDefault();retSet('strategy',m.dataset.rstrat);setTimeout(()=>renderRetire(),20)});
document.addEventListener('click',e=>{if(e.target.closest('#retUseProf')){retSet('followProfile',true);setTimeout(()=>renderRetire(),120);return}const m=e.target.closest('[data-rmode]');if(m){e.preventDefault();retSet('mode',m.dataset.rmode);if(m.dataset.rmode==='custom'&&!retCfg().custom)retSet('custom',retTarget(retCfg()));setTimeout(()=>renderRetire(),20);return}
  if(e.target.closest('#retReset')){const c0=retCfg(),before={...(S.settings?.retire||{})};retDraft=null;clearTimeout(retSaveT);
    /* the pension details are kept: they live outside the what-ifs. Keep a copy in the pension field first, for households not moved over yet */
    (async()=>{try{if(!S.settings?.pension&&before.pension)await write('app/settings',{pension:before.pension},true);await write('app/settings',{retire:{v:4,age1:c0.age1,age2:c0.age2}},true);renderRetire();
      offerUndo('Back to your own numbers (pension details kept)',async()=>{await write('app/settings',{retire:before},true);renderRetire()})}catch(err){toast('Could not reset')}})();return}});

/* ---------- Workplace pensions: estimated from T4 boxes 20/50/52, replaced by the annual statement when you add one ---------- */
function t4Pension(w){const by={};for(const s of S.slips||[]){if(s.person!==w||s.type!=='T4')continue;const y=String(s.year),b=s.boxes||{},e=by[y]=by[y]||{y,pa:0,rpp:0,reg:'',issuer:''};
    e.pa+=+b['52']||0;e.rpp+=+b['20']||0;if(b['50'])e.reg=String(b['50']);if(s.issuer)e.issuer=s.issuer}
  const years=Object.values(by).filter(e=>e.pa>0||e.rpp>0).sort((a,b)=>a.y<b.y?-1:1);return {years,last:years[years.length-1]||null}}
/* Pension funds held in Investments: an account with "Pension", "DC" or "RPP" in its name (a LIRA/LIF is separate: an old pension moved out). */
const penAcct=a=>/\bpension\b|\bDC\b|\bRPP\b/i.test(a||'')&&!/\bLIRA\b|\bLIF\b/i.test(a||''),liraAcct=a=>/\bLIRA\b|\bLIF\b/i.test(a||'');
const penHold=(w,pid='main')=>(S.holdings||[]).filter(h=>pid==='main'?((h.pension===w&&(!h.penPlan||h.penPlan==='main'))||(penAcct(h.account)&&!h.pension&&acctOwner(h.account)===w)):(h.pension===w&&h.penPlan===pid));
const liraHold=w=>(S.holdings||[]).filter(h=>liraAcct(h.account)&&acctOwner(h.account)===w);
const PEN_TYPES=['db','dc','hybrid','lira'];
/* one plan */
function planFor(w,c,cfg,pid){const main=pid==='main',T=main?t4Pension(w):{years:[],last:null};if(cfg.off)return null;
  const type=PEN_TYPES.includes(cfg.type)?cfg.type:(main&&T.years.length?'dc':null);if(!type)return null;const gone=cfg.status==='left',part=t=>pensionPart(w,c,cfg,T,t,pid,gone);let P;
  if(type==='db'||type==='dc')P={...part(type),db:type==='db',dc:type==='dc',type};
  else if(type==='lira'){const lh=main?liraHold(w):[],held=lh.reduce((a,h)=>a+hVal(h),0);P={...part('dc'),type,dc:true,db:false,annual:0,balance:lh.length?Math.round(held):(cfg.balance!=null&&cfg.balance!==''?+cfg.balance:0),inInv:lh.length>0,inPools:lh.length>0}}
  else P={...part('db'),...part('dc'),type,db:true,dc:true};
  return {...P,pid,name:cfg.planName||cfg.name||'',status:gone?'left':'active'}}
/* all of a person's plans added up (parts keeps each one) */
function pensionFor(w,c){const m=(c.pension||{})[w]||{},L=[{id:'main',cfg:m},...(Array.isArray(m.others)?m.others:[]).map(o=>({id:o.id,cfg:o}))];
  const parts=L.map(p=>planFor(w,c,p.cfg,p.id)).filter(Boolean);if(!parts.length)return null;
  const dcs=parts.filter(p=>p.dc),dbs=parts.filter(p=>p.db),sum=(a,k)=>a.reduce((x,p)=>x+(+p[k]||0),0);
  const agg={dc:dcs.length>0,db:dbs.length>0,balance:sum(dcs,'balance'),annual:sum(dcs,'annual'),annualAt:sum(dbs,'annualAt'),annualFull:sum(dbs,'annualFull'),earned:sum(dbs,'earned'),perYear:sum(dbs,'perYear'),
    poolBal:dcs.filter(p=>!p.inPools).reduce((x,p)=>x+(+p.balance||0),0),invBal:dcs.filter(p=>p.inInv).reduce((x,p)=>x+(+p.balance||0),0),inInv:dcs.some(p=>p.inInv),parts};
  if(parts.length===1)return {...parts[0],...agg};
  return {...(parts.find(p=>p.pid==='main')||parts[0]),...agg,type:'multi',inPools:false,indexed:dbs.length?dbs.every(p=>p.indexed):false,normal:dbs[0]?.normal,red:dbs[0]?.red}}
function pensionPart(w,c,cfg,T,type,pid='main',gone=false){
  const age0=(c.__age0||{[A1]:+c.age1,[A2]:+c.age2})[w],retAge=w===A1?+c.ret1:+c.ret2,left=Math.max(0,retAge-age0),r=retBlend(c)/100,Y0=new Date().getFullYear(),lastPA=T.last?.pa||0;
  if(type==='dc'){const ph=penHold(w,pid),held=ph.reduce((a,h)=>a+hVal(h),0);
    const balance=ph.length?Math.round(held):cfg.balance!=null&&cfg.balance!==''?+cfg.balance:Math.round(T.years.reduce((a,e)=>a+e.pa*Math.pow(1+r,Math.max(0,Y0-1-+e.y)),0));
    const annual=gone?0:cfg.annual!=null&&cfg.annual!==''?+cfg.annual:Math.max(lastPA,+cfg.myContrib||0);return {type,balance,annual,inInv:ph.length>0,src:cfg.src||(T.years.length?'t4':'manual'),T}}
  const earned=cfg.earned!=null&&cfg.earned!==''?+cfg.earned:Math.round(T.years.reduce((a,e)=>a+(e.pa+600)/9,0)),perYear=gone?0:cfg.perYear!=null&&cfg.perYear!==''?+cfg.perYear:(lastPA?Math.round((lastPA+600)/9):0);
  const normal=+(cfg.normalAge||65),red=cfg.reduction!=null&&cfg.reduction!==''?+cfg.reduction:3,full=earned+perYear*left,cut=Math.min(1,red/100*Math.max(0,normal-retAge));
  return {type,earned,perYear,normal,red,indexed:!!cfg.indexed,annualFull:Math.round(full),annualAt:Math.round(full*(1-cut)),src:cfg.src||(T.years.length?'t4':'manual'),T}}
const PENQ={};let PENT=null;
const penApply=(P,w,pid,p)=>{const m={...(P[w]||{})};if(!pid||pid==='main')Object.assign(m,p);else m.others=(Array.isArray(m.others)?m.others:[]).map(o=>o.id===pid?{...o,...p}:o);P[w]=m};
function setPension(w,patch,pid='main'){const key=w+'~'+pid;PENQ[key]={...(PENQ[key]||{}),...patch};clearTimeout(PENT);PENT=setTimeout(async()=>{const q={...PENQ};for(const k in PENQ)delete PENQ[k];const P={...penStore()};for(const [k,p] of Object.entries(q)){const i=k.lastIndexOf('~');penApply(P,k.slice(0,i),k.slice(i+1),p)}try{await write('app/settings',{pension:P},true)}catch(e){}},400);
  /* show it right away */const L={...penStore()};penApply(L,w,pid,patch);S.settings={...(S.settings||{}),pension:L};clearTimeout(retLiveT);retLiveT=setTimeout(()=>renderRetire(true),90)}
/* a DC statement's funds become holdings in "<name> Pension", replacing the last statement's.
   Prices come from the statement (these funds don't trade on an exchange). Your cost vs the employer's is split by value. */
const penCls=nm=>/bond|income|fixed|money market|mortgage/i.test(nm)?'Bonds':/target|balanced|lifecycle|retirement 20|portfolio|growth fund|conservative|moderate/i.test(nm)?'All-in-one ETF':/canad/i.test(nm)?'Canadian stocks':/\bU\.?S\.?\b|american|s&p|nasdaq/i.test(nm)?'US stocks':/international|global|world|eafe|emerging|overseas/i.test(nm)?'International stocks':'Other';
const penNorm=t=>String(t||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(x=>x.length>2&&!/^(the|plan|plans|pension|pensions|retirement|savings|group|registered|and|for|inc|ltd|limited|canada|canadian)$/.test(x));
const penSame=(a,b)=>{const A=penNorm(a),B=penNorm(b);return !!A.length&&!!B.length&&A.some(x=>B.includes(x))};
/* 'main', another plan's id, or 'new' when the name matches none of the person's named plans */
function penMatch(w,nm){const m=penStore()[w]||{},mn=m.planName||m.employer||'';if(!nm)return 'main';
  if(mn&&penSame(mn,nm))return 'main';const o=penOthers(w).find(x=>penSame(x.planName||x.name,nm));if(o)return o.id;
  if(!mn&&!penOthers(w).length)return 'main';return 'new'}
async function savePensionFunds(w,funds,bal,you,emp,asOf,plan,pid='main'){const acct=pid==='main'?`${pname(w)} Pension`:`${pname(w)} Pension (${String(plan||penName(w,pid)||'other').slice(0,30)})`,old=penHold(w,pid),tot=you+emp,list=funds.length?funds:[{name:'Pension balance',units:1,price:bal,value:bal}];
  const sum=list.reduce((a,f)=>a+(f.value||f.units*f.price),0)||1,keep=new Set();
  for(const f of list){const v=f.value||f.units*f.price,share=v/sum,ex=old.find(h=>(h.label||'').toLowerCase()===f.name.toLowerCase()),id=ex?.id||uid();keep.add(id);
    const units=f.units||(f.price?v/f.price:1),price=f.price||(f.units?v/f.units:v);
    await write('holdings/'+id,{account:acct,pension:w,penPlan:pid,label:f.name,ticker:'',units:Math.round(units*10000)/10000,price:Math.round(price*10000)/10000,cost:tot?Math.round(tot*share*100)/100:0,mine:tot?Math.round(you*share*100)/100:null,currency:'CAD',market:'Manual',cls:penCls(f.name),priceAsOf:asOf||todayStr(),note:`From ${plan||'pension'} statement${asOf?' ('+asOf+')':''}`},!!ex)}
  for(const h of old)if(!keep.has(h.id)&&h.pension===w)await db.doc('holdings/'+h.id).delete();
  await savePlan(w,pid,{balance:'',src:'statement',asOf:asOf||todayStr()})}
/* the balance part of a pension (DC, the DC part of a hybrid, a LIRA) */
function penDCHTML(w,P,cfg,c,inp){const lira=P.type==='lira',ph=lira?(P.pid==='main'?liraHold(w):[]):penHold(w,P.pid||'main');
  const where=P.inInv?`<p class="small muted" style="margin:4px 0">From ${ph.length} holding${ph.length===1?'':'s'} in Investments (${esc([...new Set(ph.map(h=>h.account))].join(', '))}), counted once.</p>`:'';
  if(lira)return `<p class="small" style="margin:4px 0">About <b>${$m(P.balance)}</b>, locked in until 55 (then it can become a LIF paying an income). Nothing more goes in.</p>${where}${P.inInv?'':`<div class="grid g2">${inp('balance','LIRA balance now $',cfg.balance,1,P.balance)}</div><p class="small muted" style="margin:4px 0">Or add its statement under Investments to track the funds.</p>`}`;
  return `<p class="small" style="margin:4px 0">${!cfg.type||cfg.type==='unsure'?'Not sure which plan: counted as a <b>balance</b> (the lower, safer estimate). ':''}${P.db?'<b>Balance part:</b> about':'About'} <b>${$m(P.balance)}</b> now, with <b>${$m(P.annual)}/yr</b> going in until ${esc(pname(w))} retires.</p>${where}<div class="grid g2">${P.inInv?'':inp('balance','Balance now $ (from statement)',cfg.balance,1,P.balance)}${inp('annual','Going in per year $ (you + employer)',cfg.annual,1,P.annual)}</div>`}
const penSum=P=>P.db&&P.dc?$m(P.balance)+' + '+$m(P.annualAt)+'/yr':P.db?$m(P.annualAt)+'/yr':$m(P.balance);
function pensionHTML(c){
  /* one plan's block: pid 'main' is the person's first plan; others live in .others[] */
  const block=(w,pid)=>{const main=pid==='main',cfg=penCfg(w,pid),P=planFor(w,c,cfg,pid),T=main?t4Pension(w):{years:[]},key=main?w:`${w}~${pid}`,gone=cfg.status==='left',
      inp=(k,label,v,step=1,ph='')=>`<label class="small" style="display:block;margin:6px 0">${label}<input type="number" step="any" inputmode="decimal" data-pk="${key}.${k}" value="${v??''}" placeholder="${ph!==''?'estimate: '+Math.round(ph):''}" style="margin-top:2px"></label>`;
    const sel=(k,opts,v)=>`<select data-pk="${key}.${k}" style="max-width:220px">${opts.map(([val,lab])=>`<option value="${val}" ${v===val?'selected':''}>${lab}</option>`).join('')}</select>`;
    const typeSel=sel('type',[['unsure','Plan type: not sure'],['dc','Defined contribution (a balance)'],['db','Defined benefit (a set pension)'],['hybrid','Hybrid (both parts)'],['lira','Old pension moved to a LIRA'],...(main?[['none','No workplace pension']]:[])],cfg.off?'none':(cfg.type||'unsure'));
    const stSel=sel('status',[['active','Active (still there)'],['left','Left this job']],gone?'left':'active');
    const t4=main?(T.years.length?`From your T4s: ${T.years.map(e=>`${e.y} PA ${$m(e.pa)}${e.rpp?' (you paid '+$m(e.rpp)+')':''}`).join(' · ')}${T.last?.reg?` · plan no. ${esc(T.last.reg)}`:''}`:'No pension amounts on your T4s yet (box 52).'):'';
    const nm=cfg.planName||cfg.name||'';
    return `<div class="penplan"${main?'':' style="border-top:1px dashed var(--line,rgba(127,127,127,.3));margin-top:10px;padding-top:10px"'}>
     <div class="row" style="flex-wrap:wrap;gap:6px"><input type="text" data-pk="${key}.planName" value="${esc(nm)}" placeholder="${main?'Plan name (e.g. from the statement)':'Plan name'}" maxlength="60" style="flex:1 1 160px;min-width:0">${typeSel}${cfg.off?'':stSel}${main?'':`<button type="button" class="lbtn" data-penrm="${esc(w)}~${esc(pid)}">Remove</button>`}</div>
     ${gone&&!cfg.off?`<label class="small" style="display:block;margin:6px 0">Year you left<input type="number" step="1" inputmode="numeric" data-pk="${key}.leftYear" value="${cfg.leftYear??''}" style="margin-top:2px;max-width:120px"></label>`:''}
     ${main?`<p class="small muted" style="margin:4px 0">${esc(t4)}</p>`:''}
     ${cfg.off?'':!P?`<p class="small">${main?'Add a T4 or your pension statement to include it.':'Pick the plan type, or add its statement.'}</p>`:P.dc&&!P.db?penDCHTML(w,P,cfg,c,inp)
      :`${P.dc?penDCHTML(w,P,cfg,c,inp):''}<p class="small" style="margin:4px 0">${P.dc?'<b>Defined benefit part:</b> about':'About'} <b>${$m(P.annualAt)}/yr</b> from age ${w===A1?c.ret1:c.ret2}${P.annualAt<P.annualFull?` (${$m(P.annualFull)} at ${P.normal}, cut ${P.red}%/yr for retiring early)`:''}${P.indexed?', rising with inflation':', not indexed (shrinks with inflation)'}${gone?'. Nothing more is added since leaving':''}.</p><div class="grid g2">${inp('earned','Pension earned so far $/yr',cfg.earned,1,P.earned)}${gone?'':inp('perYear','Added each year $/yr',cfg.perYear,1,P.perYear)}${inp('normalAge','Normal retirement age',cfg.normalAge??65)}${inp('reduction','Early reduction %/yr',cfg.reduction??3,0.5)}</div><label class="small" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-pk="${key}.indexed" ${cfg.indexed?'checked':''} style="width:18px;min-height:0">Rises with inflation</label>`}
     ${main&&(!cfg.type||cfg.type==='unsure')&&!cfg.typeAsked&&(+cfg.myContrib||P)&&!cfg.off?`<p class="small" style="margin:6px 0"><b>${esc(cfg.planName||pposs(w)+' pension')}:</b> which kind is it? <button type="button" class="lbtn" data-pentype="db" data-penw="${esc(w)}">Defined benefit</button><button type="button" class="lbtn" data-pentype="dc" data-penw="${esc(w)}">Defined contribution</button><button type="button" class="lbtn" data-pentype="hybrid" data-penw="${esc(w)}">Hybrid</button><button type="button" class="lbtn" data-pentype="unsure" data-penw="${esc(w)}">Not sure</button></p>`:''}
     ${+cfg.myContrib?`<p class="small muted" style="margin:4px 0">${esc(pname(w))} puts in ${$m(+cfg.myContrib)}/yr (pay stub${cfg.myContribAsOf?', '+esc(cfg.myContribAsOf):''}).</p>`:''}
     ${P&&!cfg.off&&!penFresh(cfg)?`<p class="pennudge">${cfg.src==='statement'?`The last statement for this plan is from ${esc(cfg.asOf||'over a year ago')}.`:`This is an estimate from ${T.years.length?'T4s':''}${T.years.length&&+cfg.myContrib?' and ':''}${+cfg.myContrib?'pay stubs':''}${!T.years.length&&!+cfg.myContrib?'what you typed':''}.`} Add ${main&&!nm&&!penOthers(w).length?esc(pposs(w))+' latest':'the latest'} pension statement for an accurate number.</p>`:cfg.src==='statement'?`<p class="small muted" style="margin:4px 0">✅ From the pension statement${cfg.asOf?' ('+esc(cfg.asOf)+')':''}.</p>`:''}</div>`};
  const card=w=>{const P=pensionFor(w,c),m=penStore()[w]||{};
    return `<div class="drow" style="--k:${pcolor(w)}"><div class="row"><b>${esc(pname(w))}</b><span class="small muted">${P?penSum(P):''}</span></div>
     ${block(w,'main')}${m.off?'':penOthers(w).map(o=>block(w,o.id)).join('')}
     ${m.off?'':`<div class="penaddrow" style="margin-top:8px"><button type="button" class="lbtn" data-penadd="${esc(w)}">+ Add a pension plan</button>
      <div class="penaddf" data-penaddf="${esc(w)}" hidden style="margin-top:6px"><div class="grid g2"><label class="small">Plan name<input type="text" data-pnew="name" maxlength="60" placeholder="e.g. HOOPP, old employer plan"></label>
       <label class="small">Type<select data-pnew="type"><option value="db">Defined benefit (a set pension)</option><option value="dc">Defined contribution (a balance)</option><option value="hybrid">Hybrid (both parts)</option><option value="lira">Old pension moved to a LIRA</option></select></label>
       <label class="small">Status<select data-pnew="status"><option value="active">Active (still there)</option><option value="left">Left this job</option></select></label>
       <label class="small">Year left (if left)<input type="number" step="1" inputmode="numeric" data-pnew="leftYear"></label></div>
       <div class="row" style="justify-content:flex-start;gap:8px;margin-top:6px"><button type="button" class="go" data-penaddgo="${esc(w)}">Add plan</button><button type="button" class="lbtn" data-penaddx="${esc(w)}">Cancel</button><span class="small muted">Or add its statement below and it's filled in for you.</span></div></div></div>`}
     ${!m.off?(()=>{const kf=(S.files||[]).filter(f=>f.kind==='Pension & pay'&&(f.person||A1)===w).sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,3);return kf.length?`<p class="small" style="margin:6px 0">In Your documents: ${kf.map(f=>`<button type="button" class="lbtn" data-penreread="${esc(f.id)}">Read ${esc(f.name.length>28?f.name.slice(0,26)+'…':f.name)} again</button>`).join(' ')}</p>`:''})():''}</div>`};
/* a statement counts as recent for 15 months */
function penFresh(cfg){if(cfg.src!=='statement')return false;const d=Date.parse(cfg.asOf||'');return !isNaN(d)&&Date.now()-d<=456*864e5}
  return `<details class="acc" data-acck="retpen" ${openAcc.has('retpen')?'open':''} style="margin-top:8px"><summary><b>Workplace pensions</b> <span class="small muted">${PK().map(w=>{const P=pensionFor(w,c);return P?`${esc(pname(w))}: ${penSum(P)}`:''}).filter(Boolean).join(' · ')||'none yet'}</span></summary>
   ${PK().map(card).join('')}
   <div class="penwhich"><div class="pw best"><b>Best: annual pension statement</b>What the pension is worth, plan type and the employer's share</div><div class="pw"><b>Pay stub</b>Your contribution each pay and take-home pay only</div></div>
   <div class="row" style="margin-top:8px"><label class="small">Whose document<select id="penWho" style="margin-top:2px">${peopleOpts()}</select></label>
   <label style="display:flex;align-items:center;justify-content:center;min-height:44px;padding:0 14px;border-radius:12px;cursor:pointer;color:#fff;font-weight:700;background:linear-gradient(135deg,#3157ff,#8b5cf6);position:relative">📄 Add pension statement or paystub<input type="file" id="penIn" accept=".pdf,image/*" style="position:absolute;width:1px;height:1px;opacity:0"></label></div>
   <p class="small muted" id="penMsg" style="margin:6px 0 0">Find the statement on your employer's pension website, usually each spring. You approve every change.</p></details>`}
const PEN_PROMPT=`Read this Canadian document. It is either an annual workplace PENSION STATEMENT or a PAYSTUB. Return ONLY JSON:
{"docType":"pension statement|paystub|other","asOf":"YYYY-MM-DD","employer":"","planType":"DB|DC|hybrid|unknown","earnedAnnualPension":0,"addedThisYear":0,"normalRetirementAge":65,"earlyReductionPctPerYear":null,"indexed":null,"dcBalance":0,"employeeContribYear":0,"employerContribYear":0,"funds":[{"name":"","units":0,"price":0,"value":0}],"employeeContribTotal":0,"employerContribTotal":0,"payFrequency":"weekly|biweekly|semimonthly|monthly","grossPay":0,"netPay":0,"pensionDeduction":0,"pensionYTD":0,"pensionPlanName":"","payDate":"YYYY-MM-DD","esopDeduction":0}
Pension statement: earnedAnnualPension = yearly pension earned to date at normal retirement age (DB); dcBalance = account balance (DC); contributions are for the latest full year. funds = each investment fund in the DC account as listed (units, unit price, market value); empty if not listed. employeeContribTotal / employerContribTotal = total contributed since joining by the member and by the employer, if shown (include their investment earnings only if the statement doesn't separate them). A hybrid plan has both a DB pension and a DC balance: fill both parts. Paystub: amounts for THIS pay period only, except pensionYTD (year-to-date pension contributions, if shown); pensionPlanName = the pension line's name as printed. Use 0 or null when not shown. Never include SIN, account or member numbers.`;
async function readPensionDoc(file,who,again,auto){const fr=auto?{free:'reread'}:{};const w=who||$('#penWho')?.value||A1,msg=$('#penMsg');if(!sample){msg.textContent='Warren can\'t read files right now.';return}msg.textContent='Reading '+file.name+'…';
  const kept=again?Promise.resolve(null):keepOriginal(file,'Pension & pay',{person:w,year:String(new Date().getFullYear())});let r;
  try{if(/\.pdf$/i.test(file.name)||file.type==='application/pdf'){const txt=await pdfText(file);r=thinText(txt)?await sample.json(PEN_PROMPT,{images:await pdfPageImages(file,4),modelTier:'default',...fr}):await sample.json(PEN_PROMPT+'\n\nDOCUMENT TEXT:\n'+txt.slice(0,20000),{modelTier:'default',...fr})}
    else r=await sample.json(PEN_PROMPT,{images:await prepImages([file]),modelTier:'default',...fr})}catch(e){if(msg&&!auto)msg.textContent='Could not read '+file.name+': '+(e?.message||'error');return auto?'error':undefined}
  r=Array.isArray(r)?r[0]:r;await kept;if(!r){if(msg&&!auto)msg.textContent='Nothing found in that document.';return auto?'none':undefined}return applyPensionDoc(w,r,file.name,auto)}
let PENTYPE=null;
document.addEventListener('click',async e=>{const b=e.target.closest?.('[data-pentype]');if(!b)return;const w=b.dataset.penw||PENTYPE?.w;if(!w)return;const t=b.dataset.pentype;try{await savePension(w,{type:t,typeAsked:true});const m=$('#penMsg');if(m)m.innerHTML=`Saved: ${esc(pname(w))}'s pension is ${t==='db'?'a defined benefit plan':t==='dc'?'a defined contribution plan':'not sure yet (counted the safer way)'}. For what it's worth, add the annual pension statement.`}catch(err){toast('Could not save')}});
function applyPensionDoc(w,r,name,auto){const msg=$('#penMsg')||{set textContent(v){},set innerHTML(v){}},n=v=>v==null||v===''?null:+String(v).replace(/[^0-9.-]/g,'');
  /* automatic re-read: only offer the funds, and only from a pension statement that lists them */
  if(auto){if(!/pension/i.test(r.docType||''))return 'not-statement';const funds=(Array.isArray(r.funds)?r.funds:[]).map(f=>({name:String(f?.name||'').trim().slice(0,60),units:n(f?.units)||0,price:n(f?.price)||0,value:n(f?.value)||0})).filter(f=>f.name&&(f.value||f.units*f.price));
    if(!funds.length)return 'no-funds';const apid=penMatch(w,String(r.pensionPlanName||r.employer||'').trim());if(apid==='new')return 'no-funds';const bal=n(r.dcBalance)||funds.reduce((a,f)=>a+(f.value||f.units*f.price),0),asOf=String(r.asOf||todayStr()).slice(0,10);
    propose(`Found ${funds.length} fund${funds.length===1?'':'s'} in ${pposs(w)} pension statement`,`From ${name}${asOf?' ('+asOf+')':''}, already in Your documents. Add them to Investments, so the pension shows what it's invested in and is counted once. This read didn't count toward Warren's monthly limit.`,
      [{label:`${pname(w)}: pension funds in Investments`,from:'none',to:`${funds.length} fund${funds.length===1?'':'s'}, ${$m(bal)}`,fmt:'text',apply:async()=>{await savePensionFunds(w,funds,bal,n(r.employeeContribTotal)||0,n(r.employerContribTotal)||0,asOf,r.pensionPlanName||r.employer||'',apid)}}],'goals',()=>{setTimeout(()=>renderRetire(),300)});return 'offered'}
  if(/paystub/i.test(r.docType)){const per={weekly:52,biweekly:26,semimonthly:24,monthly:12}[String(r.payFrequency||'').toLowerCase()]||26,net=n(r.netPay),pd=n(r.pensionDeduction),ytd=n(r.pensionYTD),ed=n(r.esopDeduction);
    const when=r.payDate&&/^\d{4}-\d{2}-\d{2}$/.test(r.payDate)?new Date(r.payDate+'T12:00').toLocaleDateString('en-CA',{month:'short',day:'numeric'}):'';
    const items=[],c=retCfg(),cur=(c.pension||{})[w]||{},esop=(S.esop||[]).find(e=>e.person===w);
    if(net){const mo=Math.round(net*per/12),was=+(S.settings?.income?.[w]||0);if(Math.abs(mo-was)>=5)items.push({label:`${pname(w)}'s take-home a month (${$m(net)} × ${per} pays ÷ 12)`,from:was,to:mo,fmt:'money',apply:async()=>{if(typeof saveBudgetChange==='function')await saveBudgetChange({income:{...(S.settings?.income||{}),[w]:mo}});else await write('app/settings',{income:{...(S.settings?.income||{}),[w]:mo}},true)}})}
    if(pd>0){const yr=Math.round(pd*per);items.push({label:`${pname(w)}'s pension contribution (${$m(pd)} a pay${ytd?`, ${$m(ytd)} so far this year`:''})`,from:+cur.myContrib||0,to:yr,fmt:'money',apply:async()=>{await savePlan(w,penActive(w),{myContrib:yr,myContribAsOf:r.payDate||todayStr(),...(r.pensionPlanName?{planName:String(r.pensionPlanName).slice(0,60)}:{})})}})}
    if(ed>0&&esop)items.push({label:`${pname(w)}'s share plan deduction (a pay)`,from:+esop.stubPerPay||0,to:Math.round(ed*100)/100,fmt:'money',apply:async()=>{await write('esop/'+esop.id,{stubPerPay:Math.round(ed*100)/100,stubAsOf:r.payDate||todayStr()},true)}});
    const done=[net?'take-home pay':'',pd>0?'pension contribution':'',ed>0&&esop?'share plan deduction':''].filter(Boolean);
    const needType=pd>0&&(!cur.type||cur.type==='unsure');PENTYPE={w,plan:r.pensionPlanName||''};
    const tail=`<br><span class="muted">Not on a pay stub: what ${esc(pname(w))}'s pension is worth. That needs the annual pension statement, usually on the employer's pension website.</span>`;
    const typeAsk=needType?`<br><b>${esc(r.pensionPlanName||'This pension')}:</b> which kind is it? <button type="button" class="lbtn" data-pentype="db" data-penw="${esc(w)}">Defined benefit</button><button type="button" class="lbtn" data-pentype="dc" data-penw="${esc(w)}">Defined contribution</button><button type="button" class="lbtn" data-pentype="hybrid" data-penw="${esc(w)}">Hybrid</button><button type="button" class="lbtn" data-pentype="unsure" data-penw="${esc(w)}">Not sure</button>`:'';
    if(!items.length){msg.innerHTML=`Pay stub read${when?' ('+esc(when)+')':''}: nothing new${done.length?` (${esc(done.join(', '))} already match)`:''}.${typeAsk}${tail}`;return}
    msg.innerHTML=`Pay stub read${when?' ('+esc(when)+')':''}. Review: ${esc(done.join(', '))}.${typeAsk}${tail}`;
    propose(`From ${pname(w)}'s pay stub${when?' ('+when+')':''}`,`${name}. Gross ${$m(n(r.grossPay)||0)}, net ${$m(net||0)} per pay. A pay stub can't tell what the pension is worth: that comes from the annual pension statement.`,items,'plan');return}
  if(!/pension/i.test(r.docType)){msg.textContent='That doesn\'t look like a pension statement or paystub. It was still saved in Your documents.';return}
  const type=/^hybrid/i.test(r.planType)?'hybrid':/^DB/i.test(r.planType)?'db':/^DC/i.test(r.planType)?'dc':null,c=retCfg(),pend={src:'statement',asOf:String(r.asOf||todayStr()).slice(0,10)};
  /* which of this person's plans the statement is for (by the plan name on it); a new name can become a new plan */
  const nm=String(r.pensionPlanName||r.employer||'').trim().slice(0,60);let pid=penMatch(w,nm);
  if(pid==='new'){const mn=penName(w,'main')||'the current plan';pid=confirm(`This statement is for "${nm}".\n\nOK: add it as a new pension plan for ${pname(w)}.\nCancel: it's an update to ${mn}.`)?'new':'main'}
  const cur=pid==='new'?{}:penCfg(w,pid),P=pid==='new'?null:planFor(w,c,cur,pid),PL=nm&&(pid!=='main'||penOthers(w).length)?`${pname(w)} · ${nm}`:pname(w);
  if(nm&&!cur.planName)pend.planName=nm;let made=null;
  const ensure=async()=>{if(pid==='new'&&!made)made=await addPlan(w,{name:nm||'Pension plan',planName:nm||'Pension plan',status:'active',...pend});return made||pid};
  const save=async()=>{const id=await ensure();await savePlan(w,id,{...pend})};
  const items=[],add=(k,label,from,to,fmt='money')=>{if(to==null||(fmt!=='text'&&isNaN(to)))return;items.push({label,from,to,fmt,apply:async()=>{pend[k]=to;await save()}})};
  if(type)add('type',`${PL}: plan type`,cur.type||'not sure',type,'text');
  const t=type||P?.type;
  if(t==='db'||t==='hybrid'){add('earned',`${PL}: pension earned so far ($/yr)`,P?.earned??0,n(r.earnedAnnualPension));add('perYear',`${PL}: added each year ($/yr)`,P?.perYear??0,n(r.addedThisYear)||null);add('normalAge',`${PL}: normal retirement age`,cur.normalAge??65,n(r.normalRetirementAge)||null,'num');
    if(r.earlyReductionPctPerYear!=null)add('reduction',`${PL}: early reduction %/yr`,cur.reduction??3,n(r.earlyReductionPctPerYear),'num');if(r.indexed!=null)items.push({label:`${PL}: rises with inflation`,from:cur.indexed?'yes':'no',to:r.indexed?'yes':'no',fmt:'text',apply:async()=>{pend.indexed=!!r.indexed;await save()}})}
  if(t!=='db'){const funds=(Array.isArray(r.funds)?r.funds:[]).map(f=>({name:String(f?.name||'').trim().slice(0,60),units:n(f?.units)||0,price:n(f?.price)||0,value:n(f?.value)||0})).filter(f=>f.name&&(f.value||f.units*f.price));
    const bal=n(r.dcBalance)||funds.reduce((a,f)=>a+(f.value||f.units*f.price),0)||null;
    if(funds.length||bal){const old=pid==='new'?[]:penHold(w,pid),you=n(r.employeeContribTotal)||0,emp=n(r.employerContribTotal)||0;
      items.push({label:`${PL}: pension funds in Investments`,from:old.length?`${old.length} holding${old.length===1?'':'s'}, ${$m(old.reduce((a,h)=>a+hVal(h),0))}`:'none',to:funds.length?`${funds.length} fund${funds.length===1?'':'s'}, ${$m(bal)}`:`one balance line, ${$m(bal)}`,fmt:'text',apply:async()=>{const id=await ensure();await savePensionFunds(w,funds,bal,you,emp,pend.asOf,nm,id)}})}
    const yr=(n(r.employeeContribYear)||0)+(n(r.employerContribYear)||0);if(yr)add('annual',`${PL}: going in per year`,P?.annual??0,yr)}
  if(!items.length){msg.textContent='Read the statement, but found no amounts to update.';return}
  msg.textContent='Pension statement read. Review the suggested changes.';propose(pid==='new'?`Add ${nm||'a pension plan'} for ${pname(w)}?`:`Update ${PL==pname(w)?pposs(w)+' pension':PL} from the statement?`,`From ${name}${r.employer?' ('+r.employer+')':''}. These replace the T4 estimate.`,items,'goals',()=>{setTimeout(()=>renderRetire(),300)})}
document.addEventListener('change',async e=>{const k=e.target.dataset?.pk;if(k){const dot=k.lastIndexOf('.'),wp=k.slice(0,dot),f=k.slice(dot+1),ti=wp.indexOf('~'),w=ti<0?wp:wp.slice(0,ti),pid=ti<0?'main':wp.slice(ti+1);
    if(f==='type'){setPension(w,e.target.value==='none'?{off:true}:{off:false,type:e.target.value},pid)}
    else if(f==='indexed')setPension(w,{indexed:e.target.checked},pid);
    else if(f==='planName')setPension(w,{planName:String(e.target.value||'').trim().slice(0,60),...(pid==='main'?{}:{name:String(e.target.value||'').trim().slice(0,60)})},pid);
    else if(f==='status')setPension(w,{status:e.target.value==='left'?'left':'active'},pid);
    else setPension(w,{[f]:e.target.value===''?null:+e.target.value,...(f==='balance'||f==='earned'?{src:'manual'}:{})},pid);
    setTimeout(()=>renderRetire(),20);return}
  if(e.target.id==='penIn'){for(const f of e.target.files)await readPensionDoc(f);e.target.value=''}});

/* ---------- Insurance: your policies, what you'd need, and strategies explained simply ---------- */
S.policies=S.policies||[];
const PTYPES=CORP?CTYPES_:['Group life (through work)','Term life','Whole life (participating)','Universal life','Disability (through work)','Disability (personal)','Critical illness','Mortgage insurance','Other'];
const POWN=()=>[...PK(),'Joint','Employer',...CORPIDS().map(id=>profMeta(id).name)];
const isLife=p=>/life/i.test(p.type)&&!/disab/i.test(p.type),isDis=p=>/disab/i.test(p.type),isCI=p=>/critical/i.test(p.type),isPerm=p=>/whole|universal/i.test(p.type),isGroup=p=>/through work/i.test(p.type)||p.paidBy==='Employer';
const polCash=()=>S.policies.reduce((a,p)=>a+(+p.cashValue||0),0);
function insNeeds(){const st=S.settings||{},out={};const debts=totalDebt(),house=S.goals.find(g=>g.id==='house'),save=retSavingsNow()+cashTotal();
  for(const who of PK()){const takeYr=(+st.income?.[who]||0)*12,P=S.policies.filter(p=>p.insured===who);
    const lifeNeed=Math.round((debts*.5+takeYr*10+25000-save*.5)/1000)*1000,lifeHave=P.filter(isLife).reduce((a,p)=>a+(+p.coverage||0),0);
    const disNeed=Math.round(takeYr/12*.9/10)*10,disHave=P.filter(isDis).reduce((a,p)=>a+(+p.coverage||0),0);
    const ciNeed=Math.round(takeYr/1000)*1000,ciHave=P.filter(isCI).reduce((a,p)=>a+(+p.coverage||0),0);
    out[who]={takeYr,life:[Math.max(0,lifeNeed),lifeHave],dis:[disNeed,disHave],ci:[ciNeed,ciHave],groupOnly:P.length>0&&P.every(isGroup),none:!P.length}}
  return out}
function insStrategies(){const hi=S.debts.some(d=>['card','tax'].includes(d.kind)&&(+d.balance||0)>0),N=insNeeds(),y=new Date().getFullYear(),K=PK();
  const st=(s,l)=>`<span class="pill ${s==='now'?'p-g':s==='later'?'p-y':'p-r'}">${l}</span>`,each=f=>K.map(w=>`${pname(w)} ${f(w)}`).join(', ');
  const disGap=K.map(w=>[w,Math.max(0,N[w].dis[0]-N[w].dis[1])]).sort((a,b)=>b[1]-a[1])[0];
  const L=[
   ['dis',st('now','Look at now'),SOLO()?'Disability insurance':'Disability insurance for each of you',`If you got sick or hurt and couldn't work, disability insurance pays part of your income (like a paycheque that keeps coming). For most working people it matters more than life insurance. Check what your work plan covers first, and ask about "future insurability" (the right to buy more later without new medical tests) if your income is expected to rise.`,`Recorded cover vs about 90% of take-home: ${each(w=>`${$m(N[w].dis[1])} of ${$m(N[w].dis[0])}/mo`)}.${disGap&&disGap[1]>0?` Biggest gap: ${pname(disGap[0])}.`:''}`],
   ['term',st('now','Look at now'),'Term life to cover your debts',`Term life is like renting insurance: cheap, simple, and it pays a set amount if ${SOLO()?'you die':'one of you dies'} during the term (10, 20 or 30 years). It's the easy way to make sure lines of credit, CRA, cards and a future mortgage wouldn't fall on ${SOLO()?'your family':'the other person'}. Work coverage usually ends when you leave the job.`,`Gap today: ${each(w=>$m(Math.max(0,N[w].life[0]-N[w].life[1])))}.`],
   ['ci',st('now','Consider'),'Critical illness',`Pays a lump sum if you're diagnosed with a serious illness like cancer or a heart attack and survive. You can use it for anything: bills, time off, treatment. Some policies give back premiums if you never claim ("return of premium") but cost more.`,`A rule of thumb is about one year of take-home: ${each(w=>$m(N[w].ci[0]))}.`],
   ['perm',hi?st('no','Not a fit now'):st('later','Later'),'Permanent insurance (participating whole life)',`Permanent insurance lasts your whole life and builds a "cash value" (a savings account inside the policy that grows without yearly tax). It costs much more than term, and agents earn big commissions. The usual alternative is "buy term and invest the difference". It usually fits only after high-interest debt is gone and your RRSP, TFSA and FHSA are well used.`,hi?'You still have high-interest or CRA debt: paying that off beats any policy.':'Compare against investing the same money in your TFSA and RRSP.'],
   ['irp',st('later','Later'),'Insured retirement program (IRP)',`With a well-funded permanent policy, in retirement you can borrow from a bank using the policy's cash value as security. The loan isn't taxed as income, and the insurance pays it back when you die. It can be a tax-efficient extra income stream, but it needs years of large premiums and carries interest-rate risk.`,'Most relevant once income is high and steady, often through an incorporated practice or business.']];
  for(const id of CORPIDS()){const m=profMeta(id),planned=m.status==='planned',sy=+m.startYear||null,active=m.status==='active';
    L.push(['corp-'+id,planned?(sy&&y>=sy?st('now','Look at now'):st('later',sy?'From '+sy:'Later')):active?st('later','Consider'):st('no','Not a fit now'),`Corporate-owned insurance (${m.name})`,
      `A corporation can own and pay for a permanent policy with corporate dollars (often taxed less than personal income). The cash value grows sheltered from tax, and the payout goes into the corporation's "capital dividend account", so it can reach the family tax-free. It only works when the corporation has steady profits to pay premiums, and it's complex: work with an independent advisor and the corporation's accountant.`,
      planned?`${m.name} is planned${sy?' for around '+sy:''}. Nothing to buy before then.`:active?'Worth a look once the corporation has no CRA balance and steady profits.':'Revisit if the corporation becomes active again.'])}
  return L}
function insGroups(P){const g={};for(const p of P){const w=p.insured||'Other';(g[w]=g[w]||[]).push(p)}return Object.entries(g).sort((a,b)=>{const o=x=>{const i=PK().indexOf(x);return i<0?9:i};return o(a[0])-o(b[0])||a[0].localeCompare(b[0])})}
function insHint(L){const life=L.filter(isLife).reduce((a,p)=>a+(+p.coverage||0),0),dis=L.filter(isDis).reduce((a,p)=>a+(+p.coverage||0),0),prem=L.reduce((a,p)=>a+(+p.premium||0),0);
  return [L.length+' polic'+(L.length===1?'y':'ies'),life?$m(life)+' life':'',dis?$m(dis)+'/mo disability':'',prem?$m(prem)+'/mo':''].filter(Boolean).join(' · ')}
function insStackify(el){
  const CH='<svg class="chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>';
  const cards=[...el.children].filter(c=>c.classList.contains('card'));if(cards.length<2)return;
  const st=document.createElement('div');st.className='vstack';st.dataset.vs='insurance';st.setAttribute('role','region');st.setAttribute('aria-label','Insurance');
  const P=S.policies||[],N=insNeeds(),gap=w=>{const x=N[w]?.life;return x&&x[1]<x[0]?$m(x[0]-x[1]):null},strat=insStrategies();
  const hint={'Your coverage':P.length?`${P.length} polic${P.length===1?'y':'ies'} · ${$m(P.reduce((a,p)=>a+(+p.premium||0),0))}/mo`:'none yet · add work coverage first',
    "What you'd need":PK().map(w=>gap(w)?`${gap(w)} ${pname(w)} life gap`:`${pname(w)} covered`).join(' · '),
    'Strategies, explained simply':`${strat.length} options · ${strat.filter(x=>/Look at now/.test(x[1])).length} to look at now`,
    'Ask Warren':S.inscoach?.at?`reviewed ${new Date(S.inscoach.at).toLocaleDateString('en-CA',{month:'short',day:'numeric'})} · tap to read`:'review your cover'};
  for(const c of cards){const h=c.querySelector('h3');if(!h)continue;const t=h.textContent.trim(),key='ins-sec-'+t.toLowerCase().replace(/[^a-z]+/g,'-');
    const d=document.createElement('details');d.className='card acc';d.dataset.acck=key;d.id=key;if(openAcc.has(key))d.open=true;
    d.innerHTML=`<summary><span>${esc(t)}</span><span class="acc-s">${esc(hint[t]||'')}</span>${CH}</summary><div class="acc-b"></div>`;
    const row=h.closest('.row');h.remove();if(row&&!row.textContent.trim()&&!row.querySelector('button'))row.remove();else if(row)row.style.justifyContent='flex-end';
    const b=d.querySelector('.acc-b');while(c.firstChild)b.appendChild(c.firstChild);c.replaceWith(d);st.appendChild(d)}
  el.prepend(st);vsLayout(st)}
function renderInsurance(){const el=$('#insBody');if(!el)return;if(CORP){renderCorpInsurance();return}const polRow=p=>`<div class="drow" style="--k:${isLife(p)?'#3157ff':isDis(p)?'#00b8a9':isCI(p)?'#8b5cf6':'#868e96'}"><div class="drow-h"><div style="min-width:0"><b>${esc(p.type)}</b> · ${esc(pname(p.insured))} <span class="muted small">${esc(p.provider||'')}</span>
     <div class="small">${isDis(p)?`${$m(+p.coverage||0)}/month`:`${$m(+p.coverage||0)} coverage`} · ${+p.premium?`${$m(+p.premium)}/mo premium`:'premium not set'} · paid by ${esc(p.paidBy||'—')}${+p.cashValue?` · cash value ${$m(+p.cashValue)}`:''}</div>
     <div class="small muted">${isGroup(p)?'Through work: usually ends if you leave the job. ':''}${p.owner?`Owner: ${esc(p.owner)}. `:''}${p.beneficiary?`Beneficiary: ${esc(p.beneficiary)}. `:''}${p.ends?`Ends ${esc(p.ends)}.`:''}</div></div>
     <div class="chips"><button type="button" class="lbtn" data-poledit="${esc(p.id)}">Edit</button>${X('policies/'+p.id,'policy')}</div></div>
     ${p.paidBy==='Personal'&&+p.premium&&!(S.settings?.fixed||[]).some(f=>f.name===p.type+' ('+p.insured+')')?`<button type="button" class="ghost small" data-poltobill="${esc(p.id)}" style="margin-top:6px;min-height:30px">Add premium to budget bills</button>`:''}</div>`;const N=insNeeds(),P=[...S.policies].sort((a,b)=>(a.insured||'').localeCompare(b.insured||''));
  const bar=(need,have)=>{const p=need?Math.min(100,have/need*100):100;return `<div class="meter" style="height:8px;margin-top:4px"><i style="width:${p.toFixed(0)}%;background:${p>=100?'#3fbf5f':p>=50?'#ffb703':'#ff5d73'}"></i></div>`};
  const needRow=(lab,[need,have],unit)=>`<div style="margin:8px 0"><div class="kv"><span>${lab}</span><b>${$m(have)}${unit} of ~${$m(need)}${unit}</b></div>${bar(need,have)}${have<need?`<div class="small muted">Gap about ${$m(need-have)}${unit}</div>`:''}</div>`;
  $('#sumIns').textContent=`${S.policies.length} polic${S.policies.length===1?'y':'ies'} · ${!S.policies.length?'none added yet':PK().filter(w=>N[w].groupOnly||N[w].none).length?'work coverage only':'personal cover in place'}`;
  const noPay=!(incSum(S.settings||{})>0);
  el.innerHTML=`
  <div class="card"><div class="row"><h3 style="margin:0">Your coverage</h3><button type="button" class="pri" id="polAdd">Add a policy</button></div>
   ${P.length?`<div class="ins-cols">${insGroups(P).map(([w,L])=>subfold('ins-pol-'+w,pname(w),L.map(polRow).join(''),insHint(L))).join('')}</div>`:'<p class="muted small">No policies yet. Add your work coverage first: check each employer\'s benefits site or booklet.</p>'}</div>
  <div class="card"><h3 style="margin:0 0 4px">What you'd need</h3><p class="small muted" style="margin:0 0 6px">Rules of thumb from your own numbers: life = half your shared debts + 10 years of your take-home + $25k − half your savings; disability = about 90% of take-home a month; critical illness = about one year of take-home.</p>
   ${noPay?'<p class="small" style="margin:0"><b>Add your pay to see what cover you may need.</b> <a href="#budget">Open Budget setup</a></p>':''}<div class="grid g2 ins-need">${noPay?'':PK().map(w=>{const gap=[['life',N[w].life,''],['disability',N[w].dis,'/mo'],['critical illness',N[w].ci,'']].filter(([,x])=>x[1]<x[0]).map(([l,x,u])=>$m(x[0]-x[1])+u+' '+l);return subfold('ins-need-'+w,pname(w),`${N[w].groupOnly?'<span class="pill p-y">work coverage only</span>':N[w].none?'<span class="pill p-r">nothing recorded</span>':''}${needRow('Life',N[w].life,'')}${needRow('Disability',N[w].dis,'/mo')}${needRow('Critical illness',N[w].ci,'')}`,gap.length?'gap: '+gap.join(', '):'covered')}).join('')}</div></div>
  <div class="card"><h3 style="margin:0 0 4px">Strategies, explained simply</h3><p class="small muted" style="margin:0 0 6px">Education, not financial or tax advice. Insurance products can carry high fees and sales commissions: before buying, talk to a licensed advisor, ideally fee-only, and your accountant for anything corporate.</p>
   ${(()=>{const row=([k,pill,t,body,yours])=>`<details class="rrow" data-acck="ins-${k}" ${openAcc.has('ins-'+k)?'open':''}><summary><span><b>${esc(t)}</b></span><span>${pill}</span></summary><p class="small" style="margin:6px 0">${esc(body)}</p><p class="small" style="margin:0 0 6px"><b>For you:</b> ${esc(yours)}</p>${sample?`<button type="button" class="ghost small" data-insmore="${k}" style="min-height:30px">🔍 Tell me more</button>`:''}<div data-insout="${k}"></div></details>`,L=insStrategies(),now=L.filter(x=>/p-g/.test(x[1])),rest=L.filter(x=>!/p-g/.test(x[1]));return `${now.map(row).join('')||'<p class="small muted">Nothing to look at now.</p>'}${rest.length?`<details data-acck="ins-rest" ${openAcc.has('ins-rest')?'open':''} style="margin-top:8px"><summary><b>${rest.length} more for later</b></summary>${rest.map(row).join('')}</details>`:''}`})()}</div>
`;insStackify(el);
  const iw=$('#insWBox');if(iw)iw.innerHTML=`${sample?`<div><button type="button" class="ghost" id="insWarren">Review my insurance</button><div class="ai" id="insOut" data-wkey="ins" style="margin-top:8px">${S.inscoach?.text?mdLite(S.inscoach.text):'<span class="muted">Warren checks your coverage against your debts, income and goals, and explains what to look at first.</span>'}</div><div id="insBar" ${S.inscoach?.text?'':'hidden'}>${wbar('ins','data-notedel="app/inscoach"',S.inscoach?.who?`<span class="small muted" style="margin-right:auto">${esc(S.inscoach.who)} · ${esc(new Date(S.inscoach.at).toLocaleDateString('en-CA',{month:'short',day:'numeric'}))}</span>`:'')}</div></div>`:''}`}
function insData(){return {today:todayStr(),household:snapshot().household,incomes:S.settings?.income,debts:S.debts.map(d=>({name:d.name,kind:d.kind,balance:d.balance})),goals:S.goals.map(g=>({name:g.name,current:g.current,target:g.target})),policies:S.policies.map(p=>({type:p.type,insured:p.insured,coverage:p.coverage,premium:p.premium,paidBy:p.paidBy,owner:p.owner,cashValue:p.cashValue,ends:p.ends})),needs:insNeeds()}}
let polEditing=null;
function openPolicy(p){polEditing=p||null;const d=$('#polDlg');$('#polTitle').textContent=p?'Edit policy':'Add a policy';
  const f=(id,v)=>{const e=$('#'+id);if(e)e.value=v??''};$('#pfType').innerHTML=PTYPES.map(t=>`<option ${p?.type===t?'selected':''}>${esc(t)}</option>`).join('');$('#pfOwner').innerHTML=POWN().map(t=>`<option value="${esc(t)}" ${p?.owner===t?'selected':''}>${esc(isPerson(t)?pname(t):t)}</option>`).join('');
  f('pfInsured',p?.insured||A1);f('pfProvider',p?.provider);f('pfCov',p?.coverage);f('pfPrem',p?.premium);f('pfPaid',p?.paidBy||'Employer');f('pfCash',p?.cashValue);f('pfBen',p?.beneficiary);f('pfEnds',p?.ends);f('pfNote',p?.note);d.showModal()}
async function savePolicy(){const g=id=>$('#'+id).value.trim(),data={type:g('pfType'),insured:g('pfInsured'),provider:g('pfProvider'),coverage:+g('pfCov')||0,premium:+g('pfPrem')||0,paidBy:g('pfPaid'),owner:g('pfOwner'),cashValue:+g('pfCash')||0,beneficiary:g('pfBen'),ends:g('pfEnds'),note:g('pfNote'),by:who(),at:Date.now()};
  SUBF.add('ins-pol-'+(data.insured||'Other'));try{localStorage.setItem('omp-subf',JSON.stringify([...SUBF]))}catch(e){}
  try{if(polEditing)await write('policies/'+polEditing.id,data,true);else await write('policies/'+uid(),data);$('#polDlg').close();toast('Policy saved')}catch(e){toast('Could not save')}}
document.addEventListener('click',async e=>{
  if(e.target.closest('#polAdd')){openPolicy(null);return}
  const pe=e.target.closest('[data-poledit]');if(pe){openPolicy(S.policies.find(p=>p.id===pe.dataset.poledit));return}
  if(e.target.closest('#pfSave')){e.preventDefault();savePolicy();return}
  if(e.target.closest('#pfCancel')){$('#polDlg').close();return}
  const pb=e.target.closest('[data-poltobill]');if(pb){const p=S.policies.find(x=>x.id===pb.dataset.poltobill);if(!p||!S.settings)return;const fixed=[...(S.settings.fixed||[]),{id:uid(),name:p.type+' ('+p.insured+')',amount:+p.premium}];try{const w=await saveBudgetChange({fixed});if(w)toast('Premium added to bills')}catch(err){}return}
  const im=e.target.closest('[data-insmore]');if(im&&sample){const k=im.dataset.insmore,s0=insStrategies().find(x=>x[0]===k),out=document.querySelector(`[data-insout="${k}"]`);im.disabled=true;im.textContent='Warren is thinking…';
    try{const r=await sample(`Explain this insurance strategy for this Ontario household in more detail: "${s0[2]}". What it is, how it works step by step, costs and risks, who it suits, and whether it fits them now. Use current Canadian (Ontario) rules; use web search to check anything you're unsure of.\n\nTHEIR DATA:\n${JSON.stringify(insData())}`,{system:SYS+DETAIL_STYLE+' This is education, not advice; suggest a licensed fee-only advisor before buying.',web:true,maxSearches:3,maxTokens:2500});out.innerHTML=`<div class="ai" data-wkey="insm-${k}" style="margin-top:6px">${mdLite(r.text)}</div>${wbar('insm-'+k,'data-insclear="'+k+'"')}`;im.remove();applyWFold()}
    catch(err){im.disabled=false;im.textContent='🔍 Tell me more';toast(err?.message||'Warren could not answer')}return}
  if(e.target.closest('#insWarren')&&sample){const b=e.target.closest('#insWarren');b.disabled=true;b.textContent='Warren is reviewing…';$('#insOut').textContent='Checking your coverage and current Ontario options… this can take up to a minute.';
    try{const r=await sample(`Review this household's insurance. What's covered, the biggest gaps first (especially disability cover for anyone whose income depends on being able to work in a demanding job), what to look at now vs later (corporate-owned insurance once there is a steadily profitable corporation), and what to ask a fee-only advisor. Use web search to check current Ontario options for the jobs described in their data.\n\nTHEIR DATA:\n${JSON.stringify(insData())}`,{system:SYS+KID_STYLE+' Education, not advice.',web:true,maxSearches:3,maxTokens:1200});
      wShow('ins');$('#insOut').innerHTML=mdLite(r.text);const ib=$('#insBar');if(ib){ib.hidden=false}if(db&&S.canWrite)write('app/inscoach',{text:r.text,at:Date.now(),who:who()}).catch(()=>{})}catch(err){$('#insOut').textContent=err?.message||'Warren could not answer'}b.disabled=false;b.textContent='Review my insurance';return}
});

/* ---------- News for your money (free feeds, sorted and explained by rules, not AI) ---------- */
const NEWS_TOPICS={rates:['🏦','Debt and rates'],invest:['📈','Investments'],taxes:['🧾','Taxes'],housing:['🏠','Housing'],pay:['💼','Pay'],economy:['🌎','Economy'],interests:['⭐','What I follow'],tech:['💻','Technology']};
const NEWS_KW={rates:/bank of canada|policy rate|overnight rate|interest rate|rate (cut|hike|hold)|prime rate|line of credit|credit card|debt|borrow/i,
  taxes:/\bcra\b|tax|rrsp|tfsa|fhsa|deduction|credit\b|filing|return|revenue agency|budget 20/i,housing:/hous|home|real estate|mortgage|condo|rent|realtor|treb|trreb|cmhc|first-time buyer/i,
  pay:/\bcpp\b|\bei\b|payroll|wage|salary|physician|doctor|\boma\b|ohip|incorporat|benefit/i,economy:/econom|inflation|gdp|jobs|unemployment|recession|tariff|loonie|dollar/i};
let NEWS=null,newsTopic='all',newsBusy=false;
const newsId=i=>String(i.title).toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,60);
function newsFollow(){const own=new Map();
  S.holdings.forEach(h=>{const t=String(h.ticker||'').toUpperCase();if(t&&t!=='CASH'&&!/GIC/.test(t))own.set(t,{ticker:t,market:h.market==='US'?'US':'TSX',name:h.name||''})});
  (S.esop||[]).forEach(e=>{const t=String(e.ticker||'').toUpperCase();if(t)own.set(t,{ticker:t,market:e.market==='US'?'US':'TSX',name:e.employer||''})});
  (S.checks||[]).forEach(c=>{if(!own.has(c.ticker))own.set(c.ticker,{ticker:c.ticker,market:c.currency==='USD'?'US':'TSX',name:c.name||''})});
  const ni=S.settings?.newsInterests||{};(ni.tickers||[]).forEach(t=>{t=String(t).toUpperCase().trim();if(t&&!own.has(t))own.set(t,{ticker:t,market:'',name:''})});
  if(CORP){const w=[...new Set([...(ni.words||[]),'Canada small business tax','Ontario HST','CRA corporation',...(S.opps||[]).filter(o=>o.star&&!o.hidden).map(o=>o.sector).filter(Boolean)])].slice(0,5);return {tickers:[...own.values()].filter(t=>S.holdings.some(h=>String(h.ticker||'').toUpperCase()===t.ticker)||(S.checks||[]).some(c=>c.ticker===t.ticker)).slice(0,10),words:w,tech:true}}
  return {tickers:[...own.values()].slice(0,10),words:(ni.words||[]).slice(0,5)}}
/* why it matters to *you*, from your own numbers */
function newsMeaning(i){if(CORP&&!(i.topic==='invest'||i.ticker))return corpNewsMeaning(i);const t=(i.title+' '+i.summary).toLowerCase(),loc=S.debts.find(d=>d.kind==='loc'&&(+d.balance||0)>0),house=S.goals.find(g=>g.id==='house'),cards=S.debts.filter(d=>d.kind==='card'&&(+d.balance||0)>0);
  if(i.topic==='invest'||i.ticker){const tk=i.ticker||'',v=tk?holdingValue(tk):0,emp=(S.esop||[]).some(e=>(e.ticker||'').toUpperCase()===tk);
    return `${emp?`This is ${tk}, your employer and your ESOP shares`:v>0?`You own ${tk} (about ${$m(v)})`:`You follow ${tk||'this'}`}. One day's news rarely matters for long-term money: no need to act unless your plan changes.`}
  if(i.topic==='rates'){if(/rate|bank of canada|prime/.test(t)&&loc){const per=loc.balance*0.0025/12;return `Your line of credit (${$m(loc.balance)} at ${loc.rate??'?'}%) usually moves with the prime rate. Each 0.25% change is about ${$m(per)} a month in interest.${cards.length?' Your card rates don\'t change.':''}`}
    return cards.length?'Your cards cost about 20% a year in interest, so paying them down is still your best "investment".':'Rates affect what borrowing costs you.'}
  if(i.topic==='taxes'){if(/rrsp|tfsa|fhsa/.test(t))return 'This is about tax-saving accounts. Your FHSA helps the home goal; check your room before adding money.';
    return lateReturns().length?'You have returns still to file. Ask your accountant if this changes anything for you.':'This may change what you owe or get back. Check it when you file.'}
  if(i.topic==='housing')return house?`Your home fund has ${$m(house.current||0)} of ${$m(house.target||0)}. Prices and mortgage rules decide how much you'll need.`:'This affects your plan to buy a home.'
  if(i.topic==='pay')return /physician|doctor|oma|ohip|incorporat/.test(t)&&PPL().some(p=>/physician|doctor|resident|medic|surgeon|nurse/i.test(p.about||''))?'This may matter for pay in medicine, now or later.':`This could change take-home pay${SOLO()?'':' for both of you'}. Update Budget setup if your pay changes.`
  if(i.topic==='interests')return 'You asked to follow this topic.'
  return 'Big-picture news. It doesn\'t change your plan by itself.'}
function newsScore(i,F){const t=(i.title+' '+i.summary).toLowerCase(),age=(Date.now()-Date.parse(i.date||0))/864e5;let s=10-Math.min(9,age/3);
  if(i.ticker)s+=4;if(F.tickers.some(x=>t.includes(x.ticker.toLowerCase()+' ')||(x.name&&t.includes(x.name.toLowerCase().split(' ')[0]))))s+=3;
  if(/policy rate|overnight rate|rate announcement|maintains|lowers|raises/.test(t)&&/bank of canada/.test(t))s+=6;
  if(/deadline|limit|new rule|changes? to|starting|effective/.test(t))s+=2;if(/toronto|ontario/.test(t))s+=1;if(/rrsp|tfsa|fhsa/.test(t))s+=2;
  return s}
/* official feeds post plenty that isn't about anyone's money (staff news, contests, speeches): keep only what is */
function newsRelevant(i){const t=(i.title+' '+(i.summary||'')).toLowerCase();
  if(i.source==='Bank of Canada')return /policy rate|overnight rate|interest rate|rate announcement|monetary policy report|inflation|financial system review/.test(t);
  if(i.source==='Canada Revenue Agency'||i.source==='Finance Canada')return !/collective bargaining|psac|union|staff|employee|appoint|minister .* (welcomes|meets|attends)|statement by the minister on/.test(t);
  return true}
function newsImportant(i){const t=(i.title+' '+i.summary).toLowerCase();return (i.source==='Bank of Canada'&&/policy rate|overnight rate|rate announcement/.test(t))||((i.source==='Canada Revenue Agency'||i.source==='Finance Canada')&&/deadline|rrsp|tfsa|fhsa|benefit|limit/.test(t))}
let newsTried=0,NEWS_AT=0;const newsFoldShut=new Set();
async function loadNews(force){if(newsBusy||!window.OMP?.news)return;const msg=$('#newsMsg');
  try{const c=JSON.parse(localStorage.getItem('omp-news3'+(CORP?'-'+PROFILE:''))||'null');if(c&&!NEWS){NEWS=c.data;NEWS_AT=c.at;renderNews()}if(!force&&c&&Date.now()-c.at<10*60e3){NEWS=c.data;NEWS_AT=c.at;renderNews();return}}catch(e){}
  if(!force&&Date.now()-newsTried<60e3)return;newsTried=Date.now();
  newsBusy=true;msg.textContent='Getting the latest news…';if(NEWS)renderNews();
  try{const d=await OMP.news(newsFollow());NEWS=d;NEWS_AT=Date.now();msg.textContent='';try{localStorage.setItem('omp-news3'+(CORP?'-'+PROFILE:''),JSON.stringify({at:Date.now(),data:d}))}catch(e){}renderNews();
    const seen=S.settings?.newsNotified||{},imp=(d.items||[]).filter(i=>newsImportant(i)&&!seen[newsId(i)]&&Date.now()-Date.parse(i.date||0)<10*864e5);
    if(imp.length&&S.canWrite){const map={...seen};imp.forEach(i=>map[newsId(i)]=1);await write('app/settings',{newsNotified:map},true);
      imp.slice(0,3).forEach(i=>notify('📰 '+i.title.slice(0,90),newsMeaning({...i,topic:classify(i)}),[],'news'))}}
  catch(e){msg.textContent=(console.warn(e),'We couldn\'t load the news. Try again later.')}
  finally{newsBusy=false}}
const classify=i=>i.ticker?'invest':i.topic==='interests'?'interests':i.topic==='tech'?'tech':Object.keys(NEWS_KW).find(k=>k===i.topic&&NEWS_KW[k].test(i.title+' '+i.summary))||Object.keys(NEWS_KW).find(k=>NEWS_KW[k].test(i.title))||i.topic;
let newsWarren={};
document.addEventListener('toggle',e=>{const d=e.target;if(d.matches?.('details.nfold')){d.open?newsFoldShut.delete(d.dataset.nfold):newsFoldShut.add(d.dataset.nfold)}},true);
/* news feeds tack their own footer onto summaries ("The post … appeared first on …") */
const newsSum=t=>String(t||'').replace(/\s*The post\b[\s\S]*?\bappeared first on\b[^.]*\.?\s*$/i,'').trim();
/* one line per story: what it changes for this household. lead = strong enough to be the headline */
function newsLine(i){const t=(i.title+' '+(i.summary||'')).toLowerCase();if(CORP&&!(i.topic==='invest'||i.ticker))return {s:corpNewsMeaning(i).split(/(?<=[.!?])\s/)[0]};
  if(i.topic==='invest'||i.ticker){const tk=i.ticker||'',v=tk?holdingValue(tk):0,emp=(S.esop||[]).some(e=>(e.ticker||'').toUpperCase()===tk);return {s:emp?"Your employer's shares. No need to act.":v>0?`You own about ${$m(v)} of it. No need to act.`:`You follow ${tk||'this'}. No need to act.`}}
  if(i.topic==='rates'){const loc=S.debts.find(d=>d.kind==='loc'&&(+d.balance||0)>0);
    if(loc&&/bank of canada|policy rate|overnight rate|prime rate/.test(t)){const dn=/\b(lower|cut|reduc|drop)/.test(t),up=/\b(rais|hike|increas|lift)/.test(t),bp=(t.match(/(\d{2,3})[- ]basis[- ]points?/)||[])[1],pt=bp?+bp/1e4:0;
      if(dn!==up)return {lead:true,s:pt?`Your line of credit should cost about ${$m(loc.balance*pt/12)} ${dn?'less':'more'} a month`:`Your line of credit should cost ${dn?'less':'more'}: about ${$m(loc.balance*.0025/12)} a month for each 0.25%`};
      if(/\b(hold|held|maintain|keep|unchanged)/.test(t))return {s:'No change to what your line of credit costs.'}}
    return {s:S.debts.some(d=>d.kind==='card'&&(+d.balance||0)>0)?'Your card rates stay the same. Paying them down still comes first.':'Changes what borrowing costs.'}}
  if(i.topic==='taxes'){const a=['rrsp','tfsa','fhsa'].filter(x=>t.includes(x)).map(x=>x.toUpperCase());return {s:a[0]==='RRSP'&&/deadline/.test(t)?'Money added by then can lower your tax.':a.length?`About your ${a.join(' and ')}. Check your room before adding money.`:'May change what you owe or get back.'}}
  if(i.topic==='housing'){const h=S.goals.some(g=>g.id==='house');return {s:/\b(dip|fall|fell|drop|declin|lower|slip)/.test(t)?(h?'Could help your home goal.':'Lower prices help buyers.'):/\b(rise|rose|climb|jump|higher|surge)/.test(t)?(h?'Could make your home goal cost more.':'Higher prices help owners.'):h?'Worth knowing for your home goal.':'Worth knowing if you plan to buy.'}}
  if(i.topic==='pay')return {s:'Could change your take-home pay.'};if(i.topic==='interests')return {s:'You follow this topic.'};return {s:'Big picture. Nothing to do.'}}
const newsDay=d=>{if(!d)return '';const x=new Date(d),n=Math.round((Date.parse(todayStr())-Date.parse(isoOf(x)))/864e5);return n<=0?'today':n===1?'yesterday':x.toLocaleDateString('en-CA',{month:'short',day:'numeric'})};
const newsAll=()=>(NEWS?.items||[]).map(i=>({...i,topic:classify(i)})),newsFind=id=>newsAll().find(i=>newsId(i)===id)||(S.settings?.newsSaved||[]).find(x=>newsId(x)===id);
let NEWSID=null;
function renderNews(){const el=$('#newsList');if(!el)return;const hide=S.settings?.newsHide||{},saved=S.settings?.newsSaved||[],F=newsFollow();
  const ni=S.settings?.newsInterests||{};if(document.activeElement?.id!=='newsTick')$('#newsTick').value=(ni.tickers||[]).join(', ');if(document.activeElement?.id!=='newsWords')$('#newsWords').value=(ni.words||[]).join(', ');
  $('#sumNewsInt').textContent=`${F.tickers.map(t=>t.ticker).join(', ')||'no stocks yet'}${F.words.length?' + '+F.words.length+' topic'+(F.words.length===1?'':'s'):''}`;
  {const b=$('#newsSavedBtn');b.textContent=newsTopic==='saved'?'All news':`Saved${saved.length?' · '+saved.length:''}`;b.dataset.ntopic=newsTopic==='saved'?'all':'saved'}
  if(!NEWS&&newsTopic!=='saved'){el.innerHTML=newsBusy?'<p class="muted">Getting the latest news…</p>':'<p class="muted">No news yet. Tap Refresh below.</p>';$('#newsAt').textContent='';return}
  let items=newsAll().filter(i=>!hide[newsId(i)]&&newsRelevant(i)).map(i=>({...i,score:newsScore(i,F)}));
  const have=new Set(items.map(i=>i.topic)),tb=$('#newsTopics');if(newsTopic!=='all'&&newsTopic!=='saved'&&!have.has(newsTopic))newsTopic='all';
  tb.hidden=newsTopic==='saved';tb.innerHTML=[['all','For you'],...Object.entries(NEWS_TOPICS).filter(([k])=>have.has(k)).map(([k,x])=>[k,x[1]])].map(([k,l])=>`<button type="button" aria-pressed="${k===newsTopic}" data-ntopic="${k}">${esc(l)}</button>`).join('');
  if(newsTopic==='saved')items=saved.map(x=>({...x}));else if(newsTopic!=='all')items=items.filter(i=>i.topic===newsTopic);
  /* newest first; among stories from the same day, the most relevant first */
  const dk=i=>String(i.date||'').slice(0,10);items=items.sort((a,b)=>dk(b).localeCompare(dk(a))||(b.score||0)-(a.score||0)).slice(0,40);
  $('#newsAt').textContent=newsBusy?'Getting the latest…':NEWS?.fetchedAt?`Updated ${newsDay(NEWS.fetchedAt)==='today'?'':newsDay(NEWS.fetchedAt)+', '}${new Date(NEWS.fetchedAt).toLocaleTimeString('en-CA',{hour:'numeric',minute:'2-digit'})}`:'';
  /* the one story that matters most: this fortnight's highest score, with a push for one that changes a bill they pay */
  let lead=null;if(newsTopic==='all'&&items.length>1){lead=items.filter(i=>Date.now()-Date.parse(i.date||0)<14*864e5).sort((a,b)=>((b.score+(newsLine(b).lead?6:0))-(a.score+(newsLine(a).lead?6:0))))[0]||null;if(lead)items=items.filter(i=>i!==lead)}
  const NSHOW=10,nAll=items.length,nk='news-'+newsTopic;if(!SHOWALL.has(nk))items=items.slice(0,NSHOW);const meta=i=>[i.source,newsDay(i.date)].filter(Boolean).map(esc).join(' · ');
  const L=lead?newsLine(lead):null;
  el.innerHTML=(lead?`<button type="button" class="nlead" data-nopen="${esc(newsId(lead))}"><span class="nk">Matters most to you</span><b>${esc(L.lead?L.s:lead.title)}</b><span>${esc(L.lead?lead.title:L.s)}</span><span class="nm"><span>${meta(lead)}</span><i>Read ›</i></span></button>`:'')
   +(items.length?`<div class="card nlist">${items.map(i=>`<button type="button" class="nrow" data-nopen="${esc(newsId(i))}" data-ndate="${esc(dk(i))}"><span><b>${esc(i.title)}</b><span>${esc(newsLine(i).s)}</span><small>${meta(i)}</small></span><span class="go-c" aria-hidden="true">›</span></button>`).join('')}</div>${showAllBtn(nk,NSHOW,nAll,'stories')}`
   :lead?'':`<p class="muted">${newsTopic==='saved'?'Nothing saved yet. Open a story and tap Save to keep it.':'No stories for this topic right now.'}</p>`);
  if($('#newsDlg')?.open)drawStory()}
function openStory(id){NEWSID=id;let d=$('#newsDlg');if(!d){d=document.createElement('dialog');d.id='newsDlg';d.className='sheet';d.setAttribute('aria-labelledby','nsT');d.innerHTML='<div class="dlg" id="newsBody"></div>';document.body.append(d)}drawStory();if(!d.open)d.showModal();$('#newsBody').scrollTop=0}
function drawStory(){const id=NEWSID,i=newsFind(id),b=$('#newsBody');if(!i||!b)return;const sum=newsSum(i.summary),sv=(S.settings?.newsSaved||[]).some(x=>newsId(x)===id),link=/^https?:/i.test(i.link||'')?i.link:'';
  b.innerHTML=`<div class="row"><span class="small muted">${[i.source,newsDay(i.date)].filter(Boolean).map(esc).join(' · ')}</span><button type="button" class="linkbtn" data-nx>Close</button></div><h2 id="nsT">${esc(i.title)}</h2>
   <div class="nmean"><b>What it means for you</b><p>${esc((L=>L.lead?L.s+'. ':'')(newsLine(i))+newsMeaning(i))}</p></div>
   ${sum?`<b>What happened</b><p data-public style="margin:4px 0 0">${esc(sum.slice(0,320))}${sum.length>320?'…':''}</p>`:''}
   ${newsWarren[id]?`<details class="nfold" data-nfold="${esc(id)}" style="margin-top:12px" ${newsFoldShut.has(id)?'':'open'}><summary style="cursor:pointer"><b>Warren's explanation</b></summary><div class="ai" style="margin-top:6px">${mdLite(newsWarren[id])}</div><div class="wbar"><button type="button" class="ghost small" data-nfoldhide="${esc(id)}">Hide</button><button type="button" class="ghost small delnote" data-nwdel="${esc(id)}">Delete</button></div></details>`:''}
   ${link?`<a class="btn pri nread" href="${esc(link)}" target="_blank" rel="noopener">Read the full story ↗</a>`:''}
   <div class="row dd-f"><button type="button" class="linkbtn" data-nsave="${esc(id)}">${sv?'Saved ✓':'Save'}</button>${sample&&!newsWarren[id]?`<button type="button" class="linkbtn" data-nwarren="${esc(id)}">Ask Warren</button>`:''}<button type="button" class="linkbtn" data-nhide="${esc(id)}" style="color:var(--mut)!important">Not for me</button></div>`}
document.addEventListener('click',async e=>{
  const tp=e.target.closest('[data-ntopic]');if(tp){newsTopic=tp.dataset.ntopic;renderNews();return}
  if(e.target.closest('#newsGo')){loadNews(true);return}
  {const o=e.target.closest('[data-nopen]');if(o){openStory(o.dataset.nopen);return}if(e.target.id==='newsDlg'||e.target.closest('[data-nx]')){$('#newsDlg')?.close();return}
   if(e.target.closest('#newsFollowBtn')){const d=$('#newsInt');d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'});return}}
  const fh=e.target.closest('[data-nfoldhide]');if(fh){const d=fh.closest('details.nfold');newsFoldShut.add(fh.dataset.nfoldhide);if(d)d.open=false;return}
  const hd=e.target.closest('[data-nhide]');if(hd){$('#newsDlg')?.close();const id=hd.dataset.nhide,prev=S.settings?.newsHide||{};try{await write('app/settings',{newsHide:{...prev,[id]:1}},true);offerUndo('Story hidden',()=>write('app/settings',{newsHide:prev},true))}catch(err){}return}
  const sv=e.target.closest('[data-nsave]');if(sv){const id=sv.dataset.nsave,saved=S.settings?.newsSaved||[];const it=newsFind(id);if(!it)return;
    const next=saved.some(x=>newsId(x)===id)?saved.filter(x=>newsId(x)!==id):[{title:it.title,link:it.link,date:it.date,source:it.source,summary:it.summary,topic:it.topic,ticker:it.ticker||''},...saved].slice(0,50);
    try{await write('app/settings',{newsSaved:next},true)}catch(err){}return}
  const wr=e.target.closest('[data-nwarren]');if(wr&&sample){const id=wr.dataset.nwarren,it=(NEWS?.items||[]).map(i=>({...i,topic:classify(i)})).find(i=>newsId(i)===id)||(S.settings?.newsSaved||[]).find(x=>newsId(x)===id);if(!it)return;wr.disabled=true;wr.textContent='Warren is reading the article…';
    try{let art=null;try{art=await OMP.article(it.link)}catch(err){}
      if(!art?.ok){wr.disabled=false;wr.textContent='Ask Warren';toast("Warren couldn't open the full article right now. Try again in a minute.");return}
      const r=await sample(`Explain this news story simply: what happened and why it matters for ${CORP?'this small Ontario corporation':'this household'}. Base it on the FULL ARTICLE below (not just the headline). Quote numbers from the article where they matter.\nHEADLINE: ${it.title}\nSOURCE: ${it.source}, ${it.date}\nWHY IT MAY MATTER TO THEM: ${newsMeaning(it)}\nFULL ARTICLE:\n${art.text}`,{system:SYS+KID_STYLE,modelTier:'quick',maxTokens:1500});if(!String(r?.text||'').replace(/_\(.*?\)_/g,'').trim())throw new Error("Warren couldn't finish this one. Try again.");newsWarren[id]=r.text;newsFoldShut.delete(id);renderNews()}
    catch(err){wr.disabled=false;wr.textContent='Ask Warren';toast(err?.message||'Warren could not answer')}return}
});
document.addEventListener('submit',async e=>{if(e.target.id!=='newsIntForm')return;e.preventDefault();const sp=v=>v.split(',').map(x=>x.trim()).filter(Boolean);
  try{await write('app/settings',{newsInterests:{tickers:sp($('#newsTick').value).map(x=>x.toUpperCase()).slice(0,10),words:sp($('#newsWords').value).slice(0,5)}},true);toast('Saved');loadNews(true)}catch(err){}});
function renderNewsView(){renderNews();if(!NEWS||!newsBusy)loadNews(false)}

/* ---------- Looking closely at charges: merchants, duplicates, editing ---------- */
// One key per real merchant: "Interac purchase La Maison Simons", "LaMaisonSimons" and "LA MAISON SIMONS #12" match;
// each e-Transfer payee is its own merchant.
const PFX=/^(interac (e-?)?purchase|interac|pos( purchase)?|visa debit( purchase)?|debit card purchase|point of sale( purchase)?|purchase|pre-?authori[sz]ed( debit)?|opos|apos|sq \*|sp \*|tst\* ?|pp\*|paypal \*)\s*[-:*]?\s*/i;
function merchantKey(desc){const d=String(desc||'');if(XFER_RE.test(d))return xferKey(d);const core=d.replace(PFX,'').toLowerCase().replace(/[^a-z]/g,'');return 'm:'+(core.slice(0,10)||'other')}
function merchantName(list){const c={};list.forEach(t=>{const n=prettyMerchant(String(t.desc).replace(PFX,''));c[n]=(c[n]||0)+1});return Object.entries(c).sort((a,b)=>b[1]-a[1]||a[0].length-b[0].length)[0][0]}
function findDuplicates(){const all=[];for(const [k,m] of Object.entries(S.months||{}))for(const t of m.items||[])if(+t.amt>0&&!EXCL.has(t.cat))all.push({...t,k});
  all.sort((a,b)=>a.date<b.date?-1:1);const ok=S.settings?.dupOk||{},out=[];
  for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const a=all[i],b=all[j];if((Date.parse(b.date)-Date.parse(a.date))/864e5>1)break;
    if(Math.abs(a.amt-b.amt)>.005||merchantKey(a.desc)!==merchantKey(b.desc))continue;const pid=[a.id,b.id].sort().join('~');if(ok[pid])continue;
    if(a.manual&&a.keep||b.manual&&b.keep)continue;out.push({pid,a,b})}
  return out}
function txLine(t,k){return `<div class="kv" style="align-items:flex-start"><span><span class="num">${esc(t.date)}</span> · ${esc(String(t.desc).slice(0,40))}<div class="small muted">${esc(t.acct||'no account')}${t.who?' · '+esc(pname(t.who)):''} · ${esc(catName(t.cat))}${t.src?' · from '+esc(srcTitles(t.src).slice(0,48)):''}${t.edited?' · edited':''}</div></span><span style="white-space:nowrap"><b class="num">${esc($c(t.amt))}</b> <button type="button" class="lbtn" data-txedit="${esc(k)}|${esc(t.id)}">Edit</button></span></div>`}
function dupHTML(){const D=findDuplicates();if(!D.length)return'';
  return `<p class="small" style="margin:0 0 6px"><b>🔁 ${D.length} possible duplicate${D.length===1?'':'s'}.</b> The same amount from the same place within a day, often because one purchase is on two uploaded statements (e.g. a debit purchase on both the bank CSV and PDF). Duplicates make your spending look higher than it is.</p>
  ${D.slice(0,12).map(d=>`<div class="drow" style="--k:#ffb703">${txLine(d.a,d.a.k)}${txLine(d.b,d.b.k)}
    <div class="chips" style="margin-top:6px"><button type="button" data-dupdel="${esc(d.b.k)}|${esc(d.b.id)}">Remove the second</button><button type="button" data-dupdel="${esc(d.a.k)}|${esc(d.a.id)}">Remove the first</button><button type="button" class="ghost" data-dupok="${esc(d.pid)}">Both are real</button></div></div>`).join('')}${D.length>12?`<p class="small muted">and ${D.length-12} more…</p>`:''}`}
let txEditing=null;
function openTxEdit(k,id){const t=monthTx(k).find(x=>x.id===id);if(!t){toast('That transaction was not found');return}txEditing={k,id};const d=$('#txDlg');
  $('#teDate').value=t.date;$('#teDesc').value=t.desc;$('#teAmt').value=t.amt;$('#teAcct').value=t.acct||'';$('#teCat').innerHTML=catOpts(CATS,t.cat);
  const twins=findDuplicates().filter(x=>x.a.id===id||x.b.id===id).map(x=>x.a.id===id?x.b:x.a);
  $('#teInfo').innerHTML=`${t.src?`Statement: <b>${esc(srcTitles(t.src))}</b><br>`:''}${t.acct?`Account: <b>${esc(t.acct)}</b>${t.who?' ('+esc(pname(t.who))+')':''}<br>`:''}${t.original?`Originally read as: ${esc(t.original.desc)} ${esc($c(t.original.amt))} on ${esc(t.original.date)}<br>`:''}${twins.length?`<span style="color:var(--coral)">Possible duplicate of: ${twins.map(x=>`${esc(x.date)} ${esc(String(x.desc).slice(0,30))} ${esc($c(x.amt))}`).join('; ')}</span>`:''}${!S.files.length?'':`<br><a href="#import" data-opendocs="1" style="color:var(--blue)">Open your uploaded statements</a> to compare.`}`;
  d.showModal()}
async function saveTxEdit(){if(!txEditing)return;const {k,id}=txEditing,m=S.months[k];if(!m)return;const old=m.items.find(x=>x.id===id);if(!old)return;
  const nd=$('#teDate').value||old.date,amt=Math.round((+$('#teAmt').value||0)*100)/100,cat=$('#teCat').value,desc=$('#teDesc').value.trim()||old.desc,acct=$('#teAcct').value.trim();
  const upd={...old,date:nd,amt,cat,desc,acct,edited:true,original:old.original||{date:old.date,desc:old.desc,amt:old.amt},...(XFER_RE.test(desc)?{reviewed:true}:{})};
  const nk=mKey(nd);
  try{if(nk===k)await write('txns/'+k,{items:m.items.map(x=>x.id===id?upd:x)});
    else{/* add to the new month first: if the second save fails the entry shows twice (easy to spot), never zero times */await write('txns/'+nk,{items:[...monthTx(nk).filter(x=>x.id!==id),upd]});await write('txns/'+k,{items:monthTx(k).filter(x=>x.id!==id)})}
    $('#txDlg').close();toast('Transaction updated');offerUndo('Transaction edited',async()=>{if(nk!==k)await write('txns/'+nk,{items:monthTx(nk).filter(x=>x.id!==id)});const cur=monthTx(k);await write('txns/'+k,{items:cur.some(x=>x.id===id)?cur.map(x=>x.id===id?old:x):[...cur,old]})})}catch(e){toast('Could not save')}}
/* statement lines you delete are remembered (newest 600), so importing the same statement again doesn't bring them back */
async function rememberDel(t,on){if(!t||t.manual)return;const D={...delIds()};if(on)D[t.id]=Date.now();else delete D[t.id];
  const keep=Object.entries(D).sort((a,b)=>b[1]-a[1]).slice(0,600);try{await write('app/settings',{delIds:Object.fromEntries(keep)},true)}catch(e){}}
async function delTx(k,id){const m=S.months[k];if(!m)return;const t=m.items.find(x=>x.id===id);if(!t)return;
  try{await write('txns/'+k,{items:m.items.filter(x=>x.id!==id)});rememberDel(t,true);toast('Removed '+String(t.desc).slice(0,24)+' '+$c(t.amt));offerUndo('Transaction removed',async()=>{await write('txns/'+k,{items:[...monthTx(k),t]});rememberDel(t,false)})}catch(e){toast('Could not remove')}}
document.addEventListener('click',async e=>{
  const te=e.target.closest('[data-txedit]');if(te){const [k,id]=te.dataset.txedit.split('|');openTxEdit(k,id);return}
  if(e.target.closest('#teSave')){e.preventDefault();saveTxEdit();return}
  if(e.target.closest('#teCancel')){$('#txDlg').close();return}
  if(e.target.closest('#teDel')){const {k,id}=txEditing||{};$('#txDlg').close();if(k)delTx(k,id);return}
  const dd=e.target.closest('[data-dupdel]');if(dd){const [k,id]=dd.dataset.dupdel.split('|');delTx(k,id);return}
  const dk=e.target.closest('[data-dupok]');if(dk){try{await write('app/settings',{dupOk:{...(S.settings?.dupOk||{}),[dk.dataset.dupok]:true}},true);toast('Kept both')}catch(err){}return}
  const od=e.target.closest('[data-opendocs]');if(od){$('#txDlg').close();setTimeout(()=>{const c=$('#docsCard');if(c){c.open=true;c.scrollIntoView({behavior:'smooth',block:'start'})}},300);return}
});

function txStats(){
  const cur=todayStr().slice(0,7),months=Object.keys(S.months).filter(k=>(S.months[k].items||[]).length).sort();
  let use=months.filter(k=>k<cur).slice(-3),partial=false;
  if(!use.length&&months.includes(cur)){use=[cur];partial=true}
  const n=use.length||1,scale=partial?30/Math.max(1,new Date().getDate()):1;
  const byCat={},merch={};let count=0,incomeIn=0,debtOut=0;
  let pendingX=0;
  for(const k of use)for(const t of monthTx(k).filter(t=>!spendable(t)).concat(spendTx(k))){const a0=+t.amt||0;if(t.cat==='Income'){if(a0<0)incomeIn+=-a0;continue}if(EXCL.has(t.cat))continue;if(needsReview(t)){pendingX+=a0;continue}if(t.oneOff)continue;if(NODBL.has(t.cat)){if(t.cat==='Debt payments'&&a0>0)debtOut+=a0;continue}count++;const a=+t.amt||0;byCat[t.cat]=(byCat[t.cat]||0)+a;
    const m=normMerchant(t.desc)||'other';const e=merch[m]=merch[m]||{name:t.desc,cat:t.cat,months:{}};e.months[k]=(e.months[k]||0)+a}
  const avg={};for(const[c,v]of Object.entries(byCat))if(v>0)avg[c]=Math.round(v/n*scale);
  const recurring=[];if(use.length>=2)for(const e of Object.values(merch)){const vals=Object.values(e.months).filter(v=>v>0);if(vals.length<2)continue;const mean=vals.reduce((a,b)=>a+b,0)/vals.length;if(vals.every(v=>Math.abs(v-mean)<=mean*.25)&&(!FLEX.has(e.cat)||e.cat==='Subscriptions'))recurring.push({name:String(e.name).slice(0,40),category:e.cat,monthly:Math.round(mean),months:vals.length})}
  return {months:use,partial,avg,pendingTransfers:Math.round(pendingX/n),incomeDeposits:Math.round(incomeIn/n*scale),debtPaymentsSeen:Math.round(debtOut/n*scale),recurring:recurring.sort((a,b)=>b.monthly-a.monthly).slice(0,25),count};
}
function sugInfo(){const s=txStats(),dc=docContext(),accts=dc.statementsByAccount.map(a=>a.account);$('#sugInfo').textContent=s.count?`Uses ${s.count} transaction${s.count===1?"":"s"} from ${s.months.map(mLabel).join(', ')}${s.partial?' (partial month, scaled up)':''}${accts.length?` (${accts.length} account${accts.length===1?'':'s'}: ${accts.slice(0,6).join(', ')}${accts.length>6?'…':''})`:''}, plus your debts, goals, cash accounts, investments, ${S.files.length} saved document${S.files.length===1?'':'s'} and ${S.slips.length?S.slips.length+' tax slip'+(S.slips.length===1?'':'s'):'tax slips (none added yet)'}.${s.months.length<2?' Add 2–3 months of statements for a sharper result.':''}${dc.accountsWithNoStatementYet.length?` No statements yet for: ${dc.accountsWithNoStatementYet.slice(0,5).join(', ')}.`:''}`:'No statements yet. Add 2–3 months under Add statements for the best result. It can still suggest a budget from your income, debts, goals, accounts and tax slips.'}
/* Recurring charges found on statements: fold them into the matching fixed bill (rent, phone, insurance…)
   instead of adding a second line for the same thing. Fees are never budgeted as bills. */
const BILLMAP=[['Rent & housing',/rent|mortgage|housing|condo|strata/i],['Phone & internet',/phone|mobile|cell|internet|wifi/i],['Bills & utilities',/utilit|hydro|power|electric|gas|water|enbridge|heat/i],['Insurance',/insur/i]];
/* A fixed bill that is really everyday spending (gas, parking, groceries…) is counted twice:
   once as the bill and again in that spending category from your statements. */
const BILL_FLEX=[[/\b(gas|fuel|petro|esso|shell|parking|car wash|green p|impark)\b/i,'Gas & car'],[/\b(transit|presto|ttc|go train|uber|lyft|taxi)\b/i,'Transport'],[/\b(grocer|groceries|food basics|loblaw|no frills|costco)\b/i,'Groceries'],[/\b(restaurant|dining|eating out|takeout)\b/i,'Eating out']];
function billOverlap(name){if(/insur|utilit|hydro|enbridge|heat|natural gas/i.test(name))return null;const hit=BILL_FLEX.find(([re])=>re.test(name));return hit?hit[1]:null}
function markOverlaps(fixed,avg){for(const f of fixed){const cat=billOverlap(f.name);if(!cat||!(avg?.[cat]>0)||!(+f.amount>0))continue;
  f.remove=true;f.was=+f.amount;f.amount=0;f.reason=`Remove: this is already in your ${catName(cat)} spending limit (you average ${$m(avg[cat])}/mo on statements), so keeping it counts it twice`}}
function mergeRecurring(fixed,recurring){
  const byCat={};for(const r of recurring||[]){if(FLEX.has(r.category)||NODBL.has(r.category)||r.category==='Fees & interest'||r.category==='Transfers'||r.category==='Income'||isDebtLike(r.name)||!(r.monthly>=10))continue;(byCat[r.category]=byCat[r.category]||[]).push(r)}
  for(const[cat,list]of Object.entries(byCat)){
    const re=BILLMAP.find(b=>b[0]===cat)?.[1],bill=re?fixed.find(f=>re.test(f.name)):null,tot=r10(list.reduce((a,r)=>a+r.monthly,0)),names=list.map(r=>`${String(r.name).slice(0,24)} ${$m(r.monthly)}`).join(' + ');
    if(bill){if(tot>(+bill.amount||0)*1.05){const big=tot>(+bill.amount||0)*1.2;bill.amount=tot;bill.confirm=big;bill.reason=`Statements show ${$m(tot)}/mo (${names})${big?'. Tick only if that is the real amount.':''}`}else if(!bill.reason||/Kept/.test(bill.reason))bill.reason=`Kept · statements show ${names}`}
    else list.forEach(r=>{if(!fixed.some(f=>f.name.toLowerCase()===String(r.name).toLowerCase()))fixed.push({name:String(r.name).slice(0,40),amount:r10(r.monthly),reason:`Charged every month (${catName(cat)})`})})}}
function feeWarnings(recurring){const f=(recurring||[]).filter(r=>r.category==='Fees & interest'&&r.monthly>=5);if(!f.length)return [];const tot=f.reduce((a,r)=>a+r.monthly,0);
  return [`You're paying about ${$m(tot)}/mo in fees (${f.map(r=>String(r.name).slice(0,20)).join(', ')}). Over-limit fees stop when cards stay under their limit; ask the bank to waive account fees.`]}
function fallbackSuggestion(st,s){
  const inc=incSum(st),debt=debtPayments();
  const fixed=(st.fixed||[]).map(f=>({name:f.name,amount:+f.amount||0,reason:'Kept from your current budget'}));
  mergeRecurring(fixed,s.recurring);markOverlaps(fixed,s.avg);
  const categories={};for(const c of FLEXCATS)if(s.avg[c]&&!NODBL.has(c)){const cut=DISC.has(c)?.85:1;categories[c]={amount:r10(s.avg[c]*cut),reason:cut<1?`Average ${$m(s.avg[c])}/mo, trimmed 15%`:`Average ${$m(s.avg[c])}/mo`}}
  const used=fixed.reduce((a,f)=>a+f.amount,0)+debt+Object.values(categories).reduce((a,c)=>a+c.amount,0);
  const spare=Math.max(0,inc-used-300);
  return {summary:'Built from your averages (AI not available).',fixed,plan:[{id:'attack',amount:r10(spare),reason:'Everything left after bills, minimums, limits and a $300 buffer'},{id:'emergency',amount:0,reason:''},{id:'house',amount:0,reason:''}],categories,warnings:(()=>{const dc=docContext(),w=[];if(dc.accountsWithNoStatementYet.length)w.push(`No statements yet for ${dc.accountsWithNoStatementYet.join(', ')}: spending there is missing, so these limits may be too low. Upload them under Add statements.`);if(dc.accountsWithOldStatements.length)w.push(`Statements for ${dc.accountsWithOldStatements.join(', ')} are more than 45 days old.`);return w})()};
}
function isDebtLike(name){const n=String(name||'').toLowerCase();if(/\b(loan|loc|line of credit|mastercard|visa|amex|american express|credit card|student|osap|nslsc|cra|car payment|auto finance|minimum payment)\b/.test(n))return true;
  return S.debts.some(d=>{const dn=String(d.name||'').toLowerCase();return dn.length>3&&n.includes(dn)})||!!(n&&matchDebt(n)&&/pay|pmt|pymt|finance|financial/.test(n))}
function slipsForBudget(){
  const out={};for(const who of PK()){const L=S.slips.filter(x=>x.person===who);if(!L.length)continue;const yr=L.map(x=>String(x.year)).sort().pop(),Y=L.filter(x=>String(x.year)===yr);
    const sum=(type,box)=>Math.round(Y.filter(x=>x.type===type).reduce((a,x)=>a+(+x.boxes?.[box]||0),0));
    out[who]={taxYear:yr,slipTypes:[...new Set(Y.map(x=>x.type))],employmentIncomeT4Box14:sum('T4','14'),incomeTaxDeductedBox22:sum('T4','22'),pensionContribBox20:sum('T4','20'),unionDuesBox44:sum('T4','44'),pensionAdjustmentBox52:sum('T4','52'),rrspContributionReceipts:sum('RRSP receipt','amount'),tuitionT2202Box26:sum('T2202','26'),investmentIncomeT5:sum('T5','13')+sum('T5','24')+sum('T5','25')}}
  return out}
function accountsForBudget(){const ic=idleCash();return {accounts:S.accounts.map(a=>({name:a.name,type:a.type,purpose:a.purpose||'general',balance:Math.round(+a.balance||0),ratePct:+a.rate||0,linkedToGoal:!!a.linkGoal})),cashBufferToKeep:Math.round(cashBuffer()),idleCashAboveBuffer:Math.round(ic.excess)}}
S.stmtlog=S.stmtlog||[];
/* Everything the user has uploaded, summarised for the budget planner: which accounts the statements
   cover and how recent they are, the balances printed on statements, saved documents and logged payments. */
function docContext(){
  const now=Date.now(),cut6=new Date(now-183*864e5).toISOString().slice(0,10),acc={};
  for(const [k,m] of Object.entries(S.months||{}))for(const t of m.items||[]){if(t.date<cut6||t.manual)continue;const a=t.acct||'Unlabelled';const e=acc[a]=acc[a]||{account:a,who:t.who||'',months:new Set(),txns:0,last:'',spent:0,income:0};
    e.months.add(k);e.txns++;if(t.date>e.last)e.last=t.date;if(t.cat==='Income'&&t.amt<0)e.income+=-t.amt;else if(FLEX.has(t.cat)&&t.amt>0)e.spent+=+t.amt}
  const statementsByAccount=Object.values(acc).map(e=>({account:e.account,who:pname(e.who),months:[...e.months].sort(),transactions:e.txns,lastTransaction:e.last,daysSinceLast:e.last?Math.round((now-Date.parse(e.last))/864e5):null,everydaySpending:Math.round(e.spent),payDeposits:Math.round(e.income)})).sort((a,b)=>a.account<b.account?-1:1);
  const latestStmt={};for(const l of S.stmtlog||[]){const k=l.account;if(!latestStmt[k]||(l.at||0)>(latestStmt[k].at||0))latestStmt[k]=l}
  const statementSummaries=Object.values(latestStmt).filter(l=>l.summary).map(l=>({account:l.account,...l.summary}));
  const filesByKind={};for(const f of S.files||[]){const e=filesByKind[f.kind]=filesByKind[f.kind]||{count:0,latest:'',items:new Set()};e.count++;const d=new Date(f.at||0).toISOString().slice(0,10);if(d>e.latest)e.latest=d;[docTitle(f),f.account,f.person,f.year,f.institution].filter(Boolean).forEach(x=>e.items.add(String(x)))}
  const documentsOnFile=Object.entries(filesByKind).map(([kind,e])=>({kind,count:e.count,latestUpload:e.latest,covers:[...e.items].slice(0,12)}));
  const covered=Object.keys(acc).map(a=>a.toLowerCase());
  const hasCover=name=>{const w=String(name||'').toLowerCase().replace(/[^a-z ]/g,' ').split(/\s+/).filter(x=>x.length>2&&!['card','credit','account','visa','the'].includes(x));return covered.some(c=>w.some(x=>c.includes(x)))||covered.some(c=>c.includes(String(name||'').toLowerCase()))};
  const missingStatements=[...S.debts.filter(d=>d.kind==='card'&&(+d.balance||0)>0).map(d=>d.name),...S.accounts.filter(a=>(a.type||'')==='chequing').map(a=>a.name)].filter(n=>!hasCover(n));
  const stale=statementsByAccount.filter(e=>e.daysSinceLast!=null&&e.daysSinceLast>45).map(e=>e.account);
  const p90=new Date(now-90*864e5).toISOString().slice(0,10),pays={};for(const p of S.payments||[]){if((p.date||'')<p90)continue;const d=S.debts.find(x=>x.id===p.debtId);const k=d?.name||'Debt';pays[k]=(pays[k]||0)+(+p.amount||0)}
  return {statementsByAccount,statementSummaries,documentsOnFile,accountsWithNoStatementYet:missingStatements,accountsWithOldStatements:stale,debtPaymentsLoggedLast90Days:Object.fromEntries(Object.entries(pays).map(([k,v])=>[k,Math.round(v)]))}}
function dataWarnings(s){const dc=docContext(),w=[],st=S.settings||{},inc=incSum(st);
  if(dc.accountsWithNoStatementYet.length)w.push(`Upload statements for ${dc.accountsWithNoStatementYet.join(', ')}. Until then their spending is missing.`);
  if(dc.accountsWithOldStatements.length)w.push(`Add a newer statement for ${dc.accountsWithOldStatements.join(', ')}.`);
  for(const f of st.fixed||[]){const cat=billOverlap(f.name);if(cat&&+f.amount>0&&s?.avg?.[cat]>0)w.push(`"${f.name}" (${$m(f.amount)}) is a fixed bill, but your statements already count that spending under ${catName(cat)} (about ${$m(s.avg[cat])}/mo). Keep it in one place, or it's counted twice.`)}
  {const G=xferGroups().filter(g=>g.items.some(i=>i.amt>=XFER_MIN));if(G.length)w.push(`${G.length} large e-Transfer${G.length===1?'':'s'} (${$m(G.reduce((a,g)=>a+g.total,0))}) aren't counted until you confirm what they are: Spending page, top card.`)}
  const ic=idleCash();if(ic.excess>100)w.push(`${$m(ic.excess)} is sitting idle in chequing. Putting it on the highest-rate card saves interest now.`);
  const dep=s?.incomeDeposits;if(dep&&inc&&Math.abs(dep-inc)/inc>.1&&dc.statementsByAccount.some(a=>a.payDeposits>0))w.push(`Paycheques on your statements (${$m(dep)}/mo) don't match take-home pay in the budget (${$m(inc)}/mo). Check Monthly take-home pay.`);
  return w}
let SUG=null;
async function suggestBudget(){SUGED=new Set();SUGORIG={};
  const st=S.settings;if(!st){toast('Budget not set up yet');return}
  SUBCUT=new Set();const b=$('#sugGo');b.disabled=true;b.textContent='Analyzing…';const out=$('#sugOut');out.hidden=false;out.innerHTML='<p class="muted">Reading your statements, debts and goals…</p>';
  const s=txStats();
  const data={takeHomeMonthly:st.income,currentFixedBills:st.fixed,currentGoalTransfers:st.plan,currentCategoryLimits:st.catBudgets||{},
    debts:S.debts.filter(d=>(+d.balance||0)>0).map(d=>({name:d.name,kind:d.kind,balance:d.balance,ratePct:d.rate,minimumOrRequiredPayment:d.payment})),
    debtPaymentsTotal:debtPayments(),goals:S.goals.map(g=>goalData(g,1)),
    employeeSharePlans:esopSummary(),
    investments:(()=>{const P=portfolio();return {totalValue:Math.round(P.value),contributedAllTime:Math.round(P.contributed),growth:Math.round(P.growth),byAccount:Object.fromEntries(Object.entries(P.acct).map(([k,v])=>[k,Math.round(v.value)])),depositsLast90Days:Math.round(S.contribs.filter(c=>c.kind==='deposit'&&Date.parse(c.date)>Date.now()-90*864e5).reduce((a,c)=>a+(+c.amount||0),0)),riskProfile:riskProfile()?.name||'not set'}})(),
    cashAccounts:accountsForBudget(),taxSlipsLatestYear:slipsForBudget(),uploads:docContext(),
    payDepositsSeenOnStatementsMonthly:s.incomeDeposits||null,debtPaymentsSeenOnStatementsMonthly:s.debtPaymentsSeen||null,
    monthsAnalyzed:s.months,partialMonth:s.partial,categoryMonthlyAverages:s.avg,recurringCharges:s.recurring.filter(r=>!NODBL.has(r.category)&&!isDebtLike(r.name)),today:todayStr()};
  // The app does the arithmetic (bills, averages, buffer); Warren only decides the transfers and limits
  // and writes a short, plain summary. A small answer is fast and never gets cut off.
  const base=fallbackSuggestion(st,s),inc=incSum(st);
  const brief={takeHomeTotal:inc,takeHomeEach:st.income,fixedBills:base.fixed.map(f=>({name:f.name,amount:f.amount})),fixedBillsTotal:base.fixed.reduce((a,f)=>a+f.amount,0),debtMinimumsTotal:debtPayments(),currentPlan:Object.fromEntries((st.plan||[]).map(x=>[x.id,+x.amount||0])),
    currentSpendingLimits:st.catBudgets||{},cashBufferToKeep:cashBuffer(),chosenDebtStrategy:st.strategy?.key||null,scheduledChange:st.pending?{startsOn:st.pending.from,...pickBudget(st.pending)}:null,
    categoryMonthlyAverages:s.avg,monthsAnalyzed:s.months,debts:data.debts,goals:data.goals,employeeSharePlans:data.employeeSharePlans,investments:data.investments,
    cash:data.cashAccounts,taxSlips:data.taxSlipsLatestYear,missingStatements:data.uploads.accountsWithNoStatementYet,oldStatements:data.uploads.accountsWithOldStatements,
    latestStatementBalances:data.uploads.statementSummaries,payDepositsSeenMonthly:data.payDepositsSeenOnStatementsMonthly,today:data.today};
  const ask=`You are Warren, a friendly budget coach for ${bothNames()} in Ontario, Canada. The app has already worked out their bills and average spending. Decide their monthly goal transfers and category limits, and give at most 3 tips.
Return ONLY this JSON (whole dollars, rounded to 10):
{"summary":"","plan":{"attack":0,"emergency":0,"house":0,"invest":0},"limits":{"Groceries":0},"tips":[""]}
Rules:
- summary: 2 short sentences in plain words anyone understands. No jargon, no acronyms without a word of explanation.
- plan.attack = extra money on top of minimums for credit cards and CRA. Give it most of the spare money while those debts exist. emergency = small top-up only if the emergency fund is below its target. house = 0 until cards and CRA are paid off. invest = 0 (or a token 50) while card or CRA debt exists.
- limits: only these categories: ${FLEXCATS.filter(c=>!NODBL.has(c)).join(', ')}. Base each on its average; trim fun spending 10-25%, keep groceries realistic. Respect currentSpendingLimits the household set: keep them unless the average shows they're unrealistic, and say so in a tip if you change one a lot. If chosenDebtStrategy is set, keep plan.attack close to what that strategy needs. If scheduledChange exists, mention it in the summary.
- fixedBillsTotal + debtMinimumsTotal + all plan + all limits must be at most takeHomeTotal minus 300.
- tips: at most 3, each under 18 words, the most useful actions for this month (e.g. upload a missing statement, put idle cash on the highest-rate card, ESOP match, FHSA or RRSP before Dec 31, take-home pay looks wrong). Don't repeat the numbers above.
DATA: ${JSON.stringify(brief)}`;
  let p=null,ai=null;
  let aiErr=sample?'':'AI is not connected',aiOff='';
  if(sample){for(let attempt=1;attempt<=2&&!ai;attempt++){
    out.innerHTML=`<p class="muted">${attempt===1?'Warren is reading your statements, debts and goals…':'First try failed, trying again…'}</p>`;
    try{ai=await sample.json(ask,{modelTier:'default',maxTokens:1500});if(!ai||typeof ai!=='object'||(!ai.plan&&!ai.limits)){aiErr='the answer was incomplete';ai=null}}
    catch(e){if(!canRetry(e))aiOff=warrenSays(e);aiErr=e?.code==='rate_limited'?'Warren is busy right now':(e?.message||'no answer came back')}}}
  p=base;p.warnings=[...dataWarnings(s),...feeWarnings(s.recurring)];
  if(ai){
    const was=id=>+((st.plan||[]).find(x=>x.id===id)?.amount||0);
    if(ai.plan&&typeof ai.plan==='object')p.plan=['attack','emergency','house','invest'].filter(id=>ai.plan[id]!=null||was(id)).map(id=>{const v=ai.plan[id]!=null?+ai.plan[id]||0:was(id);return {id,amount:v,reason:v===was(id)?'No change':v>was(id)?`+${$m(v-was(id))} a month`:`−${$m(was(id)-v)} a month`}});
    if(ai.limits&&typeof ai.limits==='object'){const cats={};for(const[c,v]of Object.entries(ai.limits)){if(!FLEX.has(c)||NODBL.has(c))continue;const avg=s.avg[c];cats[c]={amount:+v||0,reason:avg?`You average ${$m(avg)}`:'New limit'}};if(Object.keys(cats).length)p.categories=cats}
    p.summary=String(ai.summary||'').slice(0,400)||'Here is a budget that fits your pay.';
    p.tips=(Array.isArray(ai.tips)?ai.tips:[]).map(t=>String(t).slice(0,160)).filter(Boolean).slice(0,3);
    if(ai._repaired)p.warnings.unshift('Warren\'s answer was cut short; anything missing uses your averages.');
  }else{p.summary=aiOff?`Based on your averages. ${aiOff}`:`Based on your averages: Warren didn't answer (${aiErr}). Tap Suggest again in a minute.`;p.tips=[]}
  const dropped=[];p.fixed=(p.fixed||[]).filter(f=>f&&f.name&&!(isDebtLike(f.name)&&!(st.fixed||[]).some(x=>x.name.toLowerCase()===String(f.name).toLowerCase())&&dropped.push(f.name))).map(f=>({name:String(f.name).slice(0,50),amount:r10(f.amount),reason:String(f.reason||''),confirm:!!f.confirm,remove:!!f.remove})).filter(f=>f.amount>0||(st.fixed||[]).some(x=>x.name.toLowerCase()===f.name.toLowerCase()));
  p.plan=(p.plan||[]).filter(x=>['attack','emergency','house','invest'].includes(x.id)).map(x=>({...x,amount:r10(x.amount)}));
  const cats={};for(const[c,v]of Object.entries(p.categories||{}))if(FLEX.has(c)&&!NODBL.has(c))cats[c]={amount:r10(v?.amount??v),reason:String(v?.reason||'')};p.categories=cats;
  const dupe=(st.fixed||[]).filter(f=>isDebtLike(f.name)).map(f=>f.name);if(dupe.length)(p.warnings=p.warnings||[]).push(`Check your fixed bills: ${dupe.join(', ')} looks like a debt payment that's also counted under Debts. Remove it from fixed bills so it isn't subtracted twice.`);
  if(dropped.length)(p.warnings=p.warnings||[]).push(`Left out of fixed bills because they're already counted under debt payments: ${dropped.join(', ')}.`);
  {const man=(analyzeSubscriptions().manual||[]).filter(m=>!m.covered),mt=man.reduce((a,m)=>a+(+m.amount||0),0);
    if(mt>0){const c=p.categories.Subscriptions||(p.categories.Subscriptions={amount:0,reason:''});c.amount=r10((+c.amount||0)+mt);c.reason=(c.reason?c.reason+' · ':'')+`+${$m(mt)} you added (not on statements)`}}
  keepBuffer(p);
  SUG=p;drawSuggestion();b.disabled=false;b.textContent='Suggest again';
}
/* make sure category limits leave at least MINBUF of spending money unassigned */
const MINBUF=200,PROTECT=new Set(['Groceries','Health']);
function keepBuffer(p){
  const a=sugAccepted(p,true),st=S.settings,inc=incSum(st);
  const flex=inc-a.fixed.reduce((x,f)=>x+(+f.amount||0),0)-debtPayments()-a.plan.reduce((x,y)=>x+(+y.amount||0),0);
  const cats=p.categories,lim=()=>Object.values(cats).reduce((x,c)=>x+(+c.amount||0),0);
  let need=lim()-(flex-MINBUF);if(need<=0)return;
  const cut={};
  const pass=names=>{const pool=names.filter(c=>cats[c]&&cats[c].amount>0),tot=pool.reduce((x,c)=>x+cats[c].amount,0);if(!tot||need<=0)return;
    for(const c of pool){const want=Math.min(cats[c].amount,Math.ceil(need*cats[c].amount/tot/10)*10);cats[c].amount-=want;cut[c]=(cut[c]||0)+want}
    need=lim()-(flex-MINBUF)};
  pass(Object.keys(cats).filter(c=>DISC.has(c)||c==='Food delivery'));
  pass(Object.keys(cats).filter(c=>!PROTECT.has(c)));
  for(const[c,v]of Object.entries(cut))if(v>0)cats[c].reason=(cats[c].reason?cats[c].reason+' · ':'')+`trimmed ${$m(v)} to keep a buffer`;
  const total=Object.values(cut).reduce((x,v)=>x+v,0);
  (p.warnings=p.warnings||[]).unshift(need>0
    ?`Even with lower limits you're ${$m(need)} short of ${$m(MINBUF)} for surprises. Lower a goal transfer before applying.`
    :`Limits lowered by ${$m(total)} so ${$m(MINBUF)} a month stays free for surprises.`)}
function prettyMerchant(d){const t=String(d||'').replace(/\.(com|ca|net)\b/gi,' ').replace(/[\/_*#]+/g,' ').split(/\s+/).filter(w=>w&&!/\d/.test(w)&&w.length>1).slice(0,3).join(' ');
  return (t||String(d||'').slice(0,30)).toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()).slice(0,36)}
/* ---------- Subscriptions: a careful review of the statements ----------
   1. Duplicates removed: the same charge (date + amount + merchant) uploaded from two statements counts once.
   2. Each merchant is checked: is it a known subscription service, does it repeat monthly at a steady price?
   3. Result per merchant: Confirmed · New · Check this (tagged Subscriptions but looks one-off) ·
      Possibly missed (looks like a subscription but sits in another category) · Ended.
   Changes are made by re-categorising the merchant's transactions (and remembering it), so the
   Subscriptions total, spending averages and budget all stay consistent and nothing counts twice. */
const SUB_KNOWN=/netflix|spotify|disney|crave|prime ?video|amazon prime|amzn prime|apple ?com ?bill|apple bill|itunes|icloud|google (one|storage|play)|youtube|microsoft|xbox|playstation|psn|nintendo|adobe|dropbox|openai|chatgpt|anthropic|claude|audible|kindle unlimited|sirius|patreon|linkedin|duolingo|canva|nytimes|new york times|globe ?(and|&) ?mail|toronto star|paramount|twitch|uber one|dashpass|skip ?plus|peloton|goodlife|fit4less|planet fitness|la fitness|anytime fitness|headspace|calm|masterclass|notion|grammarly|1password|lastpass|nordvpn|expressvpn|hulu|hbo|britbox|starz|tidal|deezer|soundcloud|substack|medium|ancestry|crunchyroll|dazn|tsn|sportsnet|fubo|apple tv|apple music|apple one|amazon music|ring protect|nest aware|costco membership|walmart\+|pc ?optimum insiders/i;
const SUB_SKIP=new Set(['Rent & housing','Bills & utilities','Phone & internet','Insurance','Debt payments','Extra debt payment','Fees & interest','Transfers','Income','Groceries','Gas & car','Eating out','Transport']);
function analyzeSubscriptions(){
  const allM=Object.keys(S.months||{}).filter(k=>(S.months[k].items||[]).length).sort(),months=allM.slice(-4),latest=months[months.length-1];
  const seen=new Map(),groups={};let dupes=0;
  for(const k of months)for(const t of monthTx(k)){
    if(!(+t.amt>0))continue;const mk=normMerchant(t.desc)||'other',known=SUB_KNOWN.test(String(t.desc).replace(/[._/*-]+/g,' '));
    if(t.cat!=='Subscriptions'&&!known&&SUB_SKIP.has(t.cat))continue;
    const dk=`${t.date}|${(+t.amt).toFixed(2)}|${mk}`;if(seen.has(dk)){if(seen.get(dk)!==(t.acct||''))dupes++;continue}seen.set(dk,t.acct||'');
    const g=groups[mk]=groups[mk]||{key:mk,name:prettyMerchant(t.desc),known:false,cats:{},tx:[],perMonth:{},accounts:new Set(),payers:{}};
    {const a=t.acct||'Unlabelled statement',pp=g.payers[a]=g.payers[a]||{acct:a,who:t.who||'',last:'',n:0};pp.n++;if(t.date>pp.last)pp.last=t.date;if(t.who)pp.who=t.who}
    g.known=g.known||known;g.cats[t.cat]=(g.cats[t.cat]||0)+1;g.tx.push({k,id:t.id,date:t.date,amt:+t.amt});g.perMonth[k]=(g.perMonth[k]||0)+(+t.amt);if(t.acct)g.accounts.add(t.acct)}
  const items=[];
  for(const g of Object.values(groups)){
    const ms=Object.keys(g.perMonth).sort(),vals=ms.map(m=>g.perMonth[m]),med=[...vals].sort((a,b)=>a-b)[Math.floor(vals.length/2)];
    const steady=vals.every(v=>Math.abs(v-med)<=Math.max(1,med*.15)),days=g.tx.map(x=>+x.date.slice(8,10)),daySpread=Math.max(...days)-Math.min(...days);
    const recurring=ms.length>=2&&steady&&(g.known||daySpread<=8||g.tx.length===ms.length*Math.round(g.tx.length/ms.length));
    const isSubCat=(g.cats.Subscriptions||0)>0;if(!isSubCat&&S.settings?.subsNot?.[g.key])continue;
    const mainCat=Object.entries(g.cats).sort((a,b)=>b[1]-a[1])[0][0],lastM=ms[ms.length-1],price=Math.round(g.perMonth[lastM]*100)/100;
    let status,why;
    if(isSubCat||g.known){
      if(lastM!==latest&&ms.length){status='ended';why=`Not charged in ${mLabel(latest)}`}
      else if(recurring){status='confirmed';why=`${g.known?'Known subscription service, ':''}charged every month at a steady price`}
      else if(ms.length===1&&months.length>1&&g.known){status='new';why='Known subscription service, first charge this month'}
      else if(ms.length===1&&months.length>1){status='check';why='Only one charge so far: could be a one-time purchase'}
      else if(!steady){status='check';why='The amount changes a lot month to month: may be shopping, not a subscription'}
      else{status='confirmed';why='Charged every month'}
      if(!isSubCat){status=status==='ended'?'ended':'missed';why=`Looks like a subscription (${g.known?'known service':'repeats monthly'}) but is categorized as ${catName(mainCat)}`}
    }else if(recurring&&price<=150){status='missed';why=`Same price every month but categorized as ${catName(mainCat)}`}
    else continue;
    const mine=S.settings?.subsConfirmed?.[g.key];
    if(mine&&isSubCat&&status!=='ended'){status='confirmed';why='You confirmed this is a subscription'}
    const ov=S.settings?.subsEdit?.[g.key];
    items.push({key:g.key,mine:!!(mine&&isSubCat),name:g.name,price:ov!=null?+ov:price,statementPrice:price,edited:ov!=null,paidFrom:Object.values(g.payers).sort((a,b)=>a.last<b.last?1:-1),months:ms,charges:g.tx.length,accounts:[...g.accounts],mainCat,status,why,known:g.known,tx:g.tx,last:g.tx.map(x=>x.date).sort().pop(),lastAmt:g.tx.sort((a,b)=>a.date<b.date?-1:1).slice(-1)[0].amt})}
  const manual=(S.settings?.subsManual||[]).map(m=>{const cover=items.find(i=>['confirmed','new','check'].includes(i.status)&&(i.key.includes(normMerchant(m.name).split(' ')[0])||normMerchant(m.name).includes(i.key.split(' ')[0])));return {...m,covered:cover?cover.name:''}});
  const order={confirmed:0,new:1,check:2,missed:3,ended:4};items.sort((a,b)=>order[a.status]-order[b.status]||b.price-a.price);
  return {items,dupes,manual,months,latest}}
/* what the budget counts as subscriptions: confirmed + new + check (they're categorized Subscriptions) + your own additions */
function subscriptionList(){const A=analyzeSubscriptions(),n=A.months.length||1;
  return [...A.items.filter(i=>['confirmed','new','check','ended'].includes(i.status)).map(i=>({key:i.key,name:i.name,monthly:i.price,seen:i.months.length,of:n,last:i.last,lastAmt:i.lastAmt,charges:i.charges,isNew:i.status==='new',ended:i.status==='ended',check:i.status==='check',edited:i.edited,from:i.paidFrom.map(p=>p.acct).join(', ')})),
    ...A.manual.filter(m=>!m.covered).map(m=>({key:'manual:'+m.id,name:m.name,monthly:+m.amount||0,seen:0,of:n,last:'',lastAmt:+m.amount||0,charges:0,manual:true,from:m.paidFrom||''}))].sort((a,b)=>b.monthly-a.monthly)}
let subsWarren={},subsOpen=new Set();
function renderSubs(){const el=$('#subsBody');if(!el)return;const A=analyzeSubscriptions();
  const live=A.items.filter(i=>['confirmed','new'].includes(i.status)),chk=A.items.filter(i=>i.status==='check'),man=A.manual.filter(m=>!m.covered),tot=live.reduce((a,i)=>a+i.price,0)+man.reduce((a,m)=>a+(+m.amount||0),0),chkT=chk.reduce((a,i)=>a+i.price,0);
  {/* looking at a past month: show what subscriptions charged that month, not just today's monthly total */
   const pm=spMonth&&spMonth!==todayStr().slice(0,7)?spMonth:null,sc=CORP?'Software & subscriptions':'Subscriptions',chg=pm?monthTx(pm).filter(t=>t.cat===sc).reduce((a,t)=>a+(+t.amt||0),0):0;
   $('#sumSubs').textContent=pm?`${live.length+man.length} · ${$c(chg)} charged in ${mLabel(pm)}`:`${live.length+man.length} · ${$c(tot)}/mo${chk.length?` · ${chk.length} to check`:''}`}
  const cats=FLEXCATS.filter(c=>c!=='Subscriptions'&&!NODBL.has(c)).concat(['Bills & utilities','Phone & internet','Insurance']);
  const W=k=>subsWarren[k]?`<div class="small" style="margin-top:2px">🤖 Warren: <b>${esc(subsWarren[k].verdict)}</b>${subsWarren[k].reason?' · '+esc(subsWarren[k].reason):''}</div>`:'';
  const fd=d=>d?new Date(d+'T12:00').toLocaleDateString('en-CA',{month:'short',day:'numeric'}):'';
  const amt=(key,val,edited,stmt)=>`<span class="subamt"><span class="num"><b>${esc($c(val))}</b>/mo</span> <button type="button" class="lbtn" data-subedit="${esc(key)}" data-val="${val}" aria-label="Edit amount">Edit</button>${edited?` <span class="pill p-t" title="Statements show ${esc($c(stmt))}">edited</span> <button type="button" class="ghost" data-subreset="${esc(key)}" style="min-height:28px;padding:0 8px;font-size:12px">Use ${esc($c(stmt))}</button>`:''}</span>`;
  const payers=i=>i.paidFrom.length?`<div class="small" style="margin-top:3px">💳 Paid from ${i.paidFrom.map(p=>`<b>${esc(p.acct)}</b>${p.who?` (${esc(pname(p.who))})`:''} · last ${esc(fd(p.last))}`).join('; ')}${i.paidFrom.length>1?' <span class="pill p-y">more than one card</span>':''}</div>`:'';
  const row=i=>`<div class="drow" style="--k:${{confirmed:'#3fbf5f',new:'#3157ff',check:'#ffb703',missed:'#8b5cf6',ended:'#868e96'}[i.status]}"><div class="drow-h"><div style="min-width:0"><b>${esc(i.name)}</b> ${amt(i.key,i.price,i.edited,i.statementPrice)}
    ${payers(i)}<div class="small muted">${esc(i.why)} · ${i.charges} charge${i.charges===1?'':'s'} in ${i.months.map(mLabel).join(', ')}</div>${W(i.key)}</div>${i.status!=='missed'?`<button type="button" class="x" data-subtrash="${esc(i.key)}" aria-label="Delete ${esc(i.name)}" title="Delete">${TRASH}</button>`:''}</div>
    <div class="subact" data-k="${esc(i.key)}" style="margin-top:6px">${i.mine&&!subsOpen.has(i.key)?`<span class="small">✅ <b>You confirmed this</b></span> <button type="button" class="ghost" data-subchange="${esc(i.key)}" style="min-height:28px;padding:0 10px;font-size:12px">Change</button>`
      :`<div class="chips"><button type="button" class="go" data-subyes="${esc(i.key)}">✓ It's a subscription</button><button type="button" class="ghost" data-subnot="${esc(i.key)}">✗ Not a subscription</button></div>`}</div></div>`;
  const recatBox=k=>`<div class="small" style="margin:4px 0"><b>What is it then?</b> Pick a category: all its charges move there and the app remembers it.</div><div class="chips"><select data-subnosel aria-label="New category" style="width:auto"><option value="">Choose a category…</option>${catOpts(cats)}</select><button type="button" class="go" data-subnogo="${esc(k)}">Move it</button><button type="button" class="ghost" data-subchange="${esc(k)}" data-back="1">Cancel</button></div>`;
  window.__recatBox=recatBox;
  const sec=(title,list,note)=>list.length?`<h4 style="margin:14px 0 4px">${title} <span class="muted small">${list.length}</span></h4>${note?`<p class="small muted" style="margin:0 0 4px">${note}</p>`:''}${list.map(row).join('')}`:'';
  const toReview=A.items.filter(i=>!i.mine&&['confirmed','new','check','missed'].includes(i.status)).length;
  el.innerHTML=`${toReview?`<div class="banner" style="margin:0 0 8px">👀 <b>${toReview} to review.</b> Tap ✓ or ✗ on each so your Subscriptions total is exactly right.</div>`:A.items.length?'<p class="small" style="margin:0 0 6px">✅ All subscriptions reviewed.</p>':''}<p class="small muted" style="margin:0 0 6px">${!A.months.length?'Add a statement and the app will find your subscriptions.':`Reviewed ${A.months.length} month${A.months.length===1?'':'s'} of statements (${A.months.map(mLabel).join(', ')}).`}${!A.months.length?'':A.dupes?` <b>${A.dupes} duplicate charge${A.dupes===1?'':'s'}</b> (the same charge on two uploaded statements) counted once.`:' No duplicate charges found.'}</p>
   ${sec('✅ Confirmed',A.items.filter(i=>i.status==='confirmed'))}
   ${sec('🆕 New this month',A.items.filter(i=>i.status==='new'))}
   ${sec('⚠️ Check these',A.items.filter(i=>i.status==='check'),'Tagged as subscriptions but they don\'t look like one. If it isn\'t, pick the right category.')}
   ${sec('🔍 Possibly missed',A.items.filter(i=>i.status==='missed'),'These look like subscriptions but are in another category, so they\'re not in your Subscriptions total yet.')}
   ${sec('⏹ Ended',A.items.filter(i=>i.status==='ended'),'Charged before but not in the latest month. Not counted in your monthly total.')}
   <h4 style="margin:14px 0 4px">➕ Added by you</h4>${man.length||A.manual.length?A.manual.map(m=>`<div class="drow" style="--k:#00b8a9"><div class="drow-h"><div><b>${esc(m.name)}</b> ${amt('manual:'+m.id,+m.amount||0,false,0)}${m.paidFrom?`<div class="small" style="margin-top:3px">💳 Paid from <b>${esc(m.paidFrom)}</b></div>`:''}<div class="small muted">${m.covered?`Now found on your statements as ${esc(m.covered)}, so it isn't counted twice`:'Not on your uploaded statements (e.g. paid from another card)'}</div></div><button type="button" class="x" data-subdel="${esc(m.id)}" aria-label="Delete ${esc(m.name)}" title="Delete">${TRASH}</button></div></div>`).join(''):'<p class="small muted" style="margin:0">Paid from an account you haven\'t uploaded? Add it here.</p>'}
   <form id="subAdd" class="form" style="margin-top:8px"><label>Name<input id="subName" placeholder="e.g. Crave" required></label><label>A month<input id="subAmt" type="number" step="any" inputmode="decimal" min="0" placeholder="$" required></label><label>Paid from<select id="subFrom"><option value="">Not sure</option>${[...S.debts.filter(d=>d.kind==='card').map(d=>d.name),...S.accounts.map(a=>a.name)].map(n=>`<option>${esc(n)}</option>`).join('')}<option>Other</option></select></label><button type="submit">Add subscription</button></form>
   <div class="row" style="margin-top:12px"><button type="button" class="ghost" id="subWarren">🤖 Ask Warren to double-check</button><span class="small muted" id="subWMsg"></span></div>
   <p class="small"><b>Subscriptions: ${esc($c(tot))}/mo</b> (confirmed, new and added by you).${chk.length?` Plus <b>${esc($c(chkT))}</b> in "Check these": sort them out so your Subscriptions limit is right.`:''}</p>`}
async function recatMerchant(key,cat){const byK={};for(const [k,m] of Object.entries(S.months||{})){let ch=false;const items=(m.items||[]).map(t=>{if((normMerchant(t.desc)||'other')===key&&t.cat!==cat){ch=true;return {...t,cat}}return t});if(ch)byK[k]=items}
  for(const [k,items] of Object.entries(byK))await write('txns/'+k,{items});
  if(S.settings)await write('app/settings',{rules:{...(S.settings.rules||{}),[key]:cat}},true);return Object.keys(byK).length}

document.addEventListener('click',async e=>{
  const y=e.target.closest('[data-subyes]');if(y){const key=y.dataset.subyes,it=analyzeSubscriptions().items.find(i=>i.key===key);y.disabled=true;
    try{if(it&&it.mainCat!=='Subscriptions')await recatMerchant(key,'Subscriptions');await write('app/settings',{subsConfirmed:{...(S.settings?.subsConfirmed||{}),[key]:true}},true);subsOpen.delete(key);
      toast(`${it?.name||'It'} confirmed as a subscription`);if(it&&it.mainCat!=='Subscriptions')offerUndo('Marked as subscription',()=>recatMerchant(key,it.mainCat))}catch(err){y.disabled=false}return}
  const nt=e.target.closest('[data-subnot]');if(nt){const key=nt.dataset.subnot,it=analyzeSubscriptions().items.find(i=>i.key===key);
    if(it&&it.mainCat!=='Subscriptions'){try{await write('app/settings',{subsNot:{...(S.settings?.subsNot||{}),[key]:true}},true);toast(`Got it: ${it.name} stays in ${catName(it.mainCat)}`);offerUndo('Marked not a subscription',async()=>{const m={...(S.settings?.subsNot||{})};delete m[key];await write('app/settings',{subsNot:m},true)})}catch(err){}return}
    const box=nt.closest('.subact');box.innerHTML=window.__recatBox(nt.dataset.subnot);box.querySelector('select').focus();return}
  const ch=e.target.closest('[data-subchange]');if(ch){ch.dataset.back?subsOpen.delete(ch.dataset.subchange):subsOpen.add(ch.dataset.subchange);renderSubs();return}
  const go=e.target.closest('[data-subnogo]');if(go){const key=go.dataset.subnogo,cat=go.closest('.subact').querySelector('[data-subnosel]').value,it=analyzeSubscriptions().items.find(i=>i.key===key);
    if(!cat){toast('Pick the right category first');return}go.disabled=true;
    try{await recatMerchant(key,cat);const m={...(S.settings?.subsConfirmed||{})};delete m[key];await write('app/settings',{subsConfirmed:m,subsNot:{...(S.settings?.subsNot||{}),[key]:true}},true);subsOpen.delete(key);
      toast(`${it?.name||'It'} moved to ${catName(cat)} and remembered`);offerUndo('Moved to '+catName(cat),()=>recatMerchant(key,it?.mainCat||'Subscriptions'))}catch(err){go.disabled=false;toast('Could not change it')}return}
  const tr=e.target.closest('[data-subtrash]');if(tr){const key=tr.dataset.subtrash,it=analyzeSubscriptions().items.find(i=>i.key===key);if(!it)return;const d=$('#subDelDlg');
    $('#sdTitle').textContent=`Delete ${it.name}?`;$('#sdTxt').textContent=`${it.charges} charge${it.charges===1?'':'s'} from ${it.paidFrom.map(p=>p.acct).join(', ')||'your statements'}, ${it.months.map(mLabel).join(', ')}.`;
    const done=()=>d.close();$('#sdCancel').onclick=done;
    $('#sdList').onclick=async()=>{done();try{await recatMerchant(key,'Other');await write('app/settings',{subsNot:{...(S.settings?.subsNot||{}),[key]:true}},true);toast(`${it.name} removed from subscriptions`);offerUndo('Removed from subscriptions',async()=>{await recatMerchant(key,'Subscriptions');const m={...(S.settings?.subsNot||{})};delete m[key];await write('app/settings',{subsNot:m},true)})}catch(err){toast('Could not remove it')}};
    $('#sdAll').onclick=async()=>{done();const backup={};try{for(const [k,m] of Object.entries(S.months||{})){const keep=(m.items||[]).filter(t=>(normMerchant(t.desc)||'other')!==key||!(+t.amt>0)||!['Subscriptions',it.mainCat].includes(t.cat));if(keep.length!==(m.items||[]).length){backup[k]=m.items;await write('txns/'+k,{items:keep})}}
      toast(`Deleted ${it.charges} charge${it.charges===1?'':'s'} for ${it.name}`);offerUndo(`${it.name} charges deleted`,async()=>{for(const [k,items] of Object.entries(backup))await write('txns/'+k,{items})})}catch(err){toast('Could not delete')}};
    d.showModal();return}
  const ed=e.target.closest('[data-subedit]');if(ed){const key=ed.dataset.subedit,cur=+ed.dataset.val||0,box=ed.closest('.subamt');
    box.innerHTML=`<input type="number" step="any" inputmode="decimal" min="0" value="${cur}" style="width:110px;display:inline-block" aria-label="Monthly amount"> <button type="button" class="go" data-subsave="${esc(key)}" style="min-height:32px;padding:0 10px">Save</button> <button type="button" class="ghost" data-subcancel="1" style="min-height:32px;padding:0 10px">Cancel</button>`;box.querySelector('input').focus();return}
  if(e.target.closest('[data-subcancel]')){renderSubs();return}
  const sv=e.target.closest('[data-subsave]');if(sv){const key=sv.dataset.subsave,v=Math.round((+sv.parentElement.querySelector('input').value||0)*100)/100;
    try{if(key.startsWith('manual:')){const id=key.slice(7),list=(S.settings?.subsManual||[]).map(m=>m.id===id?{...m,amount:v}:m);await write('app/settings',{subsManual:list},true)}
      else{const it=analyzeSubscriptions().items.find(i=>i.key===key),map={...(S.settings?.subsEdit||{})};if(it&&Math.abs(v-it.statementPrice)<.005)delete map[key];else map[key]=v;await write('app/settings',{subsEdit:map},true)}
      toast('Amount saved')}catch(err){}return}
  const rs=e.target.closest('[data-subreset]');if(rs){const map={...(S.settings?.subsEdit||{})};delete map[rs.dataset.subreset];try{await write('app/settings',{subsEdit:map},true);toast('Back to the statement amount')}catch(err){}return}
  const d=e.target.closest('[data-subdel]');if(d){const prev=S.settings?.subsManual||[],m=prev.find(x=>x.id===d.dataset.subdel);try{await write('app/settings',{subsManual:prev.filter(x=>x.id!==d.dataset.subdel)},true);offerUndo((m?.name||'Subscription')+' removed',()=>write('app/settings',{subsManual:prev},true))}catch(err){}return}
  if(e.target.id==='subWarren'&&sample){const b=e.target,msg=$('#subWMsg'),A=analyzeSubscriptions();if(!A.items.length){msg.textContent='Nothing to check yet.';return}b.disabled=true;msg.textContent='Warren is checking…';
    try{const list=A.items.map(i=>({key:i.key,name:i.name,merchantText:i.tx.length?undefined:'',price:i.price,months:i.months.length,charges:i.charges,category:i.mainCat,appSays:i.status}));
      const r=await sample.json(`Here are recurring or subscription-like merchants from an Ontario household's card statements (last ${A.months.length} months). For each, decide if it is a SUBSCRIPTION (a recurring membership or service billed automatically, e.g. streaming, software, gym, memberships) or NOT (a store, restaurant, one-off purchase, bill like phone/hydro, or a loan/card payment). Return ONLY JSON {"<key>":{"verdict":"subscription|not a subscription|unsure","reason":"under 10 words"}}.\n${JSON.stringify(list)}`,{modelTier:'quick',maxTokens:1500});
      subsWarren=r&&typeof r==='object'?r:{};delete subsWarren._repaired;renderSubs();$('#subWMsg').textContent='Warren\'s view is shown under each item. You decide: nothing changes until you pick.'}
    catch(err){msg.textContent=err?.message||'Warren could not check right now'}b.disabled=false;return}
});
document.addEventListener('click',e=>{const a=e.target.closest('[data-opensubs]');if(!a)return;setTimeout(()=>{const c=$('#subsCard');if(c){c.open=true;c.scrollIntoView({behavior:'smooth',block:'start'})}},300)});
document.addEventListener('submit',async e=>{if(e.target.id!=='subAdd')return;e.preventDefault();const name=$('#subName').value.trim(),amount=Math.round((+$('#subAmt').value||0)*100)/100;if(!name||!amount)return;
  const A=analyzeSubscriptions(),nm=normMerchant(name),hit=A.items.find(i=>i.key.includes(nm.split(' ')[0])||nm.includes(i.key.split(' ')[0]));
  if(hit&&['confirmed','new','check'].includes(hit.status)){toast(`${hit.name} is already counted from your statements`);return}
  if(hit&&hit.status==='missed'){await recatMerchant(hit.key,'Subscriptions');toast(`Found ${hit.name} on your statements and marked it as a subscription`);return}
  try{await write('app/settings',{subsManual:[...(S.settings?.subsManual||[]),{id:uid(),name:name.slice(0,40),amount,paidFrom:$('#subFrom')?.value||'',at:Date.now(),by:who()}]},true);$('#subName').value='';$('#subAmt').value='';toast('Subscription added')}catch(err){}});

let SUBCUT=new Set();
function subsRows(){const L=subscriptionList();if(!L.length)return'';const tot=L.filter(x=>!x.ended).reduce((a,x)=>a+x.monthly,0);
  return `<tr><td></td><td colspan="3" style="padding-top:0"><details class="subs" ${L.length<=8?'open':''}><summary class="small muted">${L.length} subscription${L.length===1?'':'s'} · about ${esc($c(tot))}/mo${SUBCUT.size?` · cancelling ${SUBCUT.size} saves ${esc($c(L.filter(x=>SUBCUT.has(x.key)).reduce((a,x)=>a+x.monthly,0)))}/mo`:''}${(()=>{const lim=+SUG?.categories?.Subscriptions?.amount||0,keep=L.filter(x=>!x.ended&&!SUBCUT.has(x.key)).reduce((a,x)=>a+x.monthly,0);return lim&&keep>lim+1?` · <b style="color:var(--coral)">${esc($m(keep-lim))} more than the limit: tick ones to cancel, or raise it</b>`:''})()}</summary>
   <table class="chg" style="margin-top:4px"><thead><tr><th>Subscription</th><th class="n">A month</th><th class="n">Cancel?</th></tr></thead><tbody>${L.map(x=>`<tr${SUBCUT.has(x.key)?' style="opacity:.55;text-decoration:line-through"':''}><td>${esc(x.name)}<div class="small muted">${x.from?`💳 ${esc(x.from)} · `:''}${x.edited?'amount edited · ':''}${x.manual?'added by you':x.check?'⚠️ check: may not be a subscription':x.isNew?'new this month':x.ended?`not charged in ${esc(mLabel(txStats().months.slice(-1)[0]||''))}: may have ended`:x.seen<x.of?`seen ${x.seen} of ${x.of} months`:'every month'}${x.charges>x.seen?` · ${x.charges} charges`:''}${x.last?` · last ${esc($c(x.lastAmt))} on ${esc(x.last.slice(5))}`:''}</div></td><td class="n">${esc($c(x.monthly))}</td><td class="n"><input type="checkbox" data-subcut="${esc(x.key)}" ${SUBCUT.has(x.key)?'checked':''} aria-label="Plan to cancel ${esc(x.name)}" style="width:20px;min-height:0"></td></tr>`).join('')}</tbody></table>
   <p class="small muted" style="margin:4px 0 0">Tick any you'll cancel: the Subscriptions limit drops by that amount. Wrong item, or one missing? <a href="#spending" data-opensubs="1" style="color:var(--blue)">Review subscriptions</a>.</p></details></td></tr>`}
let SUGED=new Set(),SUGORIG={};
const svResetHTML=key=>SUGED.has(key)?`<a href="#" data-svreset="${esc(key)}" style="color:var(--blue)">↺ use ${esc($m(SUGORIG[key]))}</a>`:'';
/* read or change the suggested amount behind a row key: f<i> bill, p<id> goal transfer, c<category> limit */
function sugVal(key,v){const p=SUG;if(!p)return null;const k0=key[0],r=key.slice(1);
  const tgt=k0==='f'?p.fixed[+r]:k0==='p'?p.plan.find(x=>x.id===r):k0==='c'?p.categories[r]:null;if(!tgt)return null;
  if(v===undefined)return +tgt.amount||0;
  if(!(key in SUGORIG))SUGORIG[key]=+tgt.amount||0;
  if(k0==='c'&&r==='Subscriptions'&&tgt._base!=null){const cut=tgt._base-tgt.amount;tgt._base=v+cut}
  tgt.amount=v;if(Math.abs(v-SUGORIG[key])<.5){SUGED.delete(key)}else SUGED.add(key);return v}
function drawSuggestion(){
  const st=S.settings,p=SUG;if(!p)return;
  const fx=n=>(st.fixed||[]).find(f=>f.name.toLowerCase()===n.toLowerCase());
  const pn=id=>(st.plan||[]).find(x=>x.id===id);
  const row=(key,name,cur,sug,why,off)=>`<tr><td><input type="checkbox" data-sk="${esc(key)}" ${off?'':'checked'} aria-label="Accept ${esc(name)}"></td><td><b>${esc(name)}</b><div class="why">${esc(why)}</div></td><td class="n">${cur==null?'<span class="pill p-t">new</span>':esc($m(cur))}</td><td class="n num" style="color:var(--blue)">${sug==='remove'?'<span class="pill p-r">remove</span>':`<input type="number" step="any" inputmode="decimal" min="0" class="sugin" data-sv="${esc(key)}" value="${Math.round(+sug||0)}" aria-label="Suggested amount for ${esc(name)}"><div class="small" data-svr="${esc(key)}">${svResetHTML(key)}</div>`}</td></tr>`;
  const head='<thead><tr><th></th><th>Item</th><th class="n">Now</th><th class="n">Suggested</th></tr></thead>';
  const W=(p.warnings||[]).filter(Boolean),T=(p.tips||[]).filter(Boolean);
  $('#sugOut').innerHTML=`<div class="sug"><p style="margin:0 0 8px;font-size:var(--fc,17px)">${esc(p.summary||'')}</p>
  ${T.length?`<ul style="margin:0 0 8px;padding-left:20px">${T.map(t=>`<li>💡 ${esc(t)}</li>`).join('')}</ul>`:''}
  ${W.length?`<div class="banner" style="margin:6px 0"><b>Heads up</b><ul style="margin:4px 0 0;padding-left:18px">${W.map(w=>`<li class="small">${esc(w)}</li>`).join('')}</ul></div>`:''}
  ${(()=>{const ch=[],same=[];p.fixed.forEach((f,i)=>{const cur=fx(f.name)?+fx(f.name).amount:null;(cur===f.amount&&!f.remove?same:ch).push(row('f'+i,f.name,cur,f.remove?'remove':f.amount,f.reason,f.confirm))});
    return `<h4>Fixed bills</h4>${ch.length?`<div class="scroll"><table>${head}<tbody>${ch.join('')}</tbody></table></div>`:'<p class="small muted" style="margin:0">No changes.</p>'}${same.length?`<details style="margin-top:4px"><summary class="small muted">${same.length} bill${same.length===1?'':'s'} unchanged</summary><div class="scroll"><table>${head}<tbody>${same.join('')}</tbody></table></div></details>`:''}`})()}
  <h4>Goal transfers</h4><div class="scroll"><table>${head}<tbody>${p.plan.map(x=>row('p'+x.id,pn(x.id)?.name||({invest:'Investing (TFSA / RRSP / FHSA)'}[x.id]||x.id),+(pn(x.id)?.amount||0),x.amount,x.reason)).join('')}</tbody></table></div>
  <h4>Spending limits</h4><div class="scroll"><table>${head}<tbody>${Object.entries(p.categories).map(([c,v])=>row('c'+c,catName(c),st.catBudgets?.[c]??null,v.amount,v.reason)+(c==='Subscriptions'?subsRows():'')).join('')}</tbody></table></div>
  <div class="wi" style="margin-top:14px" id="sugTotal"></div>
  <div id="sugReview" hidden></div>
  <div class="row" style="margin-top:12px" id="sugBtns"><button class="ghost" id="sugCancel" type="button">Discard</button><button class="go" id="sugCheck" type="button">Review goal impact</button></div></div>`;
  sugTotals();
}
function sugAccepted(p0,all){
  const st=S.settings,p=p0||SUG,ok=all?()=>true:k=>$(`[data-sk="${CSS.escape(k)}"]`)?.checked;
  const fixed=(st.fixed||[]).map(f=>({...f}));
  p.fixed.forEach((f,i)=>{if(!ok('f'+i))return;const j=fixed.findIndex(x=>x.name.toLowerCase()===f.name.toLowerCase());if(f.remove){if(j>=0)fixed.splice(j,1);return}if(j>=0)fixed[j].amount=f.amount;else fixed.push({id:uid(),name:f.name,amount:f.amount})});
  const plan=(st.plan||[]).map(x=>{const s=p.plan.find(y=>y.id===x.id);return s&&ok('p'+x.id)?{...x,amount:s.amount}:x});
  p.plan.forEach(x=>{if(!plan.some(y=>y.id===x.id)&&ok('p'+x.id))plan.push({id:x.id,name:x.id==='invest'?'Investing (TFSA / RRSP / FHSA)':x.id,amount:x.amount})});
  const catBudgets={...(st.catBudgets||{})};Object.entries(p.categories).forEach(([c,v])=>{if(ok('c'+c))catBudgets[c]=v.amount});
  return {fixed,plan,catBudgets};
}
let SUGIMPACT=null;
function sugTotals(){
  const a=sugAccepted(),st=S.settings,inc=incSum(st);
  const fx=a.fixed.reduce((s,f)=>s+(+f.amount||0),0),pl=a.plan.reduce((s,x)=>s+(+x.amount||0),0),flex=inc-fx-debtPayments()-pl,lim=Object.values(a.catBudgets).reduce((s,v)=>s+(+v||0),0);
  const days=new Date(new Date().getFullYear(),new Date().getMonth()+1,0).getDate();
  const amt=pl0=>{const g=id=>+(pl0.find(x=>x.id===id)?.amount||0);return {attack:g('attack'),emergency:g('emergency'),house:g('house'),invest:g('invest')}};
  const f0=forecast(amt(st.plan||[])),f1=forecast(amt(a.plan)),dd=(x,y)=>x==null||y==null||x===y?'':y<x?` <span class="pill p-g">${x-y} mo sooner</span>`:` <span class="pill p-r">${y-x} mo later</span>`;
  const impact=`<h4 style="margin:14px 0 6px">How this changes your goals</h4><table class="chg impact"><thead><tr><th>Goal</th><th class="n">Current budget</th><th class="n">With these changes</th></tr></thead><tbody>${[['Cards paid off',f0.cards,f1.cards,1,1],['CRA cleared',f0.cra,f1.cra,1,1],['Emergency fund full',f0.emergency,f1.emergency,amt(st.plan||[]).emergency,amt(a.plan).emergency],['Home fund ready',f0.home,f1.home,1,1]].map(r=>`<tr><td>${r[0]}</td><td class="n" data-l="Now">${esc(whenG(r[1],r[3]))}</td><td class="n" data-l="With changes"><b>${esc(whenG(r[2],r[4]))}</b>${dd(r[1],r[2])}</td></tr>`).join('')}<tr><td>Interest paid on ${esc(ccr())}</td><td class="n" data-l="Now">${esc($m(f0.interest))}</td><td class="n" data-l="With changes"><b>${esc($m(f1.interest))}</b>${f1.interest<f0.interest-1?` <span class="pill p-g">saves ${esc($m(f0.interest-f1.interest))}</span>`:f1.interest>f0.interest+1?` <span class="pill p-r">${esc($m(f1.interest-f0.interest))} more</span>`:''}</td></tr>${(()=>{try{const c=retCfg(),need=retNeeded(c),pc=x=>need?Math.min(999,Math.round(x/need*100)):100,eff=pl=>{const v=amt(pl).invest;return (S.esop||[]).some(e=>{const m=esopMonthly(e);return m.emp&&(Math.abs(v-m.emp)<=15||Math.abs(v-m.emp-m.match)<=15)})?0:v},d=eff(a.plan)-eff(st.plan||[]),Y=new Date().getFullYear(),dfy=f=>Y+Math.ceil(Math.max(f.cards??0,f.cra??0)/12);
      const r0=pc(retSim(c).atRetire),r1=pc(retSim(c,{extra:d,attack:amt(a.plan).attack,dfy:dfy(f1)}).atRetire),why=r1<r0?(d<0?'less going to investing now':'less extra debt money moves to retirement later'):r1>r0?(d>0?'more going to investing now':'debts gone sooner, so their payments move to retirement sooner'):'';
      return `<tr><td>Retirement on track</td><td class="n" data-l="Now">${r0}%</td><td class="n" data-l="With changes"><b>${r1}%</b>${r1>r0?` <span class="pill p-g">+${r1-r0}%</span>`:r1<r0?` <span class="pill p-r">${r1-r0}%</span>`:''}${why?`<div class="small muted" style="white-space:normal">${why}</div>`:''}</td></tr>`}catch(e){return''}})()}</tbody></table>`;
  SUGIMPACT={f0,f1,dd};
  $('#sugTotal').innerHTML=impact+`<div class="small muted">With the selected changes</div><div class="res">${esc($m(flex))}/month to spend</div><div class="small">About <b>${esc($m(flex/days))}</b> a day · category limits use ${esc($m(lim))}, leaving <b>${esc($m(flex-lim))}</b> unassigned for surprises (your buffer)${flex-lim<0?' <span class="pill p-r">limits are more than you have</span>':flex-lim<MINBUF?' <span class="pill p-r">aim for at least '+esc($m(MINBUF))+'</span>':''}</div>`;
}
$('#sugGo').addEventListener('click',suggestBudget);
document.addEventListener('click',async e=>{if(!e.target.closest('#invClash'))return;const plan=(S.settings?.plan||[]).map(p=>p.id==='invest'?{...p,amount:0}:p);try{const w=await saveBudgetChange({plan});if(w)toast('Investing set to $0. Your share plan is still counted.')}catch(err){}});
$('#sugOut').addEventListener('input',e=>{const k=e.target.dataset.sv;if(!k)return;const v=Math.max(0,Math.round(+e.target.value||0));sugVal(k,v);
  const cb=$(`#sugOut [data-sk="${CSS.escape(k)}"]`);if(cb&&!cb.checked)cb.checked=true;const rl=$(`#sugOut [data-svr="${CSS.escape(k)}"]`);if(rl)rl.innerHTML=svResetHTML(k);$('#sugReview').hidden=true;$('#sugBtns').hidden=false;sugTotals()});
$('#sugOut').addEventListener('change',e=>{if(e.target.dataset.sk){$('#sugReview').hidden=true;$('#sugBtns').hidden=false;sugTotals();return}
  if(e.target.dataset.subcut&&SUG){const k=e.target.dataset.subcut;e.target.checked?SUBCUT.add(k):SUBCUT.delete(k);
    const c=SUG.categories.Subscriptions;if(c){if(c._base==null)c._base=c.amount;const L=subscriptionList(),cut=L.filter(x=>SUBCUT.has(x.key)).reduce((a,x)=>a+x.monthly,0);
      c.amount=Math.max(0,r10(c._base-cut));c.reason=(c._reason??=c.reason)+(cut?` · minus ${$m(cut)} you plan to cancel`:'')}
    const state=Object.fromEntries($$('#sugOut [data-sk]').map(i=>[i.dataset.sk,i.checked])),openD=$('#sugOut details.subs')?.open;drawSuggestion();
    Object.entries(state).forEach(([k,v])=>{const i=$(`#sugOut [data-sk="${CSS.escape(k)}"]`);if(i)i.checked=v});const d=$('#sugOut details.subs');if(d&&openD)d.open=true;sugTotals()}});
$('#sugOut').addEventListener('click',async e=>{
  const rs=e.target.closest('[data-svreset]');if(rs){e.preventDefault();const k=rs.dataset.svreset;sugVal(k,SUGORIG[k]);const state=Object.fromEntries($$('#sugOut [data-sk]').map(i=>[i.dataset.sk,i.checked]));drawSuggestion();Object.entries(state).forEach(([k2,v])=>{const i=$(`#sugOut [data-sk="${CSS.escape(k2)}"]`);if(i)i.checked=v});sugTotals();return}
  if(e.target.id==='sugCancel'){SUG=null;SUGED=new Set();SUGORIG={};$('#sugOut').hidden=true;return}
  if(e.target.id==='sugBack'){$('#sugReview').hidden=true;$('#sugBtns').hidden=false;$('#sugOut details.subs')?.scrollIntoView({block:'nearest'});return}
  if(e.target.id==='sugCheck'){sugTotals();const a=sugAccepted(),st=S.settings,I=SUGIMPACT,n=$$('#sugOut [data-sk]').filter(i=>i.checked).length;
    const lines=[['Cards paid off',I.f0.cards,I.f1.cards],['CRA cleared',I.f0.cra,I.f1.cra],['Emergency fund full',I.f0.emergency,I.f1.emergency],['Home fund ready',I.f0.home,I.f1.home]];
    /* sooner = earlier date, or reachable now when it wasn't; later = later date, or no longer reachable */
    const better=lines.filter(l=>l[2]!=null&&(l[1]==null||l[2]<l[1])).length,worse=lines.filter(l=>l[1]!=null&&(l[2]==null||l[2]>l[1])).length;
    const R=$('#sugReview');R.hidden=false;$('#sugBtns').hidden=true;
    R.innerHTML=`<div class="card" style="margin:14px 0 0;border:2px solid var(--blue)"><b>Before you apply: ${n} change${n===1?'':'s'}${SUGED.size?`, ${SUGED.size} edited by you`:''}</b>
      <p class="small" style="margin:6px 0">${worse?`⚠️ ${worse} goal${worse===1?'':'s'} would be reached later.`:better?`👍 ${better} goal${better===1?'':'s'} would be reached sooner, and none later.`:'Your goal dates stay the same.'}</p>
      <table class="chg impact rv"><tbody>${lines.map(l=>`<tr><td>${l[0]}</td><td class="n"><b>${esc(whenG(l[2],l[0].startsWith('Emergency')?sugAccepted().plan.find(x=>x.id==='emergency')?.amount:1))}</b>${I.dd(l[1],l[2])}</td></tr>`).join('')}</tbody></table>
      <div class="row" style="margin-top:10px"><button class="ghost" id="sugBack" type="button">Keep editing</button><button class="go" id="sugApply" type="button">Apply these changes</button></div></div>`;
    R.scrollIntoView({behavior:'smooth',block:'center'});return}
  if(e.target.id!=='sugApply')return;
  if(SUBCUT.size){const L=subscriptionList().filter(x=>SUBCUT.has(x.key));for(const x of L){const title=`Cancel ${x.name} (${$c(x.monthly)}/mo)`;if(!S.tasks.some(t=>t.title===title))write('tasks/'+uid(),{title,done:false,phase:9,order:Date.now()}).catch(()=>{})}if(L.length)toast(`Added ${L.length} "cancel" task${L.length===1?'':'s'} to your checklist`)}
  const prev={fixed:S.settings.fixed,plan:S.settings.plan,catBudgets:S.settings.catBudgets||{}},a=sugAccepted();
  try{const w=await saveBudgetChange(a,{incomeEstimated:false});if(!w)return;const nx=w==='next';{const ch=[];a.fixed.forEach(f=>{const o=(prev.fixed||[]).find(x=>x.name===f.name);ch.push({label:'Bill: '+f.name,from:o?+o.amount:null,to:+f.amount})});a.plan.forEach(p=>{const o=(prev.plan||[]).find(x=>x.id===p.id);ch.push({label:p.name+' / month',from:o?+o.amount:0,to:+p.amount})});Object.entries(a.catBudgets).forEach(([c,v])=>ch.push({label:'Spending limit: '+catName(c),from:prev.catBudgets?.[c]??null,to:v}));notify(nx?'Suggested budget scheduled for '+monthStartLabel(nextMonthKey()):'Budget updated from the suggestion',nx?'This month stays as it is. These changes start next month.':'Applied the suggested budget. Bills, goal transfers and category limits below.',ch,'budget')}SUG=null;$('#sugOut').hidden=true;confetti();if(nx){renderBudget();return}toast('New budget applied');logEntry('applied a suggested budget');
    if(typeof offerUndo==='function')offerUndo('Budget updated',()=>write('app/settings',prev,true));renderBudget()}catch(err){}
});
function renderCats(){
  const st=S.settings||{},cb=st.catBudgets||{},s=txStats(),k=todayStr().slice(0,7),spent={};
  spendTx(k).forEach(t=>{spent[t.cat]=(spent[t.cat]||0)+(+t.amt||0)});
  $('#catList').innerHTML=FLEXCATS.map(c=>`<div class="catrow"><span class="sw" style="background:${CCOL[c]}"></span><span>${esc(catName(c))}<div class="small muted">${s.avg[c]?'avg '+esc($m(s.avg[c]))+'/mo · ':''}this month ${esc($m(spent[c]||0))}</div></span><input type="number" step="any" inputmode="decimal" data-cb="${esc(c)}" value="${cb[c]??''}" placeholder="No limit" aria-label="${esc(c)} limit"></div>`).join('');
  catLeftPill();
}
function catLeftPill(){const b=budgetNums(),tot=$$('[data-cb]').reduce((a,i)=>a+(+i.value||0),0),left=b.afterReq-tot;$('#catLeft').textContent=`Limits ${$m(tot)}/mo · leaves ${left<0?'−':''}${$m(Math.abs(left))} for goal transfers`;$('#catLeft').className='pill '+(left<0?'p-r':left<b.plan?'p-y':'p-g')}
$('#catList').addEventListener('input',catLeftPill);
$('#saveCats').addEventListener('click',async e=>{e.currentTarget.blur();return saveAllBudget();const cb={};$$('[data-cb]').forEach(i=>{if(i.value!=='')cb[i.dataset.cb]=+i.value||0});try{const w=await saveBudgetChange({catBudgets:cb});if(!w)return;if(w==='now')toast('Limits saved');logEntry('updated category limits')}catch(e){}});
function limitBar(c,v,k){const L=(k?budgetFor(k):S.settings)?.catBudgets?.[c];if(!L)return'';const p=v/L;return `<div class="lim"><div class="meter"><i style="width:${Math.min(100,p*100).toFixed(1)}%;background:${p>1?'#ff5d73':p>.8?'#ffb703':'#3fbf5f'}"></i></div><div class="small muted">${esc($m(v))} of ${esc($m(L))}${p>1?' · over by '+esc($m(v-L)):' · '+esc($m(L-v))+' left'}</div></div>`}
function renderWatch(){
  const cb=S.settings?.catBudgets||{},k=todayStr().slice(0,7),spent={};spendTx(k).forEach(t=>{spent[t.cat]=(spent[t.cat]||0)+(+t.amt||0)});
  const rows=Object.entries(cb).filter(([,L])=>L>0).map(([c,L])=>[c,spent[c]||0,L]).sort((a,b)=>b[1]/b[2]-a[1]/a[2]).slice(0,4);
  $('#watchCard').hidden=!rows.length;
  {const all=Object.entries(cb).filter(([,L])=>L>0).map(([c,L])=>[spent[c]||0,L]),ov=all.filter(([v,L])=>v>L).length,nr=all.filter(([v,L])=>v<=L&&v>=.8*L).length,ok=all.length-ov-nr;
   $('#sumWatch').textContent=[ov?ov+' over':'',nr?nr+' close':'',ok?ok+' on track':''].filter(Boolean).join(' · ');
   const wa=$('#watchAll');if(wa){wa.textContent=all.length>rows.length?`See all ${all.length} categories`:'Open Spending';}}
  {const al=Object.entries(cb).filter(([,L])=>L>0).map(([c,L])=>[c,spent[c]||0,L]).filter(([,v,L])=>v>=.8*L).sort((a,b)=>b[1]/b[2]-a[1]/a[2]),w=$('#watchLine');if(w){w.hidden=!al.length;if(al.length){const [c,v,L]=al[0];w.innerHTML=`<span><span class="small muted">Category limits${al.length>1?` · ${al.length-1} more near or over`:''}</span><b>${esc(catName(c))}: ${v>L?esc($m(v-L))+' over':esc($m(L-v))+' left'}</b></span><span class="go-c" aria-hidden="true">›</span>`}}}
  $('#watch').innerHTML=rows.map(([c,v])=>`<div><div class="row small"><b>${esc(catName(c))}</b></div>${limitBar(c,v)}</div>`).join('');
}

/* ---------- smart suggestions ---------- */
S.sugg=S.sugg||{};
let showAllSugg=false;
/* ---------- quarter-end reminder to upload documents ---------- */
function quarterInfo(d=new Date()){
  const y=d.getFullYear(),m=d.getMonth(),qEndMonth=Math.floor(m/3)*3-1;  // last month of the previous quarter
  const end=qEndMonth<0?new Date(y-1,11,31):new Date(y,qEndMonth+1,0),q=Math.floor(end.getMonth()/3)+1;
  const daysSince=Math.floor((d-end)/864e5);
  // also remind on the last 3 days of the current quarter
  const curEnd=new Date(y,Math.floor(m/3)*3+3,0),daysToEnd=Math.ceil((curEnd-d)/864e5);
  if(daysToEnd<=2)return {key:`${y}-Q${Math.floor(m/3)+1}`,label:`Q${Math.floor(m/3)+1} ${y}`,end:curEnd,lastMonth:curEnd.toISOString().slice(0,7),due:true,early:true};
  return {key:`${end.getFullYear()}-Q${q}`,label:`Q${q} ${end.getFullYear()}`,end,lastMonth:`${end.getFullYear()}-${String(end.getMonth()+1).padStart(2,'0')}`,due:daysSince>=0&&daysSince<=21,early:false}}
function quarterChecklist(qi){
  const latestFor=name=>{const w=String(name||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(x=>x.length>2&&!['card','credit','account','the','chequing','checking'].includes(x));let best='';
    for(const m of Object.values(S.months||{}))for(const t of m.items||[]){if(t.manual)continue;const a=String(t.acct||'').toLowerCase();if(w.length?w.some(x=>a.includes(x)):a.includes(String(name).toLowerCase()))if(t.date>best)best=t.date}return best};
  const need=qi.lastMonth+'-01',items=[];
  S.debts.filter(d=>d.kind==='card'&&(+d.balance||0)>0).forEach(d=>items.push({name:d.name,kind:'card statement',done:latestFor(d.name)>=need}));
  S.accounts.filter(a=>(a.type||'')==='chequing').forEach(a=>items.push({name:a.name,kind:'bank statement',done:latestFor(a.name)>=need}));
  const invDone=(S.files||[]).some(f=>f.kind==='Investment statements'&&(f.at||0)>=qi.end.getTime()-25*864e5);
  if(S.holdings.length||(S.esop||[]).length)items.push({name:'Investment & ESOP statements',kind:'investments',done:invDone});
  return items}
async function quarterReminder(){
  if(!S.loaded||!S.settings||!S.canWrite)return;const qi=quarterInfo();if(!qi.due||S.settings.qReminded===qi.key)return;
  try{await write('app/settings',{qReminded:qi.key},true)}catch(e){return}
  const L=quarterChecklist(qi),todo=L.filter(x=>!x.done);
  notify(`📄 ${qi.label} is ${qi.early?'ending':'over'}: time to upload your documents`,`Upload the latest statement for each account so your budget, debts and investments stay accurate. ${todo.length?todo.length+' still to do.':'Everything is already up to date.'}`,L.map(x=>({label:`${x.name} (${x.kind})`,from:null,to:x.done?'uploaded':'to do',fmt:'text'})),'reminder')}
function smartSuggestions(){
  const out=[],add=(id,lvl,title,body,impact,hash,ask)=>out.push({id,lvl,title,body,impact:Math.round(impact||0),hash,ask:ask||title});
  if(CORP){/* corporate profile: deadlines, CRA, passive income, setup */
    try{const P=profMeta(PROFILE);for(const d of corpDeadlines(P).filter(d=>d.days<=30))add('cdl-'+d.text.slice(0,12)+d.date,'high',`${d.text}: ${d.date}`,`${d.days} days left.`,0,'#taxes');
      const cra=S.debts.filter(d=>d.kind==='tax').reduce((a,d)=>a+(+d.balance||0),0);if(cra)add('ccra','high',`The corporation owes CRA ${$m(cra)}`,'CRA charges daily compound interest that isn\'t tax-deductible. Paying it off comes before investing corporate money.',0,'#plan');
      if(!S.accounts.length)add('cacct','med','Add the corporate bank account','So the app can show the cash in the corporation and plan around it.',0,'#accounts');
      const pa=corpPassive();if(pa.cut)add('cpass','med','Corporate investment income is over $50,000',`It reduces the low small-business tax limit by about ${$m(pa.cut)}.`,pa.extraTax,'#invest')}catch(e){}
    return out}
  {const qi=quarterInfo();if(qi.due){const todo=quarterChecklist(qi).filter(x=>!x.done);if(todo.length)add('qdocs-'+qi.key,'high',`${qi.label} ${qi.early?'ends soon':'is over'}: upload your documents`,`Still to upload: ${todo.map(x=>x.name).join(', ')}. Fresh statements keep your budget, debts and investments accurate.`,0,'#import')}}
  try{const cl=esopBudgetClash();if(cl)add('esop-dbl','high',`${$m(cl.inv)} in Budget setup → Investing looks like your share-plan payroll`,`${cl.person}'s ${cl.employer} contribution (${$m(cl.emp)}/mo) comes off the paycheque before take-home, so it's already out of your budget. Listing it again under Investing lowers your daily amount by ${$m(cl.inv)}/mo and counts it twice in retirement. Set Investing to $0 (the share plan is tracked automatically).`,0,'#budget')}catch(e){}
  try{const mo=new Date().getMonth()+1,y=new Date().getFullYear();if(mo>=3&&mo<=6)for(const w of PK()){const c=retCfg();if(!pensionFor(w,c)&&!t4Pension(w).years.length)continue;const pc=(c.pension||{})[w]||{};/* only a statement counts here: a pay stub can't say what the pension is worth */if(pc.src==='statement'&&String(pc.asOf||'').startsWith(String(y)))continue;add('penstmt-'+w+'-'+y,'med',`Add ${pposs(w)} ${y} pension statement`,`Pension statements usually arrive in spring. It shows what ${pposs(w)} pension is worth, which a pay stub can't, and makes the retirement plan exact.`,0,'#retirement')}}catch(e){}
  try{if(!CORP){const r=retLegacy({...(S.settings?.retire||{})}),miss=PK().filter((k,i)=>!(r['age'+(i+1)]>0)&&!(+PPL()[i]?.born>1900));if(miss.length)add('retages','high','Set your ages and retirement ages',`The retirement plan is using placeholder ages (35, retiring at 65) for ${miss.map(pname).join(' and ')}. Add ${SOLO()?'your year born':'each year born'} under Settings → People and corporations, and your retirement age in Plan → Retirement.`,0,'#settings')}}catch(e){}
  try{const qi=quarterInfo();if(qi.due){const c=retCfg(),b=retSim(c),need=retNeeded(c),pct=need?Math.round(b.atRetire/need*100):100;if(pct<100)add('retire-'+qi.key,'med',`Retirement check-in: ${pct}% on track`,`At today's pace you'd have about ${$m(b.atRetire)} at ${c.ret1}; you need about ${$m(need)}. Saving ~${$m(retExtraNeeded(c,need))}/month more would close the gap.`,0,'#retirement')}}catch(e){}
  const now=new Date(),cards=S.debts.filter(d=>d.kind==='card'&&(+d.balance||0)>0),cardBal=cards.reduce((a,d)=>a+(+d.balance||0),0);
  // employee share plans
  for(const e of S.esop.filter(x=>esopType(x)==='match')){const best=esopBest(e),has=e.pct!==''&&e.pct!=null,cur=has?esopCalc(e,+e.pct):null,ppy=+e.paysPerYear||26;
    if(best&&(!has||cur.match+1<best.c.match)){const miss=best.c.match-(cur?cur.match:0);
      add('esop-up-'+e.id,'high',`${pname(e.person)}: raise ${e.employer||'employer'} share plan to ${best.p}%`,`You're missing about ${$m(miss)} a year of employer match. It costs about ${$m((best.c.emp-(cur?cur.emp:0))/ppy)} more per paycheque and is a ${Math.round(best.c.match/Math.max(1,best.c.emp)*100)}% instant return, more than paying off a 20% card.`,miss,'invest')}
    if(best&&has&&+e.pct>best.p){const extra=cur.emp-best.c.emp,sp=e.split||{},cut=+sp.EPSP>0?'EPSP':+sp.TFSA>0?'TFSA':'RRSP';
      add('esop-over-'+e.id,cardBal?'med':'low',`${pname(e.person)}: ${best.p}% already gets the full match`,`At ${e.pct}% you put in ${$m(extra)} a year (${$m(extra/ppy)} per paycheque) that earns no match. Lowering the ${cut} portion keeps the full ${$m(best.c.match)} match${cardBal?` and frees that money for 20% card debt, saving about ${$m(extra*.2)} a year in interest`:''}. Keep it only if you want automatic ${cut==='TFSA'?'tax-free':''} savings in ${e.employer||'employer'} shares.`,cardBal?extra*.2:0,'invest')}
    const vd=esopVestDate(e);if(vd){const days=(vd-now)/864e5;if(days>0&&days<75)add('esop-vest-'+e.id,'med',`${pname(e.person)}'s matched shares vest ${vd.toLocaleDateString('en-CA',{month:'short',day:'numeric'})}`,'Once vested you can sell or transfer them. A common move is to sell some and put the money toward debt or a diversified fund.',0,'invest')}
    const P=portfolio(),val=(+e.sharesTotal||0)*esopPrice(e),all=P.value+P.unvested;if(all>5000&&val/all>.1)add('esop-conc-'+e.id,'med',`${e.employer||'Employer'} shares are ${Math.round(val/P.value*100)}% of your investments`,'Your job and savings depend on the same company. Many planners suggest keeping it near 10%.',0,'invest')
    const vested=(+e.sharesVested||0)*esopPrice(e);if(cardBal&&vested>500)add('esop-sell-'+e.id,'med',`Use ${$m(vested)} of vested shares on card debt?`,`Selling vested shares and paying a ~20% card is a guaranteed ~20% return (about ${$m(Math.min(vested,cardBal)*.2)} a year). Check plan rules and tax on the sale first.`,Math.min(vested,cardBal)*.2,'invest')}
  // debts
  {const ic=idleCash();if(ic.excess>300){const tgt=cards.slice().sort(byAvalanche)[0];if(tgt)add('idle','high',`${$m(ic.excess)} is sitting idle in your bank accounts`,`That's above your ${$m(cashBuffer())} buffer and earns little or nothing. Paying it toward ${tgt.name} saves about ${$m(Math.min(ic.excess,cardBal)*estRate(tgt)/100)} a year in interest.`,Math.min(ic.excess,cardBal)*estRate(tgt)/100,'accounts');else add('idle','med',`${$m(ic.excess)} could be earning interest`,`It's above your ${$m(cashBuffer())} buffer. A high-interest savings account (~2.5%) would earn about ${$m(ic.excess*.025)} a year.`,ic.excess*.025,'accounts')}}
  const noRate=cards.filter(d=>d.rate==null||d.rate==='');if(noRate.length)add('rates','med',`Add interest rates for ${noRate.length} card${noRate.length>1?'s':''}`,`Without them the payoff order and dates are estimates. The rate is on each statement (often 19.99%–22.99%).`,0,'plan');
  for(const d of S.debts)if(+d.limit&&(+d.balance||0)>+d.limit)add('overlimit-'+d.id,'high',`${d.name} is ${$m(d.balance-d.limit)} over its limit`,'Over-limit balances can bring fees or a frozen account. Call the lender about a limit increase or bring it under the limit.',0,'plan');
  const top=attackDebts().sort(byAvalanche)[0];if(top&&planExtra()>0)add('target','low',`This month's extra ${$m(planExtra())} goes to ${top.name}`,`It has the highest interest rate${top.rate!=null&&top.rate!==''?` (${top.rate}%)`:''}. Pay minimums on everything else.`,0,'plan');
  // FHSA deadline
  const m=now.getMonth();if(m>=9){for(const g of S.goals.filter(g=>/^fhsa/.test(g.id))){const room=(+g.target||0)-(+g.current||0);if(room>0){const who=PK().find(k=>g.id===fhsaId(k))||A1;let rate=.3;try{rate=engMarg(engCfg(),who)??.3}catch(e){}
    add('fhsa-'+g.id,'high',`${pname(who)}: FHSA room of ${$m(room)} ends Dec 31`,`Each dollar in is deductible: about ${$m(room*rate)} back at ~${Math.round(rate*100)}% (or carry the deduction forward to a higher-income year). Unused room carries forward only up to $8,000.`,room*rate,'plan')}}}
  // savings & spending
  const em=S.goals.find(g=>g.id==='emergency');if(em&&(+em.current||0)<5000)add('starter','high','Build a $5,000 starter emergency fund','It stops surprise bills going on a 20% card.',0,'plan');
  const b=budgetNums(),k=todayStr().slice(0,7),spent={};spendTx(k).forEach(t=>{spent[t.cat]=(spent[t.cat]||0)+(+t.amt||0)});
  for(const[c,L]of Object.entries(S.settings?.catBudgets||{}))if(L>0&&(spent[c]||0)>L)add('over-'+c+k,'med',`${catName(c)} is ${$m(spent[c]-L)} over its limit`,`Spent ${$m(spent[c])} of ${$m(L)} this month. Pausing it for the rest of the month keeps the daily amount on track.`,0,'spending');
  if(b.flexBudget>0&&b.spent/b.flexBudget>b.day/b.dim+.15)add('pace'+k,'med','Spending is running ahead of the month',`${Math.round(b.spent/b.flexBudget*100)}% of the monthly budget is used with ${Math.round(b.day/b.dim*100)}% of the month gone.`,0,'today');
  const fees=monthTx(k).filter(t=>t.cat==='Fees & interest').reduce((a,t)=>a+(+t.amt||0),0);if(fees>20)add('fees'+k,'med',`${$m(fees)} went to fees and interest this month`,'Paying cards in full and avoiding over-limit and NSF fees turns this into savings.',fees*12,'spending');
  const st=txStats(),subs=(st.recurring||[]).filter(r=>r.category==='Subscriptions');const subT=subs.reduce((a,r)=>a+r.monthly,0);if(subT>60)add('subs','low',`Review ${$m(subT)}/month of subscriptions`,`${subs.slice(0,4).map(r=>r.name).join(', ')}. Cancelling one or two you rarely use frees money for debt.`,subT*12*.3,'spending');
  const lastImport=allTx().filter(t=>!t.manual).map(t=>t.date).sort().pop();if(!lastImport||(Date.now()-Date.parse(lastImport))/864e5>35)add('stmts','low','Add this month\'s statements','The daily amount, budget suggestions and these tips get sharper with recent transactions.',0,'import');
  {const su=SETUP(),mo=todayStr().slice(0,7),tr=su?TRACK():'';if(su&&tr!=='budget'&&su.missed!==mo&&(tr==='statements'||now.getDate()>=20)&&gsSteps().every(x=>x.done)&&!out.some(x=>x.id==='stmts'))add('missed-'+mo,'low',"Add this month's statement",tr==='log'?"Warren adds what you didn't log. Optional.":'Warren reads the PDF and sorts it for you.',0,'import')}
  {const st=S.settings||{},miss=(st.fixed||[]).filter(f=>!(+f.amount)).map(f=>f.name);if((miss.length||st.incomeEstimated)&&!(SETUP()&&!SETUP().done))add('numfix','med',miss.length?`Add your ${miss.length>2?miss.length+' missing bill amounts':miss.join(' and ')+(miss.length>1?' amounts':' amount')}`:'Confirm your take-home pay',`Makes your daily number accurate.${miss.length>2?' Missing: '+miss.join(', ')+'.':''}${miss.length&&st.incomeEstimated?' Your take-home pay is also an estimate.':''}`,0,'budget')}
  add('checkin','low','Weekly check-in',SOLO()?'Update your balances. It keeps the plan honest.':'Update balances together. It keeps the plan honest.',0,'today');
  for(const d of S.debts){if(d.convertDate&&(+d.balance||0)>0){const mo=(Date.parse(d.convertDate+'-01')-Date.now())/(30.4*864e5);if(mo>0&&mo<12)add('conv-'+d.id,'high',`${d.name}: interest-only ends ${d.convertDate}`,`Payments will rise when it switches to repayment. Ask the lender for the new payment now and build it into the budget.`,0,'plan')}}
  {const open=lateReturns();if(open.length)add('taxfile','high',`File ${open.length} tax return${open.length>1?'s':''}`,`${open.slice(0,5).join(', ')}${open.length>5?'…':''}. Filing stops penalties growing and unlocks your RRSP and FHSA room. Upload slips in Taxes to get going.`,0,'taxes')}
  const t1=S.tasks.filter(t=>!t.done&&t.phase===1).sort((a,b)=>(a.order||0)-(b.order||0))[0];if(t1)add('task-'+t1.id,'med','Next step: '+t1.title,'This unlocks everything else in phase 1 (getting current with the CRA).',0,'plan');
  const dis=S.sugg.dismissed||{},rank={high:0,med:1,low:2};
  return out.filter(x=>!(dis[x.id]>Date.now())).sort((a,b)=>(rank[a.lvl]-rank[b.lvl])||(b.impact-a.impact));
}

/* where each suggestion belongs: where money goes → Best next dollar; spending → Spending; one company → Invest; the rest → To do */
const SGAREA=[[/^(esop-up|esop-over|esop-sell|idle|overlimit|target|fhsa|starter)/,'money'],[/^(over-|pace|fees|subs)/,'spend'],[/^esop-conc/,'invest']];
const sgArea=id=>(SGAREA.find(([r])=>r.test(id))||[0,'todo'])[1];
const smartOf=a=>smartSuggestions().filter(s=>(CORP?'todo':sgArea(s.id))===a&&!s.id.startsWith('task-'));
const sgHash=s=>'#'+String(s.hash||'today').replace(/^#/,'');
/* ---------- one To do list, every item with a date ----------
   Two kinds of date. "due" is real: a legal or contract deadline, or a date someone picked. It turns red when missed.
   "aim" is only our suggestion: spread out so a week is never full, and it moves forward quietly when missed. */
const dDiff=d=>Math.round((Date.parse(d)-Date.parse(todayStr()))/864e5);
const dShort=d=>new Date(d+'T12:00').toLocaleDateString('en-CA',{month:'short',day:'numeric',...(d.slice(0,4)!==todayStr().slice(0,4)&&Math.abs(dDiff(d))>200?{year:'numeric'}:{})});
const isoOf=x=>`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;
const nextDow=(w,from)=>{const t=from||todayStr();return dayAdd(t,(w-new Date(t+'T12:00').getDay()+7)%7)};
/* reminders the app makes have no stored date: each keeps to its own Saturday, more often when it matters more */
function satFor(id,every){let d=nextDow(6);const h=[...id].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7)%every;for(let i=0;i<every;i++){if(Math.round(Date.parse(d)/6048e5)%every===h)return d;d=dayAdd(d,7)}return d}
const MON='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
/* a deadline that comes from the task itself: "by Dec 31" in its words, or opening an FHSA, which only counts for this year until Dec 31 */
function taskDeadline(t){const s=String(t.title||''),m=s.match(/\b(?:by|before|due)\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})\b(?:,?\s*(20\d\d))?/i),y=todayStr().slice(0,4);
  if(m&&+m[2]>=1&&+m[2]<=31){const mk=yy=>`${yy}-${String(MON.indexOf(m[1].toLowerCase())+1).padStart(2,'0')}-${m[2].padStart(2,'0')}`,d=mk(m[3]||y);return m[3]||dDiff(d)>=0?d:mk(+y+1)}
  return /\bopen\b.*\bFHSAs?\b/i.test(s)?y+'-12-31':null}
/* give every open task of the current phase a day to aim for; later phases wait their turn without a date */
const AIMQ=new Map();let aimT=0;
function planAims(){if(!S.loaded)return;const td=todayStr(),ph=phaseNow(),open=S.tasks.filter(t=>!t.done&&!t.due&&!t.noDate&&!taskDeadline(t));
  const used=new Set(open.filter(t=>t.aim&&t.aim>=td).map(t=>t.aim)),need=open.filter(t=>!(t.aim>=td)&&(CORP||t.aim||(t.phase||9)<=ph||(t.phase||9)===9)).sort((a,b)=>((a.phase||9)-(b.phase||9))||((a.order||0)-(b.order||0)));let d=dayAdd(td,3);
  for(const t of need){while(used.has(d))d=dayAdd(d,4);t.aim=d;used.add(d);AIMQ.set(t.id,d)}
  if(AIMQ.size&&S.canWrite&&db){clearTimeout(aimT);aimT=setTimeout(async()=>{const L=[...AIMQ];AIMQ.clear();for(const [id,aim] of L){const t=S.tasks.find(x=>x.id===id);if(t&&!t.done&&!t.due&&!t.noDate)/* update, never set: only this one field may change */try{await db.doc('tasks/'+id).update({aim})}catch(e){}}},1500)}}
function taskWhen(t){if(t.due)return {d:t.due,k:'due'};if(t.noDate)return {k:'none'};const dl=taskDeadline(t);if(dl)return {d:dl,k:'due',fixed:'own'};return t.aim>=todayStr()?{d:t.aim,k:'aim'}:{k:'none'}}
function sgWhen(s){const id=s.id;
  if(id==='checkin'){const l=S.log.find(x=>x.type==='checkin'),from=l?dayAdd(isoOf(new Date(l.at)),4):todayStr();return {d:nextDow(0,from>todayStr()?from:todayStr()),k:'day'}}
  if(id==='taxfile'){const y=Math.min(...lateReturns().map(x=>+(x.match(/20\d\d/)||[9999])[0]));if(y<9999)return {d:`${y+1}-04-30`,k:'due',fixed:'The CRA sets this date.'}}
  if(id.startsWith('cdl-')){const x=new Date((s.title.match(/: ([^:]+)$/)||[])[1]);if(!isNaN(x))return {d:isoOf(x),k:'due',fixed:'The CRA sets this date.'}}
  if(id.startsWith('conv-')){const x=S.debts.find(d=>'conv-'+d.id===id)?.convertDate;if(x)return {d:x+'-01',k:'due',fixed:'Your lender sets this date.'}}
  if(id.startsWith('esop-vest-')){const e=S.esop.find(x=>'esop-vest-'+x.id===id),v=e&&esopVestDate(e);if(v)return {d:isoOf(v),k:'on',fixed:'Your share plan sets this date.'}}
  const own=S.sugg.dates?.[id];if(own==='none')return {k:'none'};if(own&&own>=todayStr())return {d:own,k:'aim'};
  return {d:satFor(id,s.lvl==='high'?1:s.lvl==='med'?2:4),k:'aim'}}
const tdGroup=w=>!w.d?3:w.k==='due'&&dDiff(w.d)<0?0:dDiff(w.d)<=7?1:dDiff(w.d)<=30?2:3;
function todoList(){try{rollFhsa()}catch(e){}try{planAims()}catch(e){console.error(e)}const open=S.tasks.filter(t=>!t.done),has=r=>open.some(t=>r.test(t.title||'')),out=[];
  for(const s of smartOf('todo')){if(s.id==='rates'&&has(/interest rate/i))continue;if(/^(stmts|missed-)/.test(s.id)&&has(/statements?/i))continue;out.push({kind:'sg',s,w:sgWhen(s)})}
  for(const t of open)out.push({kind:'task',t,w:taskWhen(t)});
  if(CORP&&!LITE){const k=ymPrev(todayStr().slice(0,7)),st=booksState(k),n=BOOKS.filter(([id])=>st[id]).length,m=todayStr().slice(0,8)+'15';if(n<BOOKS.length)out.push({kind:'books',t0:`Monthly books for ${ymName(k)}: ${n} of ${BOOKS.length} done`,w:{d:dDiff(m)>=0?m:nextDow(6),k:'aim',fixed:1}})}
  for(const c of CORPDUE)out.push({kind:'corp',c,w:{d:dayAdd(todayStr(),c.days),k:'due',fixed:1}});
  const K={due:0,on:1,day:1,aim:2,none:3},lv={high:0,med:1,low:2};
  return out.map((x,i)=>({...x,i,g:tdGroup(x.w)})).sort((a,b)=>a.g-b.g||(a.w.d&&b.w.d?(a.w.d<b.w.d?-1:a.w.d>b.w.d?1:0):0)||K[a.w.k]-K[b.w.k]||(a.s&&b.s?lv[a.s.lvl]-lv[b.s.lvl]:0)||(a.t&&b.t?taskSort(a.t,b.t):a.i-b.i))}
function tdChip(x,full){const w=x.w,n=w.d?dDiff(w.d):0,ref=x.kind==='task'?'task:'+x.t.id:x.kind==='sg'&&x.s.id!=='checkin'?'sg:'+x.s.id:'';let c='',t='';
  if(w.k==='none'){c='aim';t='Add a date'}
  else if(w.k==='due'){c=n<=7?'red':'';t=n<0?(full&&n<-60?'Since '+new Date(w.d+'T12:00').toLocaleDateString('en-CA',{month:'short',year:'numeric'}):'Overdue'):n===0?'Due today':'Due '+dShort(w.d)}
  else if(w.k==='day'){c='soon';t=n===0?'Today':n<7?new Date(w.d+'T12:00').toLocaleDateString('en-CA',{weekday:'long'}):dShort(w.d)}
  else if(w.k==='on'){t='On '+dShort(w.d)}
  else{c='aim';t=n===0?'Aim for today':'Aim for '+dShort(w.d)}
  return ref?`<button type="button" class="tdc ${c}" data-tddate="${esc(ref)}" aria-haspopup="dialog" aria-label="${esc(t)}. Change the date">${esc(t)}</button>`:`<span class="tdc ${c}">${esc(t)}</span>`}
const TDARR='<span class="tda" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></span>';
function todoRow(x,full){const row=(lead,main,sub,attr='')=>`<div class="tdi${full?' full':''}" ${attr}>${lead}<div class="tdt">${main}${full&&sub?`<div class="small muted">${sub}</div>`:''}</div>${tdChip(x,full)}</div>`;
  if(x.kind==='task'){const t=x.t,c=taskCheck(t),sub=[t.who&&t.who!=='Both'?esc(pname(t.who)):'',t.note?esc(String(t.note).slice(0,120)):'',c&&!c.done?esc(c.note):''].filter(Boolean).join(' · ');
    return row(`<label class="tchk"><input type="checkbox" data-task="${esc(t.id)}" aria-label="Done: ${esc(t.title)}"></label>`,`<span class="ttext" data-tedit="${esc(t.id)}" role="button" tabindex="0"><span class="tt">${esc(t.title)}</span></span>`,sub,`data-tdid="${esc(t.id)}"`)}
  if(x.kind==='books')return row(TDARR,`<button type="button" class="tdl" data-gobooks>${esc(x.t0)}</button>`,'');
  if(x.kind==='corp')return row(TDARR,`<button type="button" class="tdl" data-prof="${esc(x.c.id)}">${esc(x.c.name)}: ${esc(x.c.txt)}</button>`,'');
  const s=x.s;let body=esc(s.body);if(s.id==='checkin'){const n=streak(),l=S.log.find(y=>y.type==='checkin');body=[l?`Last one ${esc(dShort(isoOf(new Date(l.at))))}${l.who?' by '+esc(pname(l.who)):''}`:body,n?`${n}-week streak`:''].filter(Boolean).join(' · ')}
  return row(TDARR,s.id==='checkin'?`<button type="button" class="tdl" data-tdcheck>${esc(s.title)}</button>`:`<a class="tdl" href="${esc(sgHash(s))}">${esc(s.id.startsWith('cdl-')?s.title.replace(/: [^:]+$/,''):s.title)}</a>`,body,`data-sgid="${esc(s.id)}"`)}
function renderTodo(){const L=todoList(),el=$('#todoCard'),none='<p class="muted" style="margin:6px 0 0">Nothing to do right now.</p>',stale=$('#hero')?.classList.contains('stale')&&!CORP;
  if(el){el.hidden=!!SETUP()&&!SETUP().done&&gsSteps().some(x=>!x.done);/* first day: the four starting steps come before anything else */const n=stale||(!CORP&&$('#watchLine')&&!$('#watchLine').hidden&&innerWidth<900&&txtSize()!=='compact')?2:3;el.innerHTML=`<div class="row"><h3 style="margin:0">To do</h3><a href="#todo" class="small td-all">${L.length>n?`See all ${L.length}`:'Open list'}</a></div>${L.slice(0,n).map(x=>todoRow(x,false)).join('')||none}`}
  const au=$('#todoAuto');if(au)au.innerHTML=['Overdue','This week','Next 30 days','Later'].map((g,i)=>{const R=L.filter(x=>x.g===i);return R.length?`<h3 class="td-g">${g}</h3><div class="card">${R.map(x=>todoRow(x,true)).join('')}</div>`:''}).join('')||`<div class="card">${none}</div>`}
/* tap a date to change it */
let TDREF=null;
function openDate(ref){const [k,...r]=ref.split(':'),id=r.join(':'),t=k==='task'?S.tasks.find(x=>x.id===id):null,s=k==='sg'?smartSuggestions().find(x=>x.id===id):null;if(!t&&!s)return;TDREF={k,id};
  let d=$('#dateDlg');if(!d){d=document.createElement('dialog');d.id='dateDlg';d.className='sheet';d.setAttribute('aria-labelledby','ddT');document.body.append(d)}
  const w=t?taskWhen(t):sgWhen(s),td=todayStr(),sat=nextDow(6),mon=dayAdd(td,30),fixed=s&&w.fixed,cur=w.d,opt=(v,l)=>`<button type="button" data-ddset="${v}" aria-pressed="${v===cur}">${l}${v===cur?' ✓':''}</button>`,wk=x=>new Date(x+'T12:00').toLocaleDateString('en-CA',{weekday:'short',month:'short',day:'numeric'});
  const line=fixed?`${w.k==='due'&&dDiff(w.d)<0?'It was due':w.k==='on'?'It happens':'It is due'} ${esc(wk(w.d)+(w.d.slice(0,4)!==td.slice(0,4)?', '+w.d.slice(0,4):''))}. ${esc(w.fixed)}`:w.fixed==='own'?'This deadline comes from the task. Pick another day if it is wrong.':w.k==='aim'?'We suggested this date. Change it to suit you.':w.k==='due'?'You picked this date.':'No date yet. When would you like to do it?';
  const mid=cur&&![td,sat,mon].includes(cur)&&dDiff(cur)>=0?opt(cur,esc(wk(cur))):opt(dayAdd(td,7),'In a week');
  d.innerHTML=`<div class="dlg"><div class="row" style="flex-wrap:nowrap;align-items:flex-start"><h2 id="ddT" style="min-width:0;overflow-wrap:anywhere">${esc(t?t.title:s.title)}</h2><button type="button" class="ghost" data-ddx aria-label="Close">✕</button></div><p class="small muted" style="margin:4px 0 12px">${line}</p>
   ${fixed?'':`<div class="dd-g">${opt(td,'Today')}${opt(sat,'This weekend')}${mid}${opt(mon,'In a month')}</div>
   <label class="dd-r">Pick a date<input type="date" id="ddPick" min="${td}" value="${cur&&dDiff(cur)>=0?cur:''}"></label>
   <button type="button" class="dd-r" data-ddset="none" aria-pressed="${w.k==='none'}">No date${w.k==='none'?' ✓':''}</button>`}
   ${t&&!CORP&&!SOLO()?`<label class="dd-r">For<select id="ddWho">${peopleOpts([],t.who)}<option value="Both"${!isPerson(t.who)?' selected':''}>Together</option></select></label>`:''}
   <div class="row dd-f">${t?'<button type="button" class="linkbtn" data-ddedit>Edit words</button><button type="button" class="linkbtn dd-rm" data-ddrm>Remove</button>':`<a class="linkbtn" href="${esc(sgHash(s))}" data-ddx>Open the page</a>${sample?'<button type="button" class="linkbtn" data-ddask>Ask Warren</button>':''}<button type="button" class="linkbtn dd-rm" data-ddhide>Hide for 30 days</button>`}</div></div>`;
  if(!d.open)d.showModal()}
async function setDate(v){const r=TDREF;if(!r)return;$('#dateDlg')?.close();
  try{if(r.k==='task'){const f=v==='none'?{due:'',aim:'',noDate:true}:{due:v,aim:'',noDate:false};f.remindedFor='';Object.assign(S.tasks.find(x=>x.id===r.id)||{},f);await write('tasks/'+r.id,f,true)}
    else{const dates={...(S.sugg.dates||{}),[r.id]:v};S.sugg={...S.sugg,dates};await write('app/sugg',{...S.sugg,dates})}
    toast(v==='none'?'No date':'Moved to '+dShort(v))}catch(e){toast('Could not save. Try again')}renderTodo()}
document.addEventListener('click',async e=>{const T=e.target,c=T.closest?.('[data-tddate]');if(c){openDate(c.dataset.tddate);return}if(T.id==='dateDlg'||T.closest?.('[data-ddx]')){$('#dateDlg')?.close();return}
  const s=T.closest?.('[data-ddset]');if(s){setDate(s.dataset.ddset);return}
  const t=TDREF?.k==='task'?S.tasks.find(x=>x.id===TDREF.id):null;
  if(T.closest?.('[data-ddedit]')&&t){$('#dateDlg').close();openTask(t);return}
  if(T.closest?.('[data-ddrm]')&&t){$('#dateDlg').close();const {id,...rest}=t;try{await db.doc('tasks/'+id).delete();offerUndo('To-do removed',()=>write('tasks/'+id,rest))}catch(x){toast('Could not remove it')}return}
  if(T.closest?.('[data-ddask]')){const g=smartSuggestions().find(x=>x.id===TDREF.id);$('#dateDlg').close();if(g)askAbout(g);return}
  if(T.closest?.('[data-ddhide]')){const id=TDREF.id,prev=S.sugg;$('#dateDlg').close();try{await write('app/sugg',{...prev,dismissed:{...(prev.dismissed||{}),[id]:Date.now()+30*864e5}});offerUndo('Hidden for 30 days',()=>write('app/sugg',{...prev,dismissed:{...(prev.dismissed||{}),[id]:0}}))}catch(x){}}});
document.addEventListener('change',async e=>{if(e.target.id==='ddPick'&&e.target.value)setDate(e.target.value);if(e.target.id==='ddWho'&&TDREF?.k==='task'){try{await write('tasks/'+TDREF.id,{who:e.target.value},true);toast('Saved')}catch(x){}}});
document.addEventListener('click',e=>{if(e.target.closest?.('[data-gobooks]')){goTo('#todo','#corpBooks');return}if(e.target.closest?.('[data-tdcheck]'))$('#openCheckin')?.click()});
/* things worth a look on the page they are about */
function renderTips(area,sel){const el=$(sel);if(!el||CORP)return;const L=smartOf(area);el.hidden=!L.length;el.innerHTML=L.length?`<h3 style="margin:0 0 2px">Worth a look</h3>${L.map(s=>`<div class="td"><span class="td-dot ${s.lvl}" aria-hidden="true"></span><div><b>${esc(s.title)}</b><div class="small muted">${esc(s.body)}</div></div><span class="td-act"><button type="button" class="linkbtn" data-sgdis="${esc(s.id)}" style="color:var(--mut)!important">Hide</button></span></div>`).join('')}`:''}
/* extra lines for Best next dollar: deadlines that apply whatever the ranking says, and places the money could come from */
function engExtras(){if(CORP)return '';const L=smartOf('money'),hide=s=>`<button type="button" class="linkbtn" data-sgdis="${esc(s.id)}" style="color:var(--mut)!important">Hide</button>`;
  const dl=L.filter(s=>s.id.startsWith('fhsa-')),src=L.filter(s=>/^(idle|esop-over|esop-sell)/.test(s.id));
  const first=engPlan(ENGAMT).blocked||engRank(engCfg())[0]?.high;
  return `${dl.length?`<details class="eng-note" data-acck="engdl" ${openAcc.has('engdl')?'open':''}><summary style="cursor:pointer"><b>⏰ FHSA room ends Dec 31</b> · ${dl.map(s=>esc(s.title.replace(/^(.*?): FHSA room of (\$\S+).*$/,'$1 $2'))).join(', ')}</summary><p style="margin:8px 0 0">${first?'The step above still comes first, unless you have money for both.':'Worth filling before the year ends if you have the money.'}</p>${dl.map(s=>`<p style="margin:8px 0 0"><b>${esc(s.title)}.</b> ${esc(s.body)} ${hide(s)}</p>`).join('')}</details>`:''}
   ${src.length?`<details class="eng-src" data-acck="engsrc" ${openAcc.has('engsrc')?'open':''}><summary>Where the money could come from · ${src.length}${CHEV}</summary>${src.map(s=>`<div class="eng-srcr"><div><b>${esc(s.title)}</b><div class="small muted">${esc(s.body)}</div></div>${hide(s)}</div>`).join('')}</details>`:''}`}
function renderSmart(){/* corporations: a short list of deadlines and setup steps */
  const L=smartSuggestions(),show=showAllSugg?L:L.slice(0,3);if(!$('#smart'))return;
  $('#smartCount').textContent=L.length?String(L.length):'all clear';
  $('#smart').innerHTML=show.map(s=>`<div class="td"><span class="td-dot ${s.lvl}" aria-hidden="true"></span><div><b>${esc(s.title)}</b><div class="small muted">${esc(s.body)}</div></div><span class="td-act"><a class="linkbtn" href="${esc(sgHash(s))}" style="text-decoration:none">Open</a><button type="button" class="linkbtn" data-sgask="${esc(s.id)}">Ask Warren</button><button type="button" class="linkbtn" data-sgdis="${esc(s.id)}" style="color:var(--mut)!important">Hide</button></span></div>`).join('')||'<p class="muted">Nothing needs your attention right now.</p>';
  $('#smartMore').hidden=L.length<=3;$('#smartMore').textContent=showAllSugg?'Show fewer':`Show all ${L.length}`}
$('#smartMore').addEventListener('click',()=>{showAllSugg=!showAllSugg;renderSmart()});
document.addEventListener('click',async e=>{
  const d=e.target.closest('[data-sgdis]'),a=e.target.closest('[data-sgask]');
  if(d){const dismissed={...(S.sugg.dismissed||{}),[d.dataset.sgdis]:Date.now()+30*864e5};try{await write('app/sugg',{...S.sugg,dismissed});const prev=S.sugg;offerUndo('Suggestion hidden',()=>write('app/sugg',{...prev,dismissed:{...(prev.dismissed||{}),[d.dataset.sgdis]:0}}))}catch(err){}return}
  if(a){const s=smartSuggestions().find(x=>x.id===a.dataset.sgask);if(s)askAbout(s)}
});

/* ==================== Profiles: the Household, plus any corporations the household adds ====================
   Each corporation is a full copy of the app (Today → More) with its own data, stored under p/<profile>/...
   Switching reloads the app into that profile. "app/profiles" and "app/standing" are shared by all profiles. */
const PROF_KINDS={consulting:{label:'Consulting or services company (CCPC)',icon:'💼'},mpc:{label:'Medical professional corporation',icon:'🩺'},prof:{label:'Other professional corporation',icon:'⚖️'},other:{label:'Other small business (CCPC)',icon:'🏢'}};
/* corporations are whatever app/profiles lists (each has a name and an owner); ids are opaque storage keys */
const CORPIDS=()=>Object.entries(S.profiles||{}).filter(([id,m])=>id!=='home'&&m&&typeof m==='object'&&m.name&&!m.removed).map(([id])=>id);
const profMeta=id=>{if(id==='home')return {name:'Household',icon:'🏠'};const m=(S.profiles||{})[id]||{};return {kind:'consulting',status:'inactive',yearEnd:'12-31',hst:'none',...m,owner:m.owner||A1,name:m.name||'Corporation',icon:(PROF_KINDS[m.kind]||PROF_KINDS.consulting).icon}};
function switchProfile(id){if(id===PROFILE)return;if(id!=='home'&&!CORPIDS().includes(id))return;try{localStorage.setItem('omp-profile',id)}catch(e){}location.hash='#today';location.reload()}
const CORP_DEFAULTS=id=>({income:{revenue:0},corp:true,
  fixed:[['Accounting & bookkeeping',0],['Software & subscriptions',0],['Phone & internet (business share)',0],['Insurance (liability / professional)',0],['Bank fees',0]].map(([name,amount])=>({id:uid(),name,amount})),
  plan:[{id:'attack',name:'Extra to CRA & business debt',amount:0},{id:'emergency',name:'Operating reserve',amount:0},{id:'house',name:'Opportunity fund',amount:0},{id:'invest',name:'Corporate investing',amount:0}],
  categories:{},created:todayStr()});
async function corpSetup(){if(!CORP||!S.canWrite)return;if(!S.settings){await write('app/settings',CORP_DEFAULTS(PROFILE));
    await write('goals/emergency',{name:'Operating reserve (3–6 months of costs)',target:0,current:0,kind:'emergency'});await write('goals/house',{name:'Opportunity fund',target:0,current:0,kind:'opportunity'})}
  /* a corporation's name and owner are set when it is added, so nothing to fill in here */}
/* header strip + More-menu switcher */

/* ---------- Your data: download a copy, or delete it ---------- */
const dataPrefix=()=>CORP?'p/'+PROFILE+'/':'';
function myDocs(){const all=window.OMP?.data?.all?.()||{},pre=dataPrefix();return Object.fromEntries(Object.entries(all).filter(([k])=>pre?k.startsWith(pre):true))}
function saveBlob(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
const dataStamp=()=>todayStr();
const dataName=()=>CORP?profMeta(PROFILE).name:(window.OMP?.data?.household?.().name||'Our household');
const pl=(n,w,ws)=>`${n} ${n===1?w:(ws||w+'s')}`;
function dataCounts(){const D=myDocs(),pre=dataPrefix(),n=re=>Object.keys(D).filter(k=>re.test(k.slice(pre.length))).length;
  const tx=Object.entries(D).filter(([k])=>/^txns\//.test(k.slice(pre.length))).reduce((a,[,v])=>a+((v?.items)||[]).length,0);
  return {docs:Object.keys(D).length,tx,months:n(/^txns\//),debts:n(/^debts\//),accounts:n(/^accounts\//),files:n(/^files\//),holdings:n(/^holdings\//)}}
function downloadJSON(){const D=myDocs(),out={app:'CTRL + Fin',version:'2026-12-21b',exportedAt:new Date().toISOString(),household:dataName(),profile:CORP?PROFILE:'all',note:'Your full data. Keep it private. You can load it back when you set up a household.',docs:D};
  saveBlob(`ctrlfin-${CORP?PROFILE:'household'}-${dataStamp()}.json`,JSON.stringify(out,null,1),'application/json');toast('Downloaded your data')}
/* Minimal .xlsx writer (no library): stored zip + SpreadsheetML. Numbers stay numbers; amounts get a money format. */
const CRCT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRCT[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
function zipStore(files){const enc=new TextEncoder(),parts=[],cen=[];let off=0;
  const u16=v=>[v&255,(v>>>8)&255],u32=v=>[v&255,(v>>>8)&255,(v>>>16)&255,(v>>>24)&255];
  for(const [name,text] of files){const nm=enc.encode(name),d=enc.encode(text),c=crc32(d);
    const h=new Uint8Array([...u32(0x04034b50),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c),...u32(d.length),...u32(d.length),...u16(nm.length),...u16(0)]);
    parts.push(h,nm,d);cen.push(new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c),...u32(d.length),...u32(d.length),...u16(nm.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),nm);
    off+=h.length+nm.length+d.length}
  const cs=cen.reduce((a,x)=>a+x.length,0);
  return new Blob([...parts,...cen,new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(cs),...u32(off),...u16(0)])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
function makeXlsx(sheets){const x=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
  const col=n=>{let s='';n++;while(n){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=(n-m-1)/26}return s};
  const money=/amount|amt|balance|value|payment|price|cost|limit|income|total|owed|paid/i;
  const used=new Set(),names=sheets.map(sh=>{let b=sh.name.replace(/[\[\]:*?\/\\]/g,' ').slice(0,31)||'Sheet',n=b,k=2;while(used.has(n.toLowerCase()))n=b.slice(0,28)+' '+k++;used.add(n.toLowerCase());return n});
  const ws=sheets.map(sh=>{const head=sh.rows[0]||[];const mcols=head.map(h=>money.test(String(h)));
    const widths=head.map((h,c)=>Math.min(60,Math.max(8,...sh.rows.slice(0,300).map(r=>String(r[c]??'').length))+2));
    const rows=sh.rows.map((r,ri)=>`<row r="${ri+1}">${r.map((v,ci)=>{const ref=col(ci)+(ri+1);if(v===null||v===undefined||v==='')return '';
      if(ri>0&&typeof v==='number'&&isFinite(v))return `<c r="${ref}"${mcols[ci]?' s="2"':''}><v>${v}</v></c>`;
      if(ri>0&&typeof v==='boolean')return `<c r="${ref}" t="b"><v>${v?1:0}</v></c>`;
      return `<c r="${ref}" t="inlineStr"${ri===0?' s="1"':''}><is><t xml:space="preserve">${x(String(v).slice(0,32000))}</t></is></c>`}).join('')}</row>`).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${head.length?`<cols>${widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols>`:''}<sheetData>${rows}</sheetData></worksheet>`});
  const files=[['[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${ws.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
   ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
   ['xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n,i)=>`<sheet name="${x(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
   ['xl/_rels/workbook.xml.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${ws.map((_,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${ws.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
   ['xl/styles.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0.00;[Red]-&quot;$&quot;#,##0.00"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFC8F52A"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="164" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'],
   ...ws.map((w,i)=>[`xl/worksheets/sheet${i+1}.xml`,w])];
  return zipStore(files)}
/* Workbook: Summary, Transactions, one sheet per list (debts, accounts, holdings…), and Everything else as field/value rows. */
const XL_NAMES={txns:'Transactions',debts:'Debts',accounts:'Accounts',holdings:'Holdings',goals:'Goals',files:'Documents',subs:'Subscriptions',payouts:'Payouts',ins:'Insurance',esop:'Share plans',opps:'Opportunities'};
const xlLabel=k=>String(k).replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[_-]+/g,' ').replace(/^./,c=>c.toUpperCase());
function dataWorkbook(){const D=myDocs(),pre=dataPrefix(),c=dataCounts();const groups={},other=[];
  for(const [k,v] of Object.entries(D)){const rel=k.slice(pre.length),parts=rel.split('/');
    if(parts[0]==='txns')continue;
    if(parts.length===2&&parts[0]!=='app'&&v&&typeof v==='object'&&!Array.isArray(v))(groups[parts[0]]=groups[parts[0]]||[]).push(v);
    else{const walk=(o,path)=>{if(o&&typeof o==='object'){const e=Array.isArray(o)?o.map((v,i)=>[i+1,v]):Object.entries(o);if(!e.length)other.push([rel,path,'']);for(const [kk,vv] of e)walk(vv,path?path+' › '+kk:String(kk))}else other.push([rel,path,o])};walk(v,'')}}
  const tx=Object.entries(D).filter(([k])=>/^txns\//.test(k.slice(pre.length))).flatMap(([k,v])=>((v?.items)||[]).map(t=>[t.date||'',t.desc||'',typeof t.amt==='number'?t.amt:(+t.amt||t.amt||''),t.cat?catName(t.cat):'',t.acct||'',t.who?pname(t.who):'',k.slice(pre.length).split('/')[1]||''])).sort((a,b)=>a[0]<b[0]?-1:1);
  const prim=v=>v===null||['string','number','boolean'].includes(typeof v);
  const sheets=[{name:'Summary',rows:[['What','Value'],['App','CTRL + Fin'],[CORP?'Profile':'Household',dataName()],['Downloaded',new Date().toLocaleString('en-CA')],['Transactions',c.tx],['Months of spending',c.months],['Debts',c.debts],['Accounts',c.accounts],['Holdings',c.holdings],['Uploaded documents (originals stay in the app)',c.files],['Keep this file private','Do not share it or email it unprotected']]},
   {name:'Transactions',rows:[['Date','Description','Amount','Category','Account','Who','Month'],...tx]}];
  for(const [g,list] of Object.entries(groups).sort()){const keys=[...new Set(list.flatMap(o=>Object.keys(o).filter(k=>prim(o[k]))))];if(!keys.length)continue;
    keys.sort((a,b)=>(a==='name'?-1:b==='name'?1:0));sheets.push({name:XL_NAMES[g]||xlLabel(g),rows:[keys.map(xlLabel),...list.map(o=>keys.map(k=>prim(o[k])?o[k]:''))]})}
  sheets.push({name:'Everything else',rows:[['Document','Field','Value'],...other]});
  return makeXlsx(sheets)}
function downloadXLSX(){try{const b=dataWorkbook(),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`ctrlfin-${CORP?PROFILE:'household'}-${dataStamp()}.xlsx`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);toast('Downloaded your Excel file')}catch(e){toast('Could not build the Excel file: '+e.message)}}
function renderDataCard(){const el=$('#dataBody');if(!el)return;const c=dataCounts(),nm=dataName();
  {const e=$('#sumData');if(e)e.textContent=`${c.docs} item${c.docs===1?'':'s'} · download or delete`}
  el.innerHTML=`<div class="dgrp"><h3 style="font-size:var(--fb,16px);margin:0 0 4px">Download a copy</h3>
   <p class="small muted" style="margin:0">${CORP?`Everything in ${esc(nm)}`:'Everything in your household, including the corporation profiles'}: ${pl(c.tx,'transaction')} over ${pl(c.months,'month')}, ${pl(c.debts,'debt')}, ${pl(c.accounts,'account')}, ${pl(c.holdings,'holding')}, settings and notes.</p>
   <div class="dbtns"><button type="button" id="dlJson">⬇ Everything (.json)</button><button type="button" class="ghost" id="dlXlsx">⬇ Excel (.xlsx)</button></div>
   <p class="small muted" style="margin:0">The .json file is complete and can be loaded back when you set up a household. The Excel file has a sheet for transactions, debts, accounts, holdings and everything else, and opens in Excel, Numbers or Google Sheets. ${c.files?`Your ${c.files} original document${c.files===1?'':'s'} (statements, slips) download one by one from <a href="#import">Your documents</a>.`:''} Keep these files private.</p></div>
   <div class="dgrp"><h3 style="font-size:var(--fb,16px);margin:0 0 4px">Delete</h3>
   <p class="small muted" style="margin:0 0 10px">${CORP?`Deletes everything in ${esc(nm)}: its numbers, settings and uploaded documents. The household and the other profiles stay. It can't be undone.`:`Deletes the household${SOLO()?'':' for both of you'}: every number, setting, profile and uploaded document. It can't be undone.`}</p>
   <button type="button" class="ghost dangerline" id="wipeOpen">${CORP?`Delete ${esc(nm)} data`:'Delete all data'}</button></div>`}
function openWipe(){const c=dataCounts(),nm=dataName();$('#wpTitle').textContent=CORP?`Delete ${nm} data?`:'Delete all data?';
  $('#wpWhat').innerHTML=`<p style="margin:0 0 6px">This permanently deletes:</p><ul style="margin:0;padding-left:20px"><li>${pl(c.tx,'transaction')} and ${pl(c.months,'month')} of spending</li><li>${pl(c.debts,'debt')}, ${pl(c.accounts,'account')} and ${pl(c.holdings,'holding')}</li><li>${pl(c.files,'uploaded document')}</li><li>${CORP?'Its settings, tax records and plans':'All settings, plans, tax records and both corporation profiles'}</li></ul>${CORP||SOLO()?'':'<p style="margin:8px 0 0"><b>This deletes it for both of you.</b> Your partner will see an empty app.</p>'}`;
  const em=$('#hhEmail')?.textContent||'';$('#wpEmail').textContent=em;$('#wpLogin').checked=false;$('#wpType').value='';$('#wpGo').disabled=true;$('#wpMsg').textContent='';$('#wpCancel').disabled=false;$('#wpGo').textContent='Delete forever';WPLEAVE=false;$('#wipeDlg').showModal();
  /* someone who didn't set up a shared household can only leave it; it stays for the others */
  if(!CORP&&window.OMP?.data?.members)window.OMP.data.members().then(list=>{if(!list||!$('#wipeDlg').open)return;const me=list.find(m=>m.is_me),others=list.filter(m=>!m.is_me);if(!others.length||me?.is_owner)return;WPLEAVE=true;
    $('#wpTitle').textContent='Leave the household?';$('#wpGo').textContent='Leave household';
    $('#wpWhat').innerHTML=`<p style="margin:0 0 6px">You'll lose access to this household. ${esc(others.map(o=>o.email||'The others').join(' and '))} keep${others.length===1?'s':''} all the numbers and documents.</p><p style="margin:0" class="muted">Only the person who set up the household can delete it for everyone.</p>`}).catch(()=>{})}
let WPLEAVE=false;
async function runWipe(){const msg=t=>{$('#wpMsg').textContent=t};$('#wpGo').disabled=true;$('#wpCancel').disabled=true;const D=window.OMP?.data;
  try{if(!D)throw new Error('Not connected');
   if(CORP){const pre=dataPrefix(),paths=Object.values(myDocs()).map(d=>d?.path).filter(p=>typeof p==='string'&&p.startsWith(D.household().id+'/'));
    msg(`Deleting ${paths.length} document${paths.length===1?'':'s'}…`);if(paths.length)await D.removeFiles(paths);msg('Deleting the numbers…');await D.wipe(pre);
    try{for(const k of Object.keys(localStorage))if(k.endsWith('-'+PROFILE)||k.includes('-'+PROFILE+'-'))localStorage.removeItem(k)}catch(e){}
    msg('Done. Starting fresh…');setTimeout(()=>{location.hash='#today';location.reload()},1200);return}
   if(!WPLEAVE&&D.members){const l=await D.members().catch(()=>null);if(l&&l.some(m=>!m.is_me)&&!l.find(m=>m.is_me)?.is_owner)WPLEAVE=true}
   if(WPLEAVE){msg('Leaving the household…');const r=await D.deleteHousehold($('#wpLogin').checked);try{for(const k of Object.keys(localStorage))if(/^omp-/.test(k))localStorage.removeItem(k)}catch(e){}
     msg(r==='left'?'You\'ve left the household. Signing you out…':'Done. Signing you out…');setTimeout(async()=>{await D.signOut();location.hash='';location.reload()},1500);return}
   const paths=await D.filePaths();msg(`Deleting ${paths.length} document${paths.length===1?'':'s'}…`);if(paths.length)await D.removeFiles(paths);
   msg('Deleting the household…');let needsSql=false;
   try{await D.deleteHousehold($('#wpLogin').checked)}catch(e){if(e.message==='NEEDS_SQL'){needsSql=true;await D.wipe()}else throw e}
   try{for(const k of Object.keys(localStorage))if(/^omp-/.test(k))localStorage.removeItem(k)}catch(e){}
   if(needsSql){msg('Your data is deleted. The empty account may stay for a while. Signing you out…');setTimeout(async()=>{await D.signOut();location.reload()},5000);return}
   msg('Done. Signing you out…');setTimeout(async()=>{await D.signOut();location.hash='';location.reload()},1500)}
  catch(e){msg('Could not finish: '+(e.message||e)+'. Nothing else was changed after this point. Try again.');$('#wpGo').disabled=false;$('#wpCancel').disabled=false}}
document.addEventListener('click',e=>{const t=e.target.closest?.('button');if(!t)return;
  if(t.id==='dlJson'||t.id==='wpDl')downloadJSON();else if(t.id==='dlXlsx')downloadXLSX();else if(t.id==='wipeOpen')openWipe();
  else if(t.id==='wpCancel')$('#wipeDlg').close();else if(t.id==='wpGo')runWipe()});
document.addEventListener('input',e=>{if(e.target.id==='wpType')$('#wpGo').disabled=e.target.value.trim().toUpperCase()!=='DELETE'});
document.addEventListener('toggle',e=>{if(e.target.id==='dataCard'&&e.target.open)renderDataCard()},true);
function renderProfileUI(){const P=profMeta(PROFILE);document.body.classList.toggle('corp',CORP);document.body.classList.toggle('lite',LITE);applyCorpText();
  let strip=$('#profStrip');if(!strip){strip=document.createElement('div');strip.id='profStrip';document.querySelector('header')?.after(strip)}
  strip.hidden=!CORP;if(CORP&&S.profilesLoaded&&!CORPIDS().includes(PROFILE)){switchProfile('home');return}if(CORP)strip.innerHTML=`<span>${P.icon} <b>${esc(P.name)}</b> <span class="muted small">${esc({inactive:'inactive',planned:'planned'+(P.startYear?' for '+P.startYear:''),active:'active'}[P.status]||'')}</span></span><button type="button" class="ghost" data-prof="home" style="min-height:30px;padding:2px 12px">🏠 Back to Household</button>`;
  let box=$('#profSwitch');if(!box){box=document.createElement('div');box.id='profSwitch';$('#morePanel')?.prepend(box)}
  box.innerHTML=CORPIDS().length||CORP?`<b class="ps-h">Switch to</b>`+['home',...CORPIDS()].map(id=>{const m=profMeta(id),on=id===PROFILE,inf=CORPINFO[id],sub=id==='home'?(CORP?'Your shared money':PK().map(pname).join(' and ')):[{inactive:'Inactive',planned:'Planned',active:'Active'}[m.status]||'Not set up',inf?'cash '+$m(inf.cash):'',inf?.cra?'owes CRA '+$m(inf.cra):''].filter(Boolean).join(' · ');return `<button type="button" data-prof="${esc(id)}" class="ps${on?' on':''}"${on?' aria-current="true"':''}><span class="ps-i">${m.icon}</span><span><b>${esc(m.name)}</b><small>${esc(sub)}</small></span><span class="ps-g">${on?'✓':'Open'}</span></button>`}).join('')+(S.canWrite&&!CORP?`<button type="button" id="corpAddOpen" class="linkbtn">+ Add a corporation</button>`:''):(S.canWrite?`<button type="button" id="corpAddOpen" class="linkbtn">+ Add a corporation</button>`:'');
  document.title=CORP?`${P.name} · CTRL + Fin`:'CTRL + Fin';
  const rc=$('#retCard');if(rc)rc.hidden=CORP;const oc=$('#oppCard');if(oc)oc.hidden=!CORP;const ct=$('#corpToday');if(ct)ct.hidden=!CORP;const cx=$('#corpTax');if(cx)cx.hidden=!CORP;const cp=$('#corpPassive');if(cp)cp.hidden=!CORP;
  if(CORP){taxWho='Corporation';const tw=$('#taxWho');if(tw)tw.hidden=true}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-prof]');if(b){e.preventDefault();if(b.dataset.prof===PROFILE)closeMore();switchProfile(b.dataset.prof)}});




/* ---------- First day: only for households set up with the new sign-up (settings.setup) ---------- */
const SETUP=()=>CORP?null:(S.settings?.setup||null);
const TRACK=()=>SETUP()?.track||'statements';
const TRACKS={log:['✍️','Log as I go','Tap + when you buy something.'],statements:['📄','Upload statements','Once a month, Warren reads your bank PDF and sorts it for you.'],budget:['🎯','Just a budget','No tracking. The app spreads your budget over the month.']};
async function setupSet(patch){const next={...(S.settings?.setup||{}),...patch};S.settings={...(S.settings||{}),setup:next};render();try{await write('app/settings',{setup:next},true)}catch(e){}}
function gsSteps(){const st=S.settings||{},su=SETUP()||{};return [
  {id:'pay',t:'Add your take-home pay',d:'2 min',done:incSum(st)>0},
  {id:'bills',t:'Add your regular bills',d:'Rent, phone, insurance…',done:(st.fixed||[]).some(f=>+f.amount>0)||!!su.billsDone},
  {id:'debts',t:'Add your debts',d:su.applies?.loans?'Cards, lines of credit, student loans. Skip if you have none':'Skip if you have none',done:S.debts.length>0||!!su.noDebts,skip:true},
  {id:'limits',t:'Set your spending budget',d:'We suggest one',done:Object.values(st.catBudgets||{}).some(v=>+v>0)||!!su.limitsDone}]}
function renderStartCard(){const el=$('#startCard');if(!el)return;const su=SETUP();if(!su||su.done){el.hidden=true;return}el.hidden=false;
  const L=gsSteps(),n=L.filter(x=>x.done).length,me=pname(isPerson(S.me)?S.me:A1),partner=PK().find(k=>k!==(isPerson(S.me)?S.me:A1)),joined=Object.keys(S.members||{}).length>1;
  const X=[['📄','Upload a bank statement','Warren fills in your spending for you','stmt'],...(partner&&!joined?[['👫',`Invite ${pname(partner)}`,'Share the household','invite']]:[]),['🎯','Add a goal','Emergency fund, trip, first home','goal'],
    ...(su.applies?.corp&&!CORPIDS().length?[['💼','Add your corporation','Its own books, taxes and plan','corp']]:[]),...(su.applies?.share&&!(S.esop||[]).length?[['🏢','Add your share plan or pension','So the app can count the free money','share']]:[])];
  el.innerHTML=`<h2 style="margin:0 0 2px;font-size:var(--fh,24px)">Welcome, ${esc(me)} 👋</h2><p class="small muted" style="margin:0 0 12px">${n<4?'A few quick steps and you\'ll see what you can really spend today.':'You\'re all set. Your daily number is ready.'}</p>
   <div class="row"><b>Getting started</b><span class="small" style="color:light-dark(#4a6d00,#c5fa54);font-weight:800">${n} of 4 done</span></div><div class="gs-bar"><i style="width:${n*25}%"></i></div>
   ${L.map(x=>`<div class="gs-step${x.done?' done':''}"><span class="gs-dot">${x.done?'✓':''}</span><span><b>${esc(x.t)}</b><span class="small muted">${esc(x.d)}</span></span>${x.done?'':`<span>${x.skip?`<button type="button" class="gs-go" data-gs="nodebts" style="color:inherit!important;opacity:.7;font-weight:600;margin-right:10px">None</button>`:''}<button type="button" class="gs-go" data-gs="${x.id}">Start →</button></span>`}</div>`).join('')}
   <div class="gs-extras"><div class="row"><b>Optional extras</b><span class="small muted">any time</span></div>${X.map(([ic,t,d,k])=>`<div class="gs-x"><span style="font-size:var(--fe,20px)">${ic}</span><span><b style="display:block">${esc(t)}</b><span class="small muted">${esc(d)}</span></span><button type="button" class="gs-go" data-gx="${k}">Add</button></div>`).join('')}</div>
   ${n===4?`<button type="button" class="ghost" data-gx="hide" style="width:100%;margin-top:10px">Hide this</button>`:''}`}
const goTo=(hash,sel,after)=>{const vw=$(sel)?.closest('.view')?.id;if(vw)hash='#'+vw.slice(2);location.hash=hash;setTimeout(()=>{const t=$(sel);if(t){const d=t.closest('details');if(d)d.open=true;if(t.tagName==='DETAILS')t.open=true;t.scrollIntoView({behavior:'smooth',block:'start'});after&&after(t)}},350)};
/* regular bills by hand */
const BILLS=[['🏠','Rent'],['🏦','Mortgage'],['📱','Phone'],['🌐','Internet'],['⚡','Hydro'],['🔥','Heating gas'],['🚗','Car insurance'],['🏡','Home or tenant insurance'],['🏋️','Gym'],['🎬','Streaming'],['👶','Childcare'],['🧾','Other']];
let billSel=null;
function openBills(){const fx=S.settings?.fixed||[];billSel={};for(const [,n] of BILLS){const f=fx.find(x=>x.name===n);if(f)billSel[n]=+f.amount||''}if(!Object.keys(billSel).length)for(const n of ['Rent','Phone','Internet'])billSel[n]='';drawBills();$('#billsDlg').showModal()}
function drawBills(){const tot=Object.values(billSel).reduce((a,v)=>a+(+v||0),0);
  $('#billsBody').innerHTML=`<div class="small muted">Getting started · 2 of 4</div><h2 style="margin:2px 0 4px;font-size:var(--fh,24px)">Your regular bills</h2><p class="small muted" style="margin:0">The things you pay every month. Tap to add, then type the amount.</p>
   <div class="bill-chips">${BILLS.map(([ic,n])=>`<button type="button" class="bill-chip${n in billSel?' on':''}" data-bill="${esc(n)}" aria-pressed="${n in billSel}">${ic} ${esc(n)}</button>`).join('')}</div>
   ${Object.keys(billSel).map(n=>{const ic=(BILLS.find(b=>b[1]===n)||['🧾'])[0];return `<div class="bill-row"><span>${ic} ${esc(n)}</span><input type="number" step="any" inputmode="decimal" min="0" class="money" data-billamt="${esc(n)}" value="${esc(billSel[n])}" placeholder="$"><span class="small muted">/mo</span></div>`}).join('')}
   <div class="bill-tot"><span>Bills total</span><b>${$m(tot)} / month</b></div>
   <div class="row" style="gap:8px"><button type="button" class="ghost" data-billclose>Cancel</button><button type="button" class="pri" id="billsSave" style="flex:1">Save bills</button></div>
   <p class="small muted" style="text-align:center;margin:10px 0 0">Have a statement handy? <a href="#import" data-billclose>Let Warren find your bills instead</a> (optional)</p>`}
async function saveBills(){const cur=S.settings?.fixed||[],names=new Set(BILLS.map(b=>b[1])),keep=cur.filter(f=>!names.has(f.name));
  const add=Object.entries(billSel).filter(([,v])=>+v>0).map(([n,v])=>({id:(cur.find(f=>f.name===n)?.id)||'b-'+n.toLowerCase().replace(/[^a-z0-9]+/g,'-'),name:n,amount:Math.round(+v*100)/100}));
  const fixed=[...keep,...add];S.settings={...(S.settings||{}),fixed};$('#billsDlg').close();try{await write('app/settings',{fixed},true);if(SETUP())await setupSet({billsDone:true});toast(add.length?`Saved ${add.length} bill${add.length>1?'s':''}`:'Saved')}catch(e){toast('Could not save. Try again.')}}
/* a first spending budget: what's left after bills, debt payments and goal transfers, split across everyday categories */
const LIMIT_SPLIT=[['Groceries',.28],['Eating out',.12],['Transport',.12],['Shopping',.12],['Entertainment',.08],['Personal care',.05],['Health',.05],['Subscriptions',.04],['Giving',.04],['Other',.10]];
let limSel=null;
function openLimits(){const b=budgetNums(),avail=Math.max(0,Math.round(b.afterReq-b.plan)),cb=S.settings?.catBudgets||{};
  const spend=Math.round(avail*.7/10)*10;limSel=Object.fromEntries(LIMIT_SPLIT.map(([c,w])=>[c,+cb[c]>0?+cb[c]:Math.round(spend*w/10)*10]));drawLimits(avail);$('#limitsDlg').showModal()}
function drawLimits(avail){const tot=Object.values(limSel).reduce((a,v)=>a+(+v||0),0);
  $('#limitsBody').innerHTML=`<div class="small muted">Getting started · 4 of 4</div><h2 style="margin:2px 0 4px;font-size:var(--fh,24px)">Your spending budget</h2>
   <p class="small muted" style="margin:0 0 8px">${avail>0?`After bills and debt payments you have about <b>${$m(avail)}</b> a month. We suggest spending about <b>${$m(Math.round(avail*.7/10)*10)}</b> of it and keeping the rest for debts, your emergency fund and goals. Change any amount.`:'Add your take-home pay and bills first, then this suggests a split. You can still type limits now.'}</p>
   ${Object.keys(limSel).map(c=>`<div class="bill-row"><span>${esc(catName(c))}</span><input type="number" step="any" inputmode="decimal" min="0" class="money" data-lim="${esc(c)}" value="${esc(limSel[c]||'')}" placeholder="$"><span class="small muted">/mo</span></div>`).join('')}
   <div class="bill-tot"><span>Spending budget</span><b>${$m(tot)} / month${avail>0&&tot>avail?` <span style="color:#d92d3a">(${$m(tot-avail)} more than you have)</span>`:avail>0?` <span class="small muted">· ${$m(avail-tot)} left for saving</span>`:''}</b></div>
   <div class="row" style="gap:8px"><button type="button" class="ghost" data-limclose>Cancel</button><button type="button" class="pri" id="limitsSave" style="flex:1">Save budget</button></div>`}
async function saveLimits(){const catBudgets={...(S.settings?.catBudgets||{})};for(const [c,v] of Object.entries(limSel)){if(+v>0)catBudgets[c]=Math.round(+v);else delete catBudgets[c]}
  S.settings={...(S.settings||{}),catBudgets};$('#limitsDlg').close();try{await write('app/settings',{catBudgets},true);if(SETUP())await setupSet({limitsDone:true});toast('Spending budget saved')}catch(e){toast('Could not save. Try again.')}}
function openTrack(){const cur=TRACK();$('#trackBody').innerHTML=`<h2 style="margin:0 0 4px;font-size:var(--fh,22px)">How do you want to track spending?</h2><p class="small muted" style="margin:0 0 10px">Switch any time, or mix them.</p>
   <div class="su-opts">${Object.entries(TRACKS).map(([k,[ic,t,d]])=>`<button type="button" class="su-opt${k===cur?' on':''}" data-track="${k}"><span class="su-ic">${ic}</span><span><b>${t}</b><span class="small muted">${d}</span></span><span class="su-tick">✓</span></button>`).join('')}</div>
   <button type="button" class="ghost" data-trackclose style="width:100%;margin-top:12px">Close</button>`;$('#trackDlg').showModal()}
function renderFirstDay(){try{renderStartCard()}catch(e){console.warn(e)}const su=SETUP(),tr=TRACK(),qa=$('#quickAdd')?.closest('details');
  
  const tl=$('#trackLine');if(tl){tl.hidden=!su;if(su)tl.innerHTML=`Tracking: ${esc(TRACKS[tr][1])} · <button type="button" class="gs-go" data-trackopen>Change</button>`}}
document.addEventListener('click',e=>{const t=e.target.closest?.('[data-gs],[data-gx],[data-bill],[data-billclose],#billsSave,[data-limclose],#limitsSave,[data-track],[data-trackopen],[data-trackclose],#logBigBtn');if(!t)return;
  const gs=t.dataset.gs,gx=t.dataset.gx;
  if(gs==='pay')return goTo('#budget','#incPeople',x=>x.querySelector('input')?.focus());
  if(gs==='bills')return openBills();if(gs==='debts')return openDebtDialog(null);if(gs==='nodebts')return setupSet({noDebts:true});if(gs==='limits')return openLimits();
  if(gx==='stmt')return void(location.hash='#import');if(gx==='invite')return goTo('#budget','#hhCard');if(gx==='goal')return goTo('#plan','#goals');
  if(gx==='corp')return goTo('#budget','#pplCard',()=>{renderPeopleCard(true);const a=$('#coAdd');if(a)a.open=true});if(gx==='share')return goTo('#invest','#esopCard');
  if(gx==='hide')return setupSet({done:true});if(gx==='notnow')return setupSet({missed:todayStr().slice(0,7)});
  if(t.dataset.bill!=null){e.preventDefault();const n=t.dataset.bill;for(const i of $$('#billsBody [data-billamt]'))billSel[i.dataset.billamt]=i.value;if(n in billSel)delete billSel[n];else billSel[n]='';drawBills();$(`#billsBody [data-billamt="${CSS.escape(n)}"]`)?.focus();return}
  if(t.hasAttribute('data-billclose'))return $('#billsDlg').close();if(t.id==='billsSave'){for(const i of $$('#billsBody [data-billamt]'))billSel[i.dataset.billamt]=i.value;return saveBills()}
  if(t.hasAttribute('data-limclose'))return $('#limitsDlg').close();if(t.id==='limitsSave'){for(const i of $$('#limitsBody [data-lim]'))limSel[i.dataset.lim]=i.value;return saveLimits()}
  if(t.dataset.track){$('#trackDlg').close();return setupSet({track:t.dataset.track})}if(t.hasAttribute('data-trackopen'))return openTrack();if(t.hasAttribute('data-trackclose'))return $('#trackDlg').close();
  if(t.id==='logBigBtn'){const d=$('#quickAdd')?.closest('details');if(d){d.open=true;d.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>$('#qaAmt')?.focus(),250)}}});
document.addEventListener('input',e=>{if(e.target.dataset?.billamt!=null){billSel[e.target.dataset.billamt]=e.target.value;const tot=Object.values(billSel).reduce((a,v)=>a+(+v||0),0),b=$('#billsBody .bill-tot b');if(b)b.textContent=`${$m(tot)} / month`}
  if(e.target.dataset?.lim!=null){limSel[e.target.dataset.lim]=e.target.value;const tot=Object.values(limSel).reduce((a,v)=>a+(+v||0),0),b=$('#limitsBody .bill-tot b');if(b)b.textContent=`${$m(tot)} / month`}});

/* ---------- Warren's monthly answers (counted on the server; no limit shows nothing) ---------- */
function usageText(){const u=window.OMP?.aiUsage;if(!u||u.limit==null)return '';const left=Math.max(0,u.limit-u.used);return left?`${left} of ${u.limit} Warren answers left this month`:`Warren is resting until ${u.resets}`}
let usageWarned='';function updateUsageUI(){const t=usageText();for(const el of $$('.wusage'))el.textContent=t;const u=window.OMP?.aiUsage;
  if(u&&u.limit!=null){const left=u.limit-u.used,key=u.month+':'+(left<=0?0:left<=10?10:'');if(left<=10&&usageWarned!==key&&usageWarned!==''){toast(left>0?`${left} Warren answers left this month`:`Warren is resting until ${u.resets}`)}usageWarned=key}}
window.addEventListener('omp-usage',updateUsageUI);

/* ---------- People and corporations (Budget setup) ---------- */
let pplKey='';function renderPeopleCard(force){const el=$('#pplBody');if(!el||CORP)return;if(el.contains(document.activeElement)&&document.activeElement!==document.body)return;
  const L=PPL(),C=CORPIDS(),yr=new Date().getFullYear(),key=JSON.stringify([L,C.map(id=>(S.profiles||{})[id]),S.canWrite]);if(!force&&key===pplKey&&el.innerHTML)return;pplKey=key;const coOpen=$('#coAdd')?.open;
  $('#sumPpl')&&($('#sumPpl').textContent=`${L.map(p=>p.name).join(' and ')}${C.length?` · ${C.length} corporation${C.length>1?'s':''}`:''}`);
  const kinds=v=>Object.entries(PROF_KINDS).map(([k,o])=>`<option value="${k}"${k===v?' selected':''}>${esc(o.label)}</option>`).join('');
  const stat=v=>[['active','Active'],['inactive','Inactive'],['planned','Planned (not started)']].map(([k,l])=>`<option value="${k}"${k===v?' selected':''}>${l}</option>`).join('');
  el.innerHTML=`<p class="small muted" style="margin:0 0 10px">Names show everywhere in the app. The notes help Warren give advice that fits you.</p>
   ${L.map((p,i)=>`<div class="pp" data-pp="${esc(p.key)}"><div class="form"><label>${i?'Partner':'You'}<input data-pf="name" maxlength="24" value="${esc(p.name)}"></label><label>Year born<input data-pf="born" type="number" inputmode="numeric" min="1920" max="${yr}" value="${esc(p.born||'')}" placeholder="optional"></label></div>
     <label class="small">About ${esc(p.name)} (optional, for Warren)<textarea data-pf="about" maxlength="240" placeholder="e.g. Nurse, full-time; expects a raise in 2028; has a workplace pension">${esc(p.about||'')}</textarea></label></div>`).join('')}
   ${SOLO()?`<button type="button" class="ghost" id="pplAdd" style="width:100%;margin-bottom:8px">＋ Add a partner</button>`:''}
   <h3>Corporations</h3>
   ${C.map(id=>{const m=profMeta(id);return `<div class="pp cof" data-co="${esc(id)}"><div class="form"><label>Name<input data-cf="name" maxlength="40" value="${esc(m.name)}"></label><label>Owner<select data-cf="owner">${peopleOpts([],m.owner)}</select></label>
     <label>Kind<select data-cf="kind">${kinds(m.kind)}</select></label><label>Status<select data-cf="status">${stat(m.status)}</select></label>${m.status==='planned'?`<label>Expected start year<input data-cf="startYear" type="number" inputmode="numeric" value="${esc(m.startYear||'')}"></label>`:''}</div>
     <div class="row" style="margin-top:8px"><button type="button" class="ghost" data-prof="${esc(id)}">Open ${esc(m.name)}</button><button type="button" class="ghost small" data-coremove="${esc(id)}">Remove from the app</button></div></div>`}).join('')||'<p class="small muted">None yet. Add one if you or your partner own (or plan to own) a corporation. Each gets its own Today, Plan, Spending, Accounts, Invest and Taxes.</p>'}
   <details id="coAdd"><summary class="small"><b>＋ Add a corporation</b></summary><div class="pp cof" style="margin-top:8px"><div class="form"><label>Name<input id="coName" maxlength="40" placeholder="e.g. Sam Consulting Inc."></label><label>Owner<select id="coOwner">${peopleOpts()}</select></label>
     <label>Kind<select id="coKind">${kinds('consulting')}</select></label><label>Status<select id="coStatus">${stat('active')}</select></label></div><button type="button" class="pri" id="coCreate" style="width:100%;margin-top:10px">Add it</button></div></details>
   <button type="button" class="pri" id="pplSave" style="width:100%;margin-top:12px">Save people and corporations</button><p class="small muted" id="pplMsg" style="margin:6px 0 0" role="status"></p>`;if(coOpen){const d=$('#coAdd');if(d)d.open=true}}
async function savePeopleCard(){try{document.activeElement?.blur()}catch(e){}const msg=t=>{const m=$('#pplMsg');if(m)m.textContent=t};
  const list=$$('#pplBody [data-pp]').map(b=>{const g=f=>b.querySelector(`[data-pf="${f}"]`)?.value?.trim()||'';const n=g('name').slice(0,24),by=+g('born');return {key:b.dataset.pp,name:n||pname(b.dataset.pp),...(by>1900?{born:by}:{}),...(g('about')?{about:g('about').slice(0,240)}:{})}});
  if(new Set(list.map(p=>p.name.toLowerCase())).size<list.length)return msg('Use a different name for each person.');
  const prof={...(S.profiles||{})};for(const b of $$('#pplBody [data-co]')){const id=b.dataset.co,g=f=>b.querySelector(`[data-cf="${f}"]`)?.value?.trim();const m={...(prof[id]||{})};
    m.name=(g('name')||m.name||'Corporation').slice(0,40);if(isPerson(g('owner')))m.owner=g('owner');m.kind=PROF_KINDS[g('kind')]?g('kind'):m.kind;m.status=g('status')||m.status;if(g('startYear')!=null)m.startYear=+g('startYear')||null;prof[id]=m}
  try{await RAWDB.doc('app/people').set({list,at:Date.now()});await RAWDB.doc('app/profiles').set(prof);S.people={list};S.profiles=prof;msg('Saved.');toast('Saved');render()}catch(e){msg('Could not save. Try again.')}}
async function addCorp(){const n=($('#coName')?.value||'').trim().slice(0,40),o=$('#coOwner')?.value,k=$('#coKind')?.value,st=$('#coStatus')?.value||'active';
  if(!n)return toast('Give the corporation a name');if(!isPerson(o))return toast('Pick an owner');
  const id='c'+uid().slice(0,8).toLowerCase().replace(/[^a-z0-9]/g,''),prof={...(S.profiles||{}),[id]:{name:n,owner:o,kind:PROF_KINDS[k]?k:'consulting',status:st,yearEnd:'12-31',hst:'none',startYear:st==='planned'?new Date().getFullYear()+1:null,created:todayStr()}};
  try{await RAWDB.doc('app/profiles').set(prof);S.profiles=prof;toast(`Added ${n}`);renderPeopleCard();renderProfileUI()}catch(e){toast('Could not save. Try again.')}}
document.addEventListener('click',async e=>{const t=e.target.closest?.('button');if(!t)return;
  if(t.id==='pplSave')return savePeopleCard();if(t.id==='coCreate')return addCorp();
  if(t.id==='pplAdd'){const n=prompt('Partner’s first name');if(!n||!n.trim())return;const used=PK(),key=['p2','p3','p4'].find(k=>!used.includes(k));const list=[...PPL().map(p=>({...p})),{key,name:n.trim().slice(0,24)}];
    if(list[0].name.toLowerCase()===list[1].name.toLowerCase())return toast('Use a different name');try{await RAWDB.doc('app/people').set({list,at:Date.now()});S.people={list};render();toast(`Added ${list[1].name}`)}catch(err){toast('Could not save. Try again.')}return}
  if(t.dataset.coremove){const id=t.dataset.coremove,m=profMeta(id);if(!confirm(`Remove ${m.name} from the app? Its data stays saved (delete it from inside the corporation under Your data). You can't undo this from the app.`))return;
    const prof={...(S.profiles||{}),[id]:{...((S.profiles||{})[id]||{}),removed:true}};try{await RAWDB.doc('app/profiles').set(prof);S.profiles=prof;renderPeopleCard();renderProfileUI();toast(`Removed ${m.name}`)}catch(err){toast('Could not save. Try again.')}return}
  if(t.id==='corpAddOpen'){closeMore();location.hash='#settings';setTimeout(()=>{const c=$('#pplCard');if(c){c.open=true;renderPeopleCard();const a=$('#coAdd');if(a)a.open=true;c.scrollIntoView({behavior:'smooth',block:'start'})}},300)}});
document.addEventListener('toggle',e=>{if(e.target.id==='pplCard'&&e.target.open)renderPeopleCard()},true);

/* ---------- household standing, shared with the corporations (used for "when to start" a business) ---------- */
let standT=null,lastStand='';
function syncStanding(){if(CORP||!S.loaded||!S.canWrite||!RAWDB)return;clearTimeout(standT);standT=setTimeout(async()=>{try{
  const f=forecast(currentAmounts()),Y0=new Date(),ym=m=>m==null?null:addMonthsYM(m),b=budgetNums(),n=netWorth(),pl=S.settings?.plan||[],amt=id=>+(pl.find(p=>p.id===id)?.amount||0);
  const st={at:Date.now(),cards:ym(f.cards),cra:ym(f.cra),emergency:ym(f.emergency),house:ym(f.home),debtFree:ym(Math.max(f.cards??0,f.cra??0)),freeMonthly:Math.round(amt('attack')+amt('emergency')+amt('house')+amt('invest')+(b.debt||0)*0),attackMonthly:amt('attack'),
    cash:Math.round(n.cash),investments:Math.round(n.inv),netWorth:Math.round(n.nw),highDebt:Math.round(S.debts.filter(d=>['card','tax'].includes(d.kind)).reduce((a,d)=>a+(+d.balance||0),0)),
    emergencyFull:(()=>{const g=S.goals.find(g=>g.id==='emergency');return g?(+g.current||0)>=(+g.target||1):false})(),income:Object.fromEntries(PK().map(k=>[k,+S.settings?.income?.[k]||0])),risk:riskProfile()?.equity??null,next:(()=>{try{const x=engRank(engCfg()).find(x=>x.per>0);return x?{short:x.short,per:Math.round(x.per*1e4)/1e4,cap:isFinite(x.cap)?Math.round(x.cap):null,high:!!x.high,guar:!!x.guar}:null}catch(e){return null}})()};
  const key=JSON.stringify({...st,at:0});if(key===lastStand)return;lastStand=key;await RAWDB.doc('app/standing').set(st)}catch(e){}},2500)}
const addMonthsYM=m=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()+m);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const ymLabel=k=>k?new Date(k+'-15').toLocaleDateString('en-CA',{month:'short',year:'numeric'}):'not yet';

/* ---------- corporate tax helpers (Ontario CCPC, 2026–27) ----------
   Small business rate on active income up to $500k: 11.2% combined from July 2026 (about 11.7% for a calendar 2026 year, since the cut is prorated). Passive (investment) income over $50k
   shrinks that $500k limit by $5 per $1. Non-eligible dividends: 15% gross-up, federal credit 9.0301%, Ontario 1.9863% (from 2027). */
const CORPTAX={get sbr(){return rv('corp.sbr')},get gen(){return rv('corp.gen')},get sbdLimit(){return rv('corp.sbdLimit')},get passiveThr(){return rv('corp.passiveThr')},get grossUp(){return rv('corp.grossUp')},get fedDTC(){return rv('corp.fedDTC')},get onDTC(){return rv('corp.onDTC')},get cppMaxEarn(){return rv('cpp.ympe')}};
/* Ontario's non-eligible dividend credit drops from 2.9863% to 1.9863% on Jan 1, 2027 (2026 Ontario budget) */
const onDTCFor=y=>rv('corp.onDTC',y);
function personTaxDiv(other,div,age=40,year){/* personal tax on salary/other income plus non-eligible dividends */const gu=div*(1+CORPTAX.grossUp),base=personTax(other+gu,age,0,0,other).tax,cr=gu*(CORPTAX.fedDTC+onDTCFor(year));return Math.max(0,base-cr)}
function salaryVsDividend(pre,otherIncome){/* pre = money in the corporation before tax that you want to take out */
  /* the corp pays salary + its half of CPP (5.95%) out of pre; you pay your half from the salary */
  const cr=rv('cpp.rate'),S=Math.max(0,pre/(1+cr),pre-CORPTAX.cppMaxEarn*cr),cppE=Math.min(S,CORPTAX.cppMaxEarn)*cr;
  const sal={salary:Math.round(S),corpTax:0,personal:personTax(otherIncome+S,40,0,0,otherIncome+S).tax-personTax(otherIncome,40,0,0,otherIncome).tax,cpp:cppE*2};
  sal.net=S-sal.personal-cppE;
  const corpTax=pre*CORPTAX.sbr,d=pre-corpTax,divP=personTaxDiv(otherIncome,d)-personTax(otherIncome,40,0,0,otherIncome).tax;
  const div={corpTax,personal:divP,cpp:0,net:pre-corpTax-divP};return {sal,div}}
function corpDeadlines(meta){const ye=(meta.yearEnd||'12-31').split('-').map(Number),now=new Date(),y=now.getFullYear();let end=new Date(y,ye[0]-1,ye[1]);if(end<new Date(y,now.getMonth(),now.getDate()-200))end=new Date(y+1,ye[0]-1,ye[1]);
  const prevEnd=new Date(end.getFullYear()-1,end.getMonth(),end.getDate()),add=(d,m)=>{const x=new Date(d);x.setMonth(x.getMonth()+m);return x},f=d=>d.toLocaleDateString('en-CA',{month:'short',day:'numeric',year:'numeric'});
  const L=[[add(prevEnd,3),'Pay any corporate tax owing (3 months after year-end for small CCPCs)'],[add(prevEnd,6),'File the T2 corporate return (6 months after year-end)'],[new Date(y+(now.getMonth()>1?1:0),1,28),'Give T4/T5 slips for salary or dividends paid last year (end of February)'],[end,'Year-end: books close for this year']];
  if(meta.hst&&meta.hst!=='none')L.push([meta.hst==='quarterly'?new Date(now.getFullYear(),Math.floor(now.getMonth()/3)*3+4,0):new Date(y+1,5,15),`HST return (${meta.hst})`]);
  return L.filter(([d])=>d>=new Date(now.getFullYear(),now.getMonth(),now.getDate()-1)).sort((a,b)=>a[0]-b[0]).map(([d,t])=>({date:f(d),days:Math.round((d-now)/864e5),text:t}))}
function corpPassive(){const inv=portfolio(),val=inv.value+inv.unvested,est=Math.round(val*.05),cut=Math.max(0,(est-CORPTAX.passiveThr)*5),limit=Math.max(0,CORPTAX.sbdLimit-cut);return {val,est,cut,limit,extraTax:Math.round(Math.min(cut,CORPTAX.sbdLimit)*(CORPTAX.gen-CORPTAX.sbr))}}

/* ---------- Today: corporate snapshot (corp) / your corporations (household) ---------- */
let corpsT=0,corpSig='',CORPDUE=[],CORPINFO={};
async function renderCorpsHome(){if(CORP||!RAWDB||!CORPIDS().length)return;if(Date.now()-corpsT<4000)return;corpsT=Date.now();
  const read=async p=>{try{const s=await RAWDB.collection(p).get();return s.docs.map(d=>({id:d.id,...d.data()}))}catch(e){return[]}};
  const rowsInfo=[];for(const id of CORPIDS()){const m=profMeta(id),acc=await read(`p/${id}/accounts`),debts=await read(`p/${id}/debts`),pay=await read(`p/${id}/payouts`),opps=await read(`p/${id}/opps`);
    const y=String(new Date().getFullYear()),cash=acc.reduce((a,x)=>a+(+x.balance||0),0),cra=debts.filter(d=>d.kind==='tax').reduce((a,d)=>a+(+d.balance||0),0),sal=pay.filter(p=>p.type==='salary'&&String(p.date).startsWith(y)).reduce((a,p)=>a+(+p.amount||0),0),div=pay.filter(p=>p.type==='dividend'&&String(p.date).startsWith(y)).reduce((a,p)=>a+(+p.amount||0),0);rowsInfo.push({id,cra,cash,paid:sal+div,ideas:opps.filter(o=>o.star).length})}
  /* deadlines in the next 30 days, or money owed to CRA, become To do rows; the rest is behind the name button */
  const need=[];for(const id of CORPIDS()){const m=profMeta(id);if(m.status==='planned')continue;const d=corpDeadlines(m).find(x=>x.days<=30&&!/Year-end/.test(x.text));if(d)need.push({id,name:m.name,txt:d.text.replace(/ \(.*\)$/,''),when:`due ${d.date}`,days:d.days})}
  for(const r of rowsInfo)if(r.cra>0)need.push({id:r.id,name:profMeta(r.id).name,txt:`Owes CRA ${$m(r.cra)}`,when:'pay it before interest adds up',days:0});
  const sig=JSON.stringify([need,rowsInfo]);if(sig===corpSig)return;corpSig=sig;CORPDUE=need;CORPINFO=Object.fromEntries(rowsInfo.map(r=>[r.id,r]));renderProfileUI();if($('.view.on')?.id==='v-today'||$('.view.on')?.id==='v-todo')renderTodo()}

/* ---------- Taxes (corp): deadlines, pay yourself, salary vs dividends ---------- */
/* Settings (corp): status, year-end, HST and name */
function renderCorpInfo(){const el=$('#corpInfoBody');if(!el||!CORP||el.contains(document.activeElement))return;const P=profMeta(PROFILE);$('#sumCorpInfo').textContent=`${P.status||'not set up'} · year-end ${P.yearEnd||'12-31'}`;el.innerHTML=`<div class="form" style="margin-top:8px"><label>Status<select data-pm="status">${['inactive','planned','active'].map(v=>`<option ${P.status===v?'selected':''}>${v}</option>`).join('')}</select></label><label>Year-end (MM-DD)<input data-pm="yearEnd" value="${esc(P.yearEnd||'12-31')}"></label><label>HST filing<select data-pm="hst">${[['none','Not registered'],['monthly','Monthly'],['quarterly','Quarterly'],['annual','Annual']].map(([v,l])=>`<option value="${v}" ${P.hst===v?'selected':''}>${l}</option>`).join('')}</select></label>${P.hst&&P.hst!=='none'?`<label>HST filed up to<input type="date" data-pm="hstFiled" value="${esc(P.hstFiled||'')}" max="${todayStr()}"></label>`:''}<label>Business name<input data-pm="name" value="${esc(P.name||'')}"></label></div>`}
function renderCorpTax(){const el=$('#corpTax');if(!el||!CORP)return;const P=profMeta(PROFILE),dl=corpDeadlines(P),pays=[...(S.payouts||[])].sort((a,b)=>a.date<b.date?1:-1),y=String(new Date().getFullYear());
  const other=+(S.standing?.income||{})[P.owner]||0,otherYr=Math.round(other*12*1.35),amt=+($('#svdAmt')?.value||50000),cmp=salaryVsDividend(amt,otherYr);
  el.innerHTML=`<div class="row"><h3 style="margin:0">Next deadline</h3></div>
   ${dl.slice(0,1).map(d=>`<p style="margin:6px 0 0"><b>${esc(d.date)}</b> · ${esc(d.text)}</p>`).join('')}
   ${subfold('corp-dl','All deadlines',dl.map(d=>`<div class="kv small"><span>${esc(d.text)}</span><b>${esc(d.date)}</b></div>`).join('')+'<p class="small muted" style="margin:6px 0 0">Year-end and HST are set under Settings.</p>',dl.length+' coming up')}
   ${subfold('corp-pay','Pay yourself',`<div class="form"><label>Type<select id="cpType"><option value="dividend">Dividend</option><option value="salary">Salary</option></select></label><label>Amount $<input id="cpAmt" type="number" step="any" inputmode="decimal"></label><label>Date<input id="cpDate" type="date" value="${todayStr()}"></label><button type="button" class="pri" id="payAdd">Log it</button></div>
   ${pays.length?pays.slice(0,8).map(p=>`<div class="kv small"><span>${esc(p.date)} · ${esc(p.type)}</span><b>${$m(p.amount)} ${X('payouts/'+p.id,'payment')}</b></div>`).join(''):'<p class="small muted">Nothing paid out yet. Logged payments add the matching T4 or T5 to the personal tax checklist.</p>'}`,pays.length?pays.length+' logged':'log salary or dividends')}
   ${subfold('corp-svd','Salary or dividend?',`<label class="small">If the corporation has this much to pay you, before tax: <input id="svdAmt" type="number" step="any" value="${amt}" style="max-width:140px;display:inline-block"></label>
   <table class="chg impact" style="margin-top:6px"><thead><tr><th></th><th class="n">Salary</th><th class="n">Dividend</th></tr></thead><tbody>
    <tr><td>Corporate tax</td><td class="n" data-l="Salary">$0 (it's a business expense)</td><td class="n" data-l="Dividend">${$m(cmp.div.corpTax)} (${(CORPTAX.sbr*100).toFixed(1)}%)</td></tr>
    <tr><td>Your personal tax</td><td class="n" data-l="Salary">${$m(cmp.sal.personal)}</td><td class="n" data-l="Dividend">${$m(cmp.div.personal)}</td></tr>
    <tr><td>CPP (both halves)</td><td class="n" data-l="Salary">${$m(cmp.sal.cpp)}</td><td class="n" data-l="Dividend">$0</td></tr>
    <tr><td><b>You keep</b></td><td class="n" data-l="Salary"><b>${$m(cmp.sal.net)}</b></td><td class="n" data-l="Dividend"><b>${$m(cmp.div.net)}</b></td></tr></tbody></table>
   <p class="small muted" style="margin:6px 0 0">On top of your other income (about ${$m(otherYr)}/yr before tax, estimated from take-home). Salary builds CPP and RRSP room and is a deduction for the corp; dividends are simpler and skip CPP. Most owners use a mix: confirm with your accountant. 2026–27 Ontario rules.</p>`,'compare what you keep')}`}
document.addEventListener('change',async e=>{const k=e.target.dataset?.pm;if(k&&RAWDB){try{await RAWDB.doc('app/profiles').update({[PROFILE]:{...profMeta(PROFILE),[k]:e.target.value}})}catch(err){try{await RAWDB.doc('app/profiles').set({...(S.profiles||{}),[PROFILE]:{...profMeta(PROFILE),[k]:e.target.value}})}catch(e2){}}return}
  if(e.target.id==='svdAmt')renderCorpTax()});
document.addEventListener('click',async e=>{if(e.target.id!=='payAdd')return;const a=+$('#cpAmt').value||0;if(!a){toast('Enter an amount');return}
  try{await write('payouts/'+uid(),{type:$('#cpType').value,amount:a,date:$('#cpDate').value||todayStr(),by:who(),at:Date.now()});toast('Logged. It will show in your personal taxes.')}catch(err){}});

/* ---------- Invest (corp): the $50k passive income rule ---------- */
function renderCorpPassive(){const el=$('#corpPassive');if(!el||!CORP)return;const p=corpPassive();
  el.innerHTML=`<div class="row"><h3 style="margin:0">Passive income rule</h3><span class="pill ${p.cut?'p-r':'p-g'}">${p.cut?'over the limit':'within the limit'}</span></div><p class="small" style="margin:4px 0 0">${p.cut?`About ${$m(p.extraTax)} more tax a year if the business earns enough to use the full low rate.`:`Room for about ${$m(Math.max(0,CORPTAX.passiveThr/.05-p.val))} more in investments before it matters.`}</p>
   ${subfold('corp-passive','How it works',`<p class="small" style="margin:6px 0">Investment income inside a corporation over <b>$50,000 a year</b> shrinks the $500,000 of business income taxed at the low 11.2% rate, by $5 for every $1 over.</p><div class="kv small"><span>Corp investments</span><b>${$m(p.val)}</b></div><div class="kv small"><span>Estimated yearly investment income (~5%)</span><b>${$m(p.est)}</b></div><div class="kv small"><span>Low-rate limit left</span><b>${$m(p.limit)}</b></div>${p.cut?'<p class="small" style="margin:6px 0 0">Options: corporate-owned insurance, paying out to RRSP/TFSA room, or investments that earn less yearly income.</p>':''}`)}`}

/* ==================== Business opportunities (corporate profiles) ====================
   Warren researches current opportunities across every sector (with sources); the app ranks them with fixed rules
   and works out the best time to start from the household's real finances (shared "standing"). */
const SECTORS=['Social media & content','Technology & software','Real estate','Fashion','Cosmetics & beauty','Logistics & trucking','Healthcare & medical','Food & beverage','E-commerce','Education & training','Finance & insurance','Construction & trades','Cleaning & property services','Childcare & personal services','Hospitality & travel','Entertainment & events','Automotive','Agriculture & food production','Energy & green tech','Manufacturing','Import / export','Franchises','Professional services & consulting','Fitness & wellness'];
let oppSort='best';
const oppPrefs=()=>({maxCapital:50000,hours:10,profitTarget:3000,sectors:SECTORS,...(S.oppprefs||{})});
/* earnings: Warren's monthly profit (before tax, once established) */
const hasEarn=o=>+o.profitTypical>0||o.profitTypical===0;
function oppPayback(o){const pt=+o.profitTypical||0,cap=((+o.capitalLow||0)+(+o.capitalHigh||+o.capitalLow||0))/2;
  if(hasEarn(o)&&pt>0){const ramp=+o.rampMonths||0,rp=+o.rampProfit||0,afterRamp=Math.max(0,cap-ramp*rp),m=Math.round(ramp+afterRamp/pt);const w=+o.paybackMonths||0;return {months:m,calc:true,mismatch:w>0&&(w>m*2||m>w*2)?w:null}}
  if(hasEarn(o)&&pt<=0)return {months:null,calc:true,never:true};
  return {months:+o.paybackMonths||null,calc:false}}
/* all six factors count equally; profit uses a gentle curve up to your target */
function oppScore(o,pr){const cap=+o.capitalLow||0,h=+o.hoursPerWeek||0,capF=cap<=pr.maxCapital?1:pr.maxCapital/cap,effF=h<=pr.hours?1:pr.hours/h,risk={low:1,medium:.6,high:.3}[o.risk]??.5,pp=oppPayback(o),pb=pp.never?999:(pp.months??48),pbF=pb<=12?1:pb<=36?.7:pb<=60?.45:.25,sk=Math.max(0,Math.min(1,+o.skillsFit||.4));
  const tgt=Math.max(1,+pr.profitTarget||3000),profF=hasEarn(o)?Math.sqrt(Math.min(1,Math.max(0,+o.profitTypical||0)/tgt)):null;
  const F=[capF,effF,risk,pbF,sk,...(profF==null?[]:[profF])];
  return {score:Math.round(100*F.reduce((a,b)=>a+b,0)/F.length),capF,effF,risk,pbF,sk,profF,payback:pp}}
/* what a month of profit becomes after corporate tax, and after personal tax if paid out as a dividend */
function oppAfterTax(o){const pt=Math.max(0,+o.profitTypical||0),st=S.standing||{},P=profMeta(PROFILE),takeHome=(st.income||{})[P.owner],other=Math.round((+takeHome||0)*12/.7);
  const corp=pt*(1-CORPTAX.sbr),yr=corp*12,div=yr-(personTaxDiv(other,yr)-personTax(other,40,0,0,other).tax);return {corp:Math.round(corp),pocket:Math.round(Math.max(0,div)/12)}}
/* best time to start, from the household's finances */
function oppEntry(o){const st=S.standing||{},now=new Date(),cur=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0'),why=[];let k=cur;const later=x=>{if(x&&x>k)k=x};
  if((st.highDebt||0)>0){later(st.debtFree);why.push(`${ccr()} paid off (${ymLabel(st.debtFree)})`)}
  if(!st.emergencyFull){later(st.emergency);why.push(`emergency fund full (${ymLabel(st.emergency)})`)}
  const cap=+o.capitalLow||0,monthly=(st.attackMonthly||0)+(st.freeMonthly||0)*0;if(cap>0&&!(+st.attackMonthly>0))why.push(`set aside ${$m(cap)} (open the Household profile once so the app knows what you can save each month)`);if(cap>0&&+st.attackMonthly>0){const save=+st.attackMonthly,m=Math.min(120,Math.ceil(cap/save));const from=k>cur?k:cur,[y,mo]=from.split('-').map(Number),d=new Date(y,mo-1+m,1),kk=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');why.push(`about ${m} months to set aside ${$m(cap)} at ${$m(save)}/mo`);later(kk)}
  {const P=profMeta(PROFILE);if(P.kind==='mpc'&&o.fitsMPC===false){why.push('needs its own company (a medical corporation can\'t run it)')}
  if(P.status==='planned'&&+P.startYear&&o.fitsMPC!==false){later(P.startYear+'-07');why.push(`the corporation starts (~${P.startYear})`)}}
  if((+o.hoursPerWeek||0)>15)why.push(`needs ~${o.hoursPerWeek} h/week: a partner or manager while you both work full-time`);
  const far=(()=>{const [y,mo]=k.split('-').map(Number),[cy,cm]=cur.split('-').map(Number);return (y-cy)*12+(mo-cm)>=120})();
  return {ym:k,label:k===cur?'Now':far?'10+ years':ymLabel(k),why}}
let oppOpen=new Set(),oppFold=new Set(),oppChatOpen=new Set();try{oppOpen=new Set(JSON.parse(localStorage.getItem('omp-oppopen')||'[]'))}catch(e){}
const oppSaveOpen=()=>{try{localStorage.setItem('omp-oppopen',JSON.stringify([...oppOpen].slice(-50)))}catch(e){}};
const perMo=v=>$m(v)+'/mo';
function renderOpps(){const el=$('#oppBody');if(!el||!CORP)return;const pr=oppPrefs(),L=(S.opps||[]).filter(o=>!o.hidden).map(o=>({...o,_s:oppScore(o,pr),_e:oppEntry(o)}));
  const by={best:(a,b)=>(b.star-a.star)||(b._s.score-a._s.score),profit:(a,b)=>(+b.profitTypical||-1)-(+a.profitTypical||-1),capital:(a,b)=>(+a.capitalLow||0)-(+b.capitalLow||0),effort:(a,b)=>(+a.hoursPerWeek||0)-(+b.hoursPerWeek||0),soonest:(a,b)=>a._e.ym<b._e.ym?-1:a._e.ym>b._e.ym?1:b._s.score-a._s.score}[oppSort]||((a,b)=>b._s.score-a._s.score);L.sort(by);
  const missing=L.filter(o=>!hasEarn(o)).length;
  {const top=[...L].sort((a,b)=>(b.star-a.star)||(b._s.score-a._s.score))[0],oc=$('#oppCard');if(oc)oc.dataset.vskv=JSON.stringify(top?[[String(top.name||'Idea'),'top-ranked idea'],[(+top.profitTypical)?$m(+top.profitTypical)+'/yr':'—','estimated yearly profit']]:[])}
  $('#sumOpp').textContent=L.length?`${L.length} ideas · ${L.filter(o=>o.star).length} shortlisted`:'ranked by money, effort, risk, payback, fit and profit';
  const st=S.standing;
  const card=(o,i)=>{const sc=o._s.score,col=sc>=70?'#3fbf5f':sc>=50?'#ffb703':'#ff5d73',pp=o._s.payback,at=hasEarn(o)?oppAfterTax(o):null,open=oppOpen.has(o.id);
    return `<details class="drow opp" data-oid="${esc(o.id)}" style="--k:${col}" ${open?'open':''}><summary class="opp-s"><div style="min-width:0;flex:1"><b>${i+1}. ${esc(o.name)}</b> ${o.star?'⭐':''}<div class="small muted" style="margin-top:2px">${hasEarn(o)?`<b style="color:var(--ink)">~${esc(perMo(o.profitTypical))}</b>`:'earnings not added yet'} · ${esc($m(o.capitalLow||0))}${o.capitalHigh?'–'+esc(shortM(o.capitalHigh)):''} to start · ${esc(o._e.label)}</div></div><span class="pill ${sc>=70?'p-g':sc>=50?'p-y':'p-r'}" style="font-size:14px">${sc}</span><svg class="chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m6 9 6 6 6-6"/></svg></summary>
     <div style="margin-top:6px"><span class="pill" style="font-size:12px">${esc(o.sector||'')}</span><div class="small" style="margin-top:4px">${esc(o.summary||'')}</div></div>
     ${hasEarn(o)?`<div class="fhelp small" style="margin-top:8px"><div><b>Typical profit: ${esc(perMo(o.profitTypical))}</b> <span class="muted">before tax, once established</span></div>
       <div>Bad month ${esc(perMo(o.profitLow||0))} · good month ${esc(perMo(o.profitHigh||0))}</div>
       ${+o.rampMonths?`<div>Usually gets there after about ${Math.round(o.rampMonths)} months; expect about ${esc(perMo(o.rampProfit||0))} before that.</div>`:''}
       ${o.seasonal?`<div>Seasons: ${esc(o.seasonal)}</div>`:''}
       <div class="muted">After corporate tax: ${esc(perMo(at.corp))}, about ${esc(perMo(at.pocket))} if paid to you as a dividend.${+o.hoursPerWeek>0&&+o.profitTypical>0?` About ${esc($m((+o.profitTypical)/(+o.hoursPerWeek*4.33)))}/hour of your time.`:''}</div>
       ${o.failNote?`<div class="muted">Reality check: ${esc(o.failNote)}</div>`:''}
       ${(o.earningsSources||[]).filter(x=>/^https:\/\//.test(x?.url||'')).length?`<div style="margin-top:2px">${o.earningsSources.filter(x=>/^https:\/\//.test(x?.url||'')).slice(0,3).map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener" class="pill" style="margin:2px 4px 0 0;text-decoration:none">${esc(String(x.title||x.url).slice(0,36))}</a>`).join('')}</div>`:''}</div>`:''}
     <div class="grid g4 small" style="margin-top:6px;gap:6px"><div><span class="muted">Money needed</span><br><b>${$m(o.capitalLow||0)}${o.capitalHigh?'–'+shortM(o.capitalHigh):''}</b></div><div><span class="muted">Effort</span><br><b>${esc(String(o.hoursPerWeek??'?'))} h/wk · ${esc(o.handsOn||'')}</b></div><div><span class="muted">Risk · payback</span><br><b>${esc(o.risk||'?')} · ${pp.never?'not at typical profit':pp.months?pp.months+' mo':'?'}</b></div><div><span class="muted">Best time to start</span><br><b>${esc(o._e.label)}</b></div></div>
     ${pp.mismatch?`<p class="small muted" style="margin:4px 0 0">Payback worked out from the earnings (${pp.months} months). Warren's estimate was ${Math.round(pp.mismatch)} months.</p>`:''}
     <details style="margin-top:6px"><summary class="small"><b>Why this ranking, and first steps</b></summary><div class="small" style="margin-top:4px">
       <div>Start when: ${o._e.why.length?esc(o._e.why.join('; ')):'nothing in the way'}.</div>
       <div>Skills fit: ${Math.round(o._s.sk*100)}%${o.skillsNote?' · '+esc(o.skillsNote):''}</div>${o.canada?`<div>In Canada/Ontario: ${esc(o.canada)}</div>`:''}${profMeta(PROFILE).kind==='mpc'&&o.fitsMPC===false?'<div>⚠️ Not allowed inside a medical professional corporation: use a separate company.</div>':''}
       ${(o.steps||[]).length?`<ol style="margin:4px 0 0 18px;padding:0">${o.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`:''}
       <div style="margin-top:4px">${(o.sources||[]).filter(s=>/^https:\/\//.test(s.url||'')).slice(0,4).map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener" class="pill" style="margin:2px 4px 0 0;text-decoration:none">${esc(String(s.title||s.url).slice(0,40))}</a>`).join('')}</div>
       <div class="muted" style="margin-top:4px">Found ${esc(o.found||'')}. Score (each counts equally): money ${Math.round(o._s.capF*100)}%, effort ${Math.round(o._s.effF*100)}%, risk ${Math.round(o._s.risk*100)}%, payback ${Math.round(o._s.pbF*100)}%, skills ${Math.round(o._s.sk*100)}%, profit ${o._s.profF==null?'not added yet':Math.round(o._s.profF*100)+'%'}.</div></div></details>
     ${o.more?`<details class="ofold" data-ofold="${esc(o.id)}" style="margin-top:8px" ${oppFold.has(o.id)?'open':''}><summary class="small"><b>🔍 Warren's deeper look</b> <span class="muted">${esc(o.moreAt||'')}</span><div class="muted ofold-pre">${esc(String(o.more).replace(/[#*_>`-]+/g,' ').replace(/\s+/g,' ').slice(0,220))}… <u>Read full answer</u></div></summary><div class="ai" style="margin-top:6px">${mdLite(o.more)}</div><div class="wbar"><button type="button" class="ghost small" data-ofoldhide="${esc(o.id)}">▲ Hide</button>${S.canWrite?`<button type="button" class="ghost small delnote" data-omoredel="${esc(o.id)}">🗑 Delete</button>`:''}</div></details>`:''}
     <details class="ofold ochat" data-ochat="${esc(o.id)}" style="margin-top:8px" ${oppChatOpen.has(o.id)?'open':''}><summary class="small"><b>💬 Ask Warren about this idea</b> <span class="muted">${chatMsgsFor('opp-'+o.id).length?Math.floor(chatMsgsFor('opp-'+o.id).length/2)+' question'+(chatMsgsFor('opp-'+o.id).length>2?'s':''):''}</span></summary><div class="ochat-b" style="margin-top:6px">${chatHTML('opp',o.id)}</div></details>
     <div class="chips" style="margin-top:6px"><button type="button" class="ghost small" data-ostar="${esc(o.id)}" style="min-height:30px">${o.star?'★ Shortlisted':'☆ Shortlist'}</button><button type="button" class="ghost small" data-ohide="${esc(o.id)}" style="min-height:30px">✕ Not for me</button><button type="button" class="ghost small" data-oclose="${esc(o.id)}" style="min-height:30px">▲ Collapse</button><button type="button" class="ghost small" data-odel="${esc(o.id)}" style="min-height:30px;color:#e23c55" aria-label="Delete this idea">🗑 Delete</button></div><div data-oout="${esc(o.id)}"></div></details>`};
  el.innerHTML=`<p class="small muted" style="margin:0 0 8px">Warren searches current opportunities in every sector, with sources. The app ranks them equally on money needed, effort, risk, payback, skills fit and profit, and works out the best time to start from your household's finances${st?` (as of ${new Date(st.at).toLocaleDateString('en-CA')})`:' (open the Household profile once so it can read them)'}. Earnings are estimates to research, not promises or advice.</p>
   <div class="form oppForm"><label>Most you'd put in: <b>${$m(pr.maxCapital)}</b><input type="range" min="0" max="500000" step="5000" value="${pr.maxCapital}" data-op="maxCapital"></label><label>Hours a week you could give: <b>${pr.hours}</b><input type="range" min="0" max="40" step="1" value="${pr.hours}" data-op="hours"></label><label>Monthly profit that would make it worth it: <b>${$m(pr.profitTarget)}</b><input type="range" min="500" max="20000" step="500" value="${pr.profitTarget}" data-op="profitTarget"></label></div>
   <details id="oppSecs" style="margin:6px 0" ${oppSecsOpen?'open':''}><summary class="small"><b id="oppSecN">Sectors (${pr.sectors.length} of ${SECTORS.length})</b></summary><div class="chips" style="margin-top:6px">${SECTORS.map(x=>`<label class="pill" style="cursor:pointer"><input type="checkbox" data-osec="${esc(x)}" ${pr.sectors.includes(x)?'checked':''} style="width:14px;min-height:0;margin-right:4px">${esc(x)}</label>`).join('')}</div></details>
   <div class="row" style="margin:8px 0;flex-wrap:wrap;gap:6px"><button type="button" class="go" id="oppFind" ${oppBusy?'disabled':''}>🔎 ${L.length?'Find more ideas':'Find opportunities'}</button>${missing?`<button type="button" class="ghost" id="oppEarn" ${oppBusy?'disabled':''}>💵 Add earnings to saved ideas (${missing} missing)</button>`:''}<span class="small muted" id="oppMsg" style="flex-basis:100%">${esc(oppMsgText)}</span></div>
   ${L.length?`<div class="seg" style="margin:4px 0 8px">${[['best','Best'],['profit','Profit'],['capital','Cheapest'],['effort','Easiest'],['soonest','Soonest']].map(([k,l])=>`<a href="#" data-osort="${k}" class="${oppSort===k?'on':''}">${l}</a>`).join('')}</div><div class="row" style="margin:0 0 6px"><span class="small muted">Tap an idea to open it.</span><button type="button" class="ghost small" id="oppCollapse" style="min-height:30px">Collapse all</button></div>`:''}
   ${L.map(card).join('')}
   ${(()=>{const H=(S.opps||[]).filter(o=>o.hidden);return H.length?`<details class="grp" style="margin-top:10px"><summary class="small"><b>Hidden ideas (${H.length})</b></summary>${H.map(o=>`<div class="kv small"><span>${esc(o.name)}</span><span class="chips"><button type="button" class="ghost small" data-ounhide="${esc(o.id)}" style="min-height:28px">Bring back</button><button type="button" class="ghost small" data-odel="${esc(o.id)}" style="min-height:28px;color:#e23c55">🗑 Delete</button></span></div>`).join('')}</details>`:''})()}
   ${(S.opps||[]).some(o=>!o.star)?`<div class="row" style="margin-top:10px;justify-content:flex-end"><button type="button" class="ghost small" id="oppClear" style="color:#e23c55;min-height:30px">Clear all except shortlisted</button></div>`:''}`}
function oppContext(){const P=profMeta(PROFILE),st=S.standing||{};return {profile:P.name,owner:P.owner,corpKind:P.kind==='mpc'?'Ontario medical professional corporation (MPC): may only practise medicine plus related activities and passive investing':`Ontario ${(PROF_KINDS[P.kind]||PROF_KINDS.consulting).label}, currently ${P.status||'inactive'}`,
  ownerBackground:(PPL().find(p=>p.key===P.owner)?.about)||'not given',household:{cash:st.cash,investments:st.investments,highInterestDebt:st.highDebt,debtFree:st.debtFree,emergencyFull:st.emergencyFull,monthlyToDebtNow:st.attackMonthly},
  maxCapital:oppPrefs().maxCapital,hoursPerWeek:oppPrefs().hours,location:'Ontario, Canada'}}
/* add earnings to saved ideas that don't have them yet: small batches, two at a time */
async function fillEarnings(){if(!sample||oppBusy)return;const todo=(S.opps||[]).filter(o=>!o.hidden&&!hasEarn(o));if(!todo.length){oppSay('Every idea already has earnings.');return}
  oppBusy=true;$('#oppEarn')&&($('#oppEarn').disabled=true);const t0=Date.now();let done=0,fail=0;const total=todo.length;
  const tick=setInterval(()=>oppSay(`Adding earnings… ${done} of ${total} done · ${Math.round((Date.now()-t0)/1000)}s`),1000);
  const batches=[];for(let i=0;i<todo.length;i+=3)batches.push(todo.slice(i,i+3));
  const run=async B=>{try{const r=await sample(`Estimate realistic earnings for each of these business opportunities for this owner in Ontario, Canada. Use web search for real examples or industry data.
IDEAS: ${JSON.stringify(B.map(o=>({id:o.id,name:o.name,sector:o.sector,summary:o.summary,capitalLow:o.capitalLow,capitalHigh:o.capitalHigh,hoursPerWeek:o.hoursPerWeek})))}
CONTEXT: ${JSON.stringify(oppContext())}
Return ONLY a JSON array, one object per idea, keeping its id: [{"id":"",${EARN_FIELDS}}]
${EARN_RULES}`,{system:SYS+' You are a practical small-business researcher in Canada. Be conservative about earnings. Report only what you found. Output JSON only.',web:true,maxSearches:3,maxTokens:2000});
      let L=parseAIJSON(r.text);if(!Array.isArray(L))L=looseObjects(r.text);const extra=(r.sources||[]).filter(x=>/^https:\/\//.test(x.url||''));
      for(const o of B){const x=L.find(y=>y&&y.id===o.id)||(L.length===B.length?L[B.indexOf(o)]:null);if(!x||!(+x.profitTypical>=0)||x.profitTypical===''){fail++;continue}
        const k=['profitLow','profitTypical','profitHigh','rampMonths','rampProfit'],d={};k.forEach(f=>d[f]=+x[f]||0);d.seasonal=String(x.seasonal||'').slice(0,160);d.failNote=String(x.failNote||'').slice(0,220);
        const es=(x.earningsSources||[]).filter(y=>/^https:\/\//.test(y?.url||''));d.earningsSources=es.length?es.slice(0,3):extra.slice(0,3);await write('opps/'+o.id,d,true);done++}}catch(e){fail+=B.length}};
  try{for(let i=0;i<batches.length;i+=2)await Promise.all(batches.slice(i,i+2).map(run))}finally{clearInterval(tick);oppBusy=false;$('#oppEarn')&&($('#oppEarn').disabled=false)}
  oppSay(done?`Added earnings to ${done} idea${done===1?'':'s'}.${fail?` ${fail} didn't come back; tap again to retry those.`:''}`:'Warren couldn\'t estimate earnings this time. Try again.')}
/* pull every complete {...} object out of a JSON array, even if the reply was cut off part-way */
function looseObjects(text){const s=String(text||''),out=[];let depth=0,start=-1,str=false,esc_=false;
  for(let i=0;i<s.length;i++){const ch=s[i];if(str){if(esc_)esc_=false;else if(ch==='\\')esc_=true;else if(ch==='"')str=false;continue}
    if(ch==='"'){str=true;continue}if(ch==='{'){if(depth===0)start=i;depth++}else if(ch==='}'&&depth>0){depth--;if(depth===0&&start>=0){try{out.push(JSON.parse(s.slice(start,i+1)))}catch(e){}start=-1}}}
  return out}
const EARN_FIELDS='"profitLow":0,"profitTypical":0,"profitHigh":0,"rampMonths":0,"rampProfit":0,"seasonal":"","failNote":"","earningsSources":[{"title":"","url":"https://"}]';
const EARN_RULES='EARNINGS: profitLow/profitTypical/profitHigh = monthly PROFIT in CAD after business costs and before income tax, for a bad / typical / good month once established, for a small owner-run version at the hours given (not revenue). rampMonths = months to reach typical; rampProfit = typical monthly profit before that (can be 0 or negative). seasonal = short note if earnings swing by season, else "". failNote = one short line on how often these fail or common reasons, from a source if found. Be conservative; base it on real examples or industry data and cite it in earningsSources.';
let oppBusy=false,oppMsgText='';const oppSay=t=>{oppMsgText=t;const m=$('#oppMsg');if(m)m.textContent=t};
async function findOpps(){const pr=oppPrefs();if(!sample){oppSay('Needs Warren.');return}if(oppBusy)return;
  if(!pr.sectors.length){oppSay('Pick at least one sector first.');return}
  oppBusy=true;$('#oppFind')&&($('#oppFind').disabled=true);const t0=Date.now();let added=0,done=0,errs=[];
  const tick=setInterval(()=>{oppSay(`Researching… ${Math.round((Date.now()-t0)/1000)}s${added?` · ${added} ideas in so far`:''} (usually 1–2 minutes)`)},1000);
  /* two smaller searches side by side: faster, and a slow one can't sink the other */
  const secs=[...pr.sectors].sort(()=>Math.random()-.5),half=Math.ceil(secs.length/2),groups=[secs.slice(0,half),secs.slice(half)].filter(g=>g.length);
  const have=(S.opps||[]).map(o=>o.name).join('; ');const seen=new Set();
  const one=async g=>{try{
    const r=await sample(`Find 4 current, realistic business opportunities for this owner, each from a different one of these sectors: ${g.join(', ')}. Prefer opportunities with demand evidence in Canada/Ontario in the last 12 months. Avoid repeating: ${have||'none'}.
CONTEXT: ${JSON.stringify(oppContext())}
Return ONLY a JSON array, no other text. Keep every string short (summary and each step under 25 words):
[{"name":"","sector":"one of the sectors above","summary":"","capitalLow":0,"capitalHigh":0,"hoursPerWeek":0,"handsOn":"hands-on|part-time|mostly passive","risk":"low|medium|high","paybackMonths":0,"skillsFit":0.0,"skillsNote":"","fitsMPC":true,"canada":"licences or rules in Ontario","steps":["","",""],"sources":[{"title":"","url":"https://"}],${EARN_FIELDS}}]
capital in CAD; skillsFit 0-1 for this owner; fitsMPC=false if a medical professional corporation could not carry it on.
${EARN_RULES}`,{system:SYS+' You are a practical small-business researcher in Canada. Be realistic about failure rates, capital, effort and earnings. Report only what you found. Output JSON only.',web:true,maxSearches:3,maxTokens:3400});
    let L=parseAIJSON(r.text);if(!Array.isArray(L))L=L?.opportunities||looseObjects(r.text);L=L.filter(o=>o&&o.name&&typeof o.name==='string').slice(0,6);
    const extra=(r.sources||[]).filter(x=>/^https:\/\//.test(x.url||''));
    for(const o of L){const nk=o.name.toLowerCase().trim();if(seen.has(nk)||(S.opps||[]).some(x=>x.name.toLowerCase().trim()===nk))continue;seen.add(nk);for(const f of ['profitLow','profitTypical','profitHigh','rampMonths','rampProfit'])if(o[f]!=null&&o[f]!=='')o[f]=+o[f]||0;await write('opps/'+uid(),{...o,sources:(o.sources||[]).filter(x=>/^https:\/\//.test(x?.url||'')).length?o.sources:extra.slice(0,3),found:todayStr(),star:false,hidden:false,by:who()});added++}
    if(!L.length)errs.push('no usable ideas')}catch(e){errs.push(e?.message||'failed')}finally{done++}};
  try{await Promise.all(groups.map(one))}finally{clearInterval(tick);oppBusy=false;$('#oppFind')&&($('#oppFind').disabled=false)}
  oppSay(added?`Added ${added} ideas in ${Math.round((Date.now()-t0)/1000)}s.${errs.length?' One search came back empty; tap again for more.':''}`:`Warren didn't find usable ideas this time (${errs[0]||'unknown'}). Try again, or pick fewer sectors.`)}
document.addEventListener('click',async e=>{if(e.target.closest('#oppFind')){findOpps();return}
  const so=e.target.closest('[data-osort]');if(so){e.preventDefault();oppSort=so.dataset.osort;renderOpps();return}
  const s=e.target.closest('[data-ostar]');if(s){const o=S.opps.find(x=>x.id===s.dataset.ostar);if(o)write('opps/'+o.id,{star:!o.star},true).catch(()=>{});return}
  const h=e.target.closest('[data-ohide]');if(h){const o=S.opps.find(x=>x.id===h.dataset.ohide);if(o){await write('opps/'+o.id,{hidden:true},true);offerUndo('Hidden '+o.name,()=>write('opps/'+o.id,{hidden:false},true))}return}
  const m=e.target.closest('[data-omore]');if(m&&sample){const o=S.opps.find(x=>x.id===m.dataset.omore),out=document.querySelector(`[data-oout="${o.id}"]`);m.disabled=true;m.textContent='Warren is researching…';
    try{const r=await sample(`Go deeper on this business opportunity for this owner: ${JSON.stringify({name:o.name,sector:o.sector,summary:o.summary})}. Cover: how it makes money, real startup costs in Ontario, licences/regulations, how much time it takes, biggest risks and why these businesses fail, a 90-day test to try it cheaply, and whether it fits their finances now (see context). CONTEXT: ${JSON.stringify(oppContext())}`,{system:SYS+DETAIL_STYLE,web:true,maxSearches:4,maxTokens:2500});oppFold.add(o.id);oppOpen.add(o.id);oppSaveOpen();
      if(S.canWrite)await write('opps/'+o.id,{more:r.text,moreAt:todayStr()},true);else if(out)out.innerHTML=`<div class="ai" style="margin-top:6px">${mdLite(r.text)}</div>`}catch(err){m.disabled=false;m.textContent='🔍 Tell me more';toast(err?.message||'Warren could not answer')}return}
  const fh=e.target.closest('[data-ofoldhide]');if(fh){const d=fh.closest('details.ofold');if(d)d.open=false;oppFold.delete(fh.dataset.ofoldhide);d?.closest('details.opp')?.scrollIntoView({behavior:'smooth',block:'nearest'});return}
  const oc=e.target.closest('[data-oclose]');if(oc){const d=oc.closest('details.opp');if(d)d.open=false;oppOpen.delete(oc.dataset.oclose);oppSaveOpen();d?.scrollIntoView({behavior:'smooth',block:'nearest'});return}
  if(e.target.closest('#oppCollapse')){$$('#oppBody details.opp').forEach(d=>d.open=false);oppOpen.clear();oppFold.clear();oppSaveOpen();return}
  if(e.target.closest('#oppEarn')){fillEarnings();return}
  const od=e.target.closest('[data-odel]');if(od){if(!S.canWrite)return;const o=S.opps.find(x=>x.id===od.dataset.odel);if(!o)return;const {id,...d}=o;try{await db.doc('opps/'+id).delete();oppOpen.delete(id);offerUndo('Deleted '+o.name,()=>write('opps/'+id,d))}catch(err){toast('Could not delete')}return}
  const ou=e.target.closest('[data-ounhide]');if(ou){write('opps/'+ou.dataset.ounhide,{hidden:false},true).catch(()=>{});return}
  if(e.target.closest('#oppClear')){if(!S.canWrite)return;const all=(S.opps||[]).filter(o=>!o.star);if(!all.length||!confirm(`Delete ${all.length} idea${all.length===1?'':'s'} that aren't shortlisted? You'll have a few seconds to undo.`))return;
    for(const o of all){try{await db.doc('opps/'+o.id).delete()}catch(err){}}offerUndo(`${all.length} ideas deleted`,async()=>{for(const {id,...d} of all)await write('opps/'+id,d)});return}});
document.addEventListener('toggle',e=>{const d=e.target;if(!d.matches)return;if(d.matches('details.opp')){d.open?oppOpen.add(d.dataset.oid):oppOpen.delete(d.dataset.oid);oppSaveOpen()}else if(d.matches('details.ochat')){d.open?oppChatOpen.add(d.dataset.ochat):oppChatOpen.delete(d.dataset.ochat)}else if(d.matches('details.ofold')){d.open?oppFold.add(d.dataset.ofold):oppFold.delete(d.dataset.ofold)}},true);
document.addEventListener('input',e=>{const k=e.target.dataset?.op;if(!k)return;const v=+e.target.value;const lab=e.target.closest('label')?.querySelector('b');if(lab)lab.textContent=k==='hours'?v:$m(v);clearTimeout(window.__opT);window.__opT=setTimeout(()=>write('app/oppprefs',{...oppPrefs(),[k]:v}).then(renderOpps).catch(()=>{}),500)});
let oppSecsOpen=false;document.addEventListener('toggle',e=>{if(e.target.id==='oppSecs')oppSecsOpen=e.target.open},true);
document.addEventListener('change',e=>{const x=e.target.dataset?.osec;if(!x)return;oppSecsOpen=true;const pr=oppPrefs(),set=new Set(pr.sectors);e.target.checked?set.add(x):set.delete(x);const n=$('#oppSecN');if(n)n.textContent=`Sectors (${set.size} of ${SECTORS.length})`;write('app/oppprefs',{...pr,sectors:SECTORS.filter(s=>set.has(s))}).catch(()=>{})});

/* ===================== CORPORATE PROFILES: business versions of every page ===================== */
/* a corporation that is only planned gets the light version: a roadmap and business ideas */
let LITE=CORP&&(()=>{try{const m=JSON.parse(localStorage.getItem('omp-profmeta-'+PROFILE)||'{}');return m.status==='planned'}catch(e){return false}})();
const corpHst=()=>{const m=profMeta(PROFILE);return m.hst&&m.hst!=='none'};
const ymPrev=k=>{const [y,m]=k.split('-').map(Number),d=new Date(y,m-2,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const ymName=k=>{const [y,m]=k.split('-').map(Number);return new Date(y,m-1,1).toLocaleDateString('en-CA',{month:'long',year:'numeric'})};
/* profit and loss for one month: revenue you logged (or bank deposits) minus business expenses */
function corpMonth(k){k=k||todayStr().slice(0,7);const rev=(S.revenue||[]).filter(r=>String(r.date||'').startsWith(k)),logged=rev.reduce((a,r)=>a+(+r.amount||0),0),hst=rev.reduce((a,r)=>a+(+r.hst||0),0);
  let deposits=0,exp=0;for(const t of monthTx(k)){const a=+t.amt||0;if(t.cat==='Income'){if(a<0)deposits+=-a;continue}if(EXCL.has(t.cat)||NODBL.has(t.cat))continue;if(a>0)exp+=a}
  const revenue=rev.length?logged:deposits,profit=revenue-exp,taxAside=Math.max(0,profit)*CORPTAX.sbr,paid=(S.payouts||[]).filter(p=>String(p.date||'').startsWith(k)).reduce((a,p)=>a+(+p.amount||0),0);
  return {k,revenue,fromLog:rev.length>0,exp,profit,taxAside,hst,paid,left:profit-taxAside-paid,rev}}
/* typical monthly costs: last 3 full months of expenses, or the fixed costs in Budget setup */
function corpMonthlyCosts(){const cur=todayStr().slice(0,7),ks=Object.keys(S.months||{}).filter(k=>k<cur).sort().slice(-3);let t=0,n=0;for(const k of ks){const e=corpMonth(k).exp;if(e>0){t+=e;n++}}
  const fixed=(S.settings?.fixed||[]).reduce((a,f)=>a+(+f.amount||0),0)+debtPayments();return Math.round(Math.max(n?t/n:0,fixed))}
function corpRunway(){const n=netWorth(),c=corpMonthlyCosts();return {cash:n.cash,costs:c,months:c>0?n.cash/c:null}}
/* shareholder loan: money between you and the corporation. Repayments clear the oldest withdrawals first. */
function corpYearEndFor(dateStr){const [mm,dd]=String(profMeta(PROFILE).yearEnd||'12-31').split('-').map(Number),d=new Date(dateStr+'T12:00');let ye=new Date(d.getFullYear(),mm-1,dd);if(d>ye)ye=new Date(d.getFullYear()+1,mm-1,dd);return ye}
function shlStatus(){const L=[...(S.shloans||[])].sort((a,b)=>String(a.date).localeCompare(String(b.date)));const open=[];let owedToYou=0;
  for(const l of L){let a=+l.amount||0;if(l.dir==='fromCorp'){if(owedToYou>0){const u=Math.min(owedToYou,a);owedToYou-=u;a-=u}if(a>0)open.push({date:l.date,amount:a,note:l.note||''})}
    else{while(a>0&&open.length){const o=open[0],u=Math.min(o.amount,a);o.amount-=u;a-=u;if(o.amount<=.005)open.shift()}owedToYou+=a}}
  const now=new Date();open.forEach(o=>{const ye=corpYearEndFor(o.date),dl=new Date(ye.getFullYear()+1,ye.getMonth(),ye.getDate());o.deadline=dl.toISOString().slice(0,10);o.days=Math.round((dl-now)/864e5)});
  const youOwe=open.reduce((a,o)=>a+o.amount,0);return {owedToYou:Math.round(owedToYou*100)/100,youOwe:Math.round(youOwe*100)/100,open}}
function corpEquity(){const n=netWorth(),sh=shlStatus();return {eq:n.nw-sh.owedToYou+sh.youOwe,cash:n.cash,inv:n.inv,debt:n.debt,sh}}
/* where spare money goes, in order: CRA & business debt → operating reserve → opportunity fund → corporate investing */
function corpFlowSim(monthly){const debts=attackDebts().map(d=>({b:+d.balance||0,r:estRate(d)/1200,m:+d.payment||0}));const costs=corpMonthlyCosts(),res=S.goals.find(g=>g.id==='emergency'),opp=S.goals.find(g=>g.id==='house');
  const resTarget=+res?.target||costs*3,star=(S.opps||[]).filter(o=>o.star&&!o.hidden).sort((a,b)=>(+a.capitalLow||0)-(+b.capitalLow||0))[0],oppTarget=+opp?.target||+star?.capitalLow||0;
  let r=+res?.current||0,o=+opp?.current||0,m=0,debtM=debts.some(d=>d.b>.5)?null:0,resM=resTarget>0&&r>=resTarget?0:null,oppM=!oppTarget||o>=oppTarget?(oppTarget?0:null):null,interest=0;
  while(m<120&&(debtM==null||(resTarget>0&&resM==null)||(oppTarget&&oppM==null))){m++;let cash=Math.max(0,monthly);
    for(const d of debts){if(d.b<=.5)continue;const i=d.b*d.r;interest+=i;d.b+=i;const pay=Math.min(d.b,d.m);d.b-=pay}
    for(const d of debts.filter(d=>d.b>.5).sort((a,b)=>b.r-a.r)){const pay=Math.min(d.b,cash);d.b-=pay;cash-=pay}
    if(debtM==null&&!debts.some(d=>d.b>.5))debtM=m;
    if(debtM!=null&&cash>0&&r<resTarget){const x=Math.min(resTarget-r,cash);r+=x;cash-=x}if(resTarget>0&&resM==null&&r>=resTarget-.5)resM=m;
    if((resM!=null||!(resTarget>0))&&debtM!=null&&cash>0&&oppTarget&&o<oppTarget){const x=Math.min(oppTarget-o,cash);o+=x;cash-=x}if(oppTarget&&oppM==null&&o>=oppTarget-.5)oppM=m}
  return {monthly,debtM,resM,oppM,resTarget,oppTarget,star,interest:Math.round(interest)}}
function corpFlowDefault(){const st=S.settings||{},rev=+st.income?.[corpRevKey()]||0,fixed=(st.fixed||[]).reduce((a,f)=>a+(+f.amount||0),0),dp=debtPayments(),pl=(st.plan||[]).reduce((a,p)=>a+(+p.amount||0),0);
  if(pl>0)return Math.round(pl);const pre=rev-fixed-dp;return Math.max(0,Math.round(pre-Math.max(0,pre)*CORPTAX.sbr))}
const corpWhen=m=>m==null?'not within 10 years':m===0?'done':addMonths(m),roadWhen=m=>m==null?'Later':m===0?'Done':addMonths(m);
/* the roadmaps */
function corpRoadmap(){const y=new Date().getFullYear();
  {const P=profMeta(PROFILE);if(P.status==='planned'){const Y=+P.startYear||y+1,now=y,mpc=P.kind==='mpc';
    const L=[['Now','Not incorporated yet',`${pname(P.owner)} is paid as an employee or isn't earning this income yet, so there's nothing to incorporate. The household plan does the work until then.`,now<Y],
      [`${Y}`,'Line up the team',mpc?'An accountant and a lawyer who set up medical corporations. Ask about CPSO rules and how OHIP will pay you.':'An accountant and a lawyer who set up small corporations. Ask about the right structure and year-end.',false],
      [`${Y}`,'Insurance before you incorporate',mpc?'Keep CMPA (malpractice) and get personal disability insurance while you are healthy. It is cheaper to buy early.':'Get personal disability insurance and any liability cover your work needs while you are healthy. It is cheaper to buy early.',false],
      [`${Y}`,mpc?'Incorporate the medical corporation':'Incorporate',mpc?'Ontario articles, a CPSO certificate of authorization, a corporate bank account, then tell OHIP to pay the corporation.':'Ontario articles, a corporate bank account, and HST registration once revenue passes $30,000 a year.',false],
      [`${Y+1}`,'Pay yourself on purpose','Each year pick salary, dividends or a mix (the calculator under Taxes). Leave spare money in the corporation: it is taxed at a low rate while it stays there.',false],
      [`${Y+2}`,'Invest what you leave in','Invest the corporation\'s spare money and watch the $50,000 passive-income limit.',false],
      ...(mpc?[['Later','Other businesses go in a separate company','A medical corporation can\'t run unrelated businesses. New ventures need their own company, often owned by a holding company.',false]]:[])];
    const nowI=Math.max(0,L.findIndex(x=>x[3]));return {title:'Roadmap',sum:`Starts ~${Y}: ${L[1][1]}`,steps:L.map((x,i)=>({yr:x[0],t:x[1],d:x[2],st:i<nowI?'done':i===nowI?'now':''}))}}}
  const f=corpFlowSim(corpFlowDefault()),cra=S.debts.filter(d=>d.kind==='tax'&&(+d.balance||0)>0),filed=['2023','2024','2025'].every(yr=>/Filed|Assessed|Not required/.test(S.taxstatus?.[slipKey('Corporation',yr)]||''));
  const L=[['Now','Get current with CRA filings','File any overdue T2 returns (and HST if registered) with one accountant. Penalties stop growing once you file.',filed],
    [cra.length?roadWhen(f.debtM):'Done','Clear the CRA balance','CRA interest is not deductible and compounds daily, so it comes first.',!cra.length],
    [f.resTarget>0?roadWhen(f.resM):'Next','Build the operating reserve',f.resTarget>0?`${$m(f.resTarget)} (about 3 months of costs) so a slow month never means borrowing.`:'About 3 months of costs, so a slow month never means borrowing. Add monthly costs in Budget setup so the app can size it.',f.resTarget>0&&f.resM===0],
    [f.oppTarget?roadWhen(f.oppM):'Later','Fund your first opportunity',f.star?`Shortlisted: ${f.star.name} (needs about ${$m(f.star.capitalLow||0)}).`:'Shortlist an idea under Business opportunities and the app works out when you can afford it.',false],
    ['Every year','Pay yourself on purpose','Pick salary, dividends or a mix each year with the calculator under Taxes, and log what you pay.',(S.payouts||[]).length>0],
    ['Later','Invest retained earnings','Invest spare money in the corporation and watch the $50,000 passive-income limit.',false]];
  const nowI=L.findIndex(x=>!x[3]);return {title:'Corporate roadmap',sum:nowI<0?'All steps done':`Step ${nowI+1} of ${L.length}: ${L[nowI][1]}`,steps:L.map((x,i)=>({yr:x[0],t:x[1],d:x[2],st:x[3]?'done':i===nowI?'now':''}))}}
const roadHTML=R=>R.steps.map(p=>`<div class="step ${p.st}"><div class="yr">${esc(p.yr)}</div><div class="dot"></div><div><b>${esc(p.t)}</b><div class="small muted">${esc(p.d)}</div></div></div>`).join('');
function renderCorpRoad(){if(!CORP)return;const R=corpRoadmap();const t=$('#roadTitle');if(t)t.textContent=R.title;const s=$('#roadSum');if(s)s.textContent=R.sum;const el=$('#roadmap');if(el)el.innerHTML=roadHTML(R)}
/* milestones and monthly bookkeeping */
function corpMilestones(){const cra=S.debts.filter(d=>d.kind==='tax'&&(+d.balance||0)>0).length,res=S.goals.find(g=>g.id==='emergency'),f=corpFlowSim(corpFlowDefault());
  const y=String(new Date().getFullYear()-1),t2=/Filed|Assessed/.test(S.taxstatus?.[slipKey('Corporation',y)]||'');
  return [['Overdue returns filed',['2023','2024','2025'].every(yr=>/Filed|Assessed|Not required/.test(S.taxstatus?.[slipKey('Corporation',yr)]||''))],['CRA balance cleared',!cra],['First revenue logged',(S.revenue||[]).length>0],['Paying yourself on purpose',(S.payouts||[]).length>0],
    [`Reserve full (${$m(f.resTarget)})`,f.resM===0&&f.resTarget>0],[`${y} T2 filed`,t2],['An opportunity funded',f.oppTarget>0&&f.oppM===0],['Books done 3 months in a row',(()=>{let k=ymPrev(todayStr().slice(0,7)),n=0;for(let i=0;i<3;i++){if(booksDone(k))n++;k=ymPrev(k)}return n===3})()]]}
const BOOKS=[['receipts','Receipts saved for every business expense'],['statements','Bank and card statements added'],['reconcile','Statements checked against your books'],['revenue','Revenue logged and invoices sent'],['hst','HST set aside (if registered)'],['tax','Tax set aside moved to savings'],['pay','Pay to yourself logged']];
function booksAuto(k){const a={};const st=S.stmtlog||[];a.statements=st.some(l=>String(l.to||'').slice(0,7)>=k)||Object.values(S.months?.[k]?.items||[]).some(t=>!t.manual);a.revenue=(S.revenue||[]).some(r=>String(r.date).startsWith(k));a.pay=(S.payouts||[]).some(p=>String(p.date).startsWith(k));if(!corpHst())a.hst=true;return a}
const booksState=k=>({...booksAuto(k),...((S.books||{})[k]||{})});
const booksDone=k=>{const s=booksState(k);return BOOKS.every(([id])=>s[id])};
function renderCorpBooks(){const el=$('#corpBooks');if(!el||!CORP||LITE)return;const k=ymPrev(todayStr().slice(0,7)),s=booksState(k),auto=booksAuto(k),n=BOOKS.filter(([id])=>s[id]).length;
  el.innerHTML=`<div class="row"><h3 style="margin:0">📒 Monthly books: ${esc(ymName(k))}</h3><span class="pill ${n===BOOKS.length?'p-g':'p-y'}">${n} of ${BOOKS.length}</span></div><p class="small muted" style="margin:4px 0 6px">Ten minutes a month keeps year-end cheap. Some boxes tick themselves from what you've added.</p>
   ${BOOKS.map(([id,l])=>`<label class="ck"><input type="checkbox" data-book="${id}" data-bk="${k}" ${s[id]?'checked':''} ${auto[id]?'disabled':''}><span>${esc(l)}${auto[id]?' <span class="small muted">(done automatically)</span>':''}</span></label>`).join('')}`}
function renderCorpMiles(){const el=$('#corpMiles');if(!el||!CORP||LITE)return;const M=corpMilestones(),got=M.filter(m=>m[1]).length,next=M.find(m=>!m[1]);
  el.innerHTML=`<div class="row"><h3 style="margin:0">🏁 Business milestones</h3><span class="pill p-v">${got} of ${M.length}</span></div>${next?`<p class="small" style="margin:6px 0">Next: <b>${esc(next[0])}</b></p>`:''}<div class="miles" style="margin-top:8px">${M.map(([n,ok])=>`<div class="mile ${ok?'done':''}"><span class="mile-i">${ok?'✓':''}</span><span>${esc(n)}</span></div>`).join('')}</div>`}
document.addEventListener('change',e=>{const b=e.target.dataset?.book;if(!b)return;const k=e.target.dataset.bk;write('books/'+k,{[b]:e.target.checked},true).catch(()=>{})});
/* Today */
function renderCorpToday(){const el=$('#corpToday');if(!el||!CORP)return;const P=profMeta(PROFILE);
  if(LITE){const R=corpRoadmap();el.innerHTML=`<div class="row"><h3 style="margin:0">${P.icon} ${esc(P.name)}</h3><span class="pill">planned for ~${esc(String(P.startYear||new Date().getFullYear()+1))}</span></div><p class="small muted" style="margin:6px 0 10px">Nothing to run yet. This is the plan for when the corporation starts. More pages switch on when it is set up (change its status in the Household profile, under Settings → People and corporations).</p><div class="steps">${roadHTML(R)}</div><p class="small" style="margin:10px 0 0"><a href="#plan">Business ideas for later →</a></p>`;return}
  const n=netWorth(),cra=S.debts.filter(d=>d.kind==='tax').reduce((a,d)=>a+(+d.balance||0),0),rw=corpRunway(),m=corpMonth(),eq=corpEquity(),sg=v=>(v<0?'−':'')+$m(Math.abs(v)),mo=rw.months;
  el.innerHTML=`<div class="lbl" style="font-weight:700;font-size:var(--fs,14px)">Cash in the corporation</div><div class="w-big">${S.accounts.length?$m(n.cash):'—'}</div>
   <p style="margin:2px 0 0">${!S.accounts.length?'<a href="#accounts">Add the corporate bank account</a> to see this.':mo==null?'<a href="#budget">Add monthly costs</a> to see how long it lasts.':`Covers ${mo>=99?'more than 8 years':mo>=24?`about ${Math.round(mo/12)} years`:`about ${Math.max(0,Math.round(mo))} month${Math.round(mo)===1?'':'s'}`} of costs at ${$m(rw.costs)} a month.`}${cra?` <b>${$m(cra)} is owed to CRA.</b>`:''}</p>
   <div class="ct3"><div><b>${sg(m.profit)}</b><small>profit this month</small></div><div><b>${sg(m.left)}</b><small>left after tax${m.paid?' and your pay':''}</small></div><div><b>${$m(m.revenue)}</b><small>revenue this month</small></div></div>
   ${eq.sh.youOwe?`<div class="banner" style="margin-top:12px">You owe the corporation ${$m(eq.sh.youOwe)} (shareholder loan). <a href="#accounts">See the repay-by date</a>.</div>`:''}`;
  renderCorpBooks();renderCorpMiles()}
/* Plan: where spare money goes */
let corpFlowAmt=null;
function renderCorpFlow(){const el=$('#corpFlow');if(!el||!CORP||LITE)return;const def=corpFlowDefault(),amt=corpFlowAmt??def,f=corpFlowSim(amt),cra=attackDebts().reduce((a,d)=>a+(+d.balance||0),0);
  const sf=$('#sumFlow');if(sf)sf.textContent=!f.resTarget?'add monthly costs in Budget setup':cra?`CRA cleared ${corpWhen(f.debtM)} · reserve ${corpWhen(f.resM)}`:`reserve ${corpWhen(f.resM)}${f.oppTarget?' · opportunity '+corpWhen(f.oppM):''}`;
  el.innerHTML=`<p class="small muted" style="margin:0 0 8px">Profit left after costs and tax set-aside goes to CRA and business debt first, then the operating reserve, then the opportunity fund.</p>
   <label>Money to put to work each month: <b id="cfAmt">${$m(amt)}</b><input type="range" id="cfRange" min="0" max="20000" step="250" value="${amt}"></label>
   <div class="small muted" style="margin-bottom:6px">${def?`Your plan today: ${$m(def)}/mo.`:'Add expected revenue and costs in Budget setup to start from your real numbers.'}</div>
   ${[['🧾','CRA & business debt cleared',cra?corpWhen(f.debtM):'done',cra?`${$m(cra)} to clear · about ${$m(f.interest)} interest on the way`:'nothing owing'],['🛟','Operating reserve full',f.resTarget>0?corpWhen(f.resM):'add costs',f.resTarget>0?`${$m(f.resTarget)} target (about 3 months of costs)`:'Add monthly costs in Budget setup to size it'],['🚀','Opportunity fund ready',f.oppTarget?corpWhen(f.oppM):'shortlist an idea',f.star?`${f.star.name}: about ${$m(f.oppTarget)}`:f.oppTarget?`${$m(f.oppTarget)} target`:'Shortlist an idea under Business opportunities to see when you can afford it']].map(([ic,t,w,d])=>`<div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start;padding:8px 0;border-top:1px solid var(--line)"><span style="min-width:0">${ic} ${esc(t)}<div class="small muted">${esc(d)}</div></span><b style="white-space:nowrap;flex:none">${esc(w)}</b></div>`).join('')}
   ${corpFlowAmt!=null&&corpFlowAmt!==def?`<button type="button" class="pri" id="cfSave" style="margin-top:10px">Make ${$m(amt)}/mo our plan</button>`:''}`}
document.addEventListener('input',e=>{if(e.target.id!=='cfRange')return;corpFlowAmt=+e.target.value;const b=$('#cfAmt');if(b)b.textContent=$m(corpFlowAmt);clearTimeout(window.__cfT);window.__cfT=setTimeout(renderCorpFlow,250)});
document.addEventListener('click',async e=>{if(e.target.id!=='cfSave')return;const amt=corpFlowAmt||0,pl=(S.settings?.plan||[]).map(p=>({...p}));const f=corpFlowSim(amt),cra=attackDebts().length&&f.debtM!==0;
  pl.forEach(p=>p.amount=0);const put=id=>{const x=pl.find(p=>p.id===id);if(x)x.amount=amt};put(cra?'attack':f.resM!==0?'emergency':'house');
  try{await write('app/settings',{plan:pl},true);corpFlowAmt=null;toast('Saved to your monthly plan')}catch(err){}});
/* Spending + Budget: profit and loss */
function renderCorpPL(){for(const id of ['#corpPL','#corpPL2']){const el=$(id);if(!el||!CORP||LITE)continue;const k=id==='#corpPL'&&typeof spMonth!=='undefined'&&spMonth?spMonth:todayStr().slice(0,7),m=corpMonth(k),hst=corpHst();
  el.innerHTML=`<div class="row"><h3 style="margin:0">Profit & loss · ${esc(ymName(k))}</h3>${m.fromLog?'':'<span class="small muted">revenue from bank deposits until you log it</span>'}</div>
   <div class="kv"><span>Revenue${hst?' (before HST)':''}</span><b>${$m(m.revenue)}</b></div><div class="kv"><span>− Business expenses</span><b>${$m(m.exp)}</b></div><div class="kv"><span><b>= Profit</b></span><b>${m.profit<0?'−':''}${$m(Math.abs(m.profit))}</b></div>
   <div class="kv small"><span>Set aside for corporate tax (${(CORPTAX.sbr*100).toFixed(1)}%)</span><b>${$m(m.taxAside)}</b></div>${hst?`<div class="kv small"><span>HST collected: not yours, set it aside</span><b>${$m(m.hst)}</b></div>`:''}<div class="kv small"><span>Paid to you this month</span><b>${$m(m.paid)}</b></div><div class="kv"><span>Left in the business</span><b>${m.left<0?'−':''}${$m(Math.abs(m.left))}</b></div>
   ${subfold('corp-rev'+id.slice(7),'Log revenue',`<form class="form" data-revform="${esc(id)}"><label>Amount${hst?' before HST':''} $<input type="number" step="any" inputmode="decimal" min="0" name="amt" required></label>${hst?'<label>HST $<input type="number" step="any" inputmode="decimal" min="0" name="hst" placeholder="13% if blank"></label>':''}<label>Client / note<input name="note" placeholder="e.g. Invoice 12"></label><label>Date<input type="date" name="date" value="${todayStr()}"></label><button type="submit" class="pri">Log it</button></form>`)}
   ${m.rev.length?`<div style="margin-top:6px">${m.rev.map(r=>`<div class="kv small"><span>${esc(r.date)} · ${esc(r.note||'Revenue')}</span><span>${$m(r.amount)}${r.hst?` + HST ${$m(r.hst)}`:''} ${X('revenue/'+r.id,'revenue')}</span></div>`).join('')}</div>`:''}`}}
document.addEventListener('submit',async e=>{const f=e.target.closest('[data-revform]');if(!f)return;e.preventDefault();const fd=new FormData(f),amt=+fd.get('amt')||0;if(amt<=0)return;
  const h=fd.get('hst'),hst=corpHst()?(h!==null&&h!==''?+h:Math.round(amt*13)/100):0;try{await write('revenue/'+uid(),{amount:amt,hst,note:String(fd.get('note')||'').slice(0,80),date:fd.get('date')||todayStr(),by:who()});if(f.id==='spRev'){f.reset();f.querySelector('[name=date]').value=todayStr();$('#spendDlg').close()}toast('Revenue logged')}catch(err){}});
/* Accounts: shareholder loan */
function renderCorpSHL(){const el=$('#corpSHL');if(!el||!CORP||LITE)return;const s=shlStatus(),L=[...(S.shloans||[])].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  el.innerHTML=`<div class="row"><h3 style="margin:0">🤝 Shareholder loan</h3><span class="pill ${s.youOwe?'p-r':'p-g'}">${s.youOwe?`you owe ${$m(s.youOwe)}`:s.owedToYou?`corp owes you ${$m(s.owedToYou)}`:'all square'}</span></div>
   ${s.open.map(o=>`<div class="banner" style="margin:6px 0;border-left-color:${o.days<90?'#ff5d73':'#ffb703'}">${$m(o.amount)} taken ${esc(o.date)}${o.note?` (${esc(o.note)})`:''}: repay by <b>${esc(o.deadline)}</b>${o.days<0?' (late: talk to your accountant)':` · ${o.days} days left`}</div>`).join('')}
   ${subfold('corp-shl','Log money in or out',`<p class="small muted" style="margin:4px 0 8px">Money between you and the corporation that isn't salary or dividends. Money you put in can come back to you tax-free. Money you take out must be repaid within one year after the end of the corporation's tax year, or it becomes taxable income for you.</p><form class="form" id="shlForm"><label>What happened<select name="dir"><option value="toCorp">I put money in / paid a corp bill</option><option value="fromCorp">I took money out (not pay)</option></select></label><label>Amount $<input type="number" step="any" inputmode="decimal" min="0" name="amt" required></label><label>Date<input type="date" name="date" value="${todayStr()}"></label><label>Note<input name="note" placeholder="optional"></label><button type="submit" class="pri">Log it</button></form>`)}
   ${L.length?`<div style="margin-top:6px">${L.slice(0,12).map(l=>`<div class="kv small"><span>${esc(l.date)} · ${l.dir==='toCorp'?'you → corp':'corp → you'}${l.note?' · '+esc(l.note):''}</span><span>${$m(l.amount)} ${X('shloans/'+l.id,'entry')}</span></div>`).join('')}</div>`:''}`}
document.addEventListener('submit',async e=>{if(e.target.id!=='shlForm')return;e.preventDefault();const fd=new FormData(e.target),amt=+fd.get('amt')||0;if(amt<=0)return;
  try{await write('shloans/'+uid(),{dir:fd.get('dir')==='fromCorp'?'fromCorp':'toCorp',amount:amt,date:fd.get('date')||todayStr(),note:String(fd.get('note')||'').slice(0,80),by:who()});toast('Logged')}catch(err){}});
/* Invest: corp growth vs the passive-income limit */
function corpGrowthHTML(){const inv=portfolio(),start=inv.value+inv.unvested,mo=+((S.settings?.plan||[]).find(p=>p.id==='invest')?.amount||0);let yrHit=null;
  for(let y=0;y<=40;y++){const v=project(start,mo,.05,y);if(v*.05>CORPTAX.passiveThr){yrHit=y;break}}
  return `<p class="small" style="margin-top:0">Starting from ${$m(start)} and adding ${$m(mo)} a month (set it under Budget setup → Corporate investing), growing ~5% a year:</p>
   ${[5,10,20].map(y=>{const v=project(start,mo,.05,y);return `<div class="kv"><span>In ${y} years</span><b>${$m(v)} <span class="small muted">· ~${$m(v*.05)}/yr income</span></b></div>`}).join('')}
   <p class="small muted">${yrHit==null?'At this pace the corporation stays under the $50,000-a-year passive-income limit for 40+ years.':yrHit===0?'Investment income is already over the $50,000 limit: talk to your accountant about corp-owned insurance, eligible dividends or paying more out.':`Investment income would pass the $50,000 limit in about ${yrHit} years (${new Date().getFullYear()+yrHit}). Before then, look at corp-owned insurance or paying more out.`}</p>`}
/* Insurance */
const CTYPES=['Professional liability (E&O)','General liability','Key-person life','Corporate-owned life (permanent)','Business overhead expense','Cyber','Office contents & equipment','Other'];
const CNEEDS=[['Professional liability (E&O)','Look at now','Pays if a client says your advice or work cost them money. Most consulting clients ask for $1–2 million before they sign.'],
  ['General liability','When you meet clients','Pays if someone is hurt or their property is damaged because of your business, like a slip at your office or a client site.'],
  ['Cyber','If you hold client data','Covers the cost of a hack or data leak: fixing systems, telling clients, and lawsuits.'],
  ['Business overhead expense','When there is rent or staff','Pays the business\'s bills (rent, staff, software) if you can\'t work because of illness or injury.'],
  ['Key-person life','When others depend on the business','Pays the corporation if the person it depends on dies, so debts and staff can be handled.'],
  ['Corporate-owned life (permanent)','Later','The corporation owns a life policy and pays with low-taxed corporate money. When you die, the part of the payout above the policy\'s cost goes into the capital dividend account, which can be paid to your family tax-free. Worth it only when the corp has steady extra money it won\'t need for 15+ years and your personal cover is already in place.']];
function renderCorpInsurance(){const el=$('#insBody');if(!el)return;const P=[...S.policies];const si=$('#sumIns');if(si)si.textContent=`${P.length} polic${P.length===1?'y':'ies'}`;
  el.innerHTML=`<div class="card"><div class="row"><h3 style="margin:0">The corporation's coverage</h3><button type="button" class="pri" id="polAdd">Add a policy</button></div>
   ${P.length?P.map(p=>`<div class="drow" style="--k:#3157ff"><div class="drow-h"><div style="min-width:0"><b>${esc(p.type)}</b> <span class="muted small">${esc(p.provider||'')}</span><div class="small muted">${p.amount?$m(p.amount)+' cover · ':''}${p.premium?$m(p.premium)+'/mo':''}</div></div><div class="chips"><button type="button" data-poledit="${esc(p.id)}">Edit</button>${X('policies/'+p.id,'policy')}</div></div></div>`).join(''):'<p class="small muted">No business policies recorded yet.</p>'}</div>
   <div class="card"><h3 style="margin:0 0 4px">What a business like this usually needs</h3><p class="small muted" style="margin:0 0 6px">Education, not advice. Get quotes from a commercial insurance broker.</p>
   ${CNEEDS.map(([t,when,d])=>{const has=P.some(p=>p.type===t);return `<div style="padding:8px 0;border-top:1px solid var(--line)"><div class="row"><b>${has?'✅':'⬜'} ${esc(t)}</b><span class="pill ${when==='Look at now'?'p-y':''}">${esc(has?'have it':when)}</span></div><div class="small" style="margin-top:2px">${esc(d)}</div></div>`}).join('')}
   <p class="small muted" style="margin:8px 0 0">Personal life and disability cover stays in the 🏠 Household profile.</p></div>`}
/* Add statements: corp document checklist */
function renderCorpDocChecklist(){const el=$('#docChk');if(!el)return;const y=String(new Date().getFullYear()-1),ok=(b,t,d)=>`<div style="display:flex;gap:8px;padding:6px 0;border-top:1px solid var(--line)"><span>${b?'✅':'⬜'}</span><div style="flex:1"><div>${esc(t)}</div><div class="small muted">${esc(d)}</div></div></div>`;
  const accts=[...S.accounts.map(a=>a.name),...S.debts.filter(d=>d.kind==='card').map(d=>d.name)],has=t=>S.slips.find(s=>s.type===t&&String(s.year)===y);
  const rows=[...accts.map(n=>{const d=acctLatest(n),f=d&&Date.now()-Date.parse(d)<=45*864e5;return [f,n+' statement',d?'latest '+d:'not uploaded yet']}),
    [!!has('Financial statements'),`Financial statements ${y}`,'from your accountant at year-end'],[!!has('T2'),`T2 return and schedules ${y}`,'the corporate tax return'],
    ...(corpHst()?[[!!has('HST return'),`HST returns ${y}`,'each filing period']]:[]),...((S.payouts||[]).some(p=>String(p.date).startsWith(y))?[[!!has('T4/T5 summary'),`T4/T5 summary ${y}`,'for what the corp paid you']]:[]),
    [!!S.slips.find(s=>s.type==='CRA notice'),'CRA notices','assessments and letters, any year']];
  const done=rows.filter(r=>r[0]).length;$('#sumDocChk')&&($('#sumDocChk').textContent=`${done} of ${rows.length} done`);el.innerHTML=rows.map(r=>ok(...r)).join('')}
/* News */
function corpNewsMeaning(i){const t=(i.title+' '+(i.summary||'')).toLowerCase();
  if(i.topic==='rates')return 'Rates change what the corporation pays on any loan and what its spare cash earns in savings or GICs.';
  if(i.topic==='taxes')return /hst|gst/.test(t)?'HST news: check whether it changes what you charge clients or how often you file.':'Check whether this changes corporate tax, how you pay yourself, or a CRA deadline. Ask your accountant if unsure.';
  if(i.topic==='housing')return 'Real-estate news. Only relevant if a real-estate idea is on your shortlist.';
  if(i.topic==='pay')return 'Payroll or CPP changes affect what it costs the corporation to pay you a salary.';
  if(i.topic==='interests')return 'From your business interests and shortlisted sectors.';
  if(i.topic==='tech')return /ai\b|artificial intelligence|cyber|security|cloud|software|saas|data/i.test(t)?'Tech trend: shifts like this change what clients ask an IT business analyst for, and which tech opportunities make sense.':'Canadian and global tech news: worth knowing for client conversations and for tech opportunities on your shortlist.';
  return 'General business news: no action needed unless it touches your clients or costs.'}
/* page tweaks that only need text changes */
const CORP_TEXT=[['#v-budget > p.muted','Expected monthly revenue and fixed business costs drive cash runway and where spare money goes.'],
  
  ['#v-insurance > p.muted','What protects the business, and how corporate-owned insurance can move money to your family later.'],
  ['#v-news > p.muted','Technology, corporate tax, HST and rates, explained simply.'],
  ['#v-coach > h2','Warren, your business coach'],['#v-coach > p.muted','He reads the corporation\'s live numbers and knows the household plan. He isn\'t an accountant or lawyer, so confirm tax and legal moves with yours.'],
  ['#sumIncome','expected revenue and fixed costs'],['#qaTitle','Log a business expense']];
let corpTextDone=false;
const CORP_STEPS=[['Gather every bank and card statement','For each overdue year.'],['Bring the books up to date','Sort income and expenses for each year.'],['Accountant prepares financial statements','One set per year.'],['File any overdue HST returns','If the corporation is registered.'],['File each overdue T2, oldest first','Plus any provincial annual return.'],['Issue T4/T5 slips','For any salary or dividends the corporation paid.'],['Pay, or set up a payment plan with CRA','Pay what you can as each assessment arrives.'],['Keep everything for 6 years','Statements, receipts, returns and the minute book.']];
function applyCorpText(){if(!CORP||corpTextDone)return;corpTextDone=true;for(const [sel,t] of CORP_TEXT){const e=$(sel);if(!e)continue;if(e.children.length&&e.firstChild?.nodeType===3)e.firstChild.textContent=t+' ';else if(!e.children.length)e.textContent=t}
  const inc=$('#v-budget details summary span');if(inc)inc.textContent='Expected revenue & fixed costs';
  $$('#v-budget h3').forEach(h=>{if(h.textContent==='Fixed bills')h.textContent='Fixed business costs'});$('#addFixed')&&($('#addFixed').textContent='Add a cost');
  $$('#v-budget p.small.muted').forEach(p=>{if(/Set aside first/.test(p.textContent))p.textContent='Set aside from profit each month, after costs and tax.'});
  {const l=$('#ladderCard>summary>span');if(l)l.textContent="Where the corporation's money goes next";const a=$('[data-sf="inv-profile"]>summary');if(a)a.textContent="The corporation's investor profile";const b=$('[data-sf="inv-buckets"]>summary');if(b)b.textContent='Each bucket gets its own strategy';
   const bl=document.querySelector('#v-settings a[href="#budget"] .small');if(bl)bl.textContent='Expected revenue, costs and category limits';const sl=$('#slipsCard>summary>span');if(sl)sl.textContent='Corporate documents';const ss=$('#slipsCard>summary .acc-s');if(ss)ss.textContent='T2, financial statements, HST and more';const sh=$('#slipExpected')?.previousElementSibling;if(sh)sh.textContent='Documents you should have';
   const li=$('#ladderIntro');if(li)li.textContent='The usual order for a corporation: get current with CRA, protect cash for tax and costs, clear debts, then pay yourself and invest. It moves forward as your numbers change.';const st=$('#taxStepsCard>summary>span');if(st)st.textContent='How to get the corporation filed';const og=$('#taxSteps');if(og)og.innerHTML=CORP_STEPS.map(([t,d])=>`<li><b>${esc(t)}</b>${d?`<div class="small muted">${esc(d)}</div>`:''}</li>`).join('');
   const tw=$('#taxWho');if(tw)tw.hidden=true;taxWho='Corporation'}
  $$('#v-accounts summary span').forEach(s=>{if(s.textContent==='Net worth over time')s.textContent='Corp equity over time';if(s.textContent==='Cash buffer')s.textContent='Operating float'});
  const g=$('#chkGoal');if(g)g.innerHTML='<option value="long">Retained earnings, 5+ years</option><option value="mid">Opportunity fund, 3–5 years</option><option value="house">Operating reserve, under 3 years</option>';
  $$('#v-invest h3').forEach(h=>{if(h.textContent==='What it could grow to')h.textContent='Growth vs the passive-income limit'});
  const qd=$('#qaDesc');if(qd)qd.placeholder='e.g. Adobe, client lunch';
  const cb=$('#coachBtns');if(cb){cb.innerHTML=[['c_review','Monthly business review','Profit, runway, 3 actions','#3157ff,#8b5cf6'],['c_pay','Salary or dividend?','How to pay yourself this year','#00b8a9,#3fbf5f'],['c_afford','Can we afford it?','Your shortlisted opportunity','#ffb703,#ff8a3d'],['c_deduct','What can the corp deduct?','Expenses you might be missing','#ff5d73,#ff8a5c'],['c_yearend','Year-end checklist','Before the books close','#8b5cf6,#c84bd6'],['c_cra','Clear CRA fastest','Order, amounts, arrangement','#ff5d73,#8b5cf6']].map(([k,t,s,c])=>`<button data-p="${k}" style="background:linear-gradient(135deg,${c})">${t}<span>${s}</span></button>`).join('')}
  const sg=$('#sugg');if(sg)sg.innerHTML=[['Should the corporation pay me a salary or dividends this year?','Salary or dividend?'],['Can the corporation deduct my home office and phone?','Home office deductible?'],['When should we register for HST?','When to register for HST?']].map(([q,l])=>`<button class="ghost small" data-q="${esc(q)}">${esc(l)}</button>`).join('');
  const ci=$('#chatIn');if(ci)ci.placeholder='Ask about the business…';
  const IB={plan:['Corporate investment plan','Reserve, opportunity fund, long-term money'],next:['Best use of the corp\'s next $1,000','CRA, reserve, pay yourself or invest?'],opps:['Opportunities now','Business rates, programs and corp deadlines'],review:['Review the corp\'s holdings','Fees, mix and corporate tax efficiency']};
  for(const [k,[t,sub]] of Object.entries(IB)){const b=$(`#invBtns [data-i="${k}"]`);if(b)b.innerHTML=`${esc(t)}<span>${esc(sub)}</span>`}
  const TB={review:['Review our documents','T2s, statements, HST, gaps'],strategies:['Ways to cut corporate tax','Ranked by dollars saved'],steps:['Corporate filing plan','Overdue T2s, HST, slips'],cpa:['Package for the accountant','Ready to email']};
  for(const [k,[t,sub]] of Object.entries(TB)){const b=$(`#taxBtns [data-tx2="${k}"]`);if(b)b.innerHTML=`${esc(t)}<span>${esc(sub)}</span>`}}
/* Warren's data for the corporation */
function corpSnapshot(){const st=S.standing||{},m=corpMonth(),pm=corpMonth(ymPrev(todayStr().slice(0,7))),rw=corpRunway(),eq=corpEquity(),f=corpFlowSim(corpFlowDefault()),P=profMeta(PROFILE);
  return {corporation:{name:P.name,kind:P.kind==='mpc'?'Ontario medical professional corporation (can only practise medicine, plus passive investing)':'Ontario CCPC (IT business-analysis consulting)',status:P.status,yearEnd:P.yearEnd,hst:P.hst,owner:P.owner},
   thisMonth:{revenue:m.revenue,expenses:m.exp,profit:m.profit,taxSetAside:Math.round(m.taxAside),paidToOwner:m.paid},lastMonth:{revenue:pm.revenue,expenses:pm.exp,profit:pm.profit},
   cashRunwayMonths:rw.months==null?null:Math.round(rw.months*10)/10,monthlyCosts:rw.costs,equity:Math.round(eq.eq),shareholderLoan:eq.sh,
   payoutsThisYear:(S.payouts||[]).filter(p=>String(p.date).startsWith(String(new Date().getFullYear()))),
   plan:{monthlyToWork:f.monthly,craClear:corpWhen(f.debtM),reserveFull:corpWhen(f.resM),opportunityFunded:f.oppTarget?corpWhen(f.oppM):null,reserveTarget:f.resTarget},
   shortlistedOpportunities:(S.opps||[]).filter(o=>o.star&&!o.hidden).map(o=>({name:o.name,capitalLow:o.capitalLow,capitalHigh:o.capitalHigh,hoursPerWeek:o.hoursPerWeek,typicalMonthlyProfit:o.profitTypical})),
   household:{note:'The owners\' household finances limit what the corporation can take on.',highInterestDebt:st.highDebt,debtFreeBy:st.debtFree,emergencyFundFull:st.emergencyFull,ownerTakeHomeMonthly:(st.income||{})[P.owner]}}}


/* ---------- Ask Warren: chat boxes on Taxes, Invest and each business idea ---------- */
const CHATCFG={
  tax:{title:'💬 Ask Warren about taxes',ph:()=>CORP?'e.g. Can the corp deduct my phone?':'e.g. Can I carry my FHSA deduction forward?',
    chips:()=>CORP?['What can the corp deduct?','When is our T2 due?','Salary or dividend this year?']:['Which slips am I missing?','Should we use the Voluntary Disclosure Program?','How do RRSP deductions work for me?'],
    sys:()=>taxSys(),data:()=>taxData(),note:()=>S.taxcoach},
  inv:{title:'💬 Ask Warren about investing',ph:()=>CORP?'e.g. Is a corporate-class ETF worth it for us?':'e.g. Is XEQT a good fit for my TFSA?',
    chips:()=>CORP?['Where should the reserve sit?','How does the passive-income limit work?','Should the corp invest or pay me?']:['Is my share plan too much of one stock?','TFSA or RRSP first?','What does MER (fund fee) mean for me?'],
    sys:()=>SYS_INV.replace(/After your closing line[\s\S]*$/,''),data:()=>invData(),note:()=>S.invcoach},
  esop:{title:'💬 Tell Warren about the plan',ph:()=>'e.g. I put 5% of my pay in and they add 50%',intro:'Answer Warren\'s questions in your own words. Don\'t know a number? Say so and he\'ll tell you where to find it.',
    chips:()=>['I put in part of my pay and they add money','I buy shares at a discount','They give me RSUs','I have stock options'],
    sys:id=>ESOP_CHAT_SYS(id),data:id=>({person:id,plansAlreadySaved:esopsOf(id).map(e=>({type:ESOP_TYPES[esopType(e)][0],employer:e.employer||null}))}),plain:true},
  opp:{title:'💬 Ask Warren about this idea',ph:()=>'e.g. What licences would I need in Toronto?',
    chips:()=>['How does it make money?','What would the first 90 days look like?','Is it right for us now?'],
    sys:()=>SYS+' You are helping evaluate one business opportunity for this owner in Ontario, Canada. Be realistic about failure rates, capital, effort and earnings, and use web search for current facts.',
    data:id=>{const o=(S.opps||[]).find(x=>x.id===id)||{};const {more,chat,...rest}=o;return {opportunity:rest,earlierResearch:more?String(more).slice(0,2500):null,owner:oppContext()}}}};
/* the Ask button in the top bar: one way to reach Warren, and he knows which page is open */
const ASKQ=()=>{const c=(()=>{try{return retCfg()}catch(e){return {}}})(),so=SOLO(),we=so?'I':'we',our=so?'my':'our';return CORP?{
  today:['Today',['What should the corporation do first?','How much can I safely take out this month?','What is due next?']],plan:['Plan',['Which corporate debt comes first?','How big should the reserve be?','Pay down debt or invest?']],
  spending:['Spending',['What looks high this month?','Which costs can the corp deduct?','How is this month compared to usual?']],todo:['To do',['What should I do first?','What happens if I miss a deadline?','What can wait?']],
  wealth:['Wealth',['Where should the reserve sit?','How does the passive-income limit work?','Should the corp invest or pay me?'],'inv'],insurance:['Insurance',['What cover does a business like this need?','Should the corp own my life insurance?','What can wait?']]}:{
  today:['Today',['Why is my number what it is?',`What should ${we} do first?`,`Can ${we} afford a $500 purchase this month?`]],best:['Best next dollar',['Why is this first?','What if I split the money?','What would change this order?']],
  spending:['Spending',['Where is most of the money going?','What could we cut with the least pain?','Which subscriptions look unused?'].map(x=>so?x.replace(' we ',' I '):x)],budget:['Budget setup',['Are these limits realistic?',`Is ${our} rent too high for ${our} pay?`,'Where can I find $200 a month?']],
  plan:['Plan',[`Which debt plan fits ${so?'me':'us'} best?`,'Which card should go first, and why?',`When could ${we} buy a home?`]],retirement:['Retirement',[`How do ${we} close the gap by ${c.ret1||65}?`,`Should ${we} retire at ${Math.min(70,(+c.ret1||65)+5)} instead?`,'RRSP or TFSA first?']],
  todo:['To do',[`What should ${we} do first?`,'What happens if I miss a deadline?','What can safely wait?']],wealth:['Wealth',[`How is ${our} net worth doing?`,'How much cash is enough?','Pay debt or invest?'],'inv'],accounts:['Accounts',['How much cash is enough?','Is any money sitting idle?','Should I move money to savings?']],
  invest:['Investments',['Is too much in one stock?','TFSA or RRSP first?','Are my fees too high?'],'inv'],research:['Research',['Is a broad ETF enough?','How do I read this scorecard?','TFSA or RRSP first?'],'inv'],insurance:['Insurance',['What cover is missing?','Term or permanent life insurance?','What should I ask HR about my benefits?']],
  news:['News',['Which story matters most to me?','What do interest rates mean for my debts?','Should I change anything?']],settings:['Settings',['What do you do with my data?','What can you help me with?','How do I start?']],import:['Statements',['Which statements should I add first?','What do you read in a statement?','Which slips am I missing?'],'tax'],wins:['Wins',['What is my next milestone?','How far have we come?','What would speed things up?']]}};
const askView=()=>(document.querySelector('.view.on')?.id||'v-today').slice(2);
function askCfg(v){const Q=ASKQ();if(v==='taxes')return {t:'Taxes',q:CHATCFG.tax.chips(),scope:'tax',rep:['#taxReports',CORP?'Tax reports and accountant package':'Tax reports and filing plan']};const x=Q[v]||Q.today;return {t:x[0],q:x[1],scope:x[2]||'page',rep:x[2]==='inv'?['#invWarren','Investing reports']:v==='insurance'&&!CORP?['#insReports','Insurance report']:null}}
/* what he is told about the page: its words as shown, not the whole app */
const pageText=v=>{const el=$('#v-'+v);return el?String(el.innerText||'').replace(/\s*\n\s*/g,'\n').slice(0,3500):''};
CHATCFG.page={sys:id=>SYS+`\n\nThey opened you from the "${askCfg(id).t}" page of the app and may mean something on it. PAGE holds the words shown there. Answer their question first, in one sentence. You cannot change their tracker from here; if they want a number updated, tell them to use "Open full chat" and ask there.`,data:id=>({PAGE:pageText(id),...(id==='insurance'&&!CORP?insData():snapshot())})};
let ASK=null;
const askSplit=x=>{const m=String(x||'').match(/\n?\s*NEXT:\s*([^\n]*)\s*$/);return m?{text:String(x).slice(0,m.index).trim(),next:m[1].split('|').map(y=>y.replace(/^["\s]+|["\s]+$/g,'')).filter(y=>y&&y.length<90).slice(0,2)}:{text:String(x||''),next:[]}};
function openAsk(q){const v=askView(),c=askCfg(v),id=c.scope==='page'?v:null,k=chatKey(c.scope,id);delete chatErr[k];let d=$('#askDlg');
  if(!d){d=document.createElement('dialog');d.id='askDlg';d.className='sheet';d.setAttribute('aria-labelledby','askT');d.innerHTML='<div class="dlg" id="askBody"></div>';document.body.append(d);d.addEventListener('close',()=>{const k=ASK?.k;ASK=null;if(k&&chatErr[k]){delete chatErr[k];redrawChat(k)}})}
  ASK={v,c,id,k,from:chatMsgsFor(k).length,asked:[]};closeMore();renderAsk();if(!d.open)d.showModal();$('#askBody').scrollTop=0;if(q)askNow(q)}
/* he explains one reminder */
function askAbout(s){openAsk(`The app suggested: "${s.title}. ${s.body}" Is this right for ${SOLO()||CORP?'me':'us'}, what exactly should I do, and what is the trade-off?`)}
function askNow(q){q=String(q||'').trim();if(!q||!ASK||!sample||chatPend[ASK.k])return;ASK.asked.push(q);const w=$('#askBody .wchat');if(w)askChat(w,q)}
function renderAsk(){const b=$('#askBody');if(!b||!ASK)return;const {c,k,id}=ASK,all=chatMsgsFor(k),done=all.slice(ASK.from),M=[...done,...(chatPend[k]||[]),...errPair(k)],busy=!!chatPend[k],inp=b.querySelector('input[name=q]'),val=inp?.value||'',foc=document.activeElement===inp;
  const last=!busy&&!chatErr[k]&&done.length?askSplit(done[done.length-1].text):null,q=M.length?(last?[...last.next,...c.q].filter(x=>!ASK.asked.includes(x)).slice(0,2):[]):c.q,btn=x=>`<button type="button" class="ask-q" data-askq="${esc(x)}"><span>${esc(x)}</span><span aria-hidden="true">›</span></button>`;
  b.innerHTML=`<div class="wchat" data-chatk="${esc(k)}" data-scope="${c.scope}" data-cid="${esc(id||'')}">
   <div class="row"><h2 id="askT" tabindex="-1">${M.length?'Warren':'Ask Warren about '+esc(c.t)}</h2><button type="button" class="linkbtn" data-askx>Close</button></div>
   ${M.length?'':`<p class="small muted" style="margin:2px 0 10px">He can see this page and your numbers. He is an AI.</p>`}
   ${M.length?`<div class="wc-msgs" aria-live="polite">${M.map(m=>`<div class="msg ${m.role==='user'?'me':''}">${m.role==='user'?esc(m.text):mdLite(askSplit(m.text).text)}</div>`).join('')}</div>${retryBtn(k)}`:''}
   ${sample?`<div class="ask-qs">${q.map(btn).join('')}</div>
   <form data-chatform class="ask-f"><input name="q" placeholder="${M.length?'Reply…':'Ask anything…'}" aria-label="Your question" autocomplete="off"><button type="submit" class="pri"${busy?' disabled':''}>Ask</button></form>`
    :`<p>${window.OMP?.sample?'Warren answers from your own numbers, so he is off in the sample. Create an account to ask him.':'Warren is not available right now.'}</p>`}
   ${M.length?'<p class="small muted" style="margin:8px 0 0">Education, not financial or tax advice.</p>':''}
   ${sample?`<div class="row ask-l">${all.length&&!M.length?'<button type="button" class="linkbtn" data-askpast>Past answers</button>':c.rep&&!M.length?`<button type="button" class="linkbtn" data-askrep>${esc(c.rep[1])}</button>`:`<span class="small muted wusage">${esc(usageText())}</span>`}<button type="button" class="linkbtn" data-askfull>Open full chat</button></div>${all.length&&!M.length&&c.rep?`<div class="row ask-l"><button type="button" class="linkbtn" data-askrep>${esc(c.rep[1])}</button></div>`:''}`:''}</div>`;
  const ni=b.querySelector('input[name=q]');if(ni){ni.value=val;if(foc)ni.focus()}if(M.length){const L=b.querySelectorAll('.msg.me');L[L.length-1]?.scrollIntoView({block:'start'})}}
/* it steps aside when it would sit on a card's Back / next row */
function askClear(){const b=$('#askBtn');if(!b||!b.getClientRects().length)return;const x=innerWidth-(b.classList.contains('mini')?70:170),h=b.offsetHeight,cs=parseFloat(getComputedStyle(b).bottom)||0,bot=innerHeight-cs,top=bot-h;b.classList.toggle('away',[...document.querySelectorAll('.view.on .vs-foot')].some(f=>{const r=f.getBoundingClientRect();return r.height>0&&r.right>x&&r.bottom>top-14&&r.top<bot+14}))}
let askT=0;addEventListener('scroll',()=>{askClear();clearTimeout(askT);askT=setTimeout(askClear,120)},{passive:true});addEventListener('resize',askClear);document.addEventListener('toggle',()=>setTimeout(askClear,60),true);document.addEventListener('click',()=>setTimeout(askClear,350));addEventListener('hashchange',()=>setTimeout(askClear,350));
/* the floating button shrinks to its icon while you scroll down to read, and opens up again on the way back or on a new page */
{let y0=0;addEventListener('scroll',()=>{const y=Math.max(0,scrollY),b=$('#askBtn');if(b&&Math.abs(y-y0)>8){b.classList.toggle('mini',y>y0&&y>60);y0=y}},{passive:true});addEventListener('hashchange',()=>{y0=scrollY;$('#askBtn')?.classList.remove('mini')})}
document.addEventListener('click',e=>{const T=e.target;if(T.closest?.('#askBtn')){openAsk();return}const d=$('#askDlg');if(!d?.open)return;
  if(T===d||T.closest?.('[data-askx]')){d.close();return}const q=T.closest?.('[data-askq]');if(q){askNow(q.dataset.askq);return}
  if(T.closest?.('[data-askpast]')){ASK.from=0;renderAsk();return}
  if(T.closest?.('[data-askfull]')){d.close();goTo('#coach','#chatForm',()=>$('#chatIn')?.focus({preventScroll:true}));return}
  if(T.closest?.('[data-askrep]')){const r=ASK.c.rep[0];d.close();goTo('#coach',r)}});
const chatKey=(scope,id)=>scope==='opp'?'opp-'+id:scope==='esop'?'esop-'+id:scope;
const chatMsgsFor=k=>(S.chats||{})[k]?.msgs||[];
const chatPend={},chatErr={};
/* what to say when he can't answer, and whether trying again could help */
const warrenSays=e=>e?.code==='rate_limited'?'Warren is busy. Try again in a minute.':['resting','limit','setup','too_big','not_granted'].includes(e?.code)&&e.message?e.message:'Warren couldn\'t answer. '+(e?.message||'');
const canRetry=e=>!['resting','limit','setup','too_big'].includes(e?.code);
const errPair=k=>chatErr[k]?[{role:'user',text:chatErr[k].q},{role:'assistant',text:chatErr[k].text}]:[];
const retryBtn=k=>chatErr[k]?.retry?'<button type="button" class="ghost" data-chatretry style="margin:4px 0 10px">Try again</button>':'';
function chatHTML(scope,id){const k=chatKey(scope,id),C=CHATCFG[scope],M=[...chatMsgsFor(k),...(chatPend[k]||[]),...errPair(k)];
  return `<div class="wchat" data-chatk="${esc(k)}" data-scope="${scope}" data-cid="${esc(id||'')}">
   ${scope==='opp'?'':`<h4 style="margin:0 0 6px">${C.title}</h4>`}
   <div class="wc-msgs">${M.length?M.map(m=>`<div class="msg ${m.role==='user'?'me':''}">${m.role==='user'?esc(m.text):mdLite(askSplit(String(m.text).replace(/\n?PLAN_JSON:[\s\S]*$/,'').trim()).text||'✅ Got it.')}${m.role!=='user'&&m.by?`<div class="small muted" style="margin-top:4px">asked by ${esc(pname(m.by))}</div>`:''}</div>`).join(''):'<p class="small muted" style="margin:0 0 6px">'+esc(C.intro||'Ask anything specific. Warren reads your numbers'+(scope==='opp'?' and this idea':'')+', searches the web when he needs to, and keeps the conversation here.')+'</p>'}</div>${retryBtn(k)}
   ${M.length?'':`<div class="chips" style="margin:4px 0 6px">${C.chips().map(q=>`<button type="button" class="ghost small" data-chatq="${esc(q)}" style="min-height:30px">${esc(q)}</button>`).join('')}</div>`}
   <form class="row" data-chatform style="gap:6px;flex-wrap:nowrap"><input name="q" placeholder="${esc(C.ph())}" autocomplete="off" style="flex:1;min-width:0" ${sample?'':'disabled'}><button type="submit" class="pri" ${sample?'':'disabled'} style="flex:none">Ask</button></form>
   <div class="row" style="margin-top:4px;justify-content:space-between;gap:8px"><span class="small muted wusage">${esc(usageText())}</span>${chatMsgsFor(k).length?`<button type="button" class="ghost small" data-chatclear style="min-height:28px">Clear conversation</button>`:''}</div></div>`}
function renderChat(scope,id,host){if(host?.id==='askBody')return renderAsk();const el=host||$(scope==='tax'?'#taxChat':'#invChat');if(!el)return;const k=chatKey(scope,id),f=el.querySelector('input[name=q]'),val=f?.value||'',foc=document.activeElement===f;el.innerHTML=chatHTML(scope,id);
  const nf=el.querySelector('input[name=q]');if(nf){nf.value=val;if(foc)nf.focus()}const box=el.querySelector('.wc-msgs');if(box)box.scrollTop=box.scrollHeight}
function redrawChat(k){if(k.startsWith('esop-')&&typeof renderEsop==='function'&&$('#esopChatHost')){const f=document.activeElement?.closest?.('.wchat');renderEsop();if(f)$('#esopChatHost input[name=q]')?.focus();return}document.querySelectorAll(`.wchat[data-chatk="${CSS.escape(k)}"]`).forEach(w=>renderChat(w.dataset.scope,w.dataset.cid||null,w.parentElement))}
async function askChat(w,q){const scope=w.dataset.scope,id=w.dataset.cid||null,k=w.dataset.chatk,C=CHATCFG[scope];if(!sample||!q||chatPend[k])return;const inAsk=!!w.closest('#askBody');/* read before the redraw below replaces the box */
  const hist=chatMsgsFor(k).slice(-10);delete chatErr[k];chatPend[k]=[{role:'user',text:q},{role:'assistant',text:'Thinking…'}];redrawChat(k);
  const note=C.note?.();const sys=C.sys(id)+(inAsk?'\n\nEnd with one last line, exactly in this form: NEXT: first question | second question. These are two short follow-up questions (at most 8 words each) that they might want to ask you next, in their voice.':'')+(C.plain?'':KID_STYLE+' If they ask for more detail, give it (up to 400 words).')+'\n\nDATA, and any LATEST NOTE, come with their question.';/* the server allows far more room in the message than in the instructions */
  const info='DATA:\n'+JSON.stringify(C.data(id))+(note?.text?`\n\nLATEST NOTE they may be asking about ("${note.title||''}"):\n`+noTk(note.text).slice(0,3000):'');
  const msgs=[...hist.map(m=>({role:m.role,content:m.text})),{role:'user',content:info+'\n\nQUESTION: '+q}];
  try{const r=await sample(msgs,{cache:false,modelTier:'default',system:sys,web:true,maxSearches:3,maxTokens:1500,onText:({text})=>{chatPend[k][1].text=text||'Thinking…';document.querySelectorAll(`.wchat[data-chatk="${CSS.escape(k)}"] .wc-msgs .msg:last-child`).forEach(b=>b.innerHTML=mdLite(askSplit(text).text))}});
    const all=[...chatMsgsFor(k),{role:'user',text:q,by:who(),at:Date.now()},{role:'assistant',text:r.text||'',by:who(),at:Date.now()}].slice(-24);
    delete chatPend[k];if(S.canWrite){await write('chats/'+k,{msgs:all});}else{S.chats={...(S.chats||{}),[k]:{msgs:all}}}}
  catch(err){delete chatPend[k];chatErr[k]={q,text:warrenSays(err),retry:canRetry(err)}}
  redrawChat(k)}
document.addEventListener('submit',e=>{const f=e.target.closest('[data-chatform]');if(!f)return;e.preventDefault();const w=f.closest('.wchat'),i=f.querySelector('input[name=q]'),q=i.value.trim();if(!q)return;i.value='';askChat(w,q)});
document.addEventListener('click',async e=>{const rt=e.target.closest('[data-chatretry]');if(rt){const w=rt.closest('.wchat'),x=w&&chatErr[w.dataset.chatk];if(x)askChat(w,x.q);return}const c=e.target.closest('[data-chatq]');if(c){askChat(c.closest('.wchat'),c.dataset.chatq);return}
  const x=e.target.closest('[data-chatclear]');if(x){const w=x.closest('.wchat'),k=w.dataset.chatk;if(!confirm(SOLO()?'Clear this conversation?':'Clear this conversation for both of you?'))return;try{await db.doc('chats/'+k).delete()}catch(err){}if(S.chats)delete S.chats[k];delete chatErr[k];redrawChat(k);return}
  const a=e.target.closest('[data-askabout]');if(a){const host=$(a.dataset.askabout==='tax'?'#taxChat':'#invChat');const i=host?.querySelector('input[name=q]');if(i){host.scrollIntoView({behavior:'smooth',block:'center'});i.placeholder='Ask about this note…';setTimeout(()=>i.focus(),300)}}});

/* ---------- person switch for two-column sections on phones ---------- */
let PCOL=(()=>{try{return localStorage.getItem('omp-pcol')||''}catch(e){return ''}})();
const pcolNow=()=>{const n=PPL().map(p=>p.name);return n.includes(PCOL)?PCOL:pname(isPerson(S.me)?S.me:A1)};
function enhanceCols(){const cur=pcolNow();document.querySelectorAll('.dc-cols').forEach(c=>{const cols=[...c.children].filter(x=>x.classList.contains('dc-col'));if(cols.length<2)return;
  const names=cols.map(x=>(x.querySelector('h4')?.textContent||'').trim());let tabs=c.previousElementSibling;
  if(!tabs||!tabs.classList.contains('dc-tabs')){tabs=document.createElement('div');tabs.className='dc-tabs';tabs.setAttribute('role','tablist');c.before(tabs)}
  const extra=cols.map(x=>{const r=x.querySelector('.row:first-child>:not(h4)');return r?r.textContent.trim():''});
  const html=names.map((n,i)=>`<button type="button" role="tab" data-pcol="${esc(n)}" class="${n===cur?'on':''}" aria-selected="${n===cur}">${esc(n)}${extra[i]?` <span style="font-weight:500">· ${esc(extra[i])}</span>`:''}</button>`).join('');
  if(tabs.innerHTML!==html)tabs.innerHTML=html;cols.forEach((x,i)=>x.classList.toggle('on',names[i]===cur||(!names.includes(cur)&&i===0)))})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pcol]');if(!b)return;PCOL=b.dataset.pcol;try{localStorage.setItem('omp-pcol',PCOL)}catch(err){}enhanceCols()});
let enhT=0;new MutationObserver(()=>{clearTimeout(enhT);enhT=setTimeout(enhanceCols,30)}).observe(document.body,{childList:true,subtree:true});

/* ---------- hide amounts: every $ amount on screen shows as "$…" until turned off ----------
   Saved to the signed-in person's login (and this device, so nothing flashes on open). Warren and the maths still
   use the real numbers; only what's shown is hidden. Public prices (scorecards, opportunity costs) stay visible. */
let HIDE=(()=>{try{return localStorage.getItem('omp-hide')==='1'}catch(e){return false}})();
const MONEY_RE=/(?:US|CA|C)?\$\s?(?:\d[\d,]*(?:\.\d+)?|\.\d+)(?:\s?[kKmMbB](?![a-zA-Z]))?/g;
const maskMoney=t=>String(t??'').replace(MONEY_RE,()=>'$…');
const HIDE_ORIG=new WeakMap();
const hidePublic=el=>!!el?.closest?.('[data-public],script,style,textarea,#chkOut,#chkList,#oppBody,#chkSug');
function maskText(n){if(!/\$\s?\.?\d/.test(n.nodeValue)||hidePublic(n.parentElement))return;HIDE_ORIG.set(n,n.nodeValue);n.nodeValue=maskMoney(n.nodeValue)}
function maskTree(root){if(!HIDE||!root)return;if(root.nodeType===3){maskText(root);return}if(root.nodeType!==1&&root.nodeType!==9)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode()))maskText(n);markMoneyInputs(root.nodeType===9?document:root)}
const MONEY_LBL=/(\$|amount|balance|payment|take-home|after tax|income|bill|limit|target|saved|so far|current|salary|revenue|cost|premium|cover|contribut|paid|value|cash|price paid|book cost|owing|owe)/i,NOT_MONEY=/(rate|%|age\b|year|units|shares|hours|months|percent|split|ticker|date|day)/i;
/* number boxes: the browser only accepts whole steps counted from the starting value unless told otherwise,
   so a balance of 4759.32 would refuse 4760. Any amount is fine for money; whole-number boxes keep inputmode=numeric. */
document.addEventListener('focusin',e=>{const i=e.target;if(i?.tagName==='INPUT'&&i.type==='number'&&i.inputMode!=='numeric'&&i.step!=='any')i.step='any'},true);
function markMoneyInputs(root){(root.querySelectorAll?root:document).querySelectorAll('input[type=number],input[inputmode=decimal]').forEach(i=>{if(i.dataset.mchk)return;i.dataset.mchk='1';
  const lbl=(i.closest('label')?.childNodes[0]?.textContent||i.getAttribute('aria-label')||i.placeholder||i.name||i.id||'')+' '+(i.dataset.cb?'limit':'')+(i.closest('#fixedList,#planList,#catList,#incomeBox')?' amount':'');
  if(MONEY_LBL.test(lbl)&&!NOT_MONEY.test(lbl.replace(/\$/g,'')))i.classList.add('money')})}
new MutationObserver(ms=>{if(!HIDE)return;for(const m of ms){if(m.type==='characterData')maskText(m.target);else m.addedNodes.forEach(maskTree)}}).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
function applyHide(on,save=true){HIDE=!!on;document.body.classList.toggle('hidemoney',HIDE);const b=$('#hideBtn');if(b){b.setAttribute('aria-pressed',HIDE);b.setAttribute('aria-label',HIDE?'Show amounts':'Hide amounts');b.title=HIDE?'Show amounts':'Hide amounts'}
  try{localStorage.setItem('omp-hide',HIDE?'1':'0')}catch(e){}
  if(HIDE)maskTree(document.body);else{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode()))if(HIDE_ORIG.has(n)){if(n.nodeValue===maskMoney(HIDE_ORIG.get(n)))n.nodeValue=HIDE_ORIG.get(n);HIDE_ORIG.delete(n)}try{render()}catch(e){}}
  if(save&&S.uid&&S.members?.[S.uid]&&RAWDB){const me={...S.members[S.uid],hideAmounts:HIDE};S.members={...S.members,[S.uid]:me};RAWDB.doc('app/members').update({[S.uid]:me}).catch(()=>{})}}
if(HIDE)applyHide(true,false);
document.addEventListener('click',e=>{if(e.target.closest('#hideBtn')){applyHide(!HIDE);toast(HIDE?'Amounts hidden. Tap 👁 to show them.':'Amounts showing')}});
document.addEventListener('click',e=>{const t=e.target.closest('.tile');if(!t||e.target.closest('a,button,input,select'))return;const ks=[...t.querySelectorAll(':scope>.k:not(:first-child)')];if(ks.some(k=>k.scrollHeight>k.clientHeight+2)||t.classList.contains('xk'))t.classList.toggle('xk')});
/* a dropdown whose chosen text doesn't fit gets two columns, so nothing is cut off (phones already give every dropdown a full row) */
const fitCtx=document.createElement('canvas').getContext('2d');
function fitSelects(){if(innerWidth<=480)return;for(const sel of document.querySelectorAll('.view.on .form>label>select, dialog[open] .form>label>select')){const lab=sel.parentElement,o=sel.options[sel.selectedIndex];if(!o||!sel.offsetParent)continue;
  const cs=getComputedStyle(sel);fitCtx.font=`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;const need=fitCtx.measureText(o.text).width+parseFloat(cs.paddingLeft)+30,cols=getComputedStyle(lab.parentElement).gridTemplateColumns.split(' ').length;
  const w=lab.classList.contains('wide');if(!w&&need>sel.clientWidth+1&&cols>1)lab.classList.add('wide');else if(w&&need<(sel.clientWidth-8)/2)lab.classList.remove('wide')}}
{let ft=null;const go=()=>{clearTimeout(ft);ft=setTimeout(fitSelects,120)};new MutationObserver(go).observe(document.body,{childList:true,subtree:true});addEventListener('resize',go);document.addEventListener('change',e=>{if(e.target.tagName==='SELECT')go()})}
/* every Warren answer can be hidden (remembered on this device) or deleted */
const WFOLD=new Set((()=>{try{return JSON.parse(localStorage.getItem('omp-wfold')||'[]')}catch(e){return[]}})());
const wfoldSave=()=>{try{localStorage.setItem('omp-wfold',JSON.stringify([...WFOLD]))}catch(e){}};
function wbar(key,delAttr,extra=''){return `<div class="wbar">${extra}<button type="button" class="ghost small" data-wfold="${esc(key)}">${WFOLD.has(key)?'▼ Show':'▲ Hide'}</button>${delAttr?`<button type="button" class="ghost small delnote" ${delAttr}>🗑 Delete</button>`:''}</div>`}
function applyWFold(){document.querySelectorAll('[data-wkey]').forEach(el=>el.classList.toggle('folded',WFOLD.has(el.dataset.wkey)));document.querySelectorAll('[data-wfold]').forEach(b=>{const t=WFOLD.has(b.dataset.wfold)?'▼ Show':'▲ Hide';if(b.textContent!==t)b.textContent=t})}
const wShow=k=>{if(WFOLD.delete(k)){wfoldSave();applyWFold()}};
document.addEventListener('click',async e=>{
  const f=e.target.closest('[data-wfold]')||(e.target.closest('.ai.folded[data-wkey]')&&{dataset:{wfold:e.target.closest('.ai.folded[data-wkey]').dataset.wkey}});
  if(f){const k=f.dataset.wfold;if(WFOLD.has(k))WFOLD.delete(k);else WFOLD.add(k);wfoldSave();applyWFold();return}
  const cn=e.target.closest('[data-chknotedel]');if(cn&&CHK){const prev=CHK.warrenNote;delete CHK.warrenNote;drawCheck(CHK);saveCheck();offerUndo('Warren\'s note deleted',()=>{CHK.warrenNote=prev;drawCheck(CHK);saveCheck()});return}
  const nd=e.target.closest('[data-nwdel]');if(nd){const id=nd.dataset.nwdel,prev=newsWarren[id];delete newsWarren[id];renderNews();offerUndo('Explanation deleted',()=>{newsWarren[id]=prev;renderNews()});return}
  const od=e.target.closest('[data-omoredel]');if(od&&S.canWrite){const o=(S.opps||[]).find(x=>x.id===od.dataset.omoredel);if(!o)return;const prev={more:o.more,moreAt:o.moreAt||''};try{await write('opps/'+o.id,{more:null,moreAt:null},true);offerUndo('Deeper look deleted',()=>write('opps/'+o.id,prev,true))}catch(err){}return}
  const ic=e.target.closest('[data-insclear]');if(ic){renderInsurance();return}
  if(e.target.closest('[data-mainchatclear]')){if(!chatMsgs.length)return;const prev=chatMsgs;chatMsgs=[];drawChat();offerUndo('Chat cleared',()=>{chatMsgs=prev;drawChat()});return}
});
/* ---------- less scrolling: folds remembered on this device, "show all" lists, jump bar ---------- */
const SUBF=new Set((()=>{try{return JSON.parse(localStorage.getItem('omp-subf')||'[]')}catch(e){return[]}})());
const SHOWALL=new Set();
const subfold=(key,title,html,hint='')=>`<details class="subfold" data-sf="${esc(key)}" ${SUBF.has(key)?'open':''}><summary><span>${esc(title)}${hint?`<span class="sfh">${esc(hint)}</span>`:''}</span></summary>${html}</details>`;
document.addEventListener('toggle',e=>{const d=e.target;if(d?.dataset?.sf==null)return;const k=d.dataset.sf;if(d.open)SUBF.add(k);else SUBF.delete(k);try{localStorage.setItem('omp-subf',JSON.stringify([...SUBF]))}catch(err){}},true);
function applySubfolds(){document.querySelectorAll('details.subfold[data-sf]').forEach(d=>{const o=SUBF.has(d.dataset.sf);if(d.open!==o)d.open=o})}
const showAllBtn=(key,shown,total,what)=>total>shown||SHOWALL.has(key)?`<div class="showall"><button type="button" class="ghost small" data-showall="${esc(key)}">${SHOWALL.has(key)?'Show fewer':`Show all ${total} ${what}`}</button></div>`:'';
document.addEventListener('click',e=>{const b=e.target.closest('[data-showall]');if(!b)return;const k=b.dataset.showall;SHOWALL.has(k)?SHOWALL.delete(k):SHOWALL.add(k);if(k.startsWith('news-'))renderNews();else if(k==='checks')renderChecks();else render();if(!SHOWALL.has(k))b.isConnected||document.querySelector(`[data-showall="${k}"]`)?.scrollIntoView({block:'nearest'})});
function setHdrH(){const h=document.querySelector('header')?.getBoundingClientRect().height||64;document.documentElement.style.setProperty('--hdrH',Math.round(h)+'px')}
addEventListener('resize',()=>setHdrH());
function buildJump(){const v=document.querySelector('.view.on');if(!v)return;const nav=v.querySelector('.jumpbar');if(!nav)return;setHdrH();
  const T=[...v.querySelectorAll('[data-jump]')].filter(t=>t.classList.contains('vs-hid')||t.offsetParent!==null||t.getClientRects().length);
  const sig=T.map(t=>t.id).join('|');if(nav.dataset.sig===sig)return;nav.dataset.sig=sig;
  nav.innerHTML=T.map(t=>`<button type="button" data-jumpto="${esc(t.id)}">${esc(t.dataset.jump)}</button>`).join('')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-jumpto]');if(!b)return;const t=document.getElementById(b.dataset.jumpto);if(!t)return;const vst=t.closest('.vstack');if(vst&&!vst.classList.contains('vs-list')){vsGo(vst,t,'pick')}if(t.tagName==='DETAILS'&&!t.open){t.open=true;if(t.dataset.acck)openAcc.add(t.dataset.acck)}
  const nav=b.closest('.jumpbar'),off=(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdrH'))||64)+(nav?.offsetHeight||0)+8;
  requestAnimationFrame(()=>{const se=t.closest('.vstack:not(.vs-list)')||t;window.scrollTo({top:se.getBoundingClientRect().top+scrollY-off,behavior:'smooth'})});
  nav?.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))});
addEventListener('scroll',()=>{const nav=document.querySelector('.view.on .jumpbar');if(!nav||!nav.children.length)return;const off=(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdrH'))||64)+nav.offsetHeight+20;let cur=null;
  for(const b of nav.children){const t=document.getElementById(b.dataset.jumpto);if(t&&t.getBoundingClientRect().top<=off)cur=b}nav.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===cur))},{passive:true});
document.addEventListener('click',e=>{if(e.target.closest('#cFormBtn')){const f=$('#cForm'),open=f.hidden;f.hidden=!open;e.target.closest('#cFormBtn').textContent=open?'Cancel':'+ Log a contribution';if(open)$('#cDate')?.focus()}});
document.addEventListener('submit',e=>{if(e.target.id==='cForm')setTimeout(()=>{const f=$('#cForm');if(f){f.hidden=true;const b=$('#cFormBtn');if(b)b.textContent='+ Log a contribution'}},50)});

/* ---------- layered up/down stacks (Plan, Spending, Accounts, Invest, Taxes, Insurance, Documents) ---------- */
const VS=(()=>{try{return JSON.parse(localStorage.getItem('omp-vs')||'{}')}catch(e){return{}}})();
const VSLIST=new Set((()=>{try{return JSON.parse(localStorage.getItem('omp-vslist')||'[]')}catch(e){return[]}})());
const vsSave=()=>{try{localStorage.setItem('omp-vs',JSON.stringify(VS));localStorage.setItem('omp-vslist',JSON.stringify([...VSLIST]))}catch(e){}};
const vsKey=d=>d.id||d.dataset.acck||(d.querySelector(':scope>summary>span')?.textContent||'').trim();
const vsItems=st=>[...st.children].filter(d=>d.tagName==='DETAILS'&&(d.classList.contains('vs-hid')||getComputedStyle(d).display!=='none'));
function vsName(st){return (st.dataset.vs||'')+(CORP?'-'+CORP:'')}
function vsKV(t){t=(t||'').replace(/\s+/g,' ').trim();if(!t)return[];
  return t.split(' · ').slice(0,2).map(x=>{x=x.trim();let m=x.match(/^(\d+ of \d+)\s*(.*)$/);if(m)return[m[1],m[2]];
    m=x.match(/^((?:top:\s*)?[−\-+]?\$?[\d.,]+(?:\s?[%kKM])?(?:\/mo|\/yr| put in)?|\$…|•+)\s*(.*)$/);if(m)return[m[1],m[2]];
    m=x.match(/^(.*?)\b(20\d\d)\b(.*)$/);if(m)return[m[2],(m[1]+m[3]).trim()];
    m=x.match(/^(Step \d+(?: of \d+)?|Phase \d+ of \d+):?\s*(.*)$/);if(m)return[m[1],m[2]];
    return[x,'']})}
const VSCOL=[['debt payoff plans','#c2410c','#9a3412'],['debts','#b91c1c','#dc2626'],['retirement','#0f766e','#115e59'],['goals','#6d28d9','#7c3aed'],['checklist','#3f6212','#4d7c0f'],['roadmap','#1d4ed8','#2563eb'],['corporate roadmap','#1d4ed8','#2563eb'],['tax & rule changes','#854d0e','#a16207'],['business opportunities','#a21caf','#86198f'],['where spare money goes','#c2410c','#9a3412'],
 ['subscriptions','#6b21a8','#7e22ce'],['top merchants','#c2410c','#9a3412'],['transactions','#1d4ed8','#2563eb'],['your accounts','#1d4ed8','#2563eb'],['net worth over time','#047857','#065f46'],['corp equity over time','#047857','#065f46'],['cash buffer','#0f766e','#115e59'],['operating float','#0f766e','#115e59'],
 ['employee share plans','#3730a3','#4f46e5'],['holdings','#047857','#065f46'],['contributions log','#6b21a8','#7e22ce'],['where our money goes next','#c2410c','#9a3412'],['investor profile','#9d174d','#be185d'],['check an investment','#075985','#0369a1'],['ask warren about investing','#3f6212','#4d7c0f'],['top investors','#334155','#475569'],['what to review','#92400e','#b45309'],
 ['filing status','#334155','#475569'],['slips','#92400e','#b45309'],['how to get filed','#1d4ed8','#2563eb'],['tax documents','#334155','#475569'],['your coverage','#1d4ed8','#2563eb'],["what you'd need",'#be123c','#e11d48'],['strategies','#0f766e','#115e59'],['ask warren','#854d0e','#a16207'],
 ['how to export','#1d4ed8','#2563eb'],['documents checklist','#3f6212','#4d7c0f'],['your documents','#92400e','#b45309']];
const vsTitle=d=>{const sp=d.querySelector(':scope>summary>span');if(!sp)return'';const c=sp.cloneNode(true);c.querySelectorAll('.pill').forEach(x=>x.remove());return c.textContent.replace(/^[^A-Za-z]+/,'').replace(/\s+/g,' ').trim()};
function vsColor(d){const t=vsTitle(d).toLowerCase();const m=VSCOL.filter(([k])=>t.startsWith(k)).sort((a,b)=>b[0].length-a[0].length)[0];return m?[m[1],m[2]]:['#334155','#475569']}
function vsPreview(d){try{const t=vsTitle(d).toLowerCase(),R=(rows,h,tot)=>rows.length?`<span class="vs-pvh">${esc(h)}</span>`+rows.map(([n,v,p])=>`<span class="vs-pvr"><span>${esc(n)}</span><b>${esc(v)}</b></span>${p!=null?`<span class="vs-pvb"><i style="width:${Math.max(2,Math.min(100,p))}%"></i></span>`:''}`).join(''):'';
  if(t==='debts'){const D=(S.debts||[]).filter(x=>(+x.balance||0)>0).sort((a,b)=>b.balance-a.balance),tot=D.reduce((a,x)=>a+(+x.balance||0),0)||1;return R(D.slice(0,4).map(x=>[x.name+(x.owner&&x.owner!=='Shared'?` (${x.owner})`:''),$m(+x.balance),100*x.balance/tot]),'Biggest balances')}
  if(t==='goals'){return R(goalOrder().slice(0,4).map(g=>[goalTitle(g),`${$m(goalNow(g))} of ${$m(+g.target||0)}`,(+g.target?100*goalNow(g)/(+g.target):0)]),'Goals')}
  if(t==='checklist'){return R((S.tasks||[]).filter(x=>!x.done).slice(0,4).map(x=>[x.title,x.due||'','']).map(([a,b])=>[a,b]),'Next up')}
  if(t==='your accounts'){const A=(S.accounts||[]).slice().sort((a,b)=>(+b.balance||0)-(+a.balance||0)),tot=A.reduce((a,x)=>a+(+x.balance||0),0)||1;return R(A.slice(0,4).map(a=>[a.name,$m(+a.balance||0),100*(+a.balance||0)/tot]),'Balances')}
  if(t==='holdings'){const H=(S.holdings||[]).map(h=>[h,hVal(h)]).sort((a,b)=>b[1]-a[1]),tot=H.reduce((a,x)=>a+x[1],0)||1;return R(H.slice(0,4).map(([h,v])=>[(h.ticker||h.name||'').toUpperCase(),$m(v),100*v/tot]),'Biggest holdings')}
  if(t==='employee share plans'){return R((S.esop||[]).map(e=>{const v=(S.holdings||[]).filter(h=>String(h.id||'').startsWith('esop-'+e.id)).reduce((a,h)=>a+hVal(h),0);return [esopName(e)+(e.person?` (${pname(e.person)})`:''),v?$m(v):'not set up']}),'Plans')}
  if(t==='subscriptions'){const L=subscriptionList().filter(x=>!x.ended);return R(L.slice(0,4).map(x=>[x.name,$m(x.monthly)+'/mo']),'Most expensive')}
  }catch(e){}return''}
function vsLayout(st){
  if(!st.isConnected)return;const L=vsItems(st),name=vsName(st),list=VSLIST.has(name)||L.length<2;
  st.classList.toggle('vs-list',list&&L.length>=2);st.classList.toggle('vs-off',L.length<2);
  let ctl=st.nextElementSibling?.classList.contains('vs-ctl')?st.nextElementSibling:null;
  if(!ctl){ctl=document.createElement('div');ctl.className='vs-ctl';ctl.innerHTML=`<b class="vs-next"></b><div class="vs-dots" role="group" aria-label="Choose a card"></div><span class="vs-count" aria-live="polite"></span><button type="button" class="linkbtn vs-listbtn"></button>`;st.after(ctl)}
  ctl.hidden=L.length<2;
  [...st.children].forEach(d=>{if(d.tagName!=='DETAILS')return;d.classList.remove('vs-front','vs-edge','vs-near','vs-hid');d.style.removeProperty('--i');d.style.order='';d.style.removeProperty('background-image')});
  if(L.length<2)return;
  let fi=Math.max(0,L.findIndex(d=>vsKey(d)===VS[name]));
  const ord=L.slice(fi).concat(L.slice(0,fi));
  ord.forEach((d,i)=>{if(!d.dataset.vsc){const [c1,c2]=vsColor(d);d.dataset.vsc=1;d.style.setProperty('--c1',c1);d.style.setProperty('--c2',c2)}const cc=d.style.getPropertyValue('--c1'),c2c=d.style.getPropertyValue('--c2');
    if(!list&&(i===0||(i<=3&&!d.open)))d.style.setProperty('background-image',`linear-gradient(135deg,${cc},${c2c})`,'important');
    if(!list){if(i===0){d.classList.add('vs-front');d.style.order=100}else if(d.open){d.style.order=100+i}else if(i<=3){d.classList.add('vs-edge');if(i===1)d.classList.add('vs-near');d.style.setProperty('--i',i);d.style.order=100-i}else d.classList.add('vs-hid')}
    const sm=d.querySelector(':scope>summary');if(!sm)return;
    let n=sm.querySelector(':scope>.vs-n');if(!n){n=document.createElement('span');n.className='vs-n';sm.querySelector(':scope>span')?.after(n)}
    n.textContent=`${L.indexOf(d)+1} of ${L.length}`;
    let kv=sm.querySelector(':scope>.vs-kv');if(!kv){kv=document.createElement('span');kv.className='vs-kv';sm.appendChild(kv)}
    const src=sm.querySelector(':scope>.acc-s');let pairs;try{pairs=d.dataset.vskv?JSON.parse(d.dataset.vskv):null}catch(e){}if(!pairs||!pairs.length)pairs=vsKV(src?.textContent);
    const VSL={'Debts':['total owed','monthly payments'],'Your accounts':['','total in accounts'],'Cash buffer':['set aside for emergencies',''],'Operating float':['kept for running costs',''],'Employee share plans':['','worth now'],'Holdings':['','worth now'],'Subscriptions':['subscriptions','a month']}[vsTitle(d)];if(VSL)pairs=pairs.map(([v,l],i)=>[v,l||VSL[i]||'']);
    kv.innerHTML=pairs.map(([v,l])=>`<span><b class="${v.length>14?'vs-long':''}">${esc(v)}</b>${l?`<i>${esc(l)}</i>`:''}</span>`).join('');kv.classList.toggle('vs-one',pairs.length===1);
    let pv=sm.querySelector(':scope>.vs-pv');const pvh=(!list&&i===0&&innerWidth>=900)?vsPreview(d):'';if(pvh){if(!pv){pv=document.createElement('span');pv.className='vs-pv';sm.appendChild(pv)}pv.innerHTML=pvh}else if(pv)pv.remove();d.classList.toggle('vs-haspv',!!pvh);
    if(!sm.querySelector(':scope>.vs-go')){const g=document.createElement('span');g.className='vs-go';g.innerHTML='<span class="vs-openl">Open</span><span class="vs-back">Close</span>';sm.appendChild(g)}});
  st.querySelectorAll(':scope>details>.vs-foot').forEach(x=>{if(list||x.parentElement!==ord[0]||!ord[0].open)x.remove()});
  if(!list&&ord[0].open){let ft=ord[0].querySelector(':scope>.vs-foot');if(!ft){ft=document.createElement('div');ft.className='vs-foot';ord[0].append(ft)}const h=`<button type="button" data-vsstep="-1" aria-label="Back to ${esc(vsTitle(ord[ord.length-1]))}">‹ Back</button><span>${L.indexOf(ord[0])+1} of ${L.length}</span><button type="button" data-vsstep="1" aria-label="Next: ${esc(vsTitle(ord[1]))}"><i>${esc(vsTitle(ord[1]))}</i> ›</button>`;if(ft.innerHTML!==h)ft.innerHTML=h}
  const cur=list?null:ord[0];
  ctl.querySelector('.vs-next').textContent=list?'':ord[1]===L[0]?`Back to the first card: ${vsTitle(ord[1])}`:`Next: ${vsTitle(ord[1])}`;
  ctl.querySelector('.vs-dots').innerHTML=list?'':L.map((d,i)=>`<button type="button" data-vsto="${i}" style="--c:${vsColor(d)[1]}" aria-label="${esc(vsTitle(d))}" ${d===cur?'aria-current="true"':''}></button>`).join('');
  ctl.querySelector('.vs-count').textContent=list?`${L.length} sections`:'';
  ctl.querySelector('.vs-listbtn').textContent=list?'Show as stack':'Show as list';
  st.classList.toggle('vs-live',!list&&!cur?.open);
}
function vsAll(){document.querySelectorAll('.vstack').forEach(vsLayout)}
/* a card's face is built from its summary line: whenever a summary line changes (month picked, data saved…), rebuild that stack's faces */
{const due=new Set();let raf=0;new MutationObserver(ms=>{for(const m of ms){const a=(m.target.nodeType===3?m.target.parentElement:m.target)?.closest?.('.acc-s');const st=a?.closest('.vstack');if(st)due.add(st)}
  if(due.size&&!raf)raf=requestAnimationFrame(()=>{raf=0;const L=[...due];due.clear();L.forEach(st=>{try{vsLayout(st)}catch(e){}})})}).observe(document.body,{subtree:true,childList:true,characterData:true})}
matchMedia('(min-width:900px)').addEventListener?.('change',()=>vsAll());
function vsGo(st,target,how){const L=vsItems(st);if(L.length<2)return;const name=vsName(st);
  const curKey=VS[name]&&L.some(d=>vsKey(d)===VS[name])?VS[name]:vsKey(L[0]);let ci=L.findIndex(d=>vsKey(d)===curKey);
  let nd=typeof target==='number'?L[(ci+target+L.length)%L.length]:target;if(!nd)return;
  L.forEach(d=>{if(d!==nd&&d.open){d.open=false}});
  VS[name]=vsKey(nd);vsSave();vsLayout(st);
  nd.classList.remove('vs-picked','vs-rise');void nd.offsetWidth;nd.classList.add(how==='pick'?'vs-picked':'vs-rise');
  if(how!=='pick')setTimeout(()=>nd.classList.remove('vs-rise'),400)}
addEventListener('click',e=>{const sm=e.target.closest?.('.vstack:not(.vs-list):not(.vs-off)>details>summary');if(!sm)return;const d=sm.parentElement,st=d.parentElement;
  if(st._dragged){e.preventDefault();e.stopPropagation();st._dragged=false;return}
  if(!d.classList.contains('vs-front')&&!d.open){e.preventDefault();e.stopPropagation();vsGo(st,d,'pick')}},true);
document.addEventListener('click',e=>{const c=e.target.closest('.vs-ctl');if(!c)return;const st=c.previousElementSibling;if(!st?.classList.contains('vstack'))return;
  const dot=e.target.closest('[data-vsto]');if(dot){vsGo(st,vsItems(st)[+dot.dataset.vsto],'pick');return}
  else if(e.target.closest('.vs-listbtn')){const n=vsName(st);VSLIST.has(n)?VSLIST.delete(n):VSLIST.add(n);vsSave();vsLayout(st)}});
document.addEventListener('toggle',e=>{const st=e.target?.parentElement;if(st?.classList?.contains('vstack'))vsLayout(st)},true);
document.addEventListener('keydown',e=>{const st=e.target.closest?.('.vstack.vs-live');if(!st||e.target.closest('input,select,textarea')||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowRight'){vsGo(st,1);e.preventDefault()}else if(e.key==='ArrowLeft'){vsGo(st,-1);e.preventDefault()}});
/* left = next card, right = the card before. Up and down belong to the page. An open card can be swiped too (touch only, and never
   from a slider, a form field or something that itself scrolls sideways), and the next card then opens in its place. */
const vsSide=(el,top)=>{for(;el&&el!==top;el=el.parentElement){if(el.scrollWidth>el.clientWidth+4&&/auto|scroll/.test(getComputedStyle(el).overflowX))return true}return false};
function vsTurn(st,step){const open=!!st.querySelector(':scope>.vs-front[open]');vsGo(st,step);if(!open)return;const n=st.querySelector(':scope>.vs-front');if(n){n.open=true;vsLayout(st);const h=$('header.top'),y=n.getBoundingClientRect().top,top=(h&&getComputedStyle(h).position==='sticky'?h.offsetHeight:0)+8;if(y<top||y>innerHeight*.6)scrollBy({top:y-top,behavior:'instant'});n.querySelector(':scope>summary')?.focus({preventScroll:true})}}
(()=>{let g=null;const drop=()=>{if(g?.f){g.f.classList.remove('vs-drag');g.f.style.transform=''}g=null};
  document.addEventListener('pointerdown',e=>{g=null;const st=e.target.closest?.('.vstack:not(.vs-list):not(.vs-off)');if(!st||e.button>0||e.isPrimary===false||e.target.closest('input,select,textarea,[contenteditable]'))return;const f=st.querySelector(':scope>.vs-front');if(!f)return;
    if(f.open){if(e.pointerType==='mouse'||!f.contains(e.target)||e.target.closest('.vstack')!==st||vsSide(e.target,f))return}else if(e.target.closest('button,a,label'))return;
    g={st,y:e.clientY,x:e.clientX,id:e.pointerId,on:false,open:f.open,f}});
  document.addEventListener('pointermove',e=>{if(!g||e.pointerId!==g.id)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;
    if(!g.on&&Math.max(Math.abs(dx),Math.abs(dy))>10){if(Math.abs(dx)<=Math.abs(dy)*1.2){const st=g.st;g=null;/* a mouse dragged up or down is not a tap either */st._dragged=true;const off=()=>{removeEventListener('pointerup',off);removeEventListener('pointercancel',off);setTimeout(()=>st._dragged=false,60)};addEventListener('pointerup',off);addEventListener('pointercancel',off);return}g.on=true;g.f.classList.add('vs-drag')}
    if(g.on&&!matchMedia('(prefers-reduced-motion:reduce)').matches)g.f.style.transform=`translateX(${Math.max(-36,Math.min(36,dx*.4))}px)`});
  document.addEventListener('pointerup',e=>{if(!g||e.pointerId!==g.id)return;const dx=e.clientX-g.x,{st,on,open}=g;drop();if(!on)return;st._dragged=true;setTimeout(()=>st._dragged=false,60);if(Math.abs(dx)>(open?70:45))vsTurn(st,dx<0?1:-1)});
  document.addEventListener('pointercancel',drop);
  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-vsstep]');if(b){const st=b.closest('.vstack');if(st)vsTurn(st,+b.dataset.vsstep)}});
})();
/* ---------- tax & rule changes ----------
   Every tax rate and limit the app uses lives here, by year. A change found by the weekly check (supabase/functions/rules)
   shows up as a proposal; nothing changes the math until someone in the household taps Apply. Applied values are saved in "app/rules"
   by year, so a 2027 value starts being used on Jan 1, 2027. */
const CRA='https://www.canada.ca/en/revenue-agency/services/tax/';
const TAXRULES={
 'tax.fed':{help:"The federal tax rate on each slice of income. You only pay a higher rate on the part of your income above each line, not on all of it.",label:'Federal tax brackets',area:'Income tax',who:PK(),fmt:'brackets',src:CRA+'individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html',v:{2026:[[58523,.14],[117045,.205],[181440,.26],[258482,.29],[null,.33]]}},
 'tax.fedBPA':{help:"Income up to this amount has no federal tax. Everyone gets it.",label:'Federal basic personal amount',area:'Income tax',who:PK(),fmt:'money',src:CRA+'individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html',v:{2026:16452}},
 'tax.on':{help:"Ontario's tax rate on each slice of income, on top of federal tax. Again, a higher rate only applies to the part above each line.",label:'Ontario tax brackets',area:'Income tax',who:PK(),fmt:'brackets',src:'https://www.ontario.ca/page/personal-income-tax',v:{2026:[[53891,.0505],[107785,.0915],[150000,.1116],[220000,.1216],[null,.1316]]}},
 'tax.onBPA':{help:"Income up to this amount has no Ontario tax.",label:'Ontario basic personal amount',area:'Income tax',who:PK(),fmt:'money',src:'https://www.ontario.ca/page/personal-income-tax',v:{2026:12989}},
 'tax.oasThr':{help:"In retirement, if your income is above this, part of your Old Age Security is paid back: 15 cents for every dollar above it.",label:'OAS clawback starts at',area:'Retirement',who:PK(),fmt:'money',src:'https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/recovery-tax.html',v:{2026:95323}},
 'cpp.ympe':{help:"You pay CPP on your pay up to this amount (after the first $3,500). Pay above it has no regular CPP.",label:'CPP max pensionable earnings',area:'CPP & EI',who:['people','corp'],fmt:'money',src:CRA+'registered-plans-administrators/pspa/mp-rrsp-dpsp-tfsa-limits-ympe.html',v:{2026:74600}},
 'cpp.yampe':{help:"A second, smaller CPP contribution (CPP2) applies to pay between the first limit and this one. It adds to your CPP pension later.",label:'CPP2 upper earnings limit',area:'CPP & EI',who:['people','corp'],fmt:'money',src:CRA+'registered-plans-administrators/pspa/mp-rrsp-dpsp-tfsa-limits-ympe.html',v:{2026:85000}},
 'cpp.rate':{help:"The share of your pay that goes to CPP. Your employer pays the same again; if your corporation pays you a salary, it pays both halves.",label:'CPP contribution rate (each of employee and employer)',area:'CPP & EI',who:['people','corp'],fmt:'pct',src:CRA+'businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html',v:{2026:.0595}},
 'cpp2.rate':{help:"The CPP2 rate on pay between the two CPP limits. Employer pays the same again.",label:'CPP2 contribution rate',area:'CPP & EI',who:['people','corp'],fmt:'pct',src:CRA+'businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html',v:{2026:.04}},
 'ei.mie':{help:"You pay Employment Insurance on your pay up to this amount.",label:'EI max insurable earnings',area:'CPP & EI',who:PK(),fmt:'money',src:'https://www.canada.ca/en/employment-social-development/programs/ei/ei-list/ei-employers/premium-reduction-program/2026-maximum-insurable-earnings.html',v:{2026:68900}},
 'ei.rate':{help:"The share of your pay taken for Employment Insurance, which pays you if you lose your job or take parental leave.",label:'EI premium rate (employee)',area:'CPP & EI',who:PK(),fmt:'pct',src:'https://www.canada.ca/en/employment-social-development/news/2025/09/canada-employment-insurance-commission-sets-the-2026-employment-insurance-premium-rate.html',v:{2026:.0163}},
 'tfsa.limit':{help:"New TFSA room each of you gets every January. Unused room carries forward forever, and withdrawals come back as room the next year.",label:'TFSA yearly limit (each)',area:'Savings accounts',who:PK(),fmt:'money',src:CRA+'registered-plans-administrators/pspa/mp-rrsp-dpsp-tfsa-limits-ympe.html',v:{2026:7000}},
 'rrsp.limit':{help:"The most RRSP room anyone can get in a year. Your own room is 18% of last year's earned income, up to this.",label:'RRSP dollar limit',area:'Savings accounts',who:PK(),fmt:'money',src:CRA+'registered-plans-administrators/pspa/mp-rrsp-dpsp-tfsa-limits-ympe.html',v:{2026:33810}},
 'rrsp.pct':{help:"Your new RRSP room each year is this share of last year's earned income (salary, not dividends), up to the dollar limit.",label:'RRSP room (% of last year\'s earned income)',area:'Savings accounts',who:PK(),fmt:'pct',src:CRA+'individuals/topics/rrsps-related-plans/contributing-a-rrsp-prpp/contributions-affect-your-rrsp-prpp-deduction-limit.html',v:{2026:.18}},
 'fhsa.annual':{help:"How much each of you can put into an FHSA a year for a first home. It's deductible like an RRSP and tax-free when used for the home.",label:'FHSA yearly limit (each)',area:'Savings accounts',who:PK(),fmt:'money',src:CRA+'individuals/topics/first-home-savings-account.html',v:{2026:8000}},
 'fhsa.life':{help:"The most each of you can ever put into an FHSA.",label:'FHSA lifetime limit (each)',area:'Savings accounts',who:PK(),fmt:'money',src:CRA+'individuals/topics/first-home-savings-account.html',v:{2026:40000}},
 'corp.sbr':{help:"The corporation's tax rate on its first $500,000 of business profit a year (federal + Ontario). Much lower than personal rates, so profit left in the company grows faster.",label:'Small business corporate tax rate (federal + Ontario)',area:'Corporation',who:['corp'],fmt:'pct',src:'https://www.ontario.ca/document/corporations-tax/corporate-income-tax',v:{2026:.117,2027:.112}} /* Ontario's part fell from 3.2% to 2.2% on July 1, 2026, prorated by days: a calendar 2026 year blends to about 11.7% */,
 'corp.gen':{help:"The corporation's tax rate on business profit above the small business limit.",label:'General corporate tax rate (federal + Ontario)',area:'Corporation',who:['corp'],fmt:'pct',src:CRA+'businesses/topics/corporations/corporation-tax-rates.html',v:{2026:.265}},
 'corp.sbdLimit':{help:"Profit up to this amount each year gets the low small business rate. Above it, the higher general rate applies.",label:'Small business limit',area:'Corporation',who:['corp'],fmt:'money',src:CRA+'businesses/topics/corporations/corporation-tax-rates.html',v:{2026:500000}},
 'corp.passiveThr':{help:"If the corporation earns more than this from investments in a year, its small business limit shrinks by $5 for every $1 above, so more profit pays the higher rate.",label:'Passive income threshold',area:'Corporation',who:['corp'],fmt:'money',src:CRA+'businesses/topics/corporations/corporation-tax-rates.html',v:{2026:50000}},
 'corp.aii':{help:"Tax the corporation pays on investment income (interest, rent, most capital gains) in Ontario. About 30.67 points of it come back when the corporation pays you taxable dividends.",label:'Corporate tax on investment income (federal + Ontario)',area:'Corporation',who:['corp'],fmt:'pct',src:'https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/corporations/corporation-tax-rates.html',v:{2026:.5017}},
 'corp.grossUp':{help:"When the corporation pays you a dividend, your tax return first adds this % on top (the gross-up), then takes off the dividend tax credits below.",label:'Non-eligible dividend gross-up',area:'Corporation',who:['corp'],fmt:'pct',src:CRA+'individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-40425-federal-dividend-tax-credit.html',v:{2026:.15}},
 'corp.fedDTC':{help:"A federal credit that lowers your personal tax on dividends from the corporation, because the company already paid tax on that profit.",label:'Federal dividend tax credit (non-eligible)',area:'Corporation',who:['corp'],fmt:'pct',src:CRA+'individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-40425-federal-dividend-tax-credit.html',v:{2026:.090301}},
 'corp.onDTC':{help:"Ontario's credit on those dividends. It drops in 2027, so dividends cost a bit more personal tax from then.",label:'Ontario dividend tax credit (non-eligible)',area:'Corporation',who:['corp'],fmt:'pct',src:'https://budget.ontario.ca/2026/annex.html',v:{2026:.029863,2027:.019863}},
};
S.ruleApplied=S.ruleApplied||{};S.rulechg=S.rulechg||[];
let RULEOVR=null,RULEVER=0;
const ruleInf=v=>Array.isArray(v)?v.map(([h,r])=>[h==null?Infinity:+h,+r]):v;
/* the value of a rule in a year: the latest value whose year is on or before it (applied changes win over the built-in ones) */
function ruleHist(k,skip){const R=TAXRULES[k];if(!R)return {};const h={...R.v};for(const[y,a]of Object.entries(S.ruleApplied?.[k]||{}))if(a&&a.value!=null&&!(skip&&a.chg===skip))h[y]=a.value;return h}
function rv(k,y,skip){if(RULEOVR&&k in RULEOVR)return ruleInf(RULEOVR[k]);const h=ruleHist(k,skip),ys=Object.keys(h).map(Number).sort((a,b)=>a-b);if(!ys.length)return undefined;
  const yr=+y||new Date().getFullYear();let pick=ys[0];for(const x of ys)if(x<=yr)pick=x;return ruleInf(h[pick])}
let TAXC=null;
function TAXT(){const yr=new Date().getFullYear();if(TAXC&&TAXC.v===RULEVER&&TAXC.y===yr&&!RULEOVR)return TAXC.T;
  const T={...TAX26,fed:rv('tax.fed'),fedBPA:rv('tax.fedBPA'),on:rv('tax.on'),onBPA:rv('tax.onBPA'),oasThr:rv('tax.oasThr')};if(!RULEOVR)TAXC={v:RULEVER,y:yr,T};return T}
function withRules(ovr,fn){const prev=RULEOVR;RULEOVR={...(prev||{}),...ovr};try{return fn()}finally{RULEOVR=prev}}
/* yearly income tax + CPP + EI for an employee */
function payDeductions(G,age=36){if(G<=0)return 0;const ym=rv('cpp.ympe'),ya=rv('cpp.yampe'),
  cpp=Math.max(0,Math.min(G,ym)-3500)*rv('cpp.rate')+Math.max(0,Math.min(G,ya)-ym)*rv('cpp2.rate'),ei=Math.min(G,rv('ei.mie'))*rv('ei.rate');return personTax(G,age,0,0,G).tax+cpp+ei}
/* gross pay: the latest T4 box 14, otherwise worked back from take-home pay */
function grossFor(w){const t4=(S.slips||[]).filter(s=>s.person===w&&/^T4$/i.test(s.type||'')&&+(s.boxes||{})['14']>0);
  if(t4.length){const y=Math.max(...t4.map(s=>+s.year||0));return {g:t4.filter(s=>(+s.year||0)===y).reduce((a,s)=>a+(+s.boxes['14']||0),0),src:'T4 '+y}}
  const net=(+(S.settings?.income||{})[w]||0)*12;if(!net)return {g:0,src:''};let lo=net,hi=net*2.5;for(let i=0;i<40;i++){const m=(lo+hi)/2;if(m-payDeductions(m)<net)lo=m;else hi=m}return {g:Math.round(lo),src:'take-home pay'}}
const ownerOfProfile=p=>CORPIDS().includes(p)?profMeta(p).owner:null;
function ruleAffectsMe(c){const me=S.me;if(!me)return true;const a=c.affects||[];return !a.length||a.includes('household')||a.includes(me)||a.some(x=>ownerOfProfile(x)===me)}
const fmtRule=(v,f)=>{v=ruleInf(v);if(v==null)return '—';if(f==='pct')return (+v*100).toFixed(+v*100%1?2:0).replace(/\.?0+$/,'')+'%';if(f==='money')return $m(+v);
  if(f==='brackets')return v.map(([h,r])=>`${(r*100).toFixed(2).replace(/\.?0+$/,'')}%${h===Infinity?' above':' to '+$m(h)}`).join(' · ');return String(v)};
const ruleYear=c=>+(String(c.effective||'').slice(0,4))||new Date().getFullYear()+1;
const ruleSets=c=>(Array.isArray(c.sets)&&c.sets.length?c.sets:c.key?[{key:c.key,to:c.to}]:[]).filter(x=>TAXRULES[x.key]&&x.to!=null);
/* what this change does to us, worked out with the app's own math: old rules vs new rules for the year it starts */
function ruleImpact(c){const y=ruleYear(c),sets=ruleSets(c);if(!sets.length)return null;const ovr={};for(const x of sets)ovr[x.key]=x.to;
  const keys=sets.map(x=>x.key),old={};for(const k of keys)old[k]=rv(k,y,c.id); /* the rules without this change, even after it is applied */
  const run=(o,fn)=>withRules(o,fn),out={},mo=v=>`${$m(Math.abs(v))}/yr (about ${$m(Math.abs(v)/12)}/mo)`;
  const pay=keys.some(k=>/^(tax\.|cpp|ei\.)/.test(k)),ppl=PK().filter(w=>(c.affects||[]).some(a=>a===w||a==='household')||!(c.affects||[]).length||keys.some(k=>TAXRULES[k].who.includes(w)));
  if(pay&&!CORP)for(const w of ppl){const {g,src}=grossFor(w);if(!g){out[w]=`Add ${pname(w)}'s take-home pay or a T4 to see the effect.`;continue}
    const d=run(old,()=>payDeductions(g))-run(ovr,()=>payDeductions(g));out[w]=Math.abs(d)<1?`No change to ${pname(w)}'s take-home pay.`:`${pname(w)}'s take-home pay ${d>0?'goes up':'goes down'} ${mo(d)}, based on ${$m(g)} gross (${src}).`}
  for(const k of keys){const a=+old[k],b=+ovr[k],diff=b-a;
    if(k==='tfsa.limit')for(const w of PK())out[w]=(out[w]?out[w]+' ':'')+`TFSA room in ${y}: ${$m(b)} (${diff>=0?'+':'−'}${$m(Math.abs(diff))} vs ${$m(a)}).`;
    if(k==='fhsa.annual'||k==='fhsa.life')for(const w of PK())out[w]=(out[w]?out[w]+' ':'')+`${TAXRULES[k].label}: ${$m(b)} (was ${$m(a)}).`;
    if(k==='rrsp.limit'&&!CORP)for(const w of PK()){const {g}=grossFor(w),room=g*rv('rrsp.pct',y);out[w]=(out[w]?out[w]+' ':'')+(g&&room<Math.min(a,b)?`RRSP: no effect, ${pname(w)}'s new room is about ${$m(room)} (18% of income), under the limit.`:g?`RRSP room in ${y} can go up to ${$m(Math.min(room,b))} (was capped at ${$m(Math.min(room,a))}).`:`RRSP limit becomes ${$m(b)}.`)}}
  if(CORP&&keys.some(k=>/^corp\.|^cpp|^tax\./.test(k))){const b=budgetNums(),profit=Math.max(0,(b.income-b.fixed)*12),own=ownerOfProfile(PROFILE),other=grossFor(own).g;
    if(!profit)out[PROFILE]='Log revenue and costs to see the effect on the corporation.';
    else{const take=Math.min(profit,60000),calc=()=>{const r=salaryVsDividend(take,other),ct=Math.min(profit,rv('corp.sbdLimit'))*rv('corp.sbr')+Math.max(0,profit-rv('corp.sbdLimit'))*rv('corp.gen');return {ct,div:r.div.net,sal:r.sal.net}},A=run(old,calc),B=run(ovr,calc),dct=A.ct-B.ct,dd=B.div-A.div,ds=B.sal-A.sal;
      out[PROFILE]=[Math.abs(dct)>=1?`Corporate tax on about ${$m(profit)} profit: ${dct>0?'down':'up'} ${$m(Math.abs(dct))}/yr.`:'',Math.abs(dd)>=1?`Taking ${$m(take)} out as dividends: ${dd>0?'you keep':'you lose'} ${$m(Math.abs(dd))} ${dd>0?'more':''}/yr.`:'',Math.abs(ds)>=1?`As salary instead: ${ds>0?'+':'−'}${$m(Math.abs(ds))}/yr.`:''].filter(Boolean).join(' ')||'No change to the corporation\'s numbers.'}}
  return out}
async function applyRuleChange(c){if(!RAWDB||!S.canWrite)return;const y=ruleYear(c),sets=ruleSets(c),me=who();
  try{if(sets.length){const cur=(await RAWDB.doc('app/rules').get()).data()?.applied||{},next={...cur};
      for(const x of sets){next[x.key]={...(next[x.key]||{}),[y]:{value:x.to,by:me,at:Date.now(),chg:c.id,src:c.src||''}}}
      await RAWDB.doc('app/rules').set({applied:next})}
    await RAWDB.doc('rulechg/'+c.id).update({state:sets.length?'applied':'noted',decidedBy:me,decidedAt:Date.now()});
    if(sets.length)notify(`Rule change applied: ${c.title}`,`From ${c.effective||y} the app uses the new ${sets.length>1?'values':'value'}.`,sets.map(x=>({label:TAXRULES[x.key].label,from:fmtRule(rv(x.key,y),TAXRULES[x.key].fmt),to:fmtRule(x.to,TAXRULES[x.key].fmt),fmt:'text'})),'plan');
    logEntry(`${sets.length?'applied':'noted'} rule change: ${c.title}`).catch(()=>{});toast(sets.length?`Applied. Your numbers use it from ${c.effective||y}.`:'Noted')}catch(e){toast('Could not save. Try again')}}
async function dismissRuleChange(c){try{await RAWDB.doc('rulechg/'+c.id).update({state:'dismissed',decidedBy:who(),decidedAt:Date.now()});toast('Dismissed')}catch(e){toast('Could not save')}}
const ruleUnseen=()=>S.rulechg.filter(c=>c.state==='new'&&ruleAffectsMe(c)&&!(c.seenBy||{})[who()]);
const RULE_ST={proposed:['Proposed','p-y','Announced, not law yet. The app keeps watching and asks again when it passes.'],passed:['Passed','p-v','Now law. Apply it so your numbers use it from the start date.'],'in effect':['In effect','p-g','Already in force.']};
function ruleCardHTML(c,full){const st=RULE_ST[c.status]||RULE_ST.passed,sets=ruleSets(c),y=ruleYear(c),imp=ruleImpact(c)||{},mine=Object.entries({...(c.impact||{}),...imp}).filter(([k])=>k===S.me||ownerOfProfile(k)===S.me||(k===PROFILE&&CORP)||!S.me);
  const done=c.state!=='new';return `<div class="note rulechg ${done?'':'unread'}" style="--k:#8b5cf6" data-rcid="${esc(c.id)}">
   <div class="drow-h"><div><b>${esc(c.title||'Rule change')}</b> <span class="pill ${st[1]}">${st[0]}</span>${done?` <span class="pill">${c.state==='applied'?'Applied':c.state==='noted'?'Noted':'Dismissed'}${c.decidedBy?' by '+esc(c.decidedBy):''}</span>`:''}
   <div class="small muted">${esc(c.area||'')}${c.effective?' · starts '+esc(c.effective):''}</div></div></div>
   ${c.summary?`<p class="small" style="margin:6px 0">${esc(c.summary)}</p>`:''}
   ${sets.length?`<div class="scroll"><table class="chg"><thead><tr><th>Rule</th><th class="n">Now</th><th class="n">New (${y})</th></tr></thead><tbody>${sets.map(x=>`<tr><td>${esc(TAXRULES[x.key].label)}</td><td class="n muted" data-public>${esc(fmtRule(rv(x.key,y,c.id),TAXRULES[x.key].fmt))}</td><td class="n" data-public><b>${esc(fmtRule(x.to,TAXRULES[x.key].fmt))}</b></td></tr>`).join('')}</tbody></table></div>`:''}
   ${mine.length?`<div class="small" style="margin:6px 0"><b>How it affects you:</b>${mine.map(([k,t])=>`<div>• ${esc(t)}${imp[k]?'':' <span class="muted">(Warren\'s read)</span>'}</div>`).join('')}</div>`:''}
   <div class="small muted">${c.src?`Source: <a href="${esc(c.src)}" target="_blank" rel="noopener">${esc(c.srcName||new URL(c.src).hostname)}</a>`:''}</div>
   ${!done&&full&&S.canWrite?`<div class="chips" style="margin-top:8px">${c.status==='proposed'?'':`<button type="button" class="go" data-rapply="${esc(c.id)}">${sets.length?'Apply':'Got it'}</button>`}<button type="button" class="ghost" data-rdismiss="${esc(c.id)}">Dismiss</button></div><p class="small muted" style="margin:4px 0 0">${esc(st[2])}</p>`:''}</div>`}
const RULES_START='2027-01-01';
/* household sees personal rules; a corporation sees its own rules plus what decides how much you keep when it pays you */
function ruleGroups(){const by=a=>Object.keys(TAXRULES).filter(k=>TAXRULES[k].area===a);
  return CORP?[['Corporation',by('Corporation').filter(k=>!/grossUp|DTC/.test(k))],['Paying yourself',['corp.grossUp','corp.fedDTC','corp.onDTC','cpp.ympe','cpp.yampe','cpp.rate','cpp2.rate','tax.fed','tax.fedBPA','tax.on','tax.onBPA'],'what you keep from a dividend or salary']]
    :[['Income tax',by('Income tax')],['CPP & EI',by('CPP & EI')],['Savings accounts',by('Savings accounts')],['Retirement',by('Retirement')]]}
function renderRules(){const box=$('#rulesBody');if(!box)return;const L=S.rulechg.filter(ruleAffectsMe).sort((a,b)=>(a.state==='new'?0:1)-(b.state==='new'?0:1)||(b.foundAt||0)-(a.foundAt||0)),open=L.filter(c=>c.state==='new'),past=L.filter(c=>c.state!=='new').slice(0,15);
  const set=(id,t)=>{const e=document.getElementById(id);if(e)e.textContent=t};set('sumRules',open.length?open.length+' to review':todayStr()<RULES_START?'checks start Jan 1, 2027':'up to date');
  const areas=[...new Set(Object.values(TAXRULES).map(r=>r.area))],y=new Date().getFullYear();
  box.innerHTML=`<p class="small muted" style="margin:0 0 8px">Every week the app checks official sources (CRA, Finance Canada, Ontario, EI, OSFI) for changes to taxes, savings limits, CPP/EI, corporation rules, home-buying and benefits. Changes wait for one of you to tap <b>Apply</b>. You get an instant email when a change starts within 30 days, plus a Monday summary, only for changes that affect you.</p>
   ${open.length?open.map(c=>ruleCardHTML(c,true)).join(''):`<p class="small">${todayStr()<RULES_START?'The first check runs on <b>January 1, 2027</b>.':'No rule changes waiting.'}</p>`}
   <details class="acc" data-acck="rulesnow" ${openAcc.has('rulesnow')?'open':''} style="margin-top:8px"><summary style="font:700 var(--fb,15px) Inter,system-ui,sans-serif">Rules the app uses in ${y}</summary>
   ${ruleGroups().map(([a,keys,note])=>`<div class="small" style="margin:10px 0 2px"><b>${esc(a)}</b>${note?` <span class="muted">· ${esc(note)}</span>`:''}</div><div class="scroll"><table class="chg rulestbl"><tbody>${keys.map(k=>[k,TAXRULES[k]]).map(([k,r])=>{const ap=Object.entries(S.ruleApplied?.[k]||{}).filter(([yy])=>+yy<=y).sort((p,q)=>q[0]-p[0])[0];const nm=`<a href="${esc(r.src)}" target="_blank" rel="noopener">${esc(r.label)}</a><button type="button" class="ib" data-info="rule-${esc(k)}" aria-label="What does this mean?" aria-expanded="false">i</button>${ap?` <span class="muted">(updated by ${esc(pname(ap[1].by))})</span>`:''}<div class="ihelp" data-ihelp="rule-${esc(k)}" hidden>${esc(r.help||'')}</div>`;return r.fmt==='brackets'?`<tr><td colspan="2">${nm}<div class="small muted" data-public style="margin-top:3px;line-height:1.5">${rv(k).map(([h,rt])=>esc(`${(rt*100).toFixed(2).replace(/\.?0+$/,'')}% ${h===Infinity?'above that':'up to '+$m(h)}`)).join('<br>')}</div></td></tr>`:`<tr><td>${nm}</td><td class="n" data-public>${esc(fmtRule(rv(k),r.fmt))}</td></tr>`}).join('')}</tbody></table></div>`).join('')}</details>
   ${past.length?`<details class="acc" data-acck="rulespast" ${openAcc.has('rulespast')?'open':''} style="margin-top:8px"><summary style="font:700 var(--fb,15px) Inter,system-ui,sans-serif">Past changes <span class="small muted">${past.length}</span></summary>${past.map(c=>ruleCardHTML(c,false)).join('')}</details>`:''}
   <div class="row" style="margin-top:8px"><button type="button" class="ghost" id="rulesCheck" ${todayStr()<RULES_START||!S.canWrite?'disabled':''}>Check now</button><span class="small muted" id="rulesMsg">${S.ruleWatch?.lastRun?'Last checked '+new Date(S.ruleWatch.lastRun).toLocaleDateString('en-CA',{month:'short',day:'numeric'}):''}</span></div>`;
  saveRuleImpacts(open)}
/* keep the app-calculated effect on each open change, so the emails can use the same numbers */
async function saveRuleImpacts(list){if(!RAWDB||!S.canWrite)return;for(const c of list){const imp=ruleImpact(c);if(!imp)continue;const keyed=CORP?{[PROFILE]:imp[PROFILE]}:Object.fromEntries(PK().map(k=>[k,imp[k]]));
  const next={...(c.appImpact||{})};let ch=false;for(const[k,v]of Object.entries(keyed))if(v&&next[k]!==v){next[k]=v;ch=true}if(ch)try{await RAWDB.doc('rulechg/'+c.id).update({appImpact:next})}catch(e){}}}
/* what the weekly check compares against: the rules in use now, and who is who */
let ruleBaseSent='';
function sendRuleBase(){if(!RAWDB||!S.canWrite||!S.loaded)return;const y=new Date().getFullYear(),rules={};for(const[k,r]of Object.entries(TAXRULES))rules[k]={label:r.label,area:r.area,fmt:r.fmt,who:r.who,src:r.src,now:rv(k,y),next:rv(k,y+1)};
  const people=PPL().map(p=>({key:p.key,name:p.name,...(p.about?{about:String(p.about).slice(0,200)}:{})})),corps=CORPIDS().map(id=>{const m=profMeta(id);return {id,name:m.name,owner:m.owner,kind:m.kind,status:m.status}});
  const body={at:Date.now(),rules,people,corps},h=JSON.stringify({rules,people,corps});if(h===ruleBaseSent)return;ruleBaseSent=h;RAWDB.doc('app/rulebase').set(body).catch(()=>{})}
document.addEventListener('click',async e=>{const a=e.target.closest('[data-rapply]'),d=e.target.closest('[data-rdismiss]');
  if(a){const c=S.rulechg.find(x=>x.id===a.dataset.rapply);if(c){a.disabled=true;await applyRuleChange(c)}}
  if(d){const c=S.rulechg.find(x=>x.id===d.dataset.rdismiss);if(c){d.disabled=true;await dismissRuleChange(c)}}
  if(e.target.closest('#rulesCheck')){const b=e.target.closest('#rulesCheck'),m=$('#rulesMsg');b.disabled=true;m.textContent='Checking official sources… this takes about a minute.';
    try{const r=await window.OMP.rules({check:true});m.textContent=r?.skipped?r.skipped:`Checked ${r?.pages||0} sources · ${r?.found||0} new change${r?.found===1?'':'s'}`}catch(err){m.textContent=err?.code==='cooldown'?err.message:'Check failed: '+(err?.message||'error')}b.disabled=false}});
/* ---------- boot ---------- */
{const td=()=>{const e=$('#todayDate');if(e)e.textContent=new Date().toLocaleDateString('en-CA',{weekday:'short',month:'short',day:'numeric',year:'numeric'})};td();setInterval(td,60000)}
(async()=>{
  status('Loading your plan…');
  const timer=setTimeout(()=>{if(!S.loaded)status('Can\'t reach your saved data yet. Check your connection; it will load when it can.')},10000);
  db=await claude.use('db');user=await claude.use('user');sample=await claude.use('sample');const WSAMPLE=sample;try{const s0=await db?.doc('app/settings').get();if(s0?.data?.()?.warrenOff){sample=null;document.body.classList.add('nowarren')}}catch(e){}try{sample?.usage?.().then(()=>updateUsageUI()).catch(()=>{})}catch(e){}
  /* corporate profiles keep their own data under p/<profile>/; profile list and household standing are shared */
  RAWDB=db;if(db&&CORP){const pre='p/'+PROFILE+'/',shared=p=>/^app\/(profiles|standing|members|people)$/.test(p);db={doc:p=>RAWDB.doc(shared(p)?p:pre+p),collection:p=>RAWDB.collection(pre+p)}}
  if(!sample){$('#coachBtns').innerHTML='<p class="muted">Warren isn\'t available in this view.</p>';$('#pvAI').hidden=true}
  if(document.body.classList.contains('nowarren')){$('#v-coach').innerHTML='<h2>Warren is off</h2><p>Nobody in your household is using Warren. Turn him back on under <a href="#settings">Settings → Pages and Warren</a>.</p>';const p=$('#v-import>p.muted');if(p)p.textContent='Warren is off, so only CSV files can be read. PDF files and photos are kept as documents.'}
  if(!db){clearTimeout(timer);status('Sign in to claude.ai to see and update your plan.');return}
  try{S.uid=user?await user.id():null;const cw=user?await user.can('data.write'):null;if(cw===false){S.canWrite=false;status('View-only: ask the person who set up the household to share this page with you as an Editor so you can update it.')}}catch(e){}

  /* each login is linked to a person once; the name at the top is whoever is signed in */
  RAWDB.doc('app/members').onSnapshot(d=>{S.members=d.exists?d.data():{};S.membersLoaded=true;applyMe();const hm=S.members?.[S.uid]?.hideAmounts;if(typeof hm==='boolean'&&hm!==HIDE)applyHide(hm,false)},()=>{S.membersLoaded=true;applyMe()});
  const got=new Set(),need=['settings','debts','goals','tasks','txns','log'];
  const ready=k=>{got.add(k);if(need.every(n=>got.has(n))&&!S.loaded){S.loaded=true;clearTimeout(timer);if(S.canWrite)status('');if(CORP)corpSetup().catch(()=>{});else if(!S.settings)status('Your plan hasn\'t been set up yet.');route()}else if(S.loaded)render()};
  const err=e=>{if(e?.code==='revoked')status('Access to this page changed.');else status('Lost connection to your data. Reload to try again.')};
  db.doc('app/esopwho').onSnapshot(d=>{S.esopwho=d.exists?d.data():{};if(S.loaded&&/^#(invest|research)$/.test(location.hash))renderEsop()},()=>{});
  db.doc('app/settings').onSnapshot(s=>{const keep=budgetDirty&&!budgetSaving&&S.settings?{income:S.settings.income,fixed:S.settings.fixed,plan:S.settings.plan}:null;S.settings=s.exists?JSON.parse(JSON.stringify(s.data())):null;if(keep&&S.settings)Object.assign(S.settings,keep);S.savedSettings=s.exists?JSON.parse(JSON.stringify(s.data())):null;if(!document.activeElement?.closest?.('#v-budget,#v-settings')||!S.loaded)ready('settings');else renderMath()},err);
  db.doc('app/coach').onSnapshot(s=>{S.coach=s.exists?s.data():null;if(S.loaded)render()},()=>{});
  const col=(name,key,q)=>(q||db.collection(name)).onSnapshot(s=>{S[key]=s.docs.map(d=>({id:d.id,...d.data()}));ready(name)},err);
  db.collection('holdings').onSnapshot(s=>{S.holdings=s.docs.map(d=>({id:d.id,...d.data()}));if(S.loaded)render()},()=>{});
  db.collection('accounts').onSnapshot(s=>{S.accounts=s.docs.map(d=>({id:d.id,...d.data()}));if(S.loaded)render()},()=>{});
  db.collection('nwhist').onSnapshot(s=>{S.nwhist=s.docs.map(d=>({id:d.id,...d.data()}));if(S.loaded&&/today|accounts/.test(location.hash||'#today')){nwChart($('#nwChart'));nwChart($('#nwSpark'),true)}if(S.loaded&&location.hash==='#wealth')renderWealth()},()=>{});
  db.collection('payments').onSnapshot(s=>{S.payments=s.docs.map(d=>({id:d.id,...d.data()}));if(S.loaded)render()},()=>{});
  RAWDB.doc('app/rules').onSnapshot(d=>{S.ruleApplied=(d.exists?d.data()?.applied:null)||{};RULEVER++;TAXC=null;if(S.loaded){render();sendRuleBase()}},()=>{});
  RAWDB.doc('app/rulewatch').onSnapshot(d=>{S.ruleWatch=d.exists?d.data():null},()=>{});
  RAWDB.collection('rulechg').onSnapshot(s=>{S.rulechg=s.docs.map(d=>({id:d.id,...d.data()}));if(S.loaded){renderBell();renderRules();if($('#inboxDlg').open)renderInbox()}},()=>{});
  db.collection('inbox').orderBy('at','desc').limit(80).onSnapshot(s=>{S.inbox=s.docs.map(d=>({id:d.id,...d.data()}));if(S.loaded){renderBell();if($('#inboxDlg').open)renderInbox()}},()=>{});
  db.collection('stmtlog').onSnapshot(s=>{S.stmtlog=s.docs.map(d=>({id:d.id,...d.data()}));if(S.loaded&&location.hash==='#budget')sugInfo();if(S.loaded&&location.hash==='#import')try{renderDocChecklist()}catch(e){}},()=>{});
  db.collection('policies').onSnapshot(s=>{S.policies=s.docs.map(d=>({id:d.id,...d.data()}));if(S.loaded&&location.hash==='#insurance')renderInsurance()},()=>{});
  db.doc('app/inscoach').onSnapshot(s=>{S.inscoach=s.exists?s.data():null;if(S.loaded&&/^#(insurance|coach)$/.test(location.hash)&&!$('#insWarren')?.disabled)try{renderInsurance()}catch(e){}},()=>{});
  db.collection('checks').onSnapshot(s=>{S.checks=s.docs.map(d=>({id:d.id,...d.data()}));if(S.loaded&&/^#(invest|research)$/.test(location.hash))renderChecks()},()=>{});
  db.collection('files').onSnapshot(s=>{S.files=s.docs.map(d=>({id:d.id,...d.data()}));if(S.loaded){renderDocs();if(location.hash==='#taxes')renderTaxDocs()}},()=>{});
  db.collection('budgets').onSnapshot(s=>{const m={};s.docs.forEach(d=>m[d.id]=d.data());S.budgets=m;if(S.loaded){syncBudgetSnap();if(location.hash==='#spending')renderSpending()}},()=>{});
  db.collection('slips').onSnapshot(s=>{S.slips=s.docs.map(d=>({id:d.id,...d.data()}));if(S.loaded)render()},()=>{});
  db.doc('app/taxstatus').onSnapshot(s=>{S.taxstatus=s.exists?s.data():{};if(S.loaded)render()},()=>{});
  db.doc('app/taxcoach').onSnapshot(s=>{S.taxcoach=s.exists?s.data():null;if(S.loaded)render()},()=>{});
  db.doc('app/sugg').onSnapshot(s=>{S.sugg=s.exists?s.data():{};if(S.loaded)render()},()=>{});
  db.collection('esop').onSnapshot(s=>{S.esop=s.docs.map(d=>{const x={id:d.id,...d.data()};if(x.split){x.pct=['RRSP','TFSA','EPSP'].reduce((a,k)=>a+(+x.split[k]||0),0);x.empAcct=['RRSP','TFSA','EPSP'].filter(k=>+x.split[k]>0).join(' + ')}return x});if(S.loaded)render()},()=>{});
  db.collection('contribs').onSnapshot(s=>{S.contribs=s.docs.map(d=>({id:d.id,...d.data()}));if(S.loaded)render()},()=>{});
  db.collection('valhist').onSnapshot(s=>{S.valhist=s.docs.map(d=>({id:d.id,...d.data()}));if(S.loaded&&/^#(invest|research)$/.test(location.hash))growthChart()},()=>{});
  db.doc('app/engine').onSnapshot(s=>{S.engine=s.exists?s.data():{};if(S.loaded&&!document.activeElement?.closest?.('#engCard'))renderEngine()},()=>{});
  db.doc('app/invest').onSnapshot(s=>{S.invest=s.exists?s.data():{};if(S.loaded)render()},()=>{});
  db.doc('app/invcoach').onSnapshot(s=>{S.invcoach=s.exists?s.data():null;if(S.loaded)render()},()=>{});
  RAWDB.doc('app/profiles').onSnapshot(s=>{S.profiles=s.exists?s.data():{};S.profilesLoaded=true;
    try{for(const id of CORPIDS())localStorage.setItem('omp-profmeta-'+id,JSON.stringify({status:profMeta(id).status}))}catch(e){}
    watchCorps();
    if(CORP&&CORPIDS().includes(PROFILE)){const l=profMeta(PROFILE).status==='planned';if(l!==LITE){LITE=l;if(LITE&&!['today','plan'].includes((location.hash||'#today').slice(1)))location.hash='#today'}}
    if(S.loaded)render()},()=>{S.profilesLoaded=true});
  RAWDB.doc('app/people').onSnapshot(s=>{S.people=s.exists?s.data():null;S.peopleLoaded=true;fillPeopleUI();if(S.loaded){render();syncPeopleDoc()}},()=>{S.peopleLoaded=true});
  RAWDB.doc('app/standing').onSnapshot(s=>{S.standing=s.exists?s.data():null;if(S.loaded&&CORP)render()},()=>{});
  db.collection('payouts').onSnapshot(s=>{S.payouts=s.docs.map(d=>({id:d.id,...d.data()}));if(S.loaded)render()},()=>{});
  if(CORP){db.collection('revenue').onSnapshot(s=>{S.revenue=s.docs.map(d=>({id:d.id,...d.data()}));if(S.loaded)render()},()=>{});
    db.collection('shloans').onSnapshot(s=>{S.shloans=s.docs.map(d=>({id:d.id,...d.data()}));if(S.loaded)render()},()=>{});
    db.collection('books').onSnapshot(s=>{const m={};s.docs.forEach(d=>m[d.id]=d.data());S.books=m;if(S.loaded&&/today|^$/.test(location.hash.slice(1)))renderCorpToday()},()=>{})}
  db.collection('chats').onSnapshot(s=>{const m={};s.docs.forEach(d=>m[d.id]=d.data());S.chats=m;Object.keys(m).concat(['tax','inv']).forEach(k=>{if(!chatPend[k])redrawChat(k)})},()=>{});
  db.collection('opps').onSnapshot(s=>{S.opps=s.docs.map(d=>({id:d.id,...d.data()}));if(S.loaded&&location.hash==='#plan')renderOpps()},()=>{});
  db.doc('app/oppprefs').onSnapshot(s=>{S.oppprefs=s.exists?s.data():null;if(S.loaded&&location.hash==='#plan')renderOpps()},()=>{});
  col('debts','debts');col('goals','goals');col('tasks','tasks');
  db.collection('log').orderBy('at','desc').limit(500).onSnapshot(s=>{S.log=s.docs.map(d=>({id:d.id,...d.data()}));ready('log')},err);
  db.collection('txns').onSnapshot(s=>{const m={};s.docs.forEach(d=>{const x=d.data()||{};m[d.id]=Array.isArray(x.items)?{...x,items:normIds(x.items)}:x});S.months=m;ready('txns')},err);
})();
}

/* Pre-K Para Planner — Kenzi's NOVA-style planner app.
   Data: one document per entry in the shared "lists" collection, id "prek_…", kind:"prek"
   (the life planner's Lists page only shows lists without a "kind", so these stay hidden there). */
(function(){'use strict';
var API='https://script.google.com/macros/s/AKfycby2K77ahxWPKILsKQNSUwa199QUB7uymfJbCbZUT9eRmwBT-8f6wZW-WVovfLPS7cZ4bQ/exec';
var COL='lists', LSK='prek_k', LSDB='prek_db', LSOUT='prek_out', LSUI='prek_ui';
var STANDALONE=(window.navigator.standalone===true)||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches);

/* ---------- key ---------- */
var K=localStorage.getItem(LSK)||'';
(function(){var m=(location.search+location.hash).match(/[?&#]k=([^&#]+)/);
 if(m){K=decodeURIComponent(m[1]);localStorage.setItem(LSK,K);
  // On an iPhone, Safari and the Home Screen app keep separate storage, so leave the key in the
  // address while in Safari: "Add to Home Screen" then carries it into the app. Elsewhere, tidy it.
  var keep=!STANDALONE&&/iPhone|iPad|iPod/.test(navigator.userAgent);
  try{history.replaceState(null,'',location.pathname+(keep?'?k='+encodeURIComponent(K):'')+(location.hash.replace(/[#&]?k=[^&#]+/,'')||''));}catch(e){}}
 if(!K)K=localStorage.getItem('pk')||''; // the life planner's key on this same site, if already saved
})();

/* ---------- tiny helpers ---------- */
function $(s,r){return (r||document).querySelector(s);}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
function pad(n){return (n<10?'0':'')+n;}
function iso(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function today(){return iso(new Date());}
function nowTime(){var d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes());}
function pd(s){if(!s)return null;var p=s.split('-');return new Date(+p[0],+p[1]-1,+p[2]);}
function addDays(s,n){var d=pd(s);d.setDate(d.getDate()+n);return iso(d);}
function monday(s){var d=pd(s||today()),w=(d.getDay()+6)%7;d.setDate(d.getDate()-w);return iso(d);}
var DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],DOWL=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
var MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
function fmtD(s){var d=pd(s);return d?DOW[d.getDay()]+' '+(d.getMonth()+1)+'/'+d.getDate():'';}
function fmtLong(s){var d=pd(s);return d?DOWL[d.getDay()]+', '+MON[d.getMonth()]+' '+d.getDate():'';}
function fmtMD(s){var d=pd(s);return d?MON[d.getMonth()].slice(0,3)+' '+d.getDate():'';}
function fmtT(t){if(!t)return '';var p=t.split(':'),h=+p[0],m=p[1];return (h%12||12)+':'+m+(h<12?' am':' pm');}
function first(s,n){s=String(s||'').replace(/\s+/g,' ').trim();return s.length>(n||90)?s.slice(0,(n||90)-1)+'…':s;}

/* ---------- icons ---------- */
var IC={play:'<path d="M8 5.5v13l11-6.5z"/>',
 trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
 home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
 grid:'<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
 start:'<circle cx="12" cy="12" r="9"/><path d="m10 8.2 5.6 3.8-5.6 3.8z"/>',
 cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
 week:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.8h6V4M9 10h6M9 14h6M9 18h3"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c2.1.7 3.5 2.8 3.5 5.7"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 smile:'<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5s1.2 2 3.5 2 3.5-2 3.5-2M9 9.5h.01M15 9.5h.01"/>',
 drop:'<path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z"/>',
 blocks:'<rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/><rect x="8" y="3" width="8" height="8" rx="1"/>',
 chat:'<path d="M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-5.5 4v-4H5A1.5 1.5 0 0 1 3.5 15V6A1.5 1.5 0 0 1 5 4.5z"/>',
 meet:'<circle cx="12" cy="7" r="3"/><circle cx="5" cy="10" r="2.2"/><circle cx="19" cy="10" r="2.2"/><path d="M7 20c0-3 2.2-5 5-5s5 2 5 5M1.5 18c0-2 1.4-3.5 3.5-3.5M22.5 18c0-2-1.4-3.5-3.5-3.5"/>',
 aid:'<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M9 6V4h6v2M12 10v6M9 13h6"/>',
 todo:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>',
 heart:'<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
 list:'<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 check:'<path d="m5 12.5 4.5 4.5L19 7"/>',
 book:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M10 3v7l2.5-1.8L15 10V3"/>',
 star:'<path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
 pen:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
 search:'<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
 link:'<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
 up:'<path d="M12 16V4M7 9l5-5 5 5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
 mood:'<rect x="3" y="3" width="8" height="11" rx="1.5"/><rect x="13" y="3" width="8" height="7" rx="1.5"/><rect x="3" y="16" width="8" height="5" rx="1.5"/><rect x="13" y="12" width="8" height="9" rx="1.5"/>',
 folder:'<path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h4.6l2 2.2h8.4A1.5 1.5 0 0 1 21 9.7v8.8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 dl:'<path d="M12 4v11M7 10.5l5 5 5-5M4 19.5h16"/>',
 chev:'<path d="m9 6 6 6-6 6"/>',
 inbox:'<path d="M3 13h5l1.5 3h5L16 13h5"/><path d="M5 5h14l2 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6z"/>',
 print:'<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z"/>'};
function ic(n,sw){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(sw||2)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+IC[n]+'</svg>';}

/* ---------- sections ---------- */
var CARE_TYPES=['Dry','Wet','BM','Accident','Clothes change','Meal / snack','Nap','Nurse / meds','Other'];
var SUB_TOPICS=['My daily schedule','Kids who need extra help','My duties (arrival, lunch, recess, bus)','Where things are','Who to ask','Fire drill','Tornado drill','Lockdown','Evacuation / reunification','Medical needs (who has what plan)','Go-bag & headcount'];
var TYPEC={'Holiday / No school':'#F6C6DA','Meeting':'#CBD3F3','Event':'#FCE3A3','Birthday':'#E2D2F4','Due':'#FBD3AE','Other':'#BFE6D8'};
var MOODS=['😀','🙂','😐','😕','😩'];
var S=[
 {id:'start',ini:'GS',rail:'Start',tile:'Start',title:'Getting Started',over:'Getting started',c:'#CDD3EE',d:'#3B4170',icon:'start'},
 {id:'calendar',ini:'CA',rail:'Calendar',tile:'Calendar',title:'Calendar',over:'Calendar',sub:'Every date that matters — any month, any year',c:'#FCE3A3',d:'#7A5C0E',icon:'cal',
  tabs:[['month','Month view'],['upcoming','Upcoming'],['past','Past dates']],
  fields:[{k:'date',l:'Date',t:'date',req:1,half:1,def:'today'},{k:'time',l:'Time',t:'time',half:1,opt:1},{k:'what',l:'What',t:'text',req:1,ph:'Picture day, staff meeting, Ava\u2019s birthday…'},
   {k:'type',l:'Type',t:'pick',opts:['Holiday / No school','Meeting','Event','Birthday','Due','Other']},{k:'notes',l:'Notes',t:'long',opt:1}],
  title_:function(f){return f.what;},meta:function(f){return [fmtT(f.time),f.notes&&first(f.notes,70)].filter(Boolean).join(' · ');},tag:function(f){return f.type;},side:function(f){return fmtD(f.date);}},
 {id:'weekly',ini:'WP',rail:'Weekly',tile:'Weekly Plan',title:'Weekly Plan',over:'Weekly plan',sub:'One week at a time — tap a day to plan it',c:'#CFE5C6',d:'#3E6B35',icon:'week',
  fields:[{k:'weekOf',l:'Week of (Monday)',t:'date',req:1,half:1},{k:'day',l:'Day',t:'select',half:1,req:1,opts:['Monday','Tuesday','Wednesday','Thursday','Friday']},{k:'theme',l:'Theme / letter',t:'text',ph:'Fall leaves · Letter L'},
   {k:'plan',l:'Plan',t:'long',ph:'Circle, centers, small groups, specials…'},{k:'notes',l:'Notes',t:'long',opt:1}]},
 {id:'schedule',ini:'MS',rail:'Schedule',tile:'My Schedule',title:'My Schedule',over:'My schedule',sub:'My day, block by block',c:'#F9CDB8',d:'#94492A',icon:'clock',
  tabs:[['today','Today'],['all','Every block']],
  fields:[{k:'start',l:'Starts',t:'time',req:1,half:1},{k:'end',l:'Ends',t:'time',half:1,opt:1},{k:'what',l:'What I do',t:'text',req:1,ph:'Arrival & breakfast, circle, centers…'},{k:'where',l:'Where',t:'text',opt:1,ph:'Room 4, cafeteria, playground'},
   {k:'kids',l:'Kids I am with',t:'kids',opt:1},{k:'days',l:'Days',t:'days',opt:1,hint:'Leave all off for every day'},{k:'notes',l:'Notes',t:'long',opt:1}],
  title_:function(f){return f.what;},meta:function(f){return [f.where,(f.kids||[]).join(', ')].filter(Boolean).join(' · ');},side:function(f){return fmtT(f.start)+(f.end?' – '+fmtT(f.end):'');},tag:function(f){return f.days&&f.days.length&&f.days.length<5?f.days.join(' '):'';}},
 {id:'students',ini:'SN',rail:'Students',tile:'Students',title:'Student Notes',over:'Student notes',sub:'One profile per child — first names only',c:'#F7C6BA',d:'#7A3A2C',icon:'users',
  fields:[{k:'name',l:'First name',t:'text',req:1,half:1,ph:'First name only'},{k:'bday',l:'Birthday',t:'date',half:1,opt:1},{k:'pickup',l:'Grown-ups & pickup',t:'long',opt:1},{k:'care',l:'Allergies / care',t:'long',opt:1},
   {k:'loves',l:'Strengths & loves',t:'long',opt:1},{k:'helps',l:'What helps them',t:'long',opt:1},{k:'goals',l:'Goals I support',t:'long',opt:1},{k:'notes',l:'Notes',t:'long',opt:1}],
  title_:function(f){return f.name;},meta:function(f){return [f.bday&&('Birthday '+fmtMD(f.bday)),f.care&&('Care: '+first(f.care,50)),!f.care&&f.helps&&('Helps: '+first(f.helps,50))].filter(Boolean).join(' · ');}},
 {id:'iep',ini:'IE',rail:'IEP',tile:'IEP Notes',title:'Goals & IEP Notes',over:'IEP notes',sub:'Quick, dated notes on the goals you support',c:'#E2D2F4',d:'#5E3A85',icon:'target',childFilter:1,
  fields:[{k:'date',l:'Date',t:'date',req:1,def:'today'},{k:'child',l:'Child',t:'child',req:1},{k:'goal',l:'Goal',t:'text',req:1,ph:'Uses 2-word phrases to request'},{k:'saw',l:'What I saw',t:'long'},{k:'progress',l:'Progress',t:'pick',opts:['Not yet','Emerging','Getting there','Got it!']}],
  title_:function(f){return f.child+' — '+f.goal;},meta:function(f){return first(f.saw,80);},tag:function(f){return f.progress;},side:function(f){return fmtD(f.date);}},
 {id:'behavior',ini:'BH',rail:'Behavior',tile:'Behavior',title:'Behavior',over:'Behavior',sub:'Before, behavior, after — facts only',c:'#F6C6DA',d:'#8E3560',icon:'smile',childFilter:1,
  fields:[{k:'date',l:'Date',t:'date',req:1,half:1,def:'today'},{k:'time',l:'Time',t:'time',half:1,def:'now'},{k:'child',l:'Child',t:'child',req:1},{k:'a',l:'Before (A)',t:'long',ph:'What was happening right before?'},{k:'b',l:'Behavior (B)',t:'long',req:1,ph:'What did the child do? Facts only.'},{k:'c',l:'After (C)',t:'long',ph:'What happened right after?'},{k:'notes',l:'Notes',t:'long',opt:1}],
  title_:function(f){return f.child+' — '+first(f.b,60);},meta:function(f){return f.a?'Before: '+first(f.a,70):'';},side:function(f){return fmtD(f.date)+(f.time?' · '+fmtT(f.time):'');}},
 {id:'care',ini:'CL',rail:'Care',tile:'Care Log',title:'Toileting & Care Log',over:'Care log',sub:'Toileting, meals, naps and care — dated and timed',c:'#FBD3AE',d:'#8F4F1A',icon:'drop',childFilter:1,
  fields:[{k:'date',l:'Date',t:'date',req:1,half:1,def:'today'},{k:'time',l:'Time',t:'time',half:1,def:'now'},{k:'child',l:'Child',t:'child',req:1},{k:'type',l:'Type',t:'pick',req:1,opts:CARE_TYPES},{k:'by',l:'Changed / helped by',t:'text',opt:1},{k:'notes',l:'Notes',t:'long',opt:1}],
  title_:function(f){return f.child+' — '+f.type;},meta:function(f){return [f.by&&('By '+f.by),first(f.notes,70)].filter(Boolean).join(' · ');},side:function(f){return fmtD(f.date)+(f.time?' · '+fmtT(f.time):'');}},
 {id:'centers',ini:'CE',rail:'Centers',tile:'Centers',title:'Centers & Themes',over:'Centers',sub:'Plan centers and check off prep',c:'#DDEBB8',d:'#4E6A1F',icon:'blocks',checkKey:'prepped',
  fields:[{k:'weekOf',l:'Week of (Monday)',t:'date',req:1,half:1},{k:'theme',l:'Theme',t:'text',half:1,opt:1},{k:'center',l:'Center',t:'pick',req:1,opts:['Art','Blocks','Dramatic play','Library','Sensory','Writing','Math','Science','Small group','Other']},
   {k:'activity',l:'Activity',t:'long',req:1},{k:'materials',l:'Materials',t:'long',opt:1},{k:'prepped',l:'Prepped',t:'check'}],
  title_:function(f){return f.center+' — '+first(f.activity,60);},meta:function(f){return f.materials?'Materials: '+first(f.materials,70):'';},tag:function(f){return f.theme;}},
 {id:'comm',ini:'PC',rail:'Comm.',tile:'Comm. Log',title:'Communication Log',over:'Parent & communication',sub:'Lead teacher, parents, nurse, office',c:'#BFE6D8',d:'#2C6B55',icon:'chat',childFilter:1,checkKey:'done',
  tabs:[['all','All'],['open','Needs follow-up']],
  fields:[{k:'date',l:'Date',t:'date',req:1,half:1,def:'today'},{k:'how',l:'How',t:'select',half:1,opts:['In person','Note home','Email','Phone','Seesaw / app']},{k:'with',l:'With',t:'pick',req:1,opts:['Lead teacher','Parent','Nurse','Office / admin','Therapist','Other']},
   {k:'child',l:'Child',t:'child',opt:1},{k:'about',l:'About',t:'long',req:1},{k:'follow',l:'Follow-up',t:'long',opt:1},{k:'done',l:'Follow-up done',t:'check'}],
  title_:function(f){return f.with+(f.child?' — '+f.child:'');},meta:function(f){return first(f.about,80);},tag:function(f){return f.how;},side:function(f){return fmtD(f.date);}},
 {id:'meetings',ini:'ME',rail:'Meetings',tile:'Meetings',title:'Meetings',over:'Meetings',sub:'Staff, team, IEP and trainings',c:'#CBD3F3',d:'#3D4A92',icon:'meet',checkKey:'done',
  fields:[{k:'date',l:'Date',t:'date',req:1,half:1,def:'today'},{k:'type',l:'Type',t:'select',half:1,opts:['Staff','Team / PLC','IEP','Training / PD','Other']},{k:'title',l:'Meeting',t:'text',opt:1,ph:'e.g. Preschool team meeting'},
   {k:'points',l:'Key points',t:'long'},{k:'dates',l:'Dates to remember',t:'long',opt:1},{k:'todos',l:'My to-dos',t:'long',opt:1},{k:'done',l:'All done',t:'check'}],
  title_:function(f){return f.title||(f.type?f.type+' meeting':'Meeting');},meta:function(f){return first(f.points,80);},tag:function(f){return f.type;},side:function(f){return fmtD(f.date);}},
 {id:'sub',ini:'SE',rail:'Sub',tile:'Sub & Emergency',title:'Sub & Emergency',over:'Sub & emergency',sub:'Everything a sub needs for your role, ready before you need it',c:'#F4C2C9',d:'#8C3341',icon:'aid',
  fields:[{k:'topic',l:'Topic',t:'text',req:1},{k:'details',l:'Details',t:'long',ph:'Write it the way you would explain it to a sub.'}],
  title_:function(f){return f.topic;},meta:function(f){return f.details?first(f.details,90):'Tap to fill in';}},
 {id:'todo',ini:'TD',rail:'To-Do',tile:'To-Do',title:'To-Do & Supplies',over:'To-do',sub:'Check it off and it moves to Done',c:'#C6E2F5',d:'#2A6283',icon:'todo',checkKey:'done',
  tabs:[['open','To do'],['done','Done']],
  fields:[{k:'item',l:'Item',t:'text',req:1,ph:'Laminate name tags, get glue sticks…'},{k:'kind',l:'Kind',t:'pick',opts:['To-do','Supply to get','Prep','Copies']},{k:'due',l:'Due',t:'date',opt:1},{k:'done',l:'Done',t:'check'}],
  title_:function(f){return f.item;},meta:function(f){return '';},tag:function(f){return f.kind&&f.kind!=='To-do'?f.kind:'';},side:function(f){return f.due?'Due '+fmtD(f.due):'';}},
 {id:'lib',ini:'RL',rail:'Library',tile:'Resource Library',title:'Resource Library',over:'Resource library',sub:'Worksheets, slides, cut files and links from your Drive, all in one place',c:'#EEDDC4',d:'#7A5A2E',icon:'book',custom:1},
 {id:'index',ini:'IX',rail:'Index',tile:'Index',title:'Index',over:'Every page',sub:'Tap any entry to jump straight to that page',c:'#D9CFF2',d:'#5B4B8A',icon:'list'}
];
var SM={};S.forEach(function(s){SM[s.id]=s;});
var HOME={id:'home',ini:'',rail:'Home',title:'Teacher Dashboard',over:'Home',sub:'Your command center — tap any tile to jump in',c:'#BFE3D6',d:'#2C6B55',icon:'grid'};
var RAIL=['start','calendar','weekly','schedule','students','iep','behavior','care','centers','comm','meetings','sub','todo','lib','index'];
var TILES=['start','students','centers','iep','calendar','care','comm','meetings','weekly','behavior','schedule','todo','sub','lib','index'];
function rowColor(c){return mix(c,'#ffffff',.22);}
function mix(a,b,t){var x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);function ch(s){return Math.round(((x>>s)&255)*(1-t)+((y>>s)&255)*t);}return '#'+((1<<24)+(ch(16)<<16)+(ch(8)<<8)+ch(0)).toString(16).slice(1);}
function vars(s){return '--c:'+s.c+';--d:'+s.d+';--row:'+rowColor(s.c)+';';}

/* ---------- local store + sync ---------- */
var DB={},OUT=[],UI={};
try{DB=JSON.parse(localStorage.getItem(LSDB)||'{}')||{};}catch(e){DB={};}
try{OUT=JSON.parse(localStorage.getItem(LSOUT)||'[]')||[];}catch(e){OUT=[];}
try{UI=JSON.parse(localStorage.getItem(LSUI)||'{}')||{};}catch(e){UI={};}
function persist(){try{localStorage.setItem(LSDB,JSON.stringify(DB));localStorage.setItem(LSOUT,JSON.stringify(OUT));}catch(e){}}
function saveUI(){try{localStorage.setItem(LSUI,JSON.stringify(UI));}catch(e){}}
function mine(d){return d&&typeof d.id==='string'&&d.id.indexOf('prek_')===0&&d.kind==='prek';}
function api(fn,args){return fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({k:K,fn:fn,args:args||[]})})
 .then(function(r){return r.json();}).then(function(j){if(!j.ok){if(j.e==='locked'){locked=true;render();}throw j.e;}return j.r;});}
var locked=false,loaded=false,flushing=false,retryT=null,loadingP=null;
function setSync(s){var el=$('#sync');if(!el)return;el.className='sync'+(s==='busy'?' busy':s==='off'?' off':'');
 el.querySelector('span').textContent=s==='busy'?'saving…':s==='off'?'offline – will retry':s==='load'?'syncing…':'saved';if(s==='load')el.classList.add('busy');}
function applyOp(o){if(o.op==='put')DB[o.item.id]=o.item;else delete DB[o.id];}
function save(doc,quiet){doc.kind='prek';if(!doc.created)doc.created=Date.now();doc.updated=Date.now();var c=JSON.parse(JSON.stringify(doc));
 applyOp({op:'put',item:c});OUT=OUT.filter(function(o,i){return (i===0&&flushing)||!(o.op==='put'&&o.item.id===c.id);});OUT.push({op:'put',item:c});persist();if(!quiet)render();flush();return c;}
function removeDoc(id){applyOp({op:'del',id:id});OUT=OUT.filter(function(o,i){return (i===0&&flushing)||!(o.op==='put'&&o.item.id===id);});OUT.push({op:'del',id:id});persist();render();flush();}
function flush(){if(flushing||!K||locked)return;if(!OUT.length){setSync('ok');return;}flushing=true;setSync('busy');var o=OUT[0];
 var p=o.op==='put'?api('put',[COL,o.item]):api('del',[COL,o.id]);
 p.then(function(){OUT.shift();persist();flushing=false;flush();})
  .catch(function(e){flushing=false;setSync('off');clearTimeout(retryT);retryT=setTimeout(flush,15000);console.warn('save failed',e);});}
function load(){if(!K)return Promise.resolve();if(loadingP)return loadingP;setSync('load');
 loadingP=api('list',[COL]).then(function(r){var n={};(r||[]).forEach(function(d){if(mine(d))n[d.id]=d;});DB=n;OUT.forEach(applyOp);persist();loaded=true;locked=false;loadingP=null;setTimeout(libDrain,1500);
  if(!$('#sheet.on'))render();setSync(OUT.length?'busy':'ok');flush();scLoad(false);})
 .catch(function(e){loadingP=null;setSync('off');if(e!=='locked')toast('Showing your saved copy — I’ll sync when I can');});return loadingP;}
window.addEventListener('online',flush);
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'&&K&&!flushing&&!OUT.length&&!$('#sheet.on'))load();});

function docs(sec){var a=[];for(var id in DB){var d=DB[id];if(d.sec===sec&&!d.hidden)a.push(d);}return a;}
function students(){return docs('students').map(function(d){return d.f.name;}).filter(Boolean).sort(function(a,b){return a.localeCompare(b);});}
function dashDoc(){return DB.prek_dash||{id:'prek_dash',sec:'dash',f:{}};}

/* ---------- routing ---------- */
function route(){var h=(location.hash||'').replace(/^#\/?/,'').split('/');return {sec:h[0]||'home',sub:h[1]||'',arg:decodeURIComponent(h[2]||'')};}
function go(h){if(location.hash==='#'+h)render();else location.hash=h;}
window.addEventListener('hashchange',function(){closeSheet(true);render();window.scrollTo(0,0);});

/* ---------- rail ---------- */
function rail(cur){var h='<a class="rl'+(cur==='home'?' on':'')+'" href="#home" style="'+vars({c:'#D9CFF2',d:'#5B4B8A'})+'" aria-label="Home dashboard"><span class="ci">'+ic('home')+'</span><b>Home</b></a>';
 RAIL.forEach(function(id){var s=SM[id];h+='<a class="rl'+(cur===id?' on':'')+'" href="#'+id+'" style="'+vars(s)+'" title="'+esc(s.title)+'"><span class="ci">'+s.ini+'</span><b>'+esc(s.rail)+'</b></a>';});
 var r=$('#rail');r.innerHTML=h;var on=$('.rl.on',r);if(on&&window.innerWidth<=700){var x=on.offsetLeft-r.clientWidth/2+on.offsetWidth/2;r.scrollLeft=Math.max(0,x);}}

function banner(s,subOverride,pill){var p=pill||'<a class="pill" href="#home">'+ic('home')+'<span class="pl">Dashboard</span></a>';
 return '<header class="banner"><div class="badge">'+(s.id==='home'?ic('grid'):s.ini)+'</div><div class="btxt"><div class="over">'+esc(s.over)+'</div><h1>'+esc(s.title)+'</h1><p>'+esc(subOverride||s.sub||'')+'</p></div>'+p+'</header>';}

/* ---------- render ---------- */
var _tNote=null;
function render(){var r=route(),pg=$('#page');
 if(!K||locked){rail('home');pg.setAttribute('style',vars(HOME));pg.className='';pg.innerHTML=lockView();bindLock();return;}
 var s=r.sec==='home'?HOME:SM[r.sec];if(!s){s=HOME;r.sec='home';}
 rail(r.sec);pg.setAttribute('style',vars(s));pg.className=r.sec==='home'?'':'sec';
 var keepFocus=document.activeElement&&document.activeElement.closest&&document.activeElement.closest('.note');
 if(r.sec==='lib'&&document.activeElement&&document.activeElement.id==='libq'&&$('#liblist')){libRefreshList();return;}
 if(r.sec==='home'){if(keepFocus)return;pg.innerHTML=dashboard();return;}
 var bta=document.activeElement&&document.activeElement.id==='bhnotes'?document.activeElement:null;
 if(r.sec==='behavior'&&bta&&r.sub!=='abc'&&bta.getAttribute('data-child')===bhKid()&&bta.getAttribute('data-week')===bhWeek()&&$('.bhgrid')){$('.bhgrid').outerHTML=bhGridHtml(bhKid(),bhWeek());return;}
 if(bta)bhNoteFlush();if(BH.pop)bhPopClose();
 if(r.sec==='index'){pg.innerHTML=banner(s)+'<section class="card">'+indexView()+'</section>';return;}
 pg.innerHTML=banner(s,subLine(s,r))+'<section class="card">'+secView(s,r)+'</section>';
 document.title=s.title+' · Pre-K Planner';if(s.id==='lib')setTimeout(libThumbs,0);}

function subLine(s,r){if(s.id==='start')return '5 pages in this section — tap any to open it';
 if(s.id==='behavior'&&r.sub!=='abc'&&r.sub!=='new'&&r.sub!=='e')return 'Weekly tally chart — one for each child';
 if(s.id==='behavior'){var nb=docs('behavior').length;return 'ABC log · before, behavior, after — facts only'+(nb?' · '+nb+(nb===1?' entry':' entries'):'');}
 var n=docs(s.id).length;if(s.id==='sub')return s.sub;if(!n&&s.id!=='lib')return s.sub;if(s.id==='lib'){var nl=rlCount();return nl?s.sub+' · '+nl+' saved':s.sub;}return s.sub+' · '+n+(n===1?' entry':' entries');}

function lockView(){return banner(HOME,'Open your install link once to unlock this device','')+
 '<section class="card"><div class="lock"><h1>Welcome, Kenzi 🍎</h1><p>This planner is private. Open the install link Hark sent you once on this device, or type your planner code below.</p>'+
 '<div class="fld" style="text-align:left;margin:14px 0"><span>Planner code</span><input type="text" id="lockin" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="planner code"></div>'+
 '<button class="btn pri" id="lockbtn" style="width:100%">Unlock</button></div></section>';}
function bindLock(){var b=$('#lockbtn');if(!b)return;var g=function(){var v=$('#lockin').value.trim();if(v){K=v;localStorage.setItem(LSK,v);locked=false;render();load();}};b.onclick=g;$('#lockin').onkeydown=function(e){if(e.key==='Enter')g();};}

/* ---------- dashboard ---------- */
function tileCount(id){var a;switch(id){
 case 'students':a=docs('students').length;return a?a+(a===1?' child':' children'):'';
 case 'todo':a=docs('todo').filter(function(d){return !d.f.done;}).length;return a?a+' open':'';
 case 'calendar':var t=today(),e=addDays(t,7);a=docs('calendar').filter(function(d){return d.f.date>=t&&d.f.date<=e;}).length+scCount(t,e);return a?a+' this week':'';
 case 'comm':a=docs('comm').filter(function(d){return d.f.follow&&!d.f.done;}).length;return a?a+' to follow up':'';
 case 'care':a=docs('care').filter(function(d){return d.f.date===today();}).length;return a?a+' today':'';
 case 'behavior':a=bhTodayTotal();if(!a)a=docs('behavior').filter(function(d){return d.f.date===today();}).length;return a?a+' today':'';
 case 'lib':a=rlCount();return a?a+' saved':'';
 case 'centers':a=docs('centers').filter(function(d){return d.f.weekOf===monday()&&!d.f.prepped;}).length;return a?a+' to prep':'';
 }return '';}
function dashboard(){var D=dashDoc().f||{},t3=D.top||[{},{},{}];
 var h=banner(HOME,null,'<a class="pill" href="#index">'+ic('list')+'<span class="pl">Index</span></a>')+'<div class="dash">'+upNextHtml()+'<div class="tiles">';
 TILES.forEach(function(id){var s=SM[id],c=tileCount(id);h+='<a class="tile" href="#'+id+'" style="'+vars(s)+'"><span class="ic">'+ic(s.icon)+'</span><b>'+esc(s.tile)+'</b>'+(c?'<span class="cnt">'+esc(c)+'</span>':'')+'<i class="td"></i></a>';});
 h+='</div><div class="notes">'+
  '<div class="note"><span class="nl">This School Year</span><input type="text" data-note="year" placeholder="2026 – 2027" value="'+esc(D.year)+'"><input type="text" data-note="klass" placeholder="Grade / class · room" value="'+esc(D.klass)+'"></div>'+
  '<div class="note"><span class="nl">Today\u2019s Top 3 Priorities</span>';
 for(var i=0;i<3;i++){var x=t3[i]||{};h+='<div class="t3'+(x.done?' done':'')+'"><button class="ck'+(x.done?' on':'')+'" data-top="'+i+'" aria-label="Done">'+ic('check',3)+'</button><input type="text" data-note="top'+i+'" placeholder="'+(i+1)+'." value="'+esc(x.t)+'"></div>';}
 h+='</div><div class="note"><label for="n-focus">Weekly Focus</label><textarea id="n-focus" data-note="focus" rows="2" placeholder="This week I\u2019m focusing on…">'+esc(D.focus)+'</textarea></div>'+
  '<div class="note"><label for="n-rem">Important Reminders</label><textarea id="n-rem" data-note="reminders" rows="3" placeholder="Picture day forms, fire drill Thursday…">'+esc(D.reminders)+'</textarea></div>'+
  '<div class="note quote"><label for="n-q">Teacher Inspiration</label><textarea id="n-q" data-note="quote" rows="2">'+esc(D.quote==null?'\u201CThe best way to predict the future is to create it.\u201D':D.quote)+'</textarea></div>'+
  '</div></div>';
 return h;}
function noteSaveSoon(){clearTimeout(_tNote);_tNote=setTimeout(noteSave,700);}
function noteSave(){clearTimeout(_tNote);var d=dashDoc(),f=d.f=d.f||{},top=[];
 $$('[data-note]').forEach(function(el){var k=el.getAttribute('data-note');if(/^top\d$/.test(k))return;f[k]=el.value;});
 for(var i=0;i<3;i++){var el=$('[data-note=top'+i+']');var old=(f.top||[])[i]||{};top.push({t:el?el.value:(old.t||''),done:!!old.done});}
 f.top=top;save(d,true);}

/* ---------- index ---------- */
function pagesOf(s){var P=[];function p(l,h){P.push([l,h]);}
 switch(s.id){
 case 'start':START.forEach(function(x,i){p(x[0],'start/p/'+i);});break;
 case 'calendar':p('Month view','calendar/month');p('Upcoming dates','calendar/upcoming');p('Past dates','calendar/past');p('Add a date','calendar/new');break;
 case 'weekly':p('This week','weekly');p('Next week','weekly/w/'+addDays(monday(),7));p('Add a day plan','weekly/new');break;
 case 'schedule':p('Today','schedule/today');p('Every block','schedule/all');p('Add a time block','schedule/new');break;
 case 'students':docs('students').sort(byName).forEach(function(d){p(d.f.name,'students/e/'+d.id);});p('Add a student','students/new');break;
 case 'sub':subTopics().forEach(function(d){p(d.f.topic,'sub/e/'+d.id);});p('Add a topic','sub/new');p('Print for a sub','sub/print');break;
 case 'todo':p('To do','todo/open');p('Done','todo/done');p('Add a to-do','todo/new');break;
 case 'comm':p('All notes','comm/all');p('Needs follow-up','comm/open');p('Log a conversation','comm/new');break;
 case 'care':p('Care log','care');CARE_TYPES.slice(0,4).forEach(function(t){p('Quick log: '+t,'care/quick/'+encodeURIComponent(t));});break;
 case 'iep':p('All IEP notes','iep');p('Add an IEP note','iep/new');break;
 case 'behavior':p('Weekly tally','behavior');p('ABC log','behavior/abc');p('Add an ABC entry','behavior/new');break;
 case 'centers':p('All centers','centers');p('Plan a center','centers/new');break;
 case 'meetings':p('All meetings','meetings');p('Add meeting notes','meetings/new');break;
 case 'lib':p('All resources','lib');p('Favorites','lib/fav');p('Upload files','lib/upload');p('Add a link','lib/new');break;
 }return P;}
function byName(a,b){return String(a.f.name||'').localeCompare(String(b.f.name||''));}
function indexView(){var h='<div class="idx">';RAIL.filter(function(id){return id!=='index';}).forEach(function(id){var s=SM[id];
 h+='<div class="ib" style="'+vars(s)+'"><a class="ih" href="#'+id+'"><i class="dot"></i>'+esc(s.title)+'</a><ul>';
 pagesOf(s).forEach(function(x){h+='<li><a href="#'+x[1]+'">'+esc(x[0])+'</a></li>';});h+='</ul></div>';});return h+'</div>';}

/* ---------- section views ---------- */
function rowHtml(s,d,opts){opts=opts||{};var f=d.f||{},ck=s.checkKey,t=(s.title_?s.title_(f):'')||'(untitled)',m=s.meta?s.meta(f):'',tg=s.tag?s.tag(f):'',sd=s.side?s.side(f):'';
 var lead=ck?'<button class="ck'+(f[ck]?' on':'')+'" data-tog="'+d.id+'" aria-label="Mark done">'+ic('check',3)+'</button>':
  opts.av?stAv(d):opts.mood?'<span class="mood">'+(f.mood||'🌿')+'</span>':'<i class="dot"></i>';
 return '<div class="row'+(ck&&f[ck]?' done':'')+(opts.now?' now':'')+(opts.av?stRowCls(f):'')+'"'+(opts.av?stRowSt(f):'')+' data-edit="'+d.id+'" role="button" tabindex="0">'+lead+'<span class="rt"><b>'+esc(t)+(tg?'<span class="tag">'+esc(tg)+'</span>':'')+'</b>'+(m?'<small>'+esc(m)+'</small>':'')+(sd?'<small class="ms">'+esc(sd)+'</small>':'')+'</span>'+(sd?'<span class="side">'+esc(sd)+'</span>':'')+'<span class="chev">›</span></div>';}
function addBtn(s,label,preset){return '<button class="add" data-new="'+s.id+'"'+(preset?' data-preset="'+esc(JSON.stringify(preset))+'"':'')+'>'+ic('plus',2.5)+esc(label||'Add')+'</button>';}
function tabsHtml(s,cur){if(!s.tabs)return '';return '<div class="tabs">'+s.tabs.map(function(t){return '<button class="'+(t[0]===cur?'on':'')+'" data-go="'+s.id+'/'+t[0]+'">'+esc(t[1])+'</button>';}).join('')+'</div>';}
function emptyHtml(t,sub){return '<div class="empty"><b>'+esc(t)+'</b>'+esc(sub||'')+'</div>';}
function childChips(s){var st=students();if(!st.length)return '';var cur=UI['cf_'+s.id]||'';if(cur&&st.indexOf(cur)<0)cur='';
 return '<div class="chips"><button class="chip'+(!cur?' on':'')+'" data-cf="'+s.id+'|">All kids</button>'+st.map(function(n){return '<button class="chip'+(cur===n?' on':'')+stKC(n)+'" data-cf="'+s.id+'|'+esc(n)+'"'+stKS(n)+'>'+stKD(n)+esc(n)+'</button>';}).join('')+'</div>';}
function byDateDesc(a,b){var x=(b.f.date||b.f.weekOf||'')+(b.f.time||''),y=(a.f.date||a.f.weekOf||'')+(a.f.time||'');return x<y?-1:x>y?1:(b.created||0)-(a.created||0);}

function secView(s,r){var sub=r.sub;
 if(sub==='new'||sub==='quick'||sub==='e'||sub==='print'||sub==='upload'||sub==='fav'){var act=sub,arg=r.arg;setTimeout(function(){
   if(act==='new')openForm(s.id,null,{});else if(act==='quick')openForm(s.id,null,{type:arg});else if(act==='e')openForm(s.id,arg);else if(act==='print')printSub();else if(act==='upload')openForm(s.id,null,{type:'file'});else if(act==='fav'){UI.rlCol='fav';saveUI();render();}
   try{history.replaceState(null,'','#'+s.id+(s.id==='behavior'&&(act==='new'||act==='e')?'/abc':''));}catch(e){}},30);sub=(s.id==='behavior'&&(act==='new'||act==='e'))?'abc':'';}
 switch(s.id){
 case 'start':return startView(r);
 case 'calendar':return calView(s,sub||UI.calTab||'month',r);
 case 'weekly':return weekView(s,sub==='w'?r.arg:'');
 case 'schedule':return schedView(s,sub||'today');
 case 'students':return studentsView(s);
 case 'sub':return subView(s);
 case 'todo':return todoView(s,sub||'open');
 case 'lib':return libView(s);
 case 'centers':return centersView(s);
 case 'comm':return commView(s,sub||'all');
 case 'behavior':return bhView(s,sub);
 default:return listView(s,filt(s,docs(s.id)).sort(byDateDesc),null,null,'Nothing here yet','Tap “Add” to make your first entry.');}}
function filt(s,a){var cf=UI['cf_'+s.id];if(s.childFilter&&cf&&students().indexOf(cf)>=0)a=a.filter(function(d){return d.f.child===cf||(d.f.kids||[]).indexOf(cf)>=0;});return a;}
function listView(s,arr,label,opts,et,es){var h='<div class="bar">'+addBtn(s,label||'Add')+'<span class="grow"></span>'+(s.id==='care'?'':'')+'</div>';
 if(s.id==='care'){h='<div class="bar">'+addBtn(s,'Add')+'<span class="hint">Quick log:</span>'+['Dry','Wet','BM','Accident','Meal / snack','Nap'].map(function(t){return '<button class="chip" data-new="care" data-preset="'+esc(JSON.stringify({type:t}))+'">'+esc(t)+'</button>';}).join('')+'</div>';}
 if(s.childFilter)h+=childChips(s);
 if(!arr.length)return h+emptyHtml(et,es);
 return h+arr.map(function(d){return rowHtml(s,d,opts);}).join('');}

var START=[
 ['Welcome','<h3>Welcome to your Pre-K Para Planner</h3><p>Everything for your day in one place: your schedule, the kids you support, care and behavior logs, notes for the lead teacher and parents, and a sub binder that is ready before you need it.</p><p>It is undated, so it works every school year.</p>'],
 ['How to use','<h3>How to use it</h3><ol><li>Tap a tile on the <b>Dashboard</b>, or a circle on the side (on your phone, the strip at the top).</li><li>Tap <b>+ Add</b> in any section to make an entry. Tap any row to change it or delete it.</li><li>Add your kids in <b>Students</b> first. Their names then show up as buttons in IEP Notes, Behavior, Care Log and Communication.</li><li>Type straight into the notes on the Dashboard. They save on their own.</li></ol>'],
 ['Add to Home Screen','<h3>Put it on your Home Screen</h3><p><b>iPhone:</b> open your install link in Safari, tap the Share button, then <b>Add to Home Screen</b>. It opens like an app, called “Pre-K Planner”.</p><p><b>Mac:</b> in Safari choose File → <b>Add to Dock</b>, or just bookmark the page.</p><p>Your phone and Mac stay in sync: what you add on one shows up on the other.</p>'],
 ['Privacy & first names','<h3>Keep it private</h3><p>Use <b>first names only</b> for students, and keep medical or IEP details brief and factual. The planner needs your private code to open, and your entries are saved in your own planner storage, not in the page itself.</p><p>Follow your school\u2019s rules for what you write down.</p>'],
 ['Sync & backup','__sync__']];
function startView(r){var i=r.sub==='p'?+r.arg:-1;
 if(i>=0&&START[i]){var c=START[i][1];if(c==='__sync__')c=syncInfo();return '<div class="bar"><button class="ghost" data-go="start">‹ All pages</button></div><div class="info">'+c+'</div>';}
 return START.map(function(x,i){return '<a class="row" href="#start/p/'+i+'"><i class="dot"></i><span class="rt"><b>'+esc(x[0])+'</b></span><span class="chev">›</span></a>';}).join('');}
function syncInfo(){var n=Object.keys(DB).length;return '<h3>Sync & backup</h3><p>'+n+' saved item'+(n===1?'':'s')+' on this device. '+(OUT.length?OUT.length+' change(s) waiting to upload.':'Everything is uploaded.')+'</p>'+
 '<p><button class="btn pri" data-act="syncnow">Sync now</button> &nbsp;<button class="btn" data-act="export">Download a copy</button></p>';}

/* calendar */
function calView(s,tab,r){if(tab!=='month'&&tab!=='upcoming'&&tab!=='past')tab='month';UI.calTab=tab;saveUI();if(scStale())setTimeout(function(){scLoad(false);},0);
 var h='<div class="bar">'+tabsHtml(s,tab)+'<span class="grow"></span>'+addBtn(s,'Add a date',UI.calSel?{date:UI.calSel}:null)+'</div><div class="scbar">'+scStatus()+'</div>',all=docs('calendar');
 if(tab!=='month'){var t=today(),up=tab==='upcoming',L=[];
  all.filter(function(d){return up?d.f.date>=t:d.f.date<t;}).forEach(function(d){L.push({me:d,date:d.f.date,k:d.f.date+(d.f.time?'2'+d.f.time:'1')});});
  if(scOn())scAll().forEach(function(e){var dt=up?(e.ed>=t?(e.d<t?t:e.d):''):(e.d<t?e.d:'');if(!dt)return;if(scDay(dt).indexOf(e)<0)return;L.push({sc:e,date:dt,k:dt+(e.ad?'0':'2'+(e.tm||'')+'~')});});
  L.sort(function(x,y){return up?(x.k<y.k?-1:x.k>y.k?1:0):(x.k<y.k?1:x.k>y.k?-1:0);});
  if(!L.length)return h+emptyHtml(up?'Nothing coming up':'No past dates','Add picture day, holidays, birthdays and meetings.');
  var lm='';L.forEach(function(x){var m=x.date.slice(0,7);if(m!==lm){lm=m;var pdm=pd(x.date);h+='<div class="grp">'+MON[pdm.getMonth()]+' '+pdm.getFullYear()+'</div>';}h+=x.sc?scRow(x.sc,x.date,{side:fmtD(x.date)}):rowHtml(s,x.me);});return h;}
 var ym=UI.calYM||today().slice(0,7),y=+ym.slice(0,4),m=+ym.slice(5,7)-1,f1=new Date(y,m,1),st=new Date(y,m,1-f1.getDay()),t0=today();
 scEnsure(iso(st),addDays(iso(st),41));
 var by={};all.forEach(function(d){(by[d.f.date]=by[d.f.date]||[]).push(d);});
 h+='<div class="wnav"><button data-cal="-1" aria-label="Previous month">‹</button><b>'+MON[m]+' '+y+'</b><button data-cal="1" aria-label="Next month">›</button><button class="today" data-cal="0">Today</button></div>';
 h+='<div class="month">'+DOW.map(function(x){return '<div class="dow">'+x+'</div>';}).join('');
 for(var i=0;i<42;i++){var d=new Date(st.getFullYear(),st.getMonth(),st.getDate()+i),k=iso(d),ev=dayItems(k,by[k]||[]);
  if(i===35&&d.getMonth()!==m)break;
  h+='<button class="day'+(d.getMonth()!==m?' out':'')+(k===t0?' td':'')+(k===UI.calSel?' sel':'')+'" data-day="'+k+'"><span class="n">'+d.getDate()+'</span>'+
   ev.slice(0,2).map(function(x){if(x.sc)return '<span class="ev sce'+(x.sc.ad?' ad':'')+'" title="School calendar: '+esc(x.sc.t)+'">'+esc(x.sc.t)+'</span>';var e=x.me;return '<span class="ev" style="background:'+(TYPEC[e.f.type]||'')+'">'+esc(e.f.what)+'</span>';}).join('')+(ev.length>2?'<span class="more">+'+(ev.length-2)+' more</span>':'')+
   (ev.length?'<span class="dots">'+ev.slice(0,3).map(function(x){if(x.sc)return '<i class="scd"></i>';var e=x.me;return '<i style="background:'+(TYPEC[e.f.type]?mix(TYPEC[e.f.type],'#000000',.35):'')+'"></i>';}).join('')+'</span>':'')+'</button>';}
 h+='</div>';var sel=UI.calSel;
 if(sel){var de=dayItems(sel,by[sel]||[]);h+='<div class="daylist"><div class="grp">'+esc(fmtLong(sel))+'</div>'+(de.length?de.map(function(x){return x.sc?scRow(x.sc,sel,{}):rowHtml(s,x.me);}).join(''):'<div class="hint">Nothing on this day yet.</div>')+'<div>'+addBtn(s,'Add to '+fmtMD(sel),{date:sel})+'</div></div>';}
 else h+='<div class="hint">Tap a day to see it or add to it.</div>';
 return h;}

/* weekly */
var DAYS5=['Monday','Tuesday','Wednesday','Thursday','Friday'];
function weekView(s,wk){var w=monday(wk||UI.wk||today());UI.wk=w;saveUI();if(scStale())setTimeout(function(){scLoad(false);},0);scEnsure(w,addDays(w,4));if(wkres().length)setTimeout(function(){rlLoad(false);},0);var a=docs('weekly').filter(function(d){return d.f.weekOf===w;});
 var fri=addDays(w,4),h='<div class="bar"><div class="wnav"><button data-wk="-7" aria-label="Previous week">‹</button><b>Week of '+fmtMD(w)+' – '+fmtMD(fri)+'</b><button data-wk="7" aria-label="Next week">›</button>'+(w!==monday()?'<button class="today" data-wk="0">This week</button>':'')+'</div></div>';
 DAYS5.forEach(function(dn,i){var d=a.filter(function(x){return x.f.day===dn;})[0],dt=addDays(w,i),f=d?d.f:{};
  h+='<div class="row'+(dt===today()?' now':'')+'" '+(d?'data-edit="'+d.id+'"':'data-new="weekly" data-preset="'+esc(JSON.stringify({weekOf:w,day:dn}))+'"')+' role="button" tabindex="0"><i class="dot"></i><span class="rt"><b>'+dn+(f.theme?'<span class="tag">'+esc(f.theme)+'</span>':'')+'</b><small>'+esc(d?(first(f.plan,110)||'—'):'Tap to plan this day')+'</small>'+wkChips(dt)+scChips(dt)+'</span><span class="side">'+fmtMD(dt)+'</span><span class="chev">›</span></div>';});
 return h;}

/* schedule */
function schedView(s,tab){if(tab!=='today'&&tab!=='all')tab='today';var a=docs('schedule').sort(function(x,y){return (x.f.start||'')<(y.f.start||'')?-1:1;}),dn=DOW[new Date().getDay()],nt=nowTime();
 var h='<div class="bar">'+tabsHtml(s,tab)+'<span class="grow"></span>'+addBtn(s,'Add a block')+'</div>';
 if(tab==='today'){a=a.filter(function(d){var ds=d.f.days||[];return !ds.length||ds.indexOf(dn)>=0;});h+='<div class="grp">'+esc(fmtLong(today()))+'</div>';}
 if(!a.length)return h+emptyHtml(tab==='today'?'Nothing scheduled today':'No blocks yet','Add your day block by block: arrival, circle, centers, lunch, recess, nap, dismissal.');
 return h+a.map(function(d){var on=tab==='today'&&d.f.start<=nt&&(d.f.end?nt<d.f.end:false);return rowHtml(s,d,{now:on});}).join('');}

/* students */
function studentsView(s){var a=docs('students').sort(byName),h='<div class="bar">'+addBtn(s,'Add a student')+'<span class="grow"></span><span class="hint">First names only</span></div>';
 if(!a.length)return h+emptyHtml('No students yet','Add each child you support. Their names fill the pickers in IEP Notes, Behavior, Care Log and Communication.');
 return h+a.map(function(d){return rowHtml(s,d,{av:1});}).join('');}

/* sub & emergency: built-in topics have fixed ids so phone and Mac never duplicate them */
function subTopics(){var out=[];SUB_TOPICS.forEach(function(t,i){var id='prek_sub_t'+(i+1),d=DB[id];if(d&&d.hidden)return;out.push(d||{id:id,sec:'sub',f:{topic:t,details:''},builtin:1});});
 docs('sub').forEach(function(d){if(!/^prek_sub_t\d+$/.test(d.id))out.push(d);});return out;}
function subView(s){var h='<div class="bar">'+addBtn(s,'Add a topic')+'<span class="grow"></span><button class="ghost" data-act="print">'+ic('print')+'Print for a sub</button></div>';
 return h+subTopics().map(function(d){return rowHtml(s,d);}).join('');}
function printSub(){var h='<h1>Sub & Emergency Plans</h1>';subTopics().forEach(function(d){h+='<h3>'+esc(d.f.topic)+'</h3><p>'+(d.f.details?esc(d.f.details):'—')+'</p>';});$('#printout').innerHTML=h;window.print();}

/* to-do */
function todoView(s,tab){if(tab!=='open'&&tab!=='done')tab='open';var all=docs('todo'),a=all.filter(function(d){return tab==='done'?!!d.f.done:!d.f.done;});
 a.sort(function(x,y){if(tab==='done')return (y.f.doneAt||y.updated||0)-(x.f.doneAt||x.updated||0);var p=x.f.due||'9999',q=y.f.due||'9999';return p<q?-1:p>q?1:(x.created||0)-(y.created||0);});
 var h='<div class="bar">'+tabsHtml(s,tab)+'<span class="grow"></span>'+(tab==='done'&&a.length?'<button class="ghost" data-act="cleardone">Clear done</button>':'')+addBtn(s,'Add a to-do')+'</div>';
 if(!a.length)return h+emptyHtml(tab==='done'?'Nothing checked off yet':'All caught up!',tab==='done'?'':'Add prep, copies and supplies to get.');
 return h+a.map(function(d){return rowHtml(s,d);}).join('');}

/* centers */
function centersView(s){var a=docs('centers').sort(byDateDesc),h='<div class="bar">'+addBtn(s,'Plan a center',{weekOf:monday()})+'</div>';
 if(!a.length)return h+emptyHtml('No centers planned yet','Plan each center for the week and check it off when it is prepped.');
 var lw='';a.forEach(function(d){if(d.f.weekOf!==lw){lw=d.f.weekOf;h+='<div class="grp">Week of '+esc(fmtMD(lw))+(lw===monday()?' · this week':'')+'</div>';}h+=rowHtml(s,d);});return h;}

/* communication */
function commView(s,tab){if(tab!=='all'&&tab!=='open')tab='all';var a=filt(s,docs('comm'));if(tab==='open')a=a.filter(function(d){return d.f.follow&&!d.f.done;});a.sort(byDateDesc);
 var h='<div class="bar">'+tabsHtml(s,tab)+'<span class="grow"></span>'+addBtn(s,'Log a conversation')+'</div>'+childChips(s);
 if(!a.length)return h+emptyHtml(tab==='open'?'No follow-ups waiting':'No conversations logged yet','Jot down notes home, calls and chats with the lead teacher.');
 return h+a.map(function(d){return rowHtml(s,d);}).join('');}

/* ---------- forms ---------- */
var FORM=null;
function defVal(fl){if(fl.def==='today')return today();if(fl.def==='now')return nowTime();if(fl.t==='kids'||fl.t==='days')return [];if(fl.t==='check')return false;return '';}
function openForm(secId,id,preset){if(secId==='lib')return libForm(id,preset||{});var s=SM[secId];if(!s||!s.fields)return;var doc=id?(DB[id]||(secId==='sub'?subTopics().filter(function(d){return d.id===id;})[0]:null)):null;
 if(id&&!doc){toast('That entry was removed');return;}
 var f={};s.fields.forEach(function(fl){f[fl.k]=doc&&doc.f[fl.k]!=null?doc.f[fl.k]:defVal(fl);});
 if(!doc){if(s.id==='weekly'&&!preset.weekOf)f.weekOf=UI.wk||monday();if(s.id==='weekly'&&!preset.day){var di=(new Date().getDay()+6)%7;f.day=DAYS5[Math.min(di,4)];}
  if(s.id==='centers'&&!preset.weekOf)f.weekOf=monday();if(s.childFilter&&UI['cf_'+s.id])f.child=UI['cf_'+s.id];
  for(var k in preset)f[k]=preset[k];}
 FORM={s:s,id:doc?doc.id:null,doc:doc,f:f};
 var title=doc?(s.id==='students'?f.name:s.id==='sub'?f.topic:'Edit · '+s.title):(s.id==='students'?'New student':'New · '+s.title);
 var h='<div class="sh-h" style="'+vars(s)+'"><div class="badge">'+s.ini+'</div><h2>'+esc(title)+'</h2><button class="x" data-act="close" aria-label="Close">×</button></div><div class="sh-b" style="'+vars(s)+'">';
 if(doc&&s.id==='students')h+=kidLinks(f.name);
 if(s.id==='students')FORM.f.color=rlColorKey(doc&&doc.f.color);
 var fl=s.fields,i=0;while(i<fl.length){if(fl[i].half&&fl[i+1]&&fl[i+1].half){h+='<div class="two">'+fieldHtml(fl[i],f)+fieldHtml(fl[i+1],f)+'</div>';i+=2;if(s.id==='students'&&i===2)h+=stColorFld(FORM.f.color);}else{h+=fieldHtml(fl[i],f);i++;}}
 h+='</div><div class="sh-f" style="'+vars(s)+'">'+(doc?'<button class="btn del" data-act="delete">Delete</button>':'')+'<span class="grow"></span><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="save">Save</button></div>';
 var sh=$('#sheet');sh.setAttribute('style',vars(s));sh.innerHTML=h;sh.classList.add('on');sh.setAttribute('aria-hidden','false');$('#shade').classList.add('on');document.body.style.overflow='hidden';document.body.classList.add('sheeton');
 if(!doc&&window.innerWidth>700){var fi=$('.sh-b input[type=text],.sh-b textarea',sh);if(fi)setTimeout(function(){fi.focus();},60);}}
function kidLinks(n){var c={iep:0,behavior:0,care:0,comm:0};['iep','behavior','care','comm'].forEach(function(k){c[k]=docs(k).filter(function(d){return d.f.child===n;}).length;});
 return '<div class="chips">'+['iep','behavior','care','comm'].map(function(k){return '<button class="chip" data-kid="'+k+'|'+esc(n)+'">'+esc(SM[k].tile)+' · '+c[k]+'</button>';}).join('')+'</div>';}
function fieldHtml(fl,f){var v=f[fl.k],lab='<span>'+esc(fl.l)+(fl.opt?' <em>(optional)</em>':'')+'</span>',id='f_'+fl.k,h='';
 switch(fl.t){
 case 'text':h='<label class="fld" data-f="'+fl.k+'">'+lab+'<input type="text" id="'+id+'" value="'+esc(v)+'" placeholder="'+esc(fl.ph||'')+'"'+(fl.k==='name'?' autocapitalize="words" autocomplete="off"':'')+'></label>';break;
 case 'long':h='<label class="fld" data-f="'+fl.k+'">'+lab+'<textarea id="'+id+'" rows="3" placeholder="'+esc(fl.ph||'')+'">'+esc(v)+'</textarea></label>';break;
 case 'date':h='<label class="fld" data-f="'+fl.k+'">'+lab+'<input type="date" id="'+id+'" value="'+esc(v)+'"></label>';break;
 case 'time':h='<label class="fld" data-f="'+fl.k+'">'+lab+'<input type="time" id="'+id+'" value="'+esc(v)+'"></label>';break;
 case 'select':h='<label class="fld" data-f="'+fl.k+'">'+lab+'<select id="'+id+'"><option value="">—</option>'+fl.opts.map(function(o){return '<option'+(o===v?' selected':'')+'>'+esc(o)+'</option>';}).join('')+(v&&fl.opts.indexOf(v)<0?'<option selected>'+esc(v)+'</option>':'')+'</select></label>';break;
 case 'pick':h='<div class="fld" data-f="'+fl.k+'">'+lab+'<div class="pick" data-pick="'+fl.k+'">'+fl.opts.map(function(o){return '<button type="button" class="'+(o===v?'on':'')+'" data-val="'+esc(o)+'">'+esc(o)+'</button>';}).join('')+'</div></div>';break;
 case 'mood':h='<div class="fld" data-f="'+fl.k+'">'+lab+'<div class="pick moods" data-pick="'+fl.k+'">'+MOODS.map(function(o){return '<button type="button" class="'+(o===v?'on':'')+'" data-val="'+o+'">'+o+'</button>';}).join('')+'</div></div>';break;
 case 'days':h='<div class="fld" data-f="'+fl.k+'">'+lab+'<div class="pick" data-multi="'+fl.k+'">'+['Mon','Tue','Wed','Thu','Fri'].map(function(o){return '<button type="button" class="'+((v||[]).indexOf(o)>=0?'on':'')+'" data-val="'+o+'">'+o+'</button>';}).join('')+'</div>'+(fl.hint?'<div class="hint">'+esc(fl.hint)+'</div>':'')+'</div>';break;
 case 'child':case 'kids':var st=students();if(v&&fl.t==='child'&&st.indexOf(v)<0)st.push(v);if(fl.t==='kids')(v||[]).forEach(function(n){if(st.indexOf(n)<0)st.push(n);});
  if(!st.length){h='<label class="fld" data-f="'+fl.k+'">'+lab+'<input type="text" id="'+id+'" data-kidtext="'+fl.t+'" value="'+esc(fl.t==='kids'?(v||[]).join(', '):v)+'" placeholder="First name"><div class="hint">Tip: add your kids in Students and their names show up here as buttons.</div></label>';break;}
  h='<div class="fld" data-f="'+fl.k+'">'+lab+'<div class="pick" '+(fl.t==='kids'?'data-multi':'data-pick')+'="'+fl.k+'">'+(fl.t==='kids'?['Whole class','Small group'].concat(st):st.concat(fl.k==='child'&&!fl.req?[]:[])).map(function(n){var on=fl.t==='kids'?(v||[]).indexOf(n)>=0:n===v;return '<button type="button" class="'+(on?'on':'')+stKC(n)+'" data-val="'+esc(n)+'"'+stKS(n)+'>'+stKD(n)+esc(n)+'</button>';}).join('')+'</div></div>';break;
 case 'check':h='<div class="fld" data-f="'+fl.k+'"><button type="button" class="cbox" data-cbox="'+fl.k+'"><span class="ck'+(v?' on':'')+'">'+ic('check',3)+'</span>'+esc(fl.l)+'</button></div>';break;}
 return h;}
function readForm(){var s=FORM.s,f=FORM.f,sh=$('#sheet');s.fields.forEach(function(fl){var el=$('#f_'+fl.k,sh);
 if(el){var v=el.value;if(el.getAttribute('data-kidtext')==='kids')v=v.split(',').map(function(x){return x.trim();}).filter(Boolean);else if(typeof v==='string'&&fl.t!=='long')v=v.trim();f[fl.k]=v;}});return f;}
function saveForm(){if(FORM&&FORM.lib){if(!FORM.view)libSave();return;}var s=FORM.s,f=readForm(),bad=[];$$('.fld.err',$('#sheet')).forEach(function(e){e.classList.remove('err');});
 s.fields.forEach(function(fl){var v=f[fl.k];if(fl.req&&(v==null||v===''||(Array.isArray(v)&&!v.length)))bad.push(fl);});
 if(bad.length){bad.forEach(function(fl){var e=$('[data-f="'+fl.k+'"]',$('#sheet'));if(e)e.classList.add('err');});toast('Please fill in: '+bad.map(function(x){return x.l;}).join(', '));return;}
 if(s.id==='weekly'||s.id==='centers')f.weekOf=monday(f.weekOf);
 if(s.id==='students'){var dup=docs('students').filter(function(d){return d.id!==FORM.id&&String(d.f.name).toLowerCase()===String(f.name).toLowerCase();});if(dup.length){toast('There is already a student named '+f.name);return;}}
 if(s.id==='students'&&!rlColorKey(f.color))delete f.color;
 if(s.id==='weekly'){var ex=docs('weekly').filter(function(d){return d.id!==FORM.id&&d.f.weekOf===f.weekOf&&d.f.day===f.day;})[0];if(ex){toast(f.day+' already has a plan that week — opening it');var keep=f;closeSheet();openForm('weekly',ex.id);return;}}
 if(s.checkKey&&f[s.checkKey]&&!(FORM.doc&&FORM.doc.f[s.checkKey]))f.doneAt=Date.now();
 var doc=FORM.doc?JSON.parse(JSON.stringify(FORM.doc)):{id:'prek_'+s.id+'_'+uid(),sec:s.id};delete doc.builtin;doc.f=f;
 var isNew=!FORM.doc||FORM.doc.builtin;var renamed=s.id==='students'&&FORM.doc&&FORM.doc.f.name!==f.name?[FORM.doc.f.name,f.name]:null;
 closeSheet();save(doc);if(renamed)renameKid(renamed[0],renamed[1]);toast(isNew?'Saved ✓':'Updated ✓');}
function renameKid(a,b){if(UI.bhKid===a){UI.bhKid=b;saveUI();}['iep','behavior','care','comm','schedule','bhtally'].forEach(function(k){docs(k).forEach(function(d){var ch=false;if(d.f.child===a){d.f.child=b;ch=true;}if(d.f.kids&&d.f.kids.indexOf(a)>=0){d.f.kids=d.f.kids.map(function(x){return x===a?b:x;});ch=true;}if(ch)save(d,true);});});render();}
function deleteForm(){if(FORM&&FORM.lib)return libDelete();var d=FORM.doc,s=FORM.s;if(!d)return;var what=s.id==='students'?d.f.name:s.id==='sub'?d.f.topic:'this entry';
 if(!confirm('Delete '+what+'?'))return;closeSheet();
 if(s.id==='sub'&&/^prek_sub_t\d+$/.test(d.id)){var old=DB[d.id]?JSON.parse(JSON.stringify(DB[d.id])):null;save({id:d.id,sec:'sub',hidden:true,f:{topic:d.f.topic,details:''}});
  toast('Deleted',function(){if(old)save(old);else removeDoc(d.id);});return;}
 var copy=JSON.parse(JSON.stringify(d));removeDoc(d.id);toast('Deleted',function(){save(copy);});}
function closeSheet(nore){var sh=$('#sheet');if(!sh.classList.contains('on'))return;$$('.rlyt,.rlimp',sh).forEach(function(x){x.innerHTML='';});sh.classList.remove('on');sh.classList.remove('wide');sh.setAttribute('aria-hidden','true');$('#shade').classList.remove('on');document.body.style.overflow='';document.body.classList.remove('sheeton');FORM=null;if(document.activeElement)document.activeElement.blur();}

/* ---------- Resource Library (v3, Raindrop-style) ----------
   Files live in Kenzi's school Google Drive folder "📚 Resource Library" (and its subfolders = collections).
   The backend (rlList / rlThumb / rlUpStart / rlUpPart / rlDel / rlNewFolder / rlRename / rlGet / rlOg) only ever
   touches that folder. Favorites, tags and notes for a Drive file are a small doc "prek_rlm_<fileId>" (sec rlm).
   Website links stay prek_lib_… docs (type link, f.col = folder id). Older uploads (type file, bytes in "prekbin")
   still show and open as before. */
var LIB_CATS=['Worksheets','Activities','Songs / Videos','Behavior','Sensory','Printables','Teacher Tips','Other'];
var LIB_MAX=5*1024*1024, LIB_PART=800000, LIB_DELAY=9000;
var LIB={thumbs:{},urls:{},busy:false};
var RL_MAX=100*1024*1024, RL_CHUNK=4*1024*1024, RL_DLMAX=60*1024*1024, LSRL='prek_rl';
var RL={data:null,at:0,loading:null,err:'',th64:{},thBad:{},thQ:[],thBusy:0,up:null};
try{var _rc=JSON.parse(localStorage.getItem(LSRL)||'null');if(_rc&&_rc.files){RL.data=_rc;RL.at=0;}}catch(e){}
function libDocs(){return docs('lib');}
function libHost(u){try{return new URL(u).hostname.replace(/^www\./,'');}catch(e){return '';}}
function libNormUrl(u){u=String(u||'').trim();if(!u)return '';if(!/^[a-z][a-z0-9+.-]*:/i.test(u))u='https://'+u;try{var x=new URL(u);if(!/^https?:$/.test(x.protocol))return '';if(!/\./.test(x.hostname)&&x.hostname!=='localhost')return '';return x.href;}catch(e){return '';}}
function libSize(n){if(!n&&n!==0)return '';return n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';}
function libIsPdf(f){return f&&f.file&&/pdf/i.test(f.file.mime||'');}

/* ---- loading the Drive folder ---- */
function rlLoad(force){if(!K||locked)return Promise.resolve();if(RL.loading)return RL.loading;if(!force&&RL.at&&Date.now()-RL.at<20000)return Promise.resolve();
 RL.loading=api('rlList',[]).then(function(r){RL.loading=null;if(!r||!r.files)throw 'empty';RL.data=r;RL.at=Date.now();RL.err='';RL.thBad={};
   try{localStorage.setItem(LSRL,JSON.stringify(r));}catch(e){}rlRerender();})
 .catch(function(e){RL.loading=null;RL.err=String(e||'offline');RL.at=Date.now();console.warn('rlList',e);rlRerender();});return RL.loading;}
function rlRerender(){if(route().sec==='weekly'&&!$('#sheet.on')&&wkres().length){render();return;}if(route().sec!=='lib')return;if($('#sheet.on'))return;var a=document.activeElement;if(a&&a.id==='libq'){libRefreshList();return;}render();}
function rlRoot(){return RL.data?RL.data.root:'';}
function rlFolders(){var m={};((RL.data&&RL.data.folders)||[]).forEach(function(f){m[f.id]=f;});return m;}
function rlKids(){var k={};((RL.data&&RL.data.folders)||[]).forEach(function(f){(k[f.p]=k[f.p]||[]).push(f);});
 for(var p in k)k[p].sort(function(a,b){var o=['Pre-K','Cricut','Planner'],x=o.indexOf(a.n),y=o.indexOf(b.n);if(x>=0||y>=0)return (x<0?9:x)-(y<0?9:y);return rlNice(a.n).localeCompare(rlNice(b.n));});return k;}
function rlUnder(id){var out={},k=rlKids();(function walk(x){out[x]=1;(k[x]||[]).forEach(function(c){walk(c.id);});})(id);return out;}
function rlNice(n){n=String(n||'');var x=n.replace(/^tf-[a-z]-\d+-/i,'').replace(/_ver_\d+$/i,'');if(x!==n||/^[a-z0-9]+(-[a-z0-9]+){2,}$/.test(x)){x=x.replace(/[-_]+/g,' ').replace(/\b[a-z]/g,function(c){return c.toUpperCase();}).replace(/\b(Eyfs|Apcp|Cvc|Pdf|Ks1|Ks2|Sen|Abc)\b/g,function(w){return w.toUpperCase();});}return x.trim()||n;}
function rlPath(id){var F=rlFolders(),out=[],root=rlRoot(),g=0;while(id&&id!==root&&F[id]&&g++<20){out.unshift(F[id]);id=F[id].p;}return out;}
function rlColName(id){var F=rlFolders();return F[id]?rlNice(F[id].n):'';}

/* ---- types ---- */
var RLT={pdf:{l:'PDF',c:'#F8D9D6',d:'#A2403B'},doc:{l:'Word',c:'#D8E6F8',d:'#2D5C98'},slides:{l:'Slides',c:'#FBE1C9',d:'#A0561C'},sheet:{l:'Sheets',c:'#D5EEDD',d:'#2C7449'},
 img:{l:'Pictures',c:'#E7DFF8',d:'#5B4B8A'},video:{l:'Video',c:'#F7DBEA',d:'#953B67'},audio:{l:'Audio',c:'#D2F0EB',d:'#25756B'},zip:{l:'Zip',c:'#F8EDC4',d:'#86650F'},
 cut:{l:'Cut files',c:'#E0F1D2',d:'#4A7528'},link:{l:'Links',c:'#E9E3F6',d:'#5B4B8A'},other:{l:'Other',c:'#ECE8F2',d:'#5A5470'}};
var RLT_ORDER=['pdf','doc','slides','sheet','img','video','audio','zip','cut','link','other'];
function rlExt(n){var m=/\.([a-z0-9]{1,6})$/i.exec(String(n||''));return m?m[1].toLowerCase():'';}
function rlGroup(mime,name){var e=rlExt(name);mime=String(mime||'');
 if(/pdf/.test(mime)||e==='pdf')return 'pdf';
 if(/google-apps\.document|wordprocessing|msword|opendocument\.text|rtf/.test(mime)||/^(docx?|odt|rtf|pages|txt)$/.test(e))return 'doc';
 if(/google-apps\.presentation|presentation|powerpoint/.test(mime)||/^(pptx?|odp|key|pps|ppsx)$/.test(e))return 'slides';
 if(/google-apps\.spreadsheet|spreadsheet|excel|csv/.test(mime)||/^(xlsx?|ods|csv|numbers)$/.test(e))return 'sheet';
 if(/^(svg|dxf|studio3?|eps|ai|pcs)$/.test(e)||/svg/.test(mime))return 'cut';
 if(/^image\//.test(mime)||/google-apps\.drawing/.test(mime))return 'img';
 if(/^video\//.test(mime)||/google-apps\.video/.test(mime))return 'video';
 if(/^audio\//.test(mime))return 'audio';
 if(/zip|compressed|x-rar|x-7z|x-tar|gzip/.test(mime)||/^(zip|rar|7z|tar|gz)$/.test(e))return 'zip';
 return 'other';}
function rlBadge(mime,name,g){var e=rlExt(name);if(/google-apps\.document/.test(mime))return 'DOC';if(/google-apps\.presentation/.test(mime))return 'SLIDES';if(/google-apps\.spreadsheet/.test(mime))return 'SHEET';
 if(g==='link')return 'LINK';if(e&&e.length<=5)return e.toUpperCase();return RLT[g].l.toUpperCase();}
var RLG={pdf:'<path d="M20 40h24M20 47h24M20 54h16"/>',doc:'<path d="M20 38h24M20 44h24M20 50h24M20 56h14"/>',slides:'<rect x="18" y="36" width="28" height="19" rx="2.5"/><path d="M28 60h8M32 55v5"/>',
 sheet:'<rect x="18" y="36" width="28" height="22" rx="2"/><path d="M18 43.5h28M18 51h28M27.5 36v22"/>',img:'<rect x="18" y="36" width="28" height="22" rx="2.5"/><circle cx="26" cy="43" r="2.6"/><path d="m19 56 8-7 6 5 4-3 8 6"/>',
 video:'<rect x="18" y="37" width="28" height="20" rx="3"/><path d="m29 42 7 5-7 5z"/>',audio:'<path d="M28 55V40l12-3v15"/><circle cx="25" cy="55" r="3.2"/><circle cx="37" cy="52" r="3.2"/>',
 zip:'<path d="M32 30v4M32 37v4M32 44v4"/><rect x="28" y="49" width="8" height="9" rx="2"/>',cut:'<circle cx="24" cy="51" r="4"/><circle cx="24" cy="39" r="4"/><path d="m27 41 17 13M27 49l17-13"/>',
 link:'<path d="M29 48a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-1 1"/><path d="M35 42a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l1-1"/>',other:'<path d="M20 40h24M20 47h18"/>'};
function rlIconTile(g,badge){var t=RLT[g]||RLT.other;
 return '<span class="rlic" style="--tc:'+t.c+';--td:'+t.d+'"><svg viewBox="0 0 64 76" aria-hidden="true"><path d="M10 6h30l14 14v46a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4z" fill="#fff" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M40 6v10a4 4 0 0 0 4 4h10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">'+(RLG[g]||RLG.other)+'</g></svg><b>'+esc(badge)+'</b></span>';}

/* ---- one list of everything ---- */
function rlMeta(fid){var d=DB['prek_rlm_'+fid];return d&&!d.hidden?d.f||{}:{};}
function rlTitle(n){return String(n||'').replace(/\.[a-z0-9]{1,6}$/i,'').replace(/_/g,' ').trim()||String(n||'');}
function rlItems(){var out=[];
 ((RL.data&&RL.data.files)||[]).forEach(function(x){var m=rlMeta(x.id),g=rlGroup(x.m,x.n);
  out.push({k:'d',id:x.id,key:'d:'+x.id,title:rlTitle(x.n),name:x.n,mime:x.m,size:x.s,t:Date.parse(x.c||x.t)||0,col:x.p,th:x.th,v:x.v,own:x.own,g:g,badge:rlBadge(x.m,x.n,g),fav:!!m.fav,tags:m.tags||[],notes:m.notes||'',color:rlColorKey(m.color),raw:x});});
 libDocs().forEach(function(d){var f=d.f||{};if(f.type==='file'){var mm=f.file||{},g2=libIsPdf(f)?'pdf':'img';
   out.push({k:'f',id:d.id,key:'f:'+d.id,title:f.title||mm.name||'File',name:mm.name||'',mime:mm.mime,size:mm.size,t:d.created||0,col:f.col||'',cat:f.cat||'',g:g2,badge:g2==='pdf'?'PDF':(rlExt(mm.name)||'IMG').toUpperCase(),fav:!!f.fav,tags:f.tags||[],notes:f.notes||'',color:rlColorKey(f.color),file:mm,doc:d});}
  else{var host=libHost(f.url),yv=ytVid(f.url);out.push({k:'l',id:d.id,key:'l:'+d.id,title:f.title||host||'Link',url:f.url,host:host,cover:f.cover||'',t:d.created||0,col:f.col||'',cat:f.cat||'',g:yv?'video':'link',badge:yv?'▶ VIDEO':'LINK',yt:yv,fav:!!f.fav,tags:f.tags||[],notes:f.notes||'',color:rlColorKey(f.color),doc:d});}});
 rlMarkDups(out);rlInherit(out);return out;}
/* v5: duplicates = same Drive md5Checksum when known, else same name + same size (>0); links = same address */
function rlDupKey(i){if(i.k==='d'){if(i.raw&&i.raw.h)return 'h:'+i.raw.h;return i.size>0?'n:'+String(i.name).toLowerCase()+'|'+i.size:'';}
 if(i.k==='l'&&i.yt)return 'yt:'+i.yt;
 if(i.k==='l'){var u=String(libNormUrl(i.url)||i.url||'').toLowerCase().replace(/^https?:\/\/(www\.)?/,'').replace(/[\/#?]+$/,'');return u?'u:'+u:'';}
 if(i.k==='f'&&i.file&&i.file.size)return 'n:'+String(i.name).toLowerCase()+'|'+i.file.size;return '';}
function rlMarkDups(out){var g={};out.forEach(function(i){var k=rlDupKey(i);i.dk=k;if(k)(g[k]=g[k]||[]).push(i);});
 out.forEach(function(i){i.dup=!!(i.dk&&g[i.dk].length>1);});}
/* upload warning: same name + same size already in the library */
function rlHaveAlready(f){var n=String(f.name).toLowerCase();return ((RL.data&&RL.data.files)||[]).filter(function(x){return String(x.n).toLowerCase()===n&&Number(x.s)===f.size;})[0]||null;}
function rlColOf(it){return it.col&&rlFolders()[it.col]?it.col:'';}
function rlMatch(it,q){if(!q)return true;var h=[it.title,it.name,it.url,it.notes,it.cat,(it.tags||[]).join(' '),RLT[it.g].l,it.badge,rlColName(it.col),it.host,it.ec?rlColorName(it.ec)+' '+RLCM[it.ec].l:''].join(' ').toLowerCase();
 return q.toLowerCase().split(/\s+/).filter(Boolean).every(function(w){return h.indexOf(w)>=0;});}
function rlScope(all){var c=UI.rlCol||'';if(c==='fav')return all.filter(function(i){return i.fav;});if(c==='unsorted')return all.filter(function(i){return !rlColOf(i);});
 if(c&&rlFolders()[c]){var u=rlUnder(c);return all.filter(function(i){return u[i.col];});}return all;}
function rlFiltered(){var all=rlItems(),a=rlScope(all),ty=UI.rlType||'',q=UI.libQ||'';
 var fc=UI.rlColor||'';a=a.filter(function(i){return (!ty||(ty==='dup'?i.dup:i.g===ty))&&(!fc||i.ec===fc)&&rlMatch(i,q);});var s=UI.rlSort||'new';
 a.sort(function(x,y){if(ty==='dup'&&x.dk!==y.dk)return x.dk<y.dk?-1:1;if(UI.libFav&&x.fav!==y.fav)return x.fav?-1:1;if(s==='az')return x.title.localeCompare(y.title,undefined,{numeric:true});if(s==='old')return x.t-y.t;return y.t-x.t||x.title.localeCompare(y.title);});return a;}
function rlCount(){return rlItems().length;}

/* ---- the page ---- */
function libView(s){var c=UI.rlCol||'';if(c&&c!=='fav'&&c!=='unsorted'&&RL.data&&!rlFolders()[c]){UI.rlCol='';c='';}
 setTimeout(function(){rlLoad(false);},0);
 var v=UI.rlView||'cards';
 var h='<div class="bar rlbar">'+
  '<button class="add" data-rlup="1">'+ic('up',2.4)+'Upload files</button>'+
  '<button class="ghost" data-new="lib" data-preset="'+esc(JSON.stringify({type:'link'}))+'">'+ic('link')+'Add a link</button>'+
  '<span class="grow"></span>'+
  '<div class="tabs rlviews" role="group" aria-label="View">'+[['cards','Cards','grid'],['mood','Moodboard','mood'],['list','List','list']].map(function(x){return '<button class="'+(v===x[0]?'on':'')+'" data-rlview="'+x[0]+'" aria-pressed="'+(v===x[0])+'" title="'+x[1]+'">'+ic(x[2])+'<span>'+x[1]+'</span></button>';}).join('')+'</div></div>';
 h+='<div class="rlwrap"><aside class="rlside'+(UI.rlSide?' open':'')+'" aria-label="Collections">'+rlSideHtml()+'</aside><div class="rlmain">';
 h+='<div class="rltools">'+rlScopeBtn()+
  '<label class="srch">'+ic('search')+'<input type="search" id="libq" placeholder="Search your library…" value="'+esc(UI.libQ||'')+'" autocomplete="off" aria-label="Search the library"></label>'+
  '<label class="rlsort"><span class="sr">Sort</span><select id="rlsort" aria-label="Sort">'+[['new','Newest'],['old','Oldest'],['az','A – Z']].map(function(o){return '<option value="'+o[0]+'"'+((UI.rlSort||'new')===o[0]?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></label></div>';
 h+='<div id="liblist">'+libRows()+'</div></div></div>';
 return h;}
function rlScopeName(){var c=UI.rlCol||'';if(c==='fav')return 'Favorites';if(c==='unsorted')return 'Unsorted';return c?rlColName(c)||'Collection':'All resources';}
function rlSideHtml(){var all=rlItems(),k=rlKids(),root=rlRoot(),c=UI.rlCol||'';
 var cnt={};all.forEach(function(i){var id=rlColOf(i);var g=0;var F=rlFolders();while(id&&g++<25){cnt[id]=(cnt[id]||0)+1;id=F[id]?F[id].p:'';}});
 var fav=all.filter(function(i){return i.fav;}).length,uns=all.filter(function(i){return !rlColOf(i);}).length;
 var h='<div class="rlsh">Library</div>'+
  rlNav('',ic('book'),'All resources',all.length,!c)+rlNav('fav',ic('star'),'Favorites',fav,c==='fav')+(uns?rlNav('unsorted',ic('inbox'),'Unsorted',uns,c==='unsorted'):'');
 h+='<div class="rlsh">Collections</div><div class="rltree">';
 /* v5: full nested tree (any depth), Raindrop-style. Caret at every level with children; open state in UI.rlOpen2; selecting a folder opens its parents (rlReveal). */
 if(!UI.rlOpen2){UI.rlOpen2={};rlReveal(c);}
 var open2=UI.rlOpen2,cur=c&&c!=='fav'&&c!=='unsorted'?rlPath(c).map(function(p){return p.id;}):[];
 function branch(pid,depth){(k[pid]||[]).forEach(function(f){var kids=(k[f.id]||[]).length,isOpen=kids&&!!open2[f.id],on=c===f.id,inn=!on&&!isOpen&&cur.indexOf(f.id)>=0,nm=rlNice(f.n);
   h+='<div class="rln'+(on?' on':'')+(inn?' in':'')+'" style="--dep:'+depth+'" data-rlnode="'+f.id+'" data-rldrop="'+f.id+'">'+(kids?'<button class="rltw'+(isOpen?' open':'')+'" data-rltw="'+f.id+'" aria-expanded="'+(isOpen?'true':'false')+'" aria-label="'+(isOpen?'Hide':'Show')+' folders inside '+esc(nm)+'">'+ic('chev')+'</button>':'<i class="rltw0"></i>')+
    '<button class="rlnb" data-rlcol="'+f.id+'" title="'+esc(nm)+'"'+(on?' aria-current="true"':'')+'><span class="rlfi">'+rlFIcon(f,depth)+'</span><span class="rlnm">'+esc(nm)+'</span><span class="rlct">'+(cnt[f.id]||0)+'</span></button><button class="rlfmb" data-rlfcol="'+f.id+'" aria-label="Folder color for '+esc(nm)+'" title="Folder color"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button></div>';
   if(isOpen)branch(f.id,depth+1);});}
 if(root)branch(root,0);else h+='<div class="rlnone">'+(RL.err?'Couldn’t reach Google Drive':'Loading collections…')+'</div>';
 h+='</div>'+(root?'<button class="rlnew" data-rlnewcol="1">'+ic('plus',2.4)+'New collection</button>':'');
 return h;}
function rlReveal(id){if(!id||id==='fav'||id==='unsorted')return;UI.rlOpen2=UI.rlOpen2||{};rlPath(id).forEach(function(p){if(p.id!==id)UI.rlOpen2[p.id]=1;});}
function rlSideShow(){var n=document.querySelector('.rlside .rln.on');if(!n)return;var sd=n.closest('.rlside');if(!sd||sd.scrollHeight<=sd.clientHeight)return;var a=n.getBoundingClientRect(),b=sd.getBoundingClientRect();if(a.top<b.top||a.bottom>b.bottom)sd.scrollTop+=a.top-b.top-sd.clientHeight/3;}
function rlEmoji(n,depth){var x=String(n).toLowerCase();if(depth>0)return ic('folder');if(/pre-?k/.test(x))return '🍎';if(/cricut/.test(x))return '✂️';if(/planner/.test(x))return '📒';return ic('folder');}
function rlNav(id,icon,label,n,on){return '<div class="rln top'+(on?' on':'')+'"><i class="rltw0"></i><button class="rlnb" data-rlcol="'+id+'"><span class="rlfi">'+icon+'</span><span class="rlnm">'+esc(label)+'</span><span class="rlct">'+n+'</span></button></div>';}

function libRows(){var c=UI.rlCol||'',F=rlFolders(),a=rlFiltered(),scope=rlScope(rlItems()),ty=UI.rlType||'';
 var h='<div class="rlhead"><div class="rlcrumb">';
 if(c&&F[c]){h+='<button class="lnk" data-rlcol="">All</button>';rlPath(c).forEach(function(p,i,arr){h+='<span class="sep">›</span>'+(i===arr.length-1?'<b class="rlcur">'+rlFIconId(p.id)+esc(rlNice(p.n))+'</b>':'<button class="lnk" data-rlcol="'+p.id+'">'+esc(rlNice(p.n))+'</button>');});
  h+=rlFolderColorBtn(c);
  if(F[c].ren)h+='<button class="rlren" data-rlren="'+c+'" aria-label="Rename this collection" title="Rename">'+ic('pen')+'</button>';}
 else h+='<b>'+esc(rlScopeName())+'</b>';
 h+='<span class="rln2">'+a.length+(a.length===1?' item':' items')+'</span></div>';
 var kids=c&&F[c]?(rlKids()[c]||[]):[];
 if(kids.length)h+='<div class="rlsub">'+kids.map(function(f){return '<button class="rlsubc'+(rlFolderEC(f.id).c?' hascol':'')+'" data-rlcol="'+f.id+'" data-rldrop="'+f.id+'"'+(rlFolderEC(f.id).c?' style="--lc:'+RLCM[rlFolderEC(f.id).c].c+'"':'')+'>'+rlFIcon(f,1)+'<span>'+esc(rlNice(f.n))+'</span></button>';}).join('')+'</div>';
 var types={},dupN=0;scope.forEach(function(i){types[i.g]=(types[i.g]||0)+1;if(i.dup)dupN++;});var tl=RLT_ORDER.filter(function(g){return types[g];});
 if(tl.length>1||ty||dupN)h+='<div class="chips rltypes"><button class="chip'+(!ty?' on':'')+'" data-rltype="">All types</button>'+tl.map(function(g){return '<button class="chip'+(ty===g?' on':'')+'" data-rltype="'+g+'" style="--tc:'+RLT[g].c+';--td:'+RLT[g].d+'"><i class="tdot"></i>'+esc(RLT[g].l)+' · '+types[g]+'</button>';}).join('')+
  (dupN||ty==='dup'?'<button class="chip rldupchip'+(ty==='dup'?' on':'')+'" data-rltype="dup" title="Items that look like the same file twice"><i class="tdot"></i>Duplicates · '+dupN+'</button>':'')+'<button class="chip'+(UI.libFav?' on':'')+'" data-libfav="1" aria-pressed="'+(UI.libFav?'true':'false')+'">★ Favorites first</button></div>';
 h+=rlColorChips(scope);
 h+='</div>';
 if(RL.err&&!RL.data)h+='<div class="rlwarn">Couldn’t reach your Google Drive just now. <button class="lnk" data-rlretry="1">Try again</button></div>';
 if(!RL.data&&!RL.err)return h+'<div class="rlgrid cards">'+[0,1,2,3,4,5].map(function(){return '<div class="rlc sk"><span class="rlcv"></span><span class="rlb"><i></i><i></i></span></div>';}).join('')+'</div>';
 if(!a.length){var q=UI.libQ||'';
  return h+(UI.rlColor&&!q&&!ty?emptyHtml('Nothing with this color here','Tap “All colors”, or pick a color from a card’s ⋯ menu.'):ty==='dup'?emptyHtml('No duplicates here','Nothing in this collection looks like the same file twice.'):q||ty?emptyHtml('Nothing matches','Try another word, or tap “All types”.'):c==='fav'?emptyHtml('No favorites yet','Tap the ☆ on any card to keep it here.'):
   emptyHtml('This collection is empty','Tap “Upload files”, or drop files into this folder in Google Drive — they show up here on their own.'));}
 h+=rlSelBar();var v=UI.rlView||'cards',lim=UI.rlMore||90,more=a.length>lim;a=a.slice(0,lim);
 h+='<div class="rlgrid '+v+'">'+a.map(function(i){return rlCard(i,v);}).join('')+'</div>';
 if(more)h+='<div class="rlmore"><button class="ghost" data-rlmore="1">Show more</button></div>';
 h+='<p class="hint rlnote">Files you put in the “📚 Resource Library” folder in Google Drive (and its folders) show up here automatically.</p>';
 return h;}
function rlCover(i,v){
 if(i.k==='d'){var s=RL.th64[i.id];if(s)return '<img alt="" src="'+s+'" data-rlth="'+i.id+'">';if(i.th&&!RL.thBad[i.id])return '<img alt="" loading="lazy" referrerpolicy="no-referrer" src="'+esc(i.th)+'" data-rlth="'+i.id+'">';return rlIconTile(i.g,i.badge);}
 if(i.k==='f'){var key=i.file&&i.file.key;if(i.g==='img')return '<span class="rlold" data-thumb="'+esc(key||'')+'">'+(LIB.thumbs[key]?'<img alt="" src="'+LIB.thumbs[key]+'">':'')+rlIconTile('img',i.badge)+'</span>';return rlIconTile('pdf','PDF');}
 if(i.yt)return RL.thBad[i.id]?rlIconTile('video','VIDEO'):'<img alt="" loading="lazy" class="rlytimg" src="https://i.ytimg.com/vi/'+esc(i.yt)+'/mqdefault.jpg" data-rlcover="'+i.id+'"><span class="rlplay" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span>';
 if(i.cover&&!RL.thBad[i.id])return '<img alt="" loading="lazy" referrerpolicy="no-referrer" src="'+esc(i.cover)+'" data-rlcover="'+i.id+'">';
 return '<span class="rlsite">'+(i.host?'<img alt="" src="https://www.google.com/s2/favicons?domain='+encodeURIComponent(i.host)+'&amp;sz=128" onerror="this.remove()">':'')+'<b>'+esc((i.host||i.title||'?').charAt(0).toUpperCase())+'</b><small>'+esc(i.host||'')+'</small></span>';}
function rlCard(i,v){var t=RLT[i.g],col=rlColOf(i)?rlColName(i.col):(i.cat||''),star='<button class="rlstar'+(i.fav?' on':'')+'" data-rlstar="'+esc(i.key)+'" aria-label="'+(i.fav?'Remove from favorites':'Add to favorites')+'" aria-pressed="'+i.fav+'">'+ic('star')+'</button>';
 var badge='<span class="rlbadge" style="--tc:'+t.c+';--td:'+t.d+'">'+esc(i.badge)+'</span>'+(i.dup?'<span class="rldup" title="Looks like the same file is in your library more than once">Duplicate</span>':'');
 var del='<button class="rldelb" data-rldel="'+esc(i.key)+'" aria-label="Delete '+esc(i.title)+'" title="Delete">'+ic('trash')+'</button>'+'<button class="rlmenub" data-rlmenu="'+esc(i.key)+'" aria-label="More for '+esc(i.title)+'" aria-haspopup="menu" aria-expanded="false" title="Use this week, move, print…"><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button>',sel=RL.sel[i.key]?' sel':'',selm=RL.sel[i.key]?'<span class="rlselm" aria-hidden="true">'+ic('check',3)+'</span>':'';
 var tags=(i.tags||[]).slice(0,4).map(function(x){return '<span class="rltag">#'+esc(x)+'</span>';}).join('');
 var meta=[col,i.k==='l'?i.host:(i.size?libSize(i.size):'')].filter(Boolean);
 if(v==='list')return '<div class="rlc rlrow'+sel+(i.ec?' hascol'+(i.color?'':' inhcol'):'')+'" draggable="'+(rlCoarse()?'false':'true')+'" data-rlopen="'+esc(i.key)+'" role="button" tabindex="0"'+(sel?' aria-selected="true"':'')+rlColorAttr(i)+'><span class="rlcv">'+rlCover(i,v)+selm+'</span><span class="rlb"><b class="rlt">'+rlColorDot(i)+esc(i.title)+'</b><span class="rlm">'+badge+meta.map(function(m){return '<span>'+esc(m)+'</span>';}).join('<i>·</i>')+'</span>'+(tags?'<span class="rltags">'+tags+'</span>':'')+'</span>'+star+del+'</div>';
 return '<div class="rlc'+sel+(i.ec?' hascol'+(i.color?'':' inhcol'):'')+'" draggable="'+(rlCoarse()?'false':'true')+'" data-rlopen="'+esc(i.key)+'" role="button" tabindex="0"'+(sel?' aria-selected="true"':'')+' style="--tc:'+t.c+';--td:'+t.d+(i.ec?';--lc:'+RLCM[i.ec].c:'')+'"><span class="rlcv">'+rlCover(i,v)+star+del+selm+'</span><span class="rlb"><b class="rlt">'+rlColorDot(i)+esc(i.title)+'</b>'+
  (v==='mood'?'':(i.notes?'<span class="rlx">'+esc(first(i.notes,90))+'</span>':''))+(tags&&v!=='mood'?'<span class="rltags">'+tags+'</span>':'')+
  '<span class="rlm">'+badge+(meta.length?'<span class="rlmc">'+esc(meta.join(' · '))+'</span>':'')+'</span></span></div>';}
function libRefreshList(){var el=$('#liblist');if(el){el.innerHTML=libRows();libThumbs();}}

/* ---- thumbnails: Drive's own picture link first; if it has expired or is blocked, ask the planner server for a copy ---- */
document.addEventListener('error',function(e){var im=e.target;if(!im||im.tagName!=='IMG')return;var id=im.getAttribute('data-rlth');
 if(id){if(RL.th64[id]&&im.src===RL.th64[id])return rlThumbGone(im,id);rlThumbFetch(id,im);return;}
 var lc=im.getAttribute('data-rlcover');if(lc){RL.thBad[lc]=1;var it=rlFind('l:'+lc);if(it&&im.parentNode){var pl=im.parentNode.querySelector('.rlplay');if(pl)pl.remove();im.outerHTML=rlCover(it);}}},true);
function rlThumbGone(im,id){RL.thBad[id]=1;var it=rlFind('d:'+id);if(it&&im.parentNode)im.outerHTML=rlIconTile(it.g,it.badge);}
function rlThumbFetch(id,im){var it=rlFind('d:'+id);if(!it)return;var ck='rt:'+id+'|'+(it.raw&&it.raw.t||'');
 lget(ck).then(function(v){if(v){RL.th64[id]=v;rlThumbSet(id,v);return;}RL.thQ.push({id:id,ck:ck});rlThumbPump();});}
function rlThumbSet(id,v){$$('img[data-rlth="'+id+'"]').forEach(function(im){if(im.src!==v)im.src=v;});}
function rlThumbPump(){while(RL.thBusy<3&&RL.thQ.length){var j=RL.thQ.shift();if(RL.th64[j.id])continue;RL.thBusy++;(function(j){api('rlThumb',[j.id]).then(function(v){RL.thBusy--;
   if(v){RL.th64[j.id]=v;lput(j.ck,v);rlThumbSet(j.id,v);}else $$('img[data-rlth="'+j.id+'"]').forEach(function(im){rlThumbGone(im,j.id);});rlThumbPump();})
  .catch(function(){RL.thBusy--;$$('img[data-rlth="'+j.id+'"]').forEach(function(im){rlThumbGone(im,j.id);});rlThumbPump();});})(j);}}
function rlFind(key){var a=rlItems();for(var i=0;i<a.length;i++)if(a[i].key===key)return a[i];return null;}

/* older uploads kept in "prekbin": memory, then this device's IndexedDB, then one server call */
var _ldb=null;
function lidb(){if(_ldb)return _ldb;_ldb=new Promise(function(res,rej){try{var r=indexedDB.open('prek-files',1);r.onupgradeneeded=function(){r.result.createObjectStore('f');};r.onsuccess=function(){res(r.result);};r.onerror=function(){rej(r.error);};}catch(e){rej(e);}});return _ldb;}
function lget(k){return lidb().then(function(db){return new Promise(function(res){try{var q=db.transaction('f').objectStore('f').get(k);q.onsuccess=function(){res(q.result||null);};q.onerror=function(){res(null);};}catch(e){res(null);}});}).catch(function(){return null;});}
function lput(k,v){return lidb().then(function(db){try{db.transaction('f','readwrite').objectStore('f').put(v,k);}catch(e){}}).catch(function(){});}
function ldel(k){return lidb().then(function(db){try{db.transaction('f','readwrite').objectStore('f').delete(k);}catch(e){}}).catch(function(){});}
var _thBusy=false,_thTried={};
function libThumbs(){var need=$$('[data-thumb]').map(function(e){return e.getAttribute('data-thumb');}).filter(function(k){return k&&!LIB.thumbs[k];});
 if(!need.length||_thBusy)return;_thBusy=true;
 Promise.all(need.map(function(k){return lget('th:'+k).then(function(v){if(v)LIB.thumbs[k]=v;return v?null:k;});})).then(function(miss){
  miss=miss.filter(function(k){return k&&!_thTried[k];});if(!miss.length||!K)return;miss.forEach(function(k){_thTried[k]=1;});
  return api('prekGetThumbs',[miss.slice(0,40)]).then(function(r){for(var k in (r||{}))if(r[k]){LIB.thumbs[k]=r[k];lput('th:'+k,r[k]);}});
 }).catch(function(){}).then(function(){_thBusy=false;$$('[data-thumb]').forEach(function(e){var k=e.getAttribute('data-thumb');if(LIB.thumbs[k]&&!e.querySelector('img'))e.insertAdjacentHTML('afterbegin','<img alt="" src="'+LIB.thumbs[k]+'">');});});}

/* ---- sheets ---- */
function rlSheet(title,body,foot,wide){var s=SM.lib,sh=$('#sheet');
 sh.setAttribute('style',vars(s));sh.className=wide?'wide':'';
 sh.innerHTML='<div class="sh-h" style="'+vars(s)+'"><div class="badge">'+s.ini+'</div><h2 id="libttl">'+esc(title)+'</h2><button class="x" data-act="close" aria-label="Close">×</button></div><div class="sh-b" style="'+vars(s)+'">'+body+'</div><div class="sh-f" style="'+vars(s)+'">'+foot+'</div>';
 sh.classList.add('on');sh.setAttribute('aria-hidden','false');$('#shade').classList.add('on');document.body.style.overflow='hidden';document.body.classList.add('sheeton');}
function rlColOptions(sel,withNone){var k=rlKids(),root=rlRoot(),h=withNone?'<option value=""'+(!sel?' selected':'')+'>No collection</option>':'';
 (function walk(pid,dep){(k[pid]||[]).forEach(function(f){h+='<option value="'+f.id+'"'+(sel===f.id?' selected':'')+'>'+esc(rlPath(f.id).map(function(x){return rlNice(x.n);}).join(' › '))+'</option>';walk(f.id,dep+1);});})(root,0);return h;}
function rlDefaultCol(){var c=UI.rlCol||'';if(c&&rlFolders()[c])return c;var k=rlKids()[rlRoot()]||[];var pk=k.filter(function(f){return /pre-?k/i.test(f.n);})[0];return pk?pk.id:(k[0]?k[0].id:'');}

/* open an item */
function rlOpen(key){var i=rlFind(key);if(!i){toast('That item was removed');return;}
 if(i.k==='f')return libOpen(i.id);
 var t=RLT[i.g],col=rlColOf(i),path=col?rlPath(col).map(function(p){return rlNice(p.n);}).join(' › '):(i.cat||'');
 var big=i.k==='d'?(RL.th64[i.id]&&!i.th?'<img alt="" src="'+RL.th64[i.id]+'">':i.th&&!RL.thBad[i.id]?'<img alt="" src="'+esc(String(i.th).replace(/=s\d+$/,'=s1000'))+'" data-rlth="'+i.id+'">':rlIconTile(i.g,i.badge)):rlCover(i);
 var info='<div class="rlinfo"><span class="rlbadge" style="--tc:'+t.c+';--td:'+t.d+'">'+esc(i.badge)+'</span>'+(path?'<span>'+ic('folder')+esc(path)+'</span>':'')+(i.size?'<span>'+libSize(i.size)+'</span>':'')+(i.k==='l'?'<span>'+esc(i.host)+'</span>':'')+(i.ec?'<span class="rlinfoc">'+rlColorDot(i)+esc(rlColorName(i.ec))+(i.color?'':' <em>(from '+esc(rlColName(i.ecf))+' folder)</em>')+'</span>':'')+'</div>';
 var tags=(i.tags||[]).map(function(x){return '<span class="rltag">#'+esc(x)+'</span>';}).join('');
 if(i.yt)big='<div class="rlyt" data-ytv="'+esc(i.yt)+'"><iframe src="'+ytEmbed(i.yt)+'" title="'+esc(i.title)+'" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>';
 var body='<div class="rlprev'+(i.yt?' ytp':i.g==='img'||i.g==='video'?' pic':'')+'" style="--tc:'+t.c+'">'+big+'</div>'+info+(tags?'<div class="rltags">'+tags+'</div>':'')+(i.notes?'<p class="rlnotes">'+esc(i.notes)+'</p>':'');
 var foot='<button class="btn rlib" data-rledit="'+esc(i.key)+'" aria-label="Edit">'+ic('pen')+'<span class="bl">Edit</span></button><button class="rlstar big'+(i.fav?' on':'')+'" data-rlstar="'+esc(i.key)+'" aria-label="'+(i.fav?'Remove from favorites':'Add to favorites')+'">'+ic('star')+'</button><button class="btn rlib rlwk" data-rlweek="'+esc(i.key)+'" aria-label="Use this week">'+ic('cal')+'<span class="bl">'+(window.innerWidth<700?'This week':'Use this week')+'</span></button><button class="btn rlib" data-rlmove="'+esc(i.key)+'" aria-label="Move to another collection">'+ic('folder')+'<span class="bl">Move</span></button>'+(rlPrintable(i)?'<button class="btn rlib" data-rlprint="'+esc(i.key)+'" aria-label="Print">'+ic('print')+'<span class="bl">Print</span></button>':'')+'<span class="grow"></span>';
 if(i.k==='d'){foot+=(i.size&&i.size<=RL_DLMAX||/google-apps/.test(i.mime)?'<button class="btn rlib" data-rldl="'+i.id+'" aria-label="Download">'+ic('dl')+'<span class="bl">Download</span></button>':'')+'<a class="btn pri" href="'+esc(i.v||('https://drive.google.com/file/d/'+i.id+'/view'))+'" target="_blank" rel="noopener">Open in Drive</a>';}
 else if(i.yt)foot+='<a class="btn pri" href="https://www.youtube.com/watch?v='+esc(i.yt)+'" target="_blank" rel="noopener">Open on YouTube</a>';
 else foot+='<a class="btn pri" href="'+esc(libNormUrl(i.url)||'#')+'" target="_blank" rel="noopener">Open website</a>';
 FORM={s:SM.lib,lib:1,view:1,rl:i.key,id:i.id,f:{}};
 rlSheet(i.title,body,foot,true);}

/* download a Drive file through the planner (so it works without signing in to Google on this device) */
function rlDownload(id,btn){var i=rlFind('d:'+id);if(!i)return;var form=FORM;if(btn){btn.disabled=true;btn.innerHTML='Getting it… 0%';}
 var parts=[],off=0,mime=i.mime,name=i.name,size=i.size||0;
 function step(){return api('rlGet',[id,off,6291456]).then(function(r){parts.push(r.d);mime=r.mime;name=r.name||name;size=r.size||size;var n=Math.floor(r.d.length*3/4)-(r.d.slice(-2)==='=='?2:r.d.slice(-1)==='='?1:0);off+=n;
   if(btn)btn.innerHTML='Getting it… '+(size?Math.min(99,Math.round(100*off/size)):50)+'%';if(r.done||!n)return;return step();});}
 step().then(function(){var bytes=parts.map(function(p){var b=atob(p),u=new Uint8Array(b.length);for(var k=0;k<b.length;k++)u[k]=b.charCodeAt(k);return u;});
   var blob=new Blob(bytes,{type:mime||'application/octet-stream'}),u=URL.createObjectURL(blob);if(btn){btn.disabled=false;btn.innerHTML=ic('dl')+'<span class="bl">Download</span>';}
   var fl=null;try{fl=new File([blob],name,{type:mime});}catch(e){}
   if(fl&&/iPhone|iPad|iPod/.test(navigator.userAgent)&&navigator.canShare&&navigator.canShare({files:[fl]})){navigator.share({files:[fl],title:i.title}).catch(function(){});return;}
   var a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){a.remove();URL.revokeObjectURL(u);},4000);toast('Downloaded ✓');})
 .catch(function(e){if(btn){btn.disabled=false;btn.innerHTML=ic('dl')+'<span class="bl">Download</span>';}toast('Couldn’t download that right now — try “Open in Drive”');console.warn('dl',e);});}

/* edit a Drive file: name (renames it in Drive), tags, notes, favorite */
function rlEdit(key){var i=rlFind(key);if(!i)return;if(i.k!=='d'){closeSheet();return libForm(i.id,{});}
 var ext=rlExt(i.name),base=ext?i.name.slice(0,-(ext.length+1)):i.name;
 FORM={s:SM.lib,lib:1,mode:'dedit',key:key,id:i.id,f:{fav:i.fav,color:i.color||''}};
 var body='<label class="fld" data-f="title"><span>Name</span><span class="rlnamebox"><input type="text" id="l_title" value="'+esc(base)+'">'+(ext?'<em>.'+esc(ext)+'</em>':'')+'</span></label>'+
  '<div class="fld"><span>Collection</span><div class="rlro">'+ic('folder')+esc(rlPath(i.col).map(function(p){return rlNice(p.n);}).join(' › ')||'Resource Library')+'</div><button type="button" class="btn rlmvbtn" data-rlmove="'+esc(key)+'">'+ic('folder')+'Move to…</button></div>'+
  '<div class="fld rlcolfld"><span>Color label <em>(optional)</em></span>'+rlSwatches(i.color,'data-rlcolform')+'</div>'+
  '<label class="fld" data-f="tags"><span>Tags <em>(optional, separate with commas)</em></span><input type="text" id="l_tags" value="'+esc((i.tags||[]).join(', '))+'" placeholder="letters, counting, fine motor"></label>'+
  '<label class="fld" data-f="notes"><span>Notes <em>(optional)</em></span><textarea id="l_notes" rows="3" placeholder="How I use it, which centers it fits…">'+esc(i.notes)+'</textarea></label>'+
  '<div class="fld"><button type="button" class="cbox" data-cbox="fav"><span class="ck'+(i.fav?' on':'')+'">'+ic('check',3)+'</span>Favorite ★</button></div>';
 var foot='<button class="btn del" data-act="delete">Delete</button>'+'<span class="grow"></span><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="save" id="l_save">Save</button>';
 rlSheet('Edit · '+i.badge,body,foot);
 if(!i.own)$('.sh-b').insertAdjacentHTML('beforeend','<div class="hint">This file is kept in your school Google Drive. Deleting it here moves it out of your library into a hidden “🗑 Removed” folder — empty it in Drive anytime.</div>');}
function rlEditSave(){var i=rlFind(FORM.key);if(!i){closeSheet();return;}var ext=rlExt(i.name),nb=$('#l_title').value.trim(),tags=$('#l_tags').value.split(',').map(function(x){return x.trim().replace(/^#/,'');}).filter(Boolean).slice(0,12),notes=$('#l_notes').value,fav=!!FORM.f.fav;
 if(!nb){$('[data-f="title"]').classList.add('err');toast('Please give it a name');return;}
 var newName=nb+(ext?'.'+ext:''),p=Promise.resolve();
 rlSetMeta(i.id,{fav:fav,tags:tags,notes:notes,color:rlColorKey(FORM.f.color)});
 if(newName!==i.name){var raw=i.raw;p=api('rlRename',[i.id,newName]).then(function(){raw.n=newName;rlCacheSave();}).catch(function(){toast('Saved, but couldn’t rename it in Drive');});}
 closeSheet();p.then(function(){render();});toast('Updated ✓');}
function rlCacheSave(){try{localStorage.setItem(LSRL,JSON.stringify(RL.data));}catch(e){}}
function rlSetMeta(fid,f){var id='prek_rlm_'+fid,d=DB[id]?JSON.parse(JSON.stringify(DB[id])):{id:id,sec:'rlm',f:{}};d.f=d.f||{};for(var k in f)d.f[k]=f[k];
 if(!d.f.color)delete d.f.color;if(!d.f.fav&&!(d.f.tags||[]).length&&!d.f.notes&&!d.f.color){if(DB[id])removeDoc(id);return;}save(d,true);}
function rlDeleteDrive(){if(FORM&&FORM.key)rlAskDelete(FORM.key);}
/* v5: delete any item, with a confirm. Never permanently deletes: planner-uploaded Drive files -> Drive trash; school-owned -> hidden '🗑 Removed' folder; links/old uploads -> removed with Undo */
function rlAskDelete(key){var i=rlFind(key);if(!i){toast('That item was removed');return;}
 if(i.k!=='d'){var d=DB[i.id];if(!d)return;if(!confirm('Delete “'+i.title+'”?\n\nIt comes out of your Resource Library. You can tap Undo right after.'))return;closeSheet();var copy=JSON.parse(JSON.stringify(d));removeDoc(d.id);
  if(copy.f.file&&copy.f.file.key)libQueueDel(copy.f.file.key,copy.f.file.parts);render();toast('Deleted',function(){save(copy);render();});return;}
 var msg=i.own?'Delete “'+i.title+'”?\n\nIt moves to the Google Drive trash, where you can still restore it for 30 days.':
  'Delete “'+i.title+'”?\n\nThis file belongs to your school Drive, so it will be moved out of your library into a hidden “🗑 Removed” folder — empty it in Drive anytime.';
 if(!confirm(msg))return;
 var btn=$('[data-act=delete]');if(btn){btn.disabled=true;btn.textContent='Deleting…';}
 $$('[data-rlopen="'+key+'"]').forEach(function(c){c.classList.add('gone');});
 api('rlDel',[i.id]).then(function(r){if(r==='notowner'){toast('Couldn’t move that school file — open it in Drive to remove it');if(btn){btn.disabled=false;btn.textContent='Delete';}$$('.rlc.gone').forEach(function(c){c.classList.remove('gone');});return;}
  RL.data.files=RL.data.files.filter(function(x){return x.id!==i.id;});rlCacheSave();if(DB['prek_rlm_'+i.id])removeDoc('prek_rlm_'+i.id);closeSheet();render();
  toast(r==='moved'?'Moved out of your library — empty it in Drive anytime':'Moved to the Drive trash');})
 .catch(function(){if(btn){btn.disabled=false;btn.textContent='Delete';}$$('.rlc.gone').forEach(function(c){c.classList.remove('gone');});toast('Couldn’t delete it right now');});}

/* ---- upload any file type into a collection (Drive folder) ---- */
function rlUploadForm(files){if(!RL.data){toast('Still loading your Drive folders — one moment');rlLoad(true);return;}
 FORM={s:SM.lib,lib:1,mode:'upload',files:[],f:{}};
 var body='<label class="rldrop" id="rldrop"><input type="file" id="rlfiles" multiple><span class="rldi">'+ic('up',2)+'</span><b>Choose files</b><small>or drag them here · any kind of file (Word, PowerPoint, PDF, zip, pictures, videos…) · up to 100 MB each</small></label>'+
  '<div class="rlqueue" id="rlqueue"></div>'+
  '<label class="fld"><span>Save to collection</span><select id="rlcol">'+rlColOptions(rlDefaultCol())+'</select></label>'+
  '<label class="fld"><span>Tags <em>(optional, for all of these files)</em></span><input type="text" id="l_tags" placeholder="christmas, counting, centers"></label>';
 var foot='<span class="grow"></span><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="save" id="l_save" disabled>Upload</button>';
 rlSheet('Upload files',body,foot);
 var fi=$('#rlfiles');fi.onchange=function(){rlAddFiles(fi.files);fi.value='';};
 if(files&&files.length)rlAddFiles(files);}
function rlAddFiles(list){if(!FORM||FORM.mode!=='upload')return;Array.prototype.slice.call(list||[]).forEach(function(f){FORM.files.push({file:f,st:f.size>RL_MAX?'big':f.size===0?'empty':'wait',p:0,have:rlHaveAlready(f)});});rlQueueHtml();}
function rlQueueHtml(){var q=$('#rlqueue');if(!q||!FORM)return;q.innerHTML=FORM.files.map(function(x,n){var g=rlGroup(x.file.type,x.file.name),t=RLT[g],
   st=x.st==='big'?'<em class="bad">Too big — over 100 MB</em>':x.st==='empty'?'<em class="bad">Empty file</em>':x.st==='done'?'<em class="ok">Saved ✓</em>':x.st==='err'?'<em class="bad">'+esc(x.msg||'Didn’t upload')+'</em>':x.st==='up'?'<em>'+x.p+'%</em>':'<em>'+libSize(x.file.size)+'</em>';
   return '<div class="rlq'+(x.st==='up'?' up':'')+(x.have&&x.st==='wait'?' have':'')+'"><span class="rlbadge" style="--tc:'+t.c+';--td:'+t.d+'">'+esc(rlBadge(x.file.type,x.file.name,g))+'</span><span class="rlqn">'+esc(x.file.name)+'</span>'+st+(x.have&&x.st==='wait'?'<small class="rlhave">Looks like you already have this</small>':'')+
    (x.st==='up'?'<i class="rlqbar" style="width:'+x.p+'%"></i>':'')+(x.st==='wait'||x.st==='big'||x.st==='empty'||x.st==='err'?'<button class="rlqx" data-rlqx="'+n+'" aria-label="Remove">×</button>':'')+'</div>';}).join('');
 var b=$('#l_save');if(b&&!FORM.busy){var n=FORM.files.filter(function(x){return x.st==='wait'||x.st==='err';}).length;b.disabled=!n;b.textContent=n>1?'Upload '+n+' files':'Upload';}}
function rlB64(blob){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){var s=String(r.result||''),i=s.indexOf(',');res(i>=0?s.slice(i+1):s);};r.onerror=function(){rej('read');};r.readAsDataURL(blob);});}
function rlMime(f){if(f.type)return f.type;var e=rlExt(f.name);return {docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',zip:'application/zip',pdf:'application/pdf',svg:'image/svg+xml',heic:'image/heic',mp4:'video/mp4',mov:'video/quicktime',mp3:'audio/mpeg',doc:'application/msword',ppt:'application/vnd.ms-powerpoint',xls:'application/vnd.ms-excel'}[e]||'application/octet-stream';}
function rlUploadOne(x,folder,tags){var f=x.file,mime=rlMime(f);x.st='up';x.p=0;rlQueueHtml();
 return api('rlUpStart',[folder,f.name,mime,f.size]).then(function(tok){var off=0;
   function next(tries){var end=Math.min(f.size,off+RL_CHUNK);return rlB64(f.slice(off,end)).then(function(b){return api('rlUpPart',[tok,off,b]);}).then(function(r){
     if(r&&r.done)return r.file;var nx=r&&typeof r.next==='number'?r.next:end;if(nx<=off){x.stall=(x.stall||0)+1;if(x.stall>3)throw 'stalled';}else x.stall=0;off=nx;x.p=Math.min(99,Math.round(100*off/f.size));rlQueueHtml();return next(0);},
    function(e){if((tries||0)<2)return new Promise(function(z){setTimeout(z,1500);}).then(function(){return next((tries||0)+1);});throw e;});}
   return next(0);})
 .then(function(file){x.st='done';x.p=100;if(RL.data){RL.data.files=RL.data.files.filter(function(y){return y.id!==file.id;});RL.data.files.push(file);rlCacheSave();}
   if(tags&&tags.length)rlSetMeta(file.id,{tags:tags});rlQueueHtml();return file;})
 .catch(function(e){x.st='err';x.msg=/expired/.test(String(e))?'Took too long — try again':'Didn’t upload — try again';rlQueueHtml();console.warn('upload',e);});}
function rlUploadGo(){if(!FORM||FORM.mode!=='upload'||FORM.busy)return;var todo=FORM.files.filter(function(x){return x.st==='wait'||x.st==='err';});if(!todo.length){toast('Choose a file first');return;}
 var hv=todo.filter(function(x){return x.have;});if(hv.length&&!confirm('Looks like you already have this — upload anyway?\n\n'+hv.map(function(x){return '• '+x.file.name;}).join('\n')))return;
 if(!navigator.onLine){toast('Uploading needs the internet. Try again when you’re online.');return;}
 var folder=$('#rlcol').value,tags=$('#l_tags').value.split(',').map(function(x){return x.trim().replace(/^#/,'');}).filter(Boolean).slice(0,12),form=FORM,b=$('#l_save');
 form.busy=true;if(b){b.disabled=true;b.textContent='Uploading…';}
 var chain=Promise.resolve();todo.forEach(function(x){chain=chain.then(function(){return rlUploadOne(x,folder,tags);});});
 chain.then(function(){form.busy=false;var bad=form.files.filter(function(x){return x.st==='err';}).length,ok=form.files.filter(function(x){return x.st==='done';}).length;
  if(ok)setTimeout(function(){rlLoad(true);},15000);
  if(FORM===form&&!bad){UI.rlCol=folder;rlReveal(UI.rlCol);UI.rlType='';UI.libQ='';saveUI();closeSheet();render();toast(ok===1?'Uploaded to '+rlColName(folder)+' ✓':ok+' files uploaded to '+rlColName(folder)+' ✓');}
  else{rlQueueHtml();if(bad)toast(bad===1?'One file didn’t upload — tap Upload to try again':bad+' files didn’t upload — tap Upload to try again');}});}

/* collections: new + rename */
function rlNewCol(){if(!RL.data)return;FORM={s:SM.lib,lib:1,mode:'newcol',f:{}};var c=UI.rlCol&&rlFolders()[UI.rlCol]?UI.rlCol:'';
 rlSheet('New collection','<label class="fld" data-f="title"><span>Name</span><input type="text" id="l_title" placeholder="Winter centers"></label><label class="fld"><span>Put it inside</span><select id="rlcol"><option value="'+rlRoot()+'"'+(!c?' selected':'')+'>📚 Resource Library (top level)</option>'+rlColOptions(c)+'</select></label><div class="hint">This makes a matching folder in your Google Drive Resource Library.</div>',
  '<span class="grow"></span><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="save" id="l_save">Create</button>');
 if(window.innerWidth>700)setTimeout(function(){var e=$('#l_title');if(e)e.focus();},60);}
function rlNewColSave(){var n=$('#l_title').value.trim(),p=$('#rlcol').value,b=$('#l_save');if(!n){$('[data-f="title"]').classList.add('err');toast('Please give it a name');return;}
 b.disabled=true;b.textContent='Creating…';api('rlNewFolder',[p,n]).then(function(f){RL.data.folders.push(f);rlCacheSave();UI.rlCol=f.id;rlReveal(UI.rlCol);saveUI();closeSheet();render();toast('Collection made ✓');})
 .catch(function(){b.disabled=false;b.textContent='Create';toast('Couldn’t make it right now');});}
function rlRenCol(id){var F=rlFolders()[id];if(!F)return;FORM={s:SM.lib,lib:1,mode:'rencol',id:id,f:{}};
 rlSheet('Rename collection','<label class="fld" data-f="title"><span>Name</span><input type="text" id="l_title" value="'+esc(rlNice(F.n))+'"></label><div class="hint">This also renames the folder in Google Drive.</div>','<span class="grow"></span><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="save" id="l_save">Save</button>');}
function rlRenColSave(){var n=$('#l_title').value.trim(),id=FORM.id,b=$('#l_save');if(!n){$('[data-f="title"]').classList.add('err');return;}
 b.disabled=true;api('rlRename',[id,n]).then(function(){RL.data.folders.forEach(function(f){if(f.id===id)f.n=n;});rlCacheSave();closeSheet();render();toast('Renamed ✓');}).catch(function(){b.disabled=false;toast('Couldn’t rename it right now');});}

/* ---------- links (and editing older uploads) ---------- */
function libForm(id,preset){preset=preset||{};if(preset.type==='file'&&!id)return rlUploadForm();var doc=id?DB[id]:null;if(id&&!doc){toast('That entry was removed');return;}
 var s=SM.lib,f=doc?JSON.parse(JSON.stringify(doc.f)):{type:'link',title:'',url:'',col:'',tags:[],notes:'',fav:false};
 if(!doc)f.col=rlDefaultCol();
 FORM={s:s,lib:1,id:doc?doc.id:null,doc:doc,f:f,file:null};
 var isF=f.type==='file',title=doc?'Edit · '+(isF?'File':'Link'):'Add a link';
 var h='';
 if(!isF)h+='<label class="fld" data-f="url"><span>Website address</span><input type="url" id="l_url" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://…" value="'+esc(f.url)+'"></label>';
 else h+='<div class="fld"><span>File</span><div class="curf">'+(libIsPdf(f)?rlIconTile('pdf','PDF'):'<span class="lth img" data-thumb="'+esc(f.file.key)+'">'+(LIB.thumbs[f.file.key]?'<img alt="" src="'+LIB.thumbs[f.file.key]+'">':'<span>IMG</span>')+'</span>')+'<span class="cfn"><b>'+esc(f.file.name||'file')+'</b><small>'+esc(libSize(f.file.size))+'</small></span></div></div>';
 h+='<label class="fld" data-f="title"><span>Title</span><input type="text" id="l_title" value="'+esc(f.title)+'" placeholder="'+(isF?'Turkey counting worksheet':'Pete the Cat songs (filled in for you if empty)')+'"></label>';
 h+=RL.data?'<label class="fld"><span>Collection</span><select id="rlcol">'+rlColOptions(f.col||'',true)+'</select></label>':'';
 h+='<div class="fld rlcolfld"><span>Color label <em>(optional)</em></span>'+rlSwatches(f.color,'data-rlcolform')+'</div>';
 h+='<label class="fld" data-f="tags"><span>Tags <em>(optional, separate with commas)</em></span><input type="text" id="l_tags" value="'+esc((f.tags||[]).join(', '))+'" placeholder="letters, counting, fine motor"></label>';
 h+='<label class="fld" data-f="notes"><span>Notes <em>(optional)</em></span><textarea id="l_notes" rows="3" placeholder="How I use it, which kids it helps…">'+esc(f.notes)+'</textarea></label>';
 h+='<div class="fld"><button type="button" class="cbox" data-cbox="fav"><span class="ck'+(f.fav?' on':'')+'">'+ic('check',3)+'</span>Favorite ★</button></div>';
 rlSheet(title,h,(doc?'<button class="btn del" data-act="delete">Delete</button>':'')+'<span class="grow"></span><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="save" id="l_save">Save</button>');
 if(doc)setTimeout(libThumbs,0);
 if(!doc&&window.innerWidth>700)setTimeout(function(){var e=$('#l_url');if(e)e.focus();},60);}
function libReadForm(){var f=FORM.f;f.title=$('#l_title').value.trim();if($('#l_url'))f.url=$('#l_url').value.trim();var c=$('#rlcol');if(c)f.col=c.value;
 f.tags=$('#l_tags').value.split(',').map(function(x){return x.trim().replace(/^#/,'');}).filter(Boolean).slice(0,12);f.notes=$('#l_notes').value;f.color=rlColorKey(f.color);if(!f.color)delete f.color;return f;}
function libSave(){var m=FORM&&FORM.mode;if(m==='upload')return rlUploadGo();if(m==='dedit')return rlEditSave();if(m==='newcol')return rlNewColSave();if(m==='rencol')return rlRenColSave();if(m==='colnames')return rlColorNamesSave();if(m==='color'||m==='fcolor')return;
 var f=libReadForm();$$('.fld.err',$('#sheet')).forEach(function(e){e.classList.remove('err');});
 if(f.type!=='file'){var u=libNormUrl(f.url);if(!u){var e=$('[data-f="url"]',$('#sheet'));if(e)e.classList.add('err');toast('Please add the website address (like abcya.com)');return;}
  var yp=ytParse(u);if(!FORM.doc&&yp&&yp.list&&!yp.mix){var col0=f.col||'',tg0=f.tags||[];if(yp.v)return ytChoose(yp,u,col0,tg0);return ytImport(yp.list,col0,tg0);}
  if(!FORM.doc&&yp&&yp.v){var have=ytHave(yp.v);if(have){closeSheet();rlRevealItem(have);toast('That video is already in your library');return;}u='https://www.youtube.com/watch?v='+yp.v;}
  var changed=!FORM.doc||FORM.doc.f.url!==u;f.url=u;if(changed)delete f.cover;var needTitle=!f.title;if(!f.title)f.title=libHost(u);var d=libCommit(f);if(changed||needTitle)rlLinkInfo(d.id,needTitle);return;}
 libCommit(f);}
function libCommit(f){var doc=FORM.doc?JSON.parse(JSON.stringify(FORM.doc)):{id:'prek_lib_'+uid(),sec:'lib'};var isNew=!FORM.doc;doc.f=f;closeSheet();var d=save(doc);toast(isNew?'Saved to your library ✓':'Updated ✓');return d;}
function rlLinkInfo(id,setTitle){var d=DB[id];if(!d)return;var yv=ytVid(d.f.url);if(yv)return ytTitle(id,yv,setTitle);api('rlOg',[d.f.url]).then(function(o){var x=DB[id];if(!x||!o)return;x=JSON.parse(JSON.stringify(x));var ch=false;
  if(o.img&&/^https?:/i.test(o.img)){x.f.cover=o.img;ch=true;}
  if(setTitle&&o.title){var tt=o.title.replace(/&amp;/g,'&').replace(/&bull;/g,'•').replace(/&#39;|&rsquo;/g,'’').replace(/&quot;/g,'"').replace(/\s+/g,' ').trim().slice(0,90);if(tt){x.f.title=tt;ch=true;}}
  if(ch){save(x,true);rlRerender();}}).catch(function(){});}

/* older uploads: open a saved file — this device's copy first, otherwise piece by piece from the server */
function libFetch(meta,step){return lget('f:'+meta.key).then(function(c){if(c&&c.b64)return c;var n=meta.parts||1,parts=[],chain=Promise.resolve();
 for(var i=0;i<n;i++)(function(i){chain=chain.then(function(){return api('prekGetPart',[meta.key,i]);}).then(function(d){if(!d)throw 'missing';parts[i]=d;step&&step(Math.round(100*(i+1)/n));});})(i);
 return chain.then(function(){var v={mime:meta.mime,b64:parts.join('')};lput('f:'+meta.key,v);return v;});});}
function libBlobUrl(meta,v){if(LIB.urls[meta.key])return LIB.urls[meta.key];var bin=atob(v.b64),n=bin.length,u=new Uint8Array(n);for(var i=0;i<n;i++)u[i]=bin.charCodeAt(i);
 var b=new Blob([u],{type:v.mime||meta.mime||'application/octet-stream'});LIB.urls[meta.key]=URL.createObjectURL(b);LIB.blobs=LIB.blobs||{};LIB.blobs[meta.key]=b;return LIB.urls[meta.key];}
function libOpen(id){var d=DB[id];if(!d)return;var f=d.f||{};
 var m=f.file||{},pdf=libIsPdf(f);
 FORM={s:SM.lib,lib:1,view:1,id:id,doc:d,f:f};
 rlSheet(f.title||m.name||'File','<div class="vwrap" id="l_view"><div class="upl"><div class="upl-m">Opening…</div><div class="upl-bar"><i></i></div></div></div><div class="hint">'+esc([f.cat,(pdf?'PDF':'Picture')+' · '+libSize(m.size),m.name].filter(Boolean).join(' · '))+'</div>',
  '<button class="btn" data-libedit="'+id+'">Edit</button><span class="grow"></span><span id="l_vbtns"></span>',true);
 $('.sh-b').classList.add('viewer');
 var form=FORM;libFetch(m,function(p){var i=$('#l_view i');if(i)i.style.width=p+'%';}).then(function(v){if(FORM!==form)return;var url=libBlobUrl(m,v),vw=$('#l_view');
  vw.innerHTML=pdf?(window.innerWidth>700?'<iframe title="PDF preview" src="'+url+'"></iframe>':'<a class="pdfbig" href="'+url+'" target="_blank" rel="noopener"><span class="lth pdf"><span>PDF</span></span><b>Tap to open the PDF</b></a>'):'<img alt="'+esc(f.title||'')+'" src="'+url+'">';
  var b='<a class="btn pri" href="'+url+'" target="_blank" rel="noopener" data-lopen="1">Open</a><a class="btn" href="'+url+'" download="'+esc(m.name||'file')+'">Download</a>';
  try{var fl=new File([LIB.blobs[m.key]],m.name||'file',{type:m.mime});if(navigator.canShare&&navigator.canShare({files:[fl]})){LIB.shareFile=fl;b+='<button class="btn" data-libshare="1">Share</button>';}}catch(e){}
  $('#l_vbtns').innerHTML=b;})
 .catch(function(e){if(FORM!==form)return;$('#l_view').innerHTML='<div class="upl bad"><div class="upl-m">Couldn’t open that file right now. Check your internet and try again.</div></div>';console.warn('open',e);});}

/* delete with Undo: the details go now; an older upload's pieces go a little later, once Undo has passed */
var LSBD='prek_bindel';
function libQueueDel(key,n){var q=[];try{q=JSON.parse(localStorage.getItem(LSBD)||'[]');}catch(e){}q.push({key:key,n:n||1,at:Date.now()+LIB_DELAY});try{localStorage.setItem(LSBD,JSON.stringify(q));}catch(e){}setTimeout(libDrain,LIB_DELAY+500);}
var _drain=false;
function libDrain(){if(_drain||!loaded||!K||OUT.length)return;var q=[];try{q=JSON.parse(localStorage.getItem(LSBD)||'[]');}catch(e){}if(!q.length)return;
 var used={};for(var id in DB){var x=DB[id];if(x.sec==='lib'&&x.f&&x.f.file&&x.f.file.key)used[x.f.file.key]=1;}
 var now=Date.now(),keep=[],go=[];q.forEach(function(o){if(used[o.key])return;if(o.at>now)keep.push(o);else go.push(o);});
 if(!go.length){try{localStorage.setItem(LSBD,JSON.stringify(keep));}catch(e){}return;}
 _drain=true;var o=go[0];api('prekDelFile',[o.key,o.n]).then(function(){ldel('f:'+o.key);ldel('th:'+o.key);delete LIB.thumbs[o.key];var rest=go.slice(1).concat(keep);try{localStorage.setItem(LSBD,JSON.stringify(rest));}catch(e){}_drain=false;if(go.length>1)libDrain();})
 .catch(function(){_drain=false;});}
setInterval(libDrain,20000);
function libDelete(){if(FORM&&FORM.mode==='dedit')return rlDeleteDrive();var d=FORM.doc;if(!d)return;if(!confirm('Delete “'+(d.f.title||'this item')+'”?'))return;closeSheet();var copy=JSON.parse(JSON.stringify(d));removeDoc(d.id);
 if(copy.f.file&&copy.f.file.key)libQueueDel(copy.f.file.key,copy.f.file.parts);toast('Deleted',function(){save(copy);});}

function rlToggleFav(key){var i=rlFind(key);if(!i)return;var on=!i.fav;
 if(i.k==='d')rlSetMeta(i.id,{fav:on});else{var d=JSON.parse(JSON.stringify(DB[i.id]));d.f.fav=on;save(d,true);}
 $$('[data-rlstar="'+key+'"]').forEach(function(b){b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',on?'Remove from favorites':'Add to favorites');});
 var sd=$('.rlside');if(sd)sd.innerHTML=rlSideHtml();if((UI.rlCol==='fav'||UI.libFav)&&!$('#sheet.on'))libRefreshList();toast(on?'Added to favorites ★':'Removed from favorites');}
function libClick(e,t){var el;if(v12Click(e,t))return true;if(v7Click(e,t))return true;if(v11Click(e,t))return true;
 if((el=t.closest('[data-rlstar]'))){e.stopPropagation();e.preventDefault();rlToggleFav(el.getAttribute('data-rlstar'));return true;}
 if((el=t.closest('[data-rldel]'))){e.stopPropagation();e.preventDefault();rlAskDelete(el.getAttribute('data-rldel'));return true;}
 if((el=t.closest('[data-rlqx]'))){if(FORM&&FORM.files&&!FORM.busy){FORM.files.splice(+el.getAttribute('data-rlqx'),1);rlQueueHtml();}return true;}
 if((el=t.closest('[data-rldl]'))){rlDownload(el.getAttribute('data-rldl'),el);return true;}
 if((el=t.closest('[data-rledit]'))){var k=el.getAttribute('data-rledit');closeSheet();rlEdit(k);return true;}
 if((el=t.closest('[data-rlopen]'))){rlOpen(el.getAttribute('data-rlopen'));return true;}
 if((el=t.closest('[data-rlcol]'))){UI.rlCol=el.getAttribute('data-rlcol');rlReveal(UI.rlCol);UI.rlType='';UI.rlMore=0;UI.rlSide=false;saveUI();render();setTimeout(rlSideShow,0);var m=$('.rlmain');if(m&&window.innerWidth<1000)m.scrollIntoView({block:'start'});return true;}
 if((el=t.closest('[data-rltw]'))){var id=el.getAttribute('data-rltw');UI.rlOpen2=UI.rlOpen2||{};var wasOpen=el.classList.contains('open');if(wasOpen)delete UI.rlOpen2[id];else UI.rlOpen2[id]=1;saveUI();
  var sd=$('.rlside');if(sd)sd.innerHTML=rlSideHtml();return true;}
 if((el=t.closest('[data-rltype]'))){UI.rlType=el.getAttribute('data-rltype');UI.rlMore=0;saveUI();libRefreshList();return true;}
 if((el=t.closest('[data-rlview]'))){UI.rlView=el.getAttribute('data-rlview');saveUI();render();return true;}
 if((el=t.closest('[data-rlside]'))){UI.rlSide=!UI.rlSide;saveUI();var s2=$('.rlside');if(s2)s2.classList.toggle('open',UI.rlSide);el.setAttribute('aria-expanded',String(!!UI.rlSide));return true;}
 if((el=t.closest('[data-rlmore]'))){UI.rlMore=(UI.rlMore||90)+90;libRefreshList();return true;}
 if((el=t.closest('[data-rlup]'))){rlUploadForm();return true;}
 if((el=t.closest('[data-rlnewcol]'))){rlNewCol();return true;}
 if((el=t.closest('[data-rlren]'))){rlRenCol(el.getAttribute('data-rlren'));return true;}
 if((el=t.closest('[data-rlretry]'))){RL.err='';rlLoad(true);libRefreshList();return true;}
 if((el=t.closest('[data-libedit]'))){e.stopPropagation();var lid=el.getAttribute('data-libedit');if(FORM)closeSheet();libForm(lid,{});return true;}
 if((el=t.closest('[data-libfav]'))){UI.libFav=!UI.libFav;saveUI();libRefreshList();return true;}
 if((el=t.closest('[data-libshare]'))){if(LIB.shareFile)navigator.share({files:[LIB.shareFile],title:FORM&&FORM.f?FORM.f.title:''}).catch(function(){});return true;}
 return false;}
document.addEventListener('input',function(e){if(e.target&&e.target.id==='libq'){UI.libQ=e.target.value;UI.rlMore=0;saveUI();libRefreshList();}});
document.addEventListener('change',function(e){if(e.target&&e.target.id==='rlsort'){UI.rlSort=e.target.value;saveUI();libRefreshList();}});
/* drag files from the computer onto the library page (or onto the upload box) */
document.addEventListener('dragover',function(e){if(route().sec!=='lib'||!e.dataTransfer)return;var ty=Array.prototype.slice.call(e.dataTransfer.types||[]);if(ty.indexOf('Files')<0&&!(ty.indexOf('text/uri-list')>=0&&!FORM))return;e.preventDefault();document.body.classList.add('rldrag');});
document.addEventListener('dragleave',function(e){if(!e.relatedTarget)document.body.classList.remove('rldrag');});
document.addEventListener('drop',function(e){document.body.classList.remove('rldrag');if(route().sec!=='lib'||!e.dataTransfer)return;
 if((!e.dataTransfer.files||!e.dataTransfer.files.length)&&!FORM){var du=(e.dataTransfer.getData('text/uri-list')||e.dataTransfer.getData('text/plain')||'').split(/\r?\n/).filter(function(x){return x&&x.charAt(0)!=='#';})[0];if(du&&libNormUrl(du.trim())){e.preventDefault();rlQuickAdd(du.trim());}return;}
 if(!e.dataTransfer.files||!e.dataTransfer.files.length)return;e.preventDefault();
 if(FORM&&FORM.mode==='upload'){if(!FORM.busy)rlAddFiles(e.dataTransfer.files);}else if(!FORM)rlUploadForm(e.dataTransfer.files);});

/* ---------- YouTube (v6): video links become video cards that play inside the planner; playlist links import every video ---------- */
function ytParse(u){u=libNormUrl(u);if(!u)return null;var x;try{x=new URL(u);}catch(e){return null;}
 var h=x.hostname.replace(/^(www|m|music)\./,''),v='',list=x.searchParams.get('list')||'',m;
 if(h==='youtu.be')v=x.pathname.slice(1).split('/')[0];
 else if(h==='youtube.com'||h==='youtube-nocookie.com'){if(x.pathname==='/watch')v=x.searchParams.get('v')||'';else if((m=/^\/(shorts|embed|live|v)\/([^\/?#]+)/.exec(x.pathname)))v=m[2];else if(x.pathname!=='/playlist')list=list&&x.pathname.indexOf('/@')!==0&&x.pathname.indexOf('/channel')!==0?list:'';}
 else return null;
 if(v&&!/^[A-Za-z0-9_-]{11}$/.test(v))v='';if(list&&!/^[A-Za-z0-9_-]{2,64}$/.test(list))list='';if(v==='videoseries')v='';
 if(!v&&!list)return null;
 return {v:v,list:list,mix:/^(RD|UL)/.test(list),priv:/^(WL|LL|LM)$/.test(list)};}
function ytVid(u){var y=ytParse(u);return y&&y.v?y.v:'';}
function ytEmbed(id){return 'https://www.youtube-nocookie.com/embed/'+encodeURIComponent(id)+'?rel=0&playsinline=1&modestbranding=1&autoplay=1';}
function ytHave(v){var a=rlItems();for(var i=0;i<a.length;i++)if(a[i].yt===v)return a[i];return null;}
function rlRevealItem(it){UI.rlCol=rlColOf(it)||'';rlReveal(UI.rlCol);UI.rlType='';UI.libQ='';UI.rlMore=0;saveUI();render();
 setTimeout(function(){var c=document.querySelector('[data-rlopen="'+it.key+'"]');if(c){c.scrollIntoView({block:'center'});c.classList.add('flash');setTimeout(function(){c.classList.remove('flash');},2200);}},60);}
function ytClean(t){return String(t||'').replace(/&amp;/g,'&').replace(/&#39;|&rsquo;/g,'’').replace(/&quot;/g,'"').replace(/\s+/g,' ').trim().slice(0,120);}
/* title: YouTube's oEmbed (allows the planner's site), else the planner server's page reader */
function ytTitle(id,v,setTitle){if(!setTitle)return;
 fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent('https://www.youtube.com/watch?v='+v)).then(function(r){if(!r.ok)throw r.status;return r.json();})
 .then(function(o){return o&&o.title;}).catch(function(){return api('rlOg',['https://www.youtube.com/watch?v='+v]).then(function(o){return o&&String(o.title||'').replace(/\s*-\s*YouTube$/,'');}).catch(function(){return '';});})
 .then(function(t){t=ytClean(t);var x=DB[id];if(!t||!x)return;x=JSON.parse(JSON.stringify(x));x.f.title=t;save(x,true);rlRerender();});}
/* paste / drop a link onto the library page */
function rlQuickAdd(u){var n=libNormUrl(u);if(!n){return;}var yp=ytParse(n),col=rlDefaultCol();
 if(yp&&yp.list&&!yp.mix){if(yp.v)return ytChoose(yp,n,col,[]);return ytImport(yp.list,col,[]);}
 if(yp&&yp.v){var have=ytHave(yp.v);if(have){rlRevealItem(have);toast('That video is already in your library');return;}n='https://www.youtube.com/watch?v='+yp.v;}
 else{var same=rlItems().filter(function(i){return i.k==='l'&&rlDupKey(i)===rlDupKey({k:'l',url:n});})[0];if(same){rlRevealItem(same);toast('That link is already in your library');return;}}
 var host=libHost(n),doc=save({id:'prek_lib_'+uid(),sec:'lib',f:{type:'link',title:yp&&yp.v?'YouTube video':host,url:n,col:col,tags:[],notes:'',fav:false}});
 rlLinkInfo(doc.id,true);toast((yp&&yp.v?'Video saved to ':'Link saved to ')+(rlColName(col)||'your library')+' ✓');}
/* a watch link that is also part of a playlist: ask which one she means */
function ytChoose(yp,u,col,tags){FORM={s:SM.lib,lib:1,mode:'ytchoose',yp:yp,col:col,tags:tags,f:{}};
 rlSheet('This video is in a playlist','<div class="rlimp"><p>Do you want just this video, or every video in the playlist?</p><div class="rlchoose"><button class="btn" data-ytpick="one">'+ic('play')+'Just this video</button><button class="btn pri" data-ytpick="all">'+ic('list')+'The whole playlist</button></div></div>','<span class="grow"></span><button class="btn" data-act="close">Cancel</button>');}
function ytPick(which){var F=FORM;if(!F||F.mode!=='ytchoose')return;closeSheet();
 if(which==='all')return ytImport(F.yp.list,F.col,F.tags);
 var have=ytHave(F.yp.v);if(have){rlRevealItem(have);toast('That video is already in your library');return;}
 var doc=save({id:'prek_lib_'+uid(),sec:'lib',f:{type:'link',title:'YouTube video',url:'https://www.youtube.com/watch?v='+F.yp.v,col:F.col,tags:F.tags||[],notes:'',fav:false}});rlLinkInfo(doc.id,true);toast('Video saved ✓');}
function ytMsg(title,html){FORM={s:SM.lib,lib:1,mode:'ytmsg',f:{}};rlSheet(title,'<div class="rlimp">'+html+'</div>','<span class="grow"></span><button class="btn pri" data-act="close">OK</button>');}
var YT_PRIV='<p><b>YouTube doesn’t let other apps read private playlists</b> (that includes Watch Later and Liked videos), so this one can’t be imported.</p><p class="hint">To bring it in: on YouTube, open the playlist, tap <b>⋯ → Edit</b> (or the pencil), change <b>Visibility</b> to <b>Unlisted</b>, then paste the link again. Unlisted playlists stay hidden from everyone who doesn’t have the link.</p>';
/* import every video in a playlist into a collection, tagged with the playlist's name; skip ones already in the library */
function ytImport(list,col,tags){if(FORM)closeSheet();
 if(/^(WL|LL|LM)$/.test(list))return ytMsg('Can’t import that playlist',YT_PRIV);
 if(!navigator.onLine){toast('Importing a playlist needs the internet');return;}
 FORM={s:SM.lib,lib:1,mode:'ytimp',f:{}};var form=FORM;
 rlSheet('Importing playlist…','<div class="rlimp"><div class="upl"><div class="upl-m">Getting the videos from YouTube…</div><div class="upl-bar"><i class="ind"></i></div></div></div>','<span class="grow"></span><button class="btn" data-act="close">Cancel</button>');
 api('rlYt',[list]).then(function(r){if(FORM!==form)return;
  if(!r||r.err){closeSheet();if(r&&r.err==='private')return ytMsg('Can’t import that playlist',YT_PRIV);if(r&&r.err==='empty')return ytMsg('That playlist is empty','<p>YouTube says there are no videos in it yet.</p>');return ytMsg('Couldn’t read that playlist','<p>YouTube didn’t share that playlist just now. Check the link and try again in a minute.</p>');}
  var name=ytClean(r.title)||'YouTube playlist',tg=(tags||[]).slice();if(tg.indexOf(name)<0)tg.unshift(name);tg=tg.slice(0,12);
  var have={},added=[],skipped=0,base=Date.now();rlItems().forEach(function(i){if(i.yt)have[i.yt]=1;});
  (r.items||[]).forEach(function(v,n){if(!v||!v.id)return;if(have[v.id]){skipped++;return;}have[v.id]=1;
   var d={id:'prek_lib_'+uid(),sec:'lib',created:base-n,f:{type:'link',title:ytClean(v.t)||'YouTube video',url:'https://www.youtube.com/watch?v='+v.id,col:col||'',tags:tg,notes:'',fav:false}};
   added.push(save(d,true));});
  closeSheet();if(col){UI.rlCol=col;rlReveal(col);}UI.rlType='';UI.libQ='';UI.rlMore=0;saveUI();render();
  var msg=added.length?'Added '+added.length+' video'+(added.length===1?'':'s')+' from “'+name+'”':'All '+skipped+' videos from “'+name+'” are already in your library';
  if(added.length&&skipped)msg+=' · '+skipped+' already here';
  if(r.src==='rss'&&r.more!==false)msg+=' · YouTube only shared the newest '+(r.items||[]).length;
  var ids=added.map(function(d){return d.id;});
  toast(msg,ids.length?function(){ids.forEach(function(id){if(DB[id])removeDoc(id);});render();toast('Import undone');}:null);
  if(r.src==='rss'&&r.more!==false)setTimeout(function(){if(!FORM)ytMsg('Imported the newest '+(r.items||[]).length+' videos','<p>Added '+added.length+' video'+(added.length===1?'':'s')+' from “'+esc(name)+'”'+(skipped?' ('+skipped+' were already in your library)':'')+'.</p><p class="hint">YouTube only shares the newest 15 videos of a playlist this way, so older ones weren’t brought in. You can add any of them with “Add a link”.</p>');},400);})
 .catch(function(e){if(FORM!==form)return;closeSheet();ytMsg('Couldn’t read that playlist','<p>The planner couldn’t reach YouTube just now. Try again in a minute.</p>');console.warn('rlYt',e);});}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-ytpick]');if(b){e.preventDefault();ytPick(b.getAttribute('data-ytpick'));}});
document.addEventListener('paste',function(e){if(route().sec!=='lib'||FORM)return;var t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
 var s=((e.clipboardData||window.clipboardData).getData('text')||'').trim();if(!s||/\s/.test(s)||!libNormUrl(s)||!/[.\/]/.test(s))return;e.preventDefault();rlQuickAdd(s);});

/* ---------- v7: Use this week · Move between collections · One-tap Print ---------- */
/* Use this week: one doc per resource per day {id:'prek_wkres_<rand>', kind:'prek', sec:'wkres', f:{date, key, title, g, badge}} — shown as chips on that day in Weekly Plan */
function wkres(date){return docs('wkres').filter(function(d){return !date||d.f.date===date;}).sort(function(a,b){return (a.created||0)-(b.created||0);});}
function rlShort(t,n){t=String(t||'');n=n||40;return t.length>n?t.slice(0,n-1).replace(/[\s\-–·,]+$/,'')+'…':t;}
function rlMini(i,d){var g=i?i.g:(d&&d.f.g)||'other',t=RLT[g]||RLT.other;
 if(i&&i.k==='d'){var s=RL.th64[i.id];if(s)return '<img alt="" src="'+s+'">';if(i.th&&!RL.thBad[i.id])return '<img alt="" loading="lazy" referrerpolicy="no-referrer" src="'+esc(i.th)+'" data-rlth="'+i.id+'">';}
 if(i&&i.yt)return '<img alt="" loading="lazy" src="https://i.ytimg.com/vi/'+esc(i.yt)+'/default.jpg">';
 if(i&&i.k==='l'&&i.cover&&!RL.thBad[i.id])return '<img alt="" loading="lazy" referrerpolicy="no-referrer" src="'+esc(i.cover)+'">';
 return '<b style="background:'+t.c+';color:'+t.d+'">'+esc(String(i?i.badge:(d&&d.f.badge)||t.l).replace('▶ ','').slice(0,4))+'</b>';}
function wkChips(date){var a=wkres(date);if(!a.length)return '';
 return '<span class="wres" aria-label="Resources for this day">'+a.map(function(d){var i=rlFind(d.f.key),gone=RL.data&&!i;var ttl=i?i.title:d.f.title;
  return '<span class="wchip'+(gone?' gone':'')+'"><button class="wco" data-wopen="'+esc(d.id)+'" title="'+esc(ttl)+(gone?' (not in your library anymore)':'')+'"><span class="wth">'+rlMini(i,d)+'</span><span class="wtl">'+esc(rlShort(ttl))+'</span></button><button class="wx" data-wresx="'+esc(d.id)+'" aria-label="Take '+esc(ttl)+' off this day" title="Take off this day">×</button></span>';}).join('')+'</span>';}
function wkLabel(date){return date===today()?'Today':fmtD(date);}
function rlWeekDefault(){var t=today(),wd=pd(t).getDay();if(wd>=1&&wd<=5)return t;return addDays(monday(t),7);}
function rlWeekSheet(keys){keys=[].concat(keys).filter(function(k){return rlFind(k);});if(!keys.length){toast('That item was removed');return;}if(FORM)closeSheet();rlMenuClose();
 var i=rlFind(keys[0]),def=rlWeekDefault(),m0=monday(),m1=addDays(m0,7),have={};wkres().forEach(function(d){if(keys.indexOf(d.f.key)>=0)have[d.f.date]=(have[d.f.date]||0)+1;});
 FORM={s:SM.lib,lib:1,mode:'week',keys:keys,f:{}};
 function dayBtn(dt){var on=have[dt]===keys.length,past=dt<today(),isT=dt===today();
  return '<button class="wkd'+(isT?' tdy':'')+(on?' have':'')+(past?' past':'')+'" data-wkadd="'+dt+'"><b>'+(isT?'Today':DOW[pd(dt).getDay()])+'</b><small>'+(pd(dt).getMonth()+1)+'/'+pd(dt).getDate()+'</small>'+(on?'<i>✓ on it</i>':'')+'</button>';}
 var body='<div class="wkwhat"><span class="wth">'+rlMini(i)+'</span><b>'+esc(keys.length>1?keys.length+' resources':i.title)+'</b></div>'+
  '<button class="wkbig" data-wkadd="'+def+'">'+ic('cal')+'<span><b>'+(def===today()?'Today':'Next school day')+'</b><small>'+fmtLong(def)+'</small></span>'+(have[def]===keys.length?'<i>✓ on it</i>':'')+'</button>'+
  '<div class="wkh">This week</div><div class="wkrow">'+[0,1,2,3,4].map(function(n){return dayBtn(addDays(m0,n));}).join('')+'</div>'+
  '<div class="wkh">Next week</div><div class="wkrow">'+[0,1,2,3,4].map(function(n){return dayBtn(addDays(m1,n));}).join('')+'</div>'+
  '<p class="hint">It shows on that day in your Weekly Plan. Tap it there to open it.</p>';
 rlSheet('Use this week',body,'<span class="grow"></span><button class="btn" data-act="close">Cancel</button>');}
function rlWeekAdd(date){var F=FORM;if(!F||F.mode!=='week')return;var added=[],already=0;
 F.keys.forEach(function(k){var i=rlFind(k);if(!i)return;if(wkres(date).some(function(d){return d.f.key===k;})){already++;return;}
  var doc={id:'prek_wkres_'+uid(),sec:'wkres',f:{date:date,key:k,title:String(i.title).slice(0,140),g:i.g,badge:i.badge}};save(doc,true);added.push(doc.id);});
 closeSheet();rlSelClear(true);render();
 if(!added.length){toast('Already on '+wkLabel(date));return;}
 toast((added.length>1?added.length+' added to ':'Added to ')+wkLabel(date)+' ✓',function(){added.forEach(function(id){if(DB[id])removeDoc(id);});render();});}
function wkOpen(id){var d=DB[id];if(!d)return;var go1=function(){var i=rlFind(d.f.key);if(i)return rlOpen(i.key);
  if(!confirm('“'+d.f.title+'” isn’t in your Resource Library anymore.\n\nTake it off this day?'))return;removeDoc(id);render();};
 if(!RL.data||(!rlFind(d.f.key)&&Date.now()-RL.at>20000)){toast('Opening…');rlLoad(true).then(go1);return;}go1();}
function wkRemove(id){var d=DB[id];if(!d)return;var copy=JSON.parse(JSON.stringify(d));removeDoc(id);render();toast('Taken off '+wkLabel(copy.f.date),function(){save(copy,true);render();});}

/* Move to another collection: Drive files move in Drive (server rlMove, inside the library tree only); links / videos / older uploads change their collection */
function rlMoveSheet(keys){keys=[].concat(keys).filter(function(k){return rlFind(k);});if(!keys.length){toast('That item was removed');return;}if(!RL.data){toast('Still loading your Drive folders — one moment');rlLoad(true);return;}
 if(FORM)closeSheet();rlMenuClose();var i=rlFind(keys[0]),cur=keys.length===1?rlColOf(i):'',k=rlKids(),root=rlRoot(),h='';
 FORM={s:SM.lib,lib:1,mode:'move',keys:keys,f:{}};
 (function walk(pid,dep){(k[pid]||[]).forEach(function(f){var here=f.id===cur;h+='<button class="mvf'+(here?' here':'')+'" style="--dep:'+dep+'" data-mvto="'+f.id+'"'+(here?' disabled':'')+'><span class="rlfi">'+rlFIcon(f,dep)+'</span><span class="mvn">'+esc(rlNice(f.n))+'</span>'+(here?'<em>here now</em>':'')+'</button>';walk(f.id,dep+1);});})(root,0);
 var body='<div class="wkwhat"><span class="wth">'+rlMini(i)+'</span><b>'+esc(keys.length>1?keys.length+' resources':i.title)+'</b></div><div class="wkh">Move to…</div><div class="mvtree">'+h+'</div>';
 rlSheet('Move to…',body,'<span class="grow"></span><button class="btn" data-act="close">Cancel</button>');}
function rlMoveTo(keys,to,quiet){var F=rlFolders();if(!F[to])return Promise.resolve();var moved=[],fail=0,skip=0;
 var items=[].concat(keys).map(rlFind).filter(Boolean);
 items.forEach(function(i){if(rlColOf(i)===to){skip++;return;}var from=i.col||'';
  if(i.k==='d'){i.raw.p=to;moved.push({key:i.key,from:from,k:'d',id:i.id});}
  else{var d=JSON.parse(JSON.stringify(DB[i.id]));d.f.col=to;save(d,true);moved.push({key:i.key,from:from,k:i.k,id:i.id});}});
 if(!moved.length){if(!quiet)toast(skip?'Already in '+rlNice(F[to].n):'Nothing to move');return Promise.resolve();}
 rlCacheSave();closeSheet();rlSelClear(true);render();
 if(!quiet)toast((moved.length>1?moved.length+' moved to ':'Moved to ')+rlNice(F[to].n)+' ✓',function(){rlMoveBack(moved);});
 /* one Drive move at a time, in order (so Undo can never land before the move it undoes); a reply only updates the card if no newer move of that file was asked for since */
 RL.mvSeq=RL.mvSeq||{};var chain=RL.mvQ||Promise.resolve();
 moved.filter(function(m){return m.k==='d';}).forEach(function(m){var seq=RL.mvSeq[m.id]=(RL.mvSeq[m.id]||0)+1;chain=chain.then(function(){return api('rlMove',[m.id,to]).then(function(r){
   if(r&&r.id){var x=(RL.data.files||[]).filter(function(f){return f.id===m.id;})[0];if(x&&RL.mvSeq[m.id]===seq){x.p=r.p||to;if(r.t)x.t=r.t;}return;}throw r||'move';}).catch(function(e){fail++;
   var x=(RL.data.files||[]).filter(function(f){return f.id===m.id;})[0];if(x&&RL.mvSeq[m.id]===seq)x.p=m.from;console.warn('rlMove',e);});});});
 RL.mvQ=chain.catch(function(){});
 return chain.then(function(){rlCacheSave();if(fail){toast(fail===1&&moved.length===1?'Couldn’t move that file — try again in a moment':'Couldn’t move '+fail+' of them — try again in a moment');render();}});}
function rlMoveBack(moved){var byTo={};moved.forEach(function(m){if(m.from)(byTo[m.from]=byTo[m.from]||[]).push(m.key);});
 var chain=Promise.resolve();Object.keys(byTo).forEach(function(to){chain=chain.then(function(){return rlMoveTo(byTo[to],to,true);});});
 chain.then(function(){toast('Moved back');});}

/* selecting several cards (Ctrl/⌘/Shift-click, or “Select” in a card's menu) */
RL.sel={};
function rlSelKeys(){return Object.keys(RL.sel).filter(function(k){return rlFind(k);});}
function rlSelClear(quiet){RL.sel={};if(!quiet&&route().sec==='lib')libRefreshList();}
function rlSelToggle(key){if(RL.sel[key])delete RL.sel[key];else RL.sel[key]=1;libRefreshList();}
function rlSelBar(){var n=rlSelKeys().length;if(!n)return '';
 return '<div class="rlselbar" role="region" aria-label="Selected items"><b>'+n+' selected</b><span class="grow"></span><button class="btn" data-rlselweek="1" aria-label="Use this week" title="Use this week">'+ic('cal')+'<span>Use this week</span></button><button class="btn pri" data-rlselmove="1" aria-label="Move to…" title="Move to…">'+ic('folder')+'<span>Move to…</span></button><button class="btn rlselcol" data-rlselcolor="1" aria-label="Color label for '+n+' selected" title="Color label"><i class="rlcwheel" aria-hidden="true"></i><span>Color</span></button><button class="btn del" data-rlseldel="1" aria-label="Delete '+n+' selected" title="Delete">'+ic('trash')+'<span>Delete</span></button><button class="btn" data-rlselx="1">Done</button></div>';}

/* v9: delete several selected items at once (selection bar → confirm sheet → one at a time, same server path as a card's trash button) */
function rlDelCounts(keys){var c={own:0,school:0,other:0,n:0};keys.forEach(function(k){var i=rlFind(k);if(!i)return;c.n++;if(i.k==='d'){if(i.own)c.own++;else c.school++;}else c.other++;});return c;}
function rlSelDelSheet(keys){keys=[].concat(keys).filter(function(k){return rlFind(k);});if(!keys.length){toast('That item was removed');return;}
 if(RL.delBusy){toast('Still deleting — one moment');return;}
 if(FORM)closeSheet();rlMenuClose();var c=rlDelCounts(keys),i=rlFind(keys[0]),li=[];
 if(c.own)li.push('<li>'+ic('trash')+'<span><b>'+c.own+(c.own>1?' files you uploaded go':' file you uploaded goes')+' to the Google Drive trash.</b> You can restore '+(c.own>1?'them':'it')+' from Drive within 30 days.</span></li>');
 if(c.school)li.push('<li>'+ic('folder')+'<span><b>'+c.school+(c.school>1?' school Drive files move':' school Drive file moves')+' out of your library</b> into a hidden “🗑 Removed” folder — empty it in Drive anytime.</span></li>');
 if(c.other)li.push('<li>'+ic('link')+'<span><b>'+c.other+(c.other>1?' links or videos come':' link or video comes')+' out of your library.</b></span></li>');
 var nd=c.own+c.school,warn=nd?'<p class="hint rldelwarn">There’s no Undo here'+(c.other?' for Drive files':'')+'.'+(c.other&&nd?' Links can’t be brought back once Drive files are deleted with them.':'')+'</p>':'<p class="hint">You can tap Undo right after.</p>';
 FORM={s:SM.lib,lib:1,mode:'seldel',keys:keys,f:{}};
 var body='<div class="wkwhat"><span class="wth">'+rlMini(i)+'</span><b>'+(c.n>1?c.n+' items selected':esc(i.title))+'</b></div><ul class="rldellist">'+li.join('')+'</ul>'+warn;
 rlSheet('Delete '+c.n+' item'+(c.n>1?'s':'')+'?',body,'<span class="grow"></span><button class="btn" data-act="close">Cancel</button><button class="btn delpri" data-rlseldelgo="1">'+ic('trash')+'<span>Delete '+c.n+'</span></button>');
 var go=$('[data-rlseldelgo]');if(go)try{go.focus({preventScroll:true});}catch(e){}}
function rlDelProg(txt){var b=$('.rlselbar');if(!b)return;b.classList.add('busy');var x=b.querySelector('b');if(x)x.textContent=txt;$$('button',b).forEach(function(y){y.disabled=true;});}
function rlDelMany(keys){if(RL.delBusy)return Promise.resolve();var items=[].concat(keys).map(rlFind).filter(Boolean);if(!items.length){closeSheet();return Promise.resolve();}
 closeSheet();RL.delBusy=true;var n=items.length,done=0,ok=[],failed=[],links=[],trashed=0,moved=0;RL.lastDel={n:n,ok:ok,failed:failed};
 items.forEach(function(i){$$('[data-rlopen="'+i.key+'"]').forEach(function(c){c.classList.add('gone');});});
 rlDelProg('Deleting 1 of '+n+'…');
 /* links / older uploads: removed right away, exactly like the single delete */
 var drive=items.filter(function(i){if(i.k==='d')return true;var d=DB[i.id];if(!d){failed.push(i.key);return false;}
  var copy=JSON.parse(JSON.stringify(d));removeDoc(d.id);if(copy.f.file&&copy.f.file.key)libQueueDel(copy.f.file.key,copy.f.file.parts);links.push(copy);ok.push(i.key);done++;return false;});
 rlDelProg('Deleting '+Math.min(done+1,n)+' of '+n+'…');
 /* Drive files: one at a time, after any move still in flight */
 var prevQ=RL.delQ,chain=(RL.mvQ||Promise.resolve()).then(function(){return prevQ;});
 drive.forEach(function(i){chain=chain.then(function(){rlDelProg('Deleting '+Math.min(done+1,n)+' of '+n+'…');
  return api('rlDel',[i.id]).then(function(r){if(r==='notowner'||r===false||r==null)throw r||'del';
    RL.data.files=RL.data.files.filter(function(x){return x.id!==i.id;});if(DB['prek_rlm_'+i.id])removeDoc('prek_rlm_'+i.id);if(r==='moved')moved++;else trashed++;ok.push(i.key);})
   .catch(function(e){failed.push(i.key);console.warn('rlDel',e);}).then(function(){done++;});});});
 RL.delQ=chain.catch(function(){});
 return chain.then(function(){rlCacheSave();RL.delBusy=false;RL.sel={};failed.forEach(function(k){if(rlFind(k))RL.sel[k]=1;});
  $$('.rlc.gone').forEach(function(c){c.classList.remove('gone');});render();
  var msg,undo=null;
  if(!ok.length)msg=failed.length>1?'Couldn’t delete those '+failed.length+' — they’re still selected':'Couldn’t delete it right now';
  else{msg='Deleted '+ok.length+(ok.length>1?' items':' item');
   if(trashed&&!moved)msg+=' · '+(trashed===ok.length?'in':'files in')+' the Drive trash';else if(moved&&!trashed)msg+=' · school files moved to “🗑 Removed”';
   if(failed.length)msg+=' · '+failed.length+' couldn’t be deleted (still selected)';
   if(!trashed&&!moved&&links.length)undo=function(){links.forEach(function(c){save(c);});render();toast('Brought back');};}
  toast(msg,undo);});}

/* drag cards onto a folder in the sidebar (or a sub-folder chip) */
var RLDRAG=null,_rlHov=null;
document.addEventListener('dragstart',function(e){if(route().sec!=='lib')return;var c=e.target&&e.target.closest&&e.target.closest('.rlc[data-rlopen]');if(!c||!e.dataTransfer)return;
 var key=c.getAttribute('data-rlopen'),keys=RL.sel[key]?rlSelKeys():[key];RLDRAG=keys;
 try{e.dataTransfer.clearData();}catch(x){}e.dataTransfer.setData('application/x-prek-rl',keys.join('\n'));e.dataTransfer.effectAllowed='move';
 try{var g=c.querySelector('.rlcv')||c;e.dataTransfer.setDragImage(g,20,20);}catch(x){}
 document.body.classList.add('rlmoving');if(keys.length>1)$$('.rlc.sel').forEach(function(x){x.classList.add('dragging');});else c.classList.add('dragging');});
document.addEventListener('dragend',function(){RLDRAG=null;document.body.classList.remove('rlmoving');$$('.dragging,.rlhot').forEach(function(x){x.classList.remove('dragging');x.classList.remove('rlhot');});clearTimeout(_rlHov);});
function rlDropTarget(t){return t&&t.closest?t.closest('[data-rldrop]'):null;}
document.addEventListener('dragover',function(e){if(!RLDRAG)return;var dt=rlDropTarget(e.target);if(!dt)return;e.preventDefault();e.dataTransfer.dropEffect='move';
 if(!dt.classList.contains('rlhot')){$$('.rlhot').forEach(function(x){x.classList.remove('rlhot');});dt.classList.add('rlhot');clearTimeout(_rlHov);
  var id=dt.getAttribute('data-rldrop');if(dt.classList.contains('rln')&&rlKids()[id]&&!(UI.rlOpen2||{})[id])_rlHov=setTimeout(function(){UI.rlOpen2=UI.rlOpen2||{};UI.rlOpen2[id]=1;saveUI();var sd=$('.rlside');if(sd)sd.innerHTML=rlSideHtml();},800);}},true);
document.addEventListener('drop',function(e){if(!RLDRAG)return;var dt=rlDropTarget(e.target),keys=RLDRAG;e.preventDefault();e.stopImmediatePropagation();RLDRAG=null;document.body.classList.remove('rlmoving');
 $$('.dragging,.rlhot').forEach(function(x){x.classList.remove('dragging');x.classList.remove('rlhot');});if(!dt)return;rlMoveTo(keys,dt.getAttribute('data-rldrop'));},true);

/* ---------- v8: press-and-hold drag on phones/tablets + "Drop into…" tray ---------- */
/* touch: hold a card ~0.4 s -> it lifts, a tray of folders slides up; drag onto a folder (tray, sidebar row or sub-folder chip) to move it. A quick swipe still scrolls. */
var RLT8={on:false,keys:null,tm:0,pid:null,x0:0,y0:0,x:0,y:0,card:null,ghost:null,over:null,moved:false,raf:0,eatClick:0,lastTouch:0,mouse:false};
function rlCoarse(){try{return matchMedia('(hover:none) and (pointer:coarse)').matches;}catch(e){return false;}}
function rlSideVisible(){var s=$('.rlside');return !!(s&&s.offsetParent!==null&&getComputedStyle(s).display!=='none'&&s.getBoundingClientRect().width>0);}
function rlTrayHtml(keys){var k=rlKids(),root=rlRoot(),items=keys.map(rlFind).filter(Boolean),cols={},h='';items.forEach(function(i){cols[rlColOf(i)]=1;});
 var cur=Object.keys(cols).length===1?Object.keys(cols)[0]:'';
 (function walk(pid,dep){(k[pid]||[]).forEach(function(f){var here=f.id===cur;h+='<div class="rltrf'+(here?' here':'')+'" style="--dep:'+dep+'"'+(here?'':' data-rldrop="'+f.id+'" role="button" tabindex="0"')+'><span class="rlfi">'+rlFIcon(f,dep)+'</span><span class="mvn">'+esc(rlNice(f.n))+'</span>'+(here?'<em>here now</em>':'')+'</div>';walk(f.id,dep+1);});})(root,0);
 var i=items[0];
 return '<div class="rltrh"><span class="wth">'+rlMini(i)+'</span><span class="rltrt"><b>Drop into…</b><small>'+esc(items.length>1?items.length+' resources':(i?i.title:''))+'</small></span><button class="btn" data-rltraycancel="1">Cancel</button></div><div class="rltrl">'+h+'</div>';}
function rlTrayOpen(keys){rlTrayClose(true);if(!RL.data)return null;var t=document.createElement('div');t.id='rltray';t.className='rltray';t.setAttribute('role','dialog');t.setAttribute('aria-label','Drop into a folder');t.setAttribute('style',vars(SM.lib));
 t.innerHTML=rlTrayHtml(keys);document.body.appendChild(t);void t.offsetWidth;t.classList.add('on');return t;}
function rlTrayClose(now){var t=$('#rltray');if(!t)return;t.removeAttribute('id');t.classList.remove('on');if(now)t.remove();else setTimeout(function(){t.remove();},260);}
function rlDropHover(dt){if(dt&&dt.classList.contains('rlhot'))return;$$('.rlhot').forEach(function(x){x.classList.remove('rlhot');});clearTimeout(_rlHov);if(!dt)return;dt.classList.add('rlhot');
 var id=dt.getAttribute('data-rldrop');if(dt.classList.contains('rln')&&rlKids()[id]&&!(UI.rlOpen2||{})[id])_rlHov=setTimeout(function(){UI.rlOpen2=UI.rlOpen2||{};UI.rlOpen2[id]=1;saveUI();var sd=$('.rlside');if(sd)sd.innerHTML=rlSideHtml();},800);}
/* gently scroll the tray list (or the sidebar on tablets) when the finger/mouse sits near its top or bottom edge */
function rlEdgeScroll(x,y){var lists=[$('#rltray .rltrl')];if(rlSideVisible())lists.push($('.rlside'));lists.forEach(function(l){if(!l||l.scrollHeight<=l.clientHeight+2)return;var r=l.getBoundingClientRect();if(x<r.left||x>r.right||y<r.top-30||y>r.bottom+30)return;
 var e=36,d=0;if(y<r.top+e)d=-Math.ceil((r.top+e-y)/4);else if(y>r.bottom-e)d=Math.ceil((y-(r.bottom-e))/4);
 /* only after resting near the edge a moment, so just passing through the edge on the way in doesn't scroll */
 if(!d){l._edgeT=0;return;}var now=Date.now();if(!l._edgeT)l._edgeT=now;if(now-l._edgeT<350)return;l.scrollTop+=Math.max(-18,Math.min(18,d));});}
function rlEdgeLoop(){if(!RLT8.on){RLT8.raf=0;return;}rlEdgeScroll(RLT8.x,RLT8.y);var dt=rlTouchTarget(RLT8.x,RLT8.y);rlDropHover(dt);if(dt!==RLT8.over){RLT8.over=dt;if(dt&&navigator.vibrate)try{navigator.vibrate(6);}catch(e){}}RLT8.raf=requestAnimationFrame(rlEdgeLoop);}
function rlTouchTarget(x,y){var el=document.elementFromPoint(x,y);if(!el)return null;if(el.closest('[data-rltraycancel]'))return null;var dt=rlDropTarget(el);return dt&&dt.closest('#rltray,.rlside,.rlsub')?dt:null;}
function rlHoldReset(){clearTimeout(RLT8.tm);RLT8.tm=0;if(RLT8.card&&!RLT8.on)RLT8.card.classList.remove('rlpress');document.body.classList.remove('rlholding');}
function rlHoldStart(){var c=RLT8.card;if(!c||!c.isConnected)return rlHoldReset();var key=c.getAttribute('data-rlopen');if(!rlFind(key))return rlHoldReset();
 if(!RL.data){rlHoldReset();toast('Still loading your Drive folders — one moment');return;}
 var keys=RL.sel[key]?rlSelKeys():[key];RLT8.on=true;RLT8.keys=keys;RLT8.moved=false;RLT8.over=null;rlMenuClose();
 try{if(navigator.vibrate)navigator.vibrate(15);}catch(e){}
 c.classList.remove('rlpress');document.body.classList.add('rlmoving','rltouchdrag');(keys.length>1?$$('.rlc.sel'):[c]).forEach(function(x){x.classList.add('dragging');});c.classList.add('rllift');
 var g=document.createElement('div');g.className='rlghost';var cv=c.querySelector('.rlcv');g.innerHTML='<span class="rlgc">'+(cv?cv.innerHTML:'')+'</span>'+(keys.length>1?'<b>'+keys.length+'</b>':'');$$('button',g).forEach(function(b){b.remove();});
 document.body.appendChild(g);RLT8.ghost=g;rlGhostAt(RLT8.x,RLT8.y);rlTrayOpen(keys);if(!RLT8.raf)RLT8.raf=requestAnimationFrame(rlEdgeLoop);}
function rlGhostAt(x,y){if(RLT8.ghost)RLT8.ghost.style.transform='translate('+(x-44)+'px,'+(y-96)+'px) rotate(-3deg)';}
function rlDragEnd(drop){var keys=RLT8.keys,dt=drop?rlTouchTarget(RLT8.x,RLT8.y):null;RLT8.on=false;RLT8.keys=null;cancelAnimationFrame(RLT8.raf);RLT8.raf=0;clearTimeout(_rlHov);
 if(RLT8.ghost){RLT8.ghost.remove();RLT8.ghost=null;}document.body.classList.remove('rlmoving','rltouchdrag','rlholding');
 $$('.dragging,.rlhot,.rllift,.rlpress').forEach(function(x){x.classList.remove('dragging','rlhot','rllift','rlpress');});RLT8.card=null;RLT8.eatClick=Date.now();
 /* held still and let go: keep the tray up so she can tap a folder */
 if(drop&&!dt&&!RLT8.moved&&keys&&$('#rltray')){RLT8.tapKeys=keys;return;}
 rlTrayClose();if(dt&&keys)rlMoveTo(keys,dt.getAttribute('data-rldrop'));}
document.addEventListener('pointerdown',function(e){if(e.pointerType!=='touch'&&e.pointerType!=='pen')return;RLT8.lastTouch=Date.now();
 if(RLT8.on||route().sec!=='lib')return;var t=e.target;if(!t||!t.closest)return;var c=t.closest('.rlc[data-rlopen]');
 if(!c||t.closest('button,a,input,textarea,select,[data-rlstar],[data-rldel],[data-rlmenu]'))return;
 rlHoldReset();RLT8.card=c;RLT8.pid=e.pointerId;RLT8.x0=RLT8.x=e.clientX;RLT8.y0=RLT8.y=e.clientY;c.classList.add('rlpress');document.body.classList.add('rlholding');RLT8.tm=setTimeout(rlHoldStart,400);},true);
document.addEventListener('pointermove',function(e){if(e.pointerId!==RLT8.pid)return;RLT8.x=e.clientX;RLT8.y=e.clientY;
 if(RLT8.on){if(Math.abs(RLT8.x-RLT8.x0)+Math.abs(RLT8.y-RLT8.y0)>10)RLT8.moved=true;rlGhostAt(RLT8.x,RLT8.y);if(e.cancelable)e.preventDefault();return;}
 if(RLT8.tm&&Math.abs(e.clientX-RLT8.x0)+Math.abs(e.clientY-RLT8.y0)>8)rlHoldReset();},{capture:true,passive:false});
/* while dragging, stop the page from scrolling under the finger (iOS needs this on touchmove, not pointermove) */
document.addEventListener('touchmove',function(e){if(RLT8.on){if(e.cancelable)e.preventDefault();var p=e.touches&&e.touches[0];if(p){RLT8.x=p.clientX;RLT8.y=p.clientY;if(Math.abs(RLT8.x-RLT8.x0)+Math.abs(RLT8.y-RLT8.y0)>10)RLT8.moved=true;rlGhostAt(RLT8.x,RLT8.y);}}},{passive:false});
document.addEventListener('pointerup',function(e){if(e.pointerId!==RLT8.pid)return;RLT8.pid=null;if(RLT8.on){if(e.clientX||e.clientY){RLT8.x=e.clientX;RLT8.y=e.clientY;}rlDragEnd(true);}else rlHoldReset();},true);
document.addEventListener('pointercancel',function(e){if(e.pointerId!==RLT8.pid)return;RLT8.pid=null;if(RLT8.on)rlDragEnd(false);else rlHoldReset();},true);
/* no iOS/Android long-press menu or link preview on cards */
document.addEventListener('contextmenu',function(e){var t=e.target;if((RLT8.on||RLT8.tm||Date.now()-RLT8.lastTouch<1500)&&t&&t.closest&&t.closest('.rlc[data-rlopen]'))e.preventDefault();},true);
/* the click that follows a hold-drag must not open the card */
document.addEventListener('click',function(e){if(RLT8.eatClick&&Date.now()-RLT8.eatClick<500&&e.target&&e.target.closest&&e.target.closest('.rlc[data-rlopen]')){RLT8.eatClick=0;e.preventDefault();e.stopImmediatePropagation();}},true);
/* tray kept open after a still hold (and the mouse-drag tray): tap a folder or Cancel */
document.addEventListener('click',function(e){var tr=$('#rltray');if(!tr||RLT8.on)return;var t=e.target;
 if(t.closest&&t.closest('#rltray')){var dt=t.closest('[data-rldrop]');if(t.closest('[data-rltraycancel]')||dt){e.preventDefault();e.stopImmediatePropagation();var keys=RLT8.tapKeys;RLT8.tapKeys=null;rlTrayClose();if(dt&&keys)rlMoveTo(keys,dt.getAttribute('data-rldrop'));}return;}
 if(RLT8.eatClick&&Date.now()-RLT8.eatClick<500)return;RLT8.tapKeys=null;rlTrayClose();},true);
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&$('#rltray')){if(RLT8.on)rlDragEnd(false);RLT8.tapKeys=null;rlTrayClose();}},true);
/* a phone/tablet should never start the browser's own drag of a card (it would fight the hold-drag) */
document.addEventListener('dragstart',function(e){var c=e.target&&e.target.closest&&e.target.closest('.rlc[data-rlopen]');if(c&&(RLT8.on||RLT8.tm||Date.now()-RLT8.lastTouch<1200)){e.preventDefault();e.stopImmediatePropagation();}},true);
/* mouse drag on a narrow window (sidebar hidden): show the same tray to drop onto */
document.addEventListener('dragstart',function(){if(!RLDRAG||rlSideVisible())return;var keys=RLDRAG;setTimeout(function(){if(RLDRAG===keys){rlTrayOpen(keys);RLT8.mouse=true;}},0);});
document.addEventListener('dragover',function(e){if(RLDRAG&&RLT8.mouse)rlEdgeScroll(e.clientX,e.clientY);});
document.addEventListener('dragend',function(){if(RLT8.mouse){RLT8.mouse=false;rlTrayClose();}});
window.addEventListener('drop',function(){if(RLT8.mouse){RLT8.mouse=false;rlTrayClose();}},true);
window.addEventListener('hashchange',function(){if(RLT8.on)rlDragEnd(false);RLT8.tapKeys=null;rlTrayClose(true);});

/* the ⋯ menu on each card */
function rlMenuClose(){var m=$('#rlmenu');if(m)m.remove();$$('.rlmenub[aria-expanded=true]').forEach(function(b){b.setAttribute('aria-expanded','false');});}
function rlMenu(key,btn){var open=$('#rlmenu');var was=open&&open.getAttribute('data-k')===key;rlMenuClose();if(was)return;var i=rlFind(key);if(!i)return;
 var pr=rlPrintable(i),m=document.createElement('div');m.id='rlmenu';m.className='rlmenu';m.setAttribute('role','menu');m.setAttribute('data-k',key);m.setAttribute('style',vars(SM.lib));
 m.innerHTML='<button role="menuitem" data-rlweek="'+esc(key)+'">'+ic('cal')+'Use this week</button>'+
  '<button role="menuitem" data-rlmove="'+esc(key)+'">'+ic('folder')+'Move to…</button>'+
  '<div class="rlmcol"><span class="rlmh">Color label'+(i.color?' · <b>'+esc(rlColorName(i.color))+'</b>':i.ec?' · <b>'+esc(rlColorName(i.ec))+'</b> from folder':'')+'</span>'+rlSwatches(i.color,'data-rlcolmenu','menuitemradio')+'</div>'+
  (pr?'<button role="menuitem" data-rlprint="'+esc(key)+'">'+ic('print')+'Print</button>':'')+
  '<button role="menuitem" data-rledit="'+esc(key)+'">'+ic('pen')+'Edit</button>'+
  '<button role="menuitem" data-rlselstart="'+esc(key)+'">'+ic('check',2.4)+'Select more</button>'+
  '<button role="menuitem" class="del" data-rldel="'+esc(key)+'">'+ic('trash')+'Delete</button>';
 document.body.appendChild(m);btn.setAttribute('aria-expanded','true');RL.menuBtn=btn;rlMenuPlace();var f=m.querySelector('button');if(f)f.focus({preventScroll:true});}
function rlMenuPlace(){var m=$('#rlmenu'),btn=RL.menuBtn;if(!m)return;if(!btn||!btn.isConnected){rlMenuClose();return;}
 var r=btn.getBoundingClientRect(),w=m.offsetWidth,h=m.offsetHeight;if(r.bottom<0||r.top>window.innerHeight){rlMenuClose();return;}var x=Math.min(window.innerWidth-w-8,Math.max(8,r.right-w)),y=r.bottom+6;if(y+h>window.innerHeight-8)y=Math.max(8,r.top-h-6);
 m.style.left=x+'px';m.style.top=y+'px';}
window.addEventListener('scroll',function(){if($('#rlmenu'))rlMenuPlace();},true);
window.addEventListener('resize',rlMenuClose);

/* One-tap Print: PDFs, Word, Slides, pictures (Google files print as PDF). Big files (over 60 MB) open in Drive instead. */
var RL_PRINT_IMG=/^image\/(jpe?g|png|gif|webp|bmp|svg\+xml)$/i;
function rlPrintKind(i){if(!i||i.k!=='d')return '';var m=String(i.mime||''),e=rlExt(i.name);
 if(/^application\/vnd\.google-apps\.(document|presentation|spreadsheet|drawing)$/.test(m))return 'gexp';
 if(i.g==='pdf')return 'pdf';
 if(i.g==='img'&&RL_PRINT_IMG.test(m))return 'img';
 if((i.g==='doc'||i.g==='slides')&&!/^(pages|key)$/.test(e))return 'conv';
 return '';}
function rlPrintable(i){return !!rlPrintKind(i);}
function rlIsTouch(){var u=navigator.userAgent||'';if(window.matchMedia&&matchMedia('(hover:none) and (pointer:coarse)').matches)return true;return /iPhone|iPad|iPod|Android/.test(u)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);}
function rlPrintBtnReset(btn){if(btn&&btn.isConnected){btn.disabled=false;btn.innerHTML=ic('print')+'<span class="bl">Print</span>';}}
function rlPrint(key,btn){var i=rlFind(key),kind=rlPrintKind(i);rlMenuClose();if(!kind)return;
 if(i.size>RL_DLMAX){window.open(i.v||('https://drive.google.com/file/d/'+i.id+'/view'),'_blank','noopener');toast('This one is big — print it from Drive');return;}
 if(RL.printing){toast('Getting the last one ready…');return;}RL.printing=true;
 if(btn){btn.disabled=true;btn.innerHTML=ic('print')+'<span class="bl">Getting it ready…</span>';}else toast('Getting it ready to print…');
 var get=kind==='conv'?api('rlPdf',[i.id]).then(function(r){if(!r||!r.d)throw 'pdf';return [[r.d],r.mime||'application/pdf',r.name];}):rlBytes(i,btn);
 get.then(function(x){var bytes=x[0].map(function(p){var b=atob(p),u=new Uint8Array(b.length);for(var k=0;k<b.length;k++)u[k]=b.charCodeAt(k);return u;});
   var mime=kind==='img'?(i.mime||x[1]):'application/pdf',blob=new Blob(bytes,{type:mime});RL.printing=false;rlPrintBtnReset(btn);
   rlPrintBlob(blob,kind==='img',i.title,String(x[2]||i.name).replace(/\.(docx?|pptx?|odt|odp|rtf|txt|pps|ppsx)$/i,'')+(kind==='img'?'':'.pdf'));})
 .catch(function(e){RL.printing=false;rlPrintBtnReset(btn);console.warn('print',e);toast('Couldn’t get it ready — opening it in Drive');
   window.open(i.v||('https://drive.google.com/file/d/'+i.id+'/view'),'_blank','noopener');});}
function rlBytes(i,btn){var parts=[],off=0,mime=i.mime,name=i.name,size=i.size||0;
 function step(){return api('rlGet',[i.id,off,6291456]).then(function(r){parts.push(r.d);mime=r.mime;name=r.name||name;size=r.size||size;var n=Math.floor(r.d.length*3/4)-(r.d.slice(-2)==='=='?2:r.d.slice(-1)==='='?1:0);off+=n;
   if(btn&&size>6291456)btn.innerHTML=ic('print')+'<span class="bl">Getting it ready… '+Math.min(99,Math.round(100*off/size))+'%</span>';if(r.done||!n)return;return step();});}
 return step().then(function(){return [parts,mime,name];});}
function rlPrintBlob(blob,isImg,title,fname){var u=URL.createObjectURL(blob);RL.lastPrint={img:isImg,type:blob.type,size:blob.size,at:Date.now(),mode:''};
 if(rlIsTouch())return rlPrintReady(blob,u,title,fname);
 var old=$('#rlprintf');if(old)old.remove();var f=document.createElement('iframe');f.id='rlprintf';f.title='Print';f.setAttribute('aria-hidden','true');
 f.style.cssText='position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
 var loaded=false,fire=function(){loaded=true;setTimeout(function(){try{f.contentWindow.focus();f.contentWindow.print();RL.lastPrint.mode='dialog';}catch(e){RL.lastPrint.mode='tab';window.open(u,'_blank');}},isImg?60:400);};
 if(isImg){f.srcdoc='<!doctype html><html><head><title>'+esc(title)+'</title><style>@page{margin:10mm}html,body{margin:0;height:100%}body{display:flex;align-items:center;justify-content:center}img{max-width:100%;max-height:100vh;object-fit:contain}</style></head><body><img src="'+u+'"></body></html>';
  f.onload=function(){var im=f.contentDocument&&f.contentDocument.querySelector('img');if(im&&!im.complete){im.onload=fire;im.onerror=fire;}else fire();};}
 else{f.onload=fire;f.src=u;}
 document.body.appendChild(f);setTimeout(function(){if(!loaded&&$('#rlprintf')===f&&(!FORM||FORM.view)){f.remove();rlPrintReady(blob,u,title,fname);}},7000);}
/* a “Ready to print” sheet: phones/tablets (the share sheet has Print), or when this browser can't print the file in place */
function rlPrintReady(blob,u,title,fname){var fl=null;try{fl=new File([blob],fname||'print.pdf',{type:blob.type});}catch(e){}
 FORM={s:SM.lib,lib:1,mode:'printready',f:{}};RL.printFile=rlIsTouch()?fl:null;RL.printUrl=u;
 rlSheet('Ready to print','<div class="wkwhat"><span class="wth"><b style="background:#E7DFF8;color:#5B4B8A">'+ic('print')+'</b></span><b>'+esc(title)+'</b></div><p class="hint">'+(rlIsTouch()?'Tap Print, then choose <b>Print</b> and your printer.':'Tap Print — it opens in a new tab. Then press <b>⌘P</b> (Mac) or <b>Ctrl+P</b>.')+'</p>',
  '<span class="grow"></span><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-rlprintgo="1">'+ic('print')+'Print</button>');RL.lastPrint.mode='sheet';}
function rlPrintGo(){var fl=RL.printFile,u=RL.printUrl;
 if(fl&&navigator.canShare&&navigator.canShare({files:[fl]})){navigator.share({files:[fl],title:fl.name}).catch(function(){});RL.lastPrint.mode='share';}
 else{window.open(u,'_blank');RL.lastPrint.mode='tab';}closeSheet();}

/* clicks for v7 (called first from libClick) */
function v7Click(e,t){var el;
 if(t.closest('#rlmenu [role=menuitem]'))setTimeout(rlMenuClose,0);
 if((el=t.closest('[data-rlmenu]'))){e.stopPropagation();e.preventDefault();rlMenu(el.getAttribute('data-rlmenu'),el);return true;}
 if($('#rlmenu')&&!t.closest('#rlmenu'))rlMenuClose();
 if((el=t.closest('[data-rlweek]'))){e.stopPropagation();e.preventDefault();rlWeekSheet(el.getAttribute('data-rlweek'));return true;}
 if((el=t.closest('[data-wkadd]'))){rlWeekAdd(el.getAttribute('data-wkadd'));return true;}
 if((el=t.closest('[data-rlmove]'))){e.stopPropagation();e.preventDefault();rlMoveSheet(el.getAttribute('data-rlmove'));return true;}
 if((el=t.closest('[data-mvto]'))){if(FORM&&FORM.mode==='move')rlMoveTo(FORM.keys,el.getAttribute('data-mvto'));return true;}
 if((el=t.closest('[data-rlprint]'))){e.stopPropagation();e.preventDefault();rlPrint(el.getAttribute('data-rlprint'),el.closest('.sh-f')?el:null);return true;}
 if((el=t.closest('[data-rlprintgo]'))){rlPrintGo();return true;}
 if((el=t.closest('[data-wopen]'))){e.stopPropagation();e.preventDefault();wkOpen(el.getAttribute('data-wopen'));return true;}
 if((el=t.closest('[data-wresx]'))){e.stopPropagation();e.preventDefault();wkRemove(el.getAttribute('data-wresx'));return true;}
 if((el=t.closest('[data-rlselstart]'))){rlMenuClose();RL.sel[el.getAttribute('data-rlselstart')]=1;libRefreshList();toast('Tap more cards to select them');return true;}
 if((el=t.closest('[data-rlselx]'))){rlSelClear();return true;}
 if((el=t.closest('[data-rlselmove]'))){rlMoveSheet(rlSelKeys());return true;}
 if((el=t.closest('[data-rlselweek]'))){rlWeekSheet(rlSelKeys());return true;}
 if((el=t.closest('[data-rlseldel]'))){rlSelDelSheet(rlSelKeys());return true;}
 if((el=t.closest('[data-rlseldelgo]'))){if(FORM&&FORM.mode==='seldel')rlDelMany(FORM.keys);return true;}
 if((el=t.closest('.rlc[data-rlopen]'))&&!t.closest('[data-rlstar],[data-rldel]')&&(e.metaKey||e.ctrlKey||e.shiftKey||rlSelKeys().length)){e.preventDefault();rlSelToggle(el.getAttribute('data-rlopen'));return true;}
 return false;}
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&$('#rlmenu')){rlMenuClose();e.stopImmediatePropagation();}},true);

/* ---------- Behavior weekly tally (v10) ----------
   Matches Kenzi's paper sheet: one chart per child per week, rows = behaviors, columns Mon–Fri.
   One doc per child per week: {id:'prek_bht_<rand>', kind:'prek', sec:'bhtally',
     f:{child, week:'<Monday ISO date>', c:{'<rowKey>|<mon..fri>':n}, notes}}  (no top-level remind).
   Rows are a list (bhRows); a doc "prek_bhrows" {f:{rows:[{k,l,s}]}} can rename/add rows later. */
var BH_ROWS=[{k:'redirection',l:'Redirection',s:'Redirect'},{k:'refusal',l:'Refusal',s:'Refusal'},{k:'selfharm',l:'Self Harm',s:'Self harm'},{k:'hitkick',l:'Hit/Kick',s:'Hit/Kick'},{k:'elope',l:'Elope',s:'Elope'}];
var BH_DAYS=[['mon','Mon'],['tue','Tue'],['wed','Wed'],['thu','Thur'],['fri','Fri']];
var BH={pop:null,noteT:null,lp:null,eat:0,lastPrint:null};
function bhRows(){var d=DB.prek_bhrows,r=d&&!d.hidden&&d.f&&d.f.rows;return (r&&r.length)?r:BH_ROWS;}
function bhRow(k){return bhRows().filter(function(r){return r.k===k;})[0]||{k:k,l:k,s:k};}
function bhKid(){var st=students(),k=UI.bhKid;if(k&&st.indexOf(k)>=0)return k;var cf=UI.cf_behavior;if(cf&&st.indexOf(cf)>=0)return cf;return st[0]||'';}
function bhWeek(){return monday(UI.bhWeek||today());}
function bhMD(s){var d=pd(s);return (d.getMonth()+1)+'/'+d.getDate();}
function bhRange(w){return fmtD(w)+' – '+fmtD(addDays(w,4));}
function bhQuietRemove(id){applyOp({op:'del',id:id});OUT=OUT.filter(function(o,i){return (i===0&&flushing)||!(o.op==='put'&&o.item.id===id);});OUT.push({op:'del',id:id});persist();flush();}
/* the week's doc for a child; if two devices each started one offline, fold them into the oldest (counts add up) */
function bhFind(child,week){var a=docs('bhtally').filter(function(d){return d.f&&d.f.child===child&&d.f.week===week;}).sort(function(x,y){return (x.created||0)-(y.created||0)||(x.id<y.id?-1:1);});
 if(a.length>1){var m=JSON.parse(JSON.stringify(a[0]));m.f.c=m.f.c||{};var notes=[m.f.notes||''];
  a.slice(1).forEach(function(d){var c=d.f.c||{};for(var k in c)m.f.c[k]=(m.f.c[k]||0)+(+c[k]||0);if(d.f.notes&&notes.indexOf(d.f.notes)<0)notes.push(d.f.notes);});
  m.f.notes=notes.filter(Boolean).join('\n');save(m,true);a.slice(1).forEach(function(d){bhQuietRemove(d.id);});return DB[m.id];}
 return a[0]||null;}
function bhN(doc,rk,dk){var c=doc&&doc.f&&doc.f.c;return (c&&+c[rk+'|'+dk])||0;}
function bhChange(child,week,rk,di,delta){if(!child)return 0;var d=bhFind(child,week);d=d?JSON.parse(JSON.stringify(d)):{id:'prek_bht_'+uid(),sec:'bhtally',f:{child:child,week:week,c:{},notes:''}};
 d.f.c=d.f.c||{};var key=rk+'|'+BH_DAYS[di][0],old=+d.f.c[key]||0,n=Math.max(0,old+delta);if(n===old)return n;
 if(n)d.f.c[key]=n;else delete d.f.c[key];save(d,true);bhPaint(child,week,rk,di,n);return n;}
/* tally marks: | | | | with a strike through every 5, like on paper */
function bhMarks(n,print){var h='',g=Math.floor(n/5),r=n%5,cap=print?60:40,shown=0,col=print?'#000':'currentColor';
 function grp(k,strike){var s='<svg class="tg" viewBox="0 0 26 24" width="26" height="24" aria-hidden="true">';for(var i=0;i<k;i++)s+='<line x1="'+(4+i*5.5)+'" y1="3" x2="'+(4+i*5.5)+'" y2="21" stroke="'+col+'" stroke-width="2.2" stroke-linecap="round"/>';
  if(strike)s+='<line x1="1" y1="18" x2="25" y2="6" stroke="'+col+'" stroke-width="2.2" stroke-linecap="round"/>';return s+'</svg>';}
 for(var i=0;i<g&&shown<cap;i++){h+=grp(4,true);shown+=5;}if(r&&shown<cap)h+=grp(r,false);if(n>cap)h+='<span class="tmore">…</span>';return h;}
function bhCellInner(n){return n?'<span class="tl">'+bhMarks(n)+'</span><span class="tot">'+n+'</span>':'<span class="tadd" aria-hidden="true">+</span>';}
function bhCellLabel(rk,di,w,n){return bhRow(rk).l+', '+BH_DAYS[di][1]+' '+bhMD(addDays(w,di))+': '+n+'. Tap to add one, press and hold to take one away.';}
function bhPaint(child,week,rk,di,n){if(child!==bhKid()||week!==bhWeek())return;var c=$('[data-bht="'+rk+'|'+di+'"]');if(!c)return;c.innerHTML=bhCellInner(n);c.classList.toggle('has',n>0);c.setAttribute('aria-label',bhCellLabel(rk,di,week,n));
 if(BH.pop&&BH.pop.rk===rk&&BH.pop.di===di)bhPopPaint();}
function bhGridHtml(child,w){var doc=child?bhFind(child,w):null,t=today(),h='<div class="bhgrid" role="grid" aria-label="Behavior tally for '+esc(child)+', '+esc(bhRange(w))+'"><div class="bhk"></div>';
 BH_DAYS.forEach(function(x,i){var dt=addDays(w,i);h+='<div class="bhd'+(dt===t?' td':'')+'"><b>'+x[1]+'</b><small>'+bhMD(dt)+'</small></div>';});
 bhRows().forEach(function(r){h+='<div class="bhr"><span class="lv">'+esc(r.l)+'</span><span class="ls">'+esc(r.s||r.l)+'</span></div>';
  BH_DAYS.forEach(function(x,i){var n=bhN(doc,r.k,x[0]),dt=addDays(w,i);h+='<button type="button" class="bhc'+(dt===t?' td':'')+(n?' has':'')+'" data-bht="'+esc(r.k)+'|'+i+'" aria-label="'+esc(bhCellLabel(r.k,i,w,n))+'">'+bhCellInner(n)+'</button>';});});
 return h+'</div>';}
function bhTabs(cur){return '<div class="tabs"><button class="'+(cur==='tally'?'on':'')+'" data-go="behavior">Weekly tally</button><button class="'+(cur==='abc'?'on':'')+'" data-go="behavior/abc">ABC log</button></div>';}
function bhView(s,sub){if(sub==='abc'){var a=filt(s,docs('behavior')).sort(byDateDesc),h='<div class="bar">'+bhTabs('abc')+'<span class="grow"></span>'+addBtn(s,'Add')+'</div>'+childChips(s);
  return h+(a.length?a.map(function(d){return rowHtml(s,d);}).join(''):emptyHtml('Nothing here yet','Tap “Add” to make your first ABC entry.'));}
 var st=students(),child=bhKid(),w=bhWeek();
 var h='<div class="bar">'+bhTabs('tally')+'<span class="grow"></span>'+(child?'<button class="ghost" data-bhprint="1">'+ic('print')+'Print</button>':'')+'</div>';
 if(!st.length)return h+'<div class="empty"><b>Add your kids first</b>Each child gets their own weekly tally chart. <br><br><button class="add" data-go="students">'+ic('users')+'Go to Students</button></div>';
 h+='<div class="chips bhkids">'+st.map(function(n){return '<button class="chip'+(n===child?' on':'')+stKC(n)+'" data-bhkid="'+esc(n)+'"'+stKS(n)+'>'+stKD(n)+esc(n)+'</button>';}).join('')+'</div>';
 h+='<div class="wnav bhwk"><button data-bhwk="-7" aria-label="Previous week">‹</button><b>'+esc(bhRange(w))+'</b><button data-bhwk="7" aria-label="Next week">›</button>'+(w!==monday()?'<button class="today" data-bhwk="0">This week</button>':'')+'</div>';
 var doc=bhFind(child,w),notes=doc&&doc.f.notes||'';
 h+='<div class="bhsheet"><div class="bhhead"><div><span>Name</span><b>'+esc(child)+'</b></div><div><span>Date</span><b>'+esc(bhMD(w)+' – '+bhMD(addDays(w,4)))+'</b></div></div>'+bhGridHtml(child,w)+
  '<p class="hint bhhint">Tap a box to add a tally. '+(rlIsTouch()?'Press and hold a box':'Right-click (or press and hold) a box')+' to take one away or add an ABC note.</p>'+
  '<div class="bhnotes"><label for="bhnotes">Notes</label><textarea id="bhnotes" class="lined" rows="4" data-child="'+esc(child)+'" data-week="'+w+'" placeholder="Was able to find her name…">'+esc(notes)+'</textarea></div></div>';
 return h;}
/* notes autosave */
function bhNoteSoon(){clearTimeout(BH.noteT);BH.noteT=setTimeout(bhNoteSave,700);}
function bhNoteSave(){clearTimeout(BH.noteT);BH.noteT=null;var ta=$('#bhnotes');if(!ta)return;var child=ta.getAttribute('data-child'),week=ta.getAttribute('data-week'),v=ta.value;if(!child||!week)return;
 var d=bhFind(child,week);if(!d&&!v.trim())return;d=d?JSON.parse(JSON.stringify(d)):{id:'prek_bht_'+uid(),sec:'bhtally',f:{child:child,week:week,c:{},notes:''}};if((d.f.notes||'')===v)return;d.f.notes=v;save(d,true);}
function bhNoteFlush(){if(BH.noteT)bhNoteSave();}
/* +/- popover (press and hold, or right-click) */
function bhPopOpen(cell){var p=cell.getAttribute('data-bht').split('|');BH.pop={child:bhKid(),week:bhWeek(),rk:p[0],di:+p[1]};var el=$('#bhpop');
 if(!el){el=document.createElement('div');el.id='bhpop';el.setAttribute('role','dialog');document.body.appendChild(el);}
 el.setAttribute('style',vars(SM.behavior));bhPopPaint();el.classList.add('on');
 var r=cell.getBoundingClientRect(),pw=el.offsetWidth,ph=el.offsetHeight,vw=document.documentElement.clientWidth,vh=window.innerHeight,top0=window.innerWidth<=700?72:8;
 var x=Math.min(Math.max(8,r.left+r.width/2-pw/2),vw-pw-8),y=r.bottom+6;if(y+ph>vh-8)y=r.top-ph-6;if(y<top0)y=Math.max(top0,Math.min(vh-ph-8,r.top+8));
 el.style.left=x+'px';el.style.top=y+'px';var b=$('[data-bhpm="1"]',el);if(b&&window.innerWidth>700)b.focus();}
function bhPopPaint(){var el=$('#bhpop'),P=BH.pop;if(!el||!P)return;var n=bhN(bhFind(P.child,P.week),P.rk,BH_DAYS[P.di][0]),dt=addDays(P.week,P.di);
 el.innerHTML='<div class="bpt"><b>'+esc(bhRow(P.rk).l)+'</b><span>'+BH_DAYS[P.di][1]+' '+bhMD(dt)+' · '+esc(P.child)+'</span><button class="x" data-bhpopx="1" aria-label="Close">×</button></div>'+
  '<div class="bpn"><button data-bhpm="-1" aria-label="Take one away"'+(n?'':' disabled')+'>−</button><b aria-live="polite">'+n+'</b><button data-bhpm="1" aria-label="Add one">+</button></div>'+
  '<button class="bpabc" data-bhabc="1">'+ic('pen')+'Add an ABC note</button>';}
function bhPopClose(){var el=$('#bhpop');if(el)el.classList.remove('on');BH.pop=null;}
function bhTap(cell,delta){var p=cell.getAttribute('data-bht').split('|'),rk=p[0],di=+p[1],child=bhKid(),week=bhWeek();var n=bhChange(child,week,rk,di,delta);
 toast(bhRow(rk).l+' · '+BH_DAYS[di][1]+': '+n,function(){bhChange(child,week,rk,di,-delta);});}
function bhClick(e,t){var el;
 if((el=t.closest('#bhpop'))){if((el=t.closest('[data-bhpm]'))){var P=BH.pop;if(P){var dd=+el.getAttribute('data-bhpm');bhChange(P.child,P.week,P.rk,P.di,dd);bhPopPaint();}}
  else if(t.closest('[data-bhpopx]'))bhPopClose();
  else if(t.closest('[data-bhabc]')){var Q=BH.pop;bhPopClose();if(Q)openForm('behavior',null,{child:Q.child,date:addDays(Q.week,Q.di),b:bhRow(Q.rk).l+' — '});}
  return true;}
 if(t.closest('[data-bht]')&&Date.now()-BH.eat<700){e.preventDefault();return true;}
 if(BH.pop){var onCell=t.closest('[data-bht]');bhPopClose();if(onCell){e.preventDefault();return true;}}
 if((el=t.closest('[data-bht]'))){e.preventDefault();bhTap(el,1);return true;}
 if((el=t.closest('[data-bhkid]'))){bhNoteFlush();UI.bhKid=el.getAttribute('data-bhkid');saveUI();render();return true;}
 if((el=t.closest('[data-bhwk]'))){bhNoteFlush();var n=+el.getAttribute('data-bhwk');UI.bhWeek=n?addDays(bhWeek(),n):monday();saveUI();render();return true;}
 if((el=t.closest('[data-bhprint]'))){bhNoteFlush();bhPrint();return true;}
 if((el=t.closest('[data-bhprintgo]'))){bhPrintHere(BH.printHtml);closeSheet();return true;}
 return false;}
/* press-and-hold on a box opens the +/- popover */
document.addEventListener('pointerdown',function(e){var c=e.target.closest&&e.target.closest('[data-bht]');if(!c||e.button>0)return;clearTimeout(BH.lp&&BH.lp.t);
 BH.lp={x:e.clientX,y:e.clientY,c:c,t:setTimeout(function(){BH.eat=Date.now();try{navigator.vibrate&&navigator.vibrate(15);}catch(x){}bhPopOpen(c);BH.lp=null;},450)};});
document.addEventListener('pointermove',function(e){var L=BH.lp;if(L&&(Math.abs(e.clientX-L.x)>10||Math.abs(e.clientY-L.y)>10)){clearTimeout(L.t);BH.lp=null;}},{passive:true});
['pointerup','pointercancel'].forEach(function(n){document.addEventListener(n,function(){if(BH.lp){clearTimeout(BH.lp.t);BH.lp=null;}});});
document.addEventListener('contextmenu',function(e){var c=e.target.closest&&e.target.closest('[data-bht]');if(!c)return;e.preventDefault();var held=!!BH.lp;if(BH.lp){clearTimeout(BH.lp.t);BH.lp=null;}
 if(BH.pop&&Date.now()-BH.eat<900)return;if(held)BH.eat=Date.now();bhPopOpen(c);});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&BH.pop){bhPopClose();e.stopImmediatePropagation();return;}
 var c=e.target.closest&&e.target.closest('[data-bht]');if(c&&(e.key==='-'||e.key==='Backspace'||e.key==='Delete')){e.preventDefault();bhTap(c,-1);}},true);
document.addEventListener('input',function(e){if(e.target&&e.target.id==='bhnotes')bhNoteSoon();});
document.addEventListener('focusout',function(e){if(e.target&&e.target.id==='bhnotes')setTimeout(bhNoteFlush,0);});
window.addEventListener('pagehide',bhNoteFlush);
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')bhNoteFlush();});
window.addEventListener('scroll',function(){if(BH.pop)bhPopClose();},{passive:true});
/* today's tallies across all kids (dashboard tile) */
function bhTodayTotal(){var t=today(),w=monday(t),di=(pd(t).getDay()+6)%7;if(di>4)return 0;var dk=BH_DAYS[di][0],n=0;
 docs('bhtally').forEach(function(d){if(d.f&&d.f.week===w){var c=d.f.c||{};for(var k in c)if(k.split('|')[1]===dk)n+=+c[k]||0;}});return n;}
/* ---- print: one portrait page that looks like the paper sheet ---- */
function bhPrintHtml(child,w){var doc=bhFind(child,w),notes=String(doc&&doc.f.notes||'').split('\n'),base=location.href.replace(/[#?].*$/,'').replace(/[^\/]*$/,'');
 var lines=[];notes.forEach(function(l){l=l.trim();if(l)lines.push(l);});var nl=Math.max(5,lines.length);
 var css='@font-face{font-family:Lato;src:url('+base+'fonts/Lato-Regular.woff2) format("woff2");font-weight:400}@font-face{font-family:Lato;src:url('+base+'fonts/Lato-Bold.woff2) format("woff2");font-weight:700}'+
  '@page{size:letter portrait;margin:0.5in}html,body{margin:0;background:#fff;color:#000}'+
  '.bhp{font-family:Lato,"Helvetica Neue",Arial,sans-serif;width:7.3in;margin:0 auto;-webkit-print-color-adjust:exact;print-color-adjust:exact}'+
  '.bhp .hd{margin:0 0 .22in .55in}.bhp .hl{display:flex;align-items:flex-end;gap:10px;margin:0 0 .14in;font-weight:700;font-size:25pt;line-height:1}'+
  '.bhp .hl i{flex:0 0 auto;font-style:normal}.bhp .hl b{flex:0 1 4.4in;border-bottom:2px solid #000;font-weight:400;font-size:20pt;padding:0 6px 3px;min-height:26pt}'+
  '.bhp table{border-collapse:collapse;width:100%;table-layout:fixed}.bhp th{font-size:17pt;font-weight:700;padding:0 0 2px;line-height:1.05}.bhp th small{display:block;font-size:11pt;font-weight:400}'+
  '.bhp th.k{width:.55in}.bhp td{border:3px solid #000;height:1.0in;vertical-align:top;padding:5px 6px;position:relative}'+
  '.bhp td.l{border:0;padding:0;vertical-align:middle;text-align:center}.bhp td.l span{display:inline-block;writing-mode:vertical-rl;transform:rotate(180deg);font-weight:700;font-size:12.5pt;white-space:nowrap}'+
  '.bhp .tl{display:flex;flex-wrap:wrap;gap:2px 5px}.bhp .tl svg{width:24px;height:22px}.bhp .tot{position:absolute;left:50%;bottom:6px;transform:translateX(-50%);width:34px;height:34px;border:2px solid #000;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:15pt}'+
  '.bhp h2{text-align:center;font-size:21pt;margin:.06in 0 0;font-weight:700}.bhp .ln{border-bottom:3px solid #000;height:.34in;margin:0 .25in 0 .7in;font-size:14pt;display:flex;align-items:flex-end;padding:0 4px 2px;white-space:nowrap;overflow:hidden}';
 var h='<div class="bhp"><div class="hd"><div class="hl"><i>Name</i><b>'+esc(child)+'</b></div><div class="hl"><i>Date</i><b>'+esc(bhMD(w)+' – '+bhMD(addDays(w,4)))+'</b></div></div>';
 h+='<table><thead><tr><th class="k"></th>'+BH_DAYS.map(function(x,i){return '<th>'+x[1]+'<small>'+bhMD(addDays(w,i))+'</small></th>';}).join('')+'</tr></thead><tbody>';
 bhRows().forEach(function(r){h+='<tr><td class="l"><span>'+esc(r.l)+'</span></td>'+BH_DAYS.map(function(x){var n=bhN(doc,r.k,x[0]);return '<td>'+(n?'<div class="tl">'+bhMarks(n,true)+'</div><div class="tot">'+n+'</div>':'')+'</td>';}).join('')+'</tr>';});
 h+='</tbody></table><h2>Notes</h2>';for(var i=0;i<nl;i++)h+='<div class="ln">'+esc(lines[i]||'')+'</div>';h+='</div>';
 return {css:css,body:h,title:'Behavior tally – '+child+' – '+bhMD(w)};}
function bhDocHtml(P){return '<!doctype html><html><head><meta charset="utf-8"><title>'+esc(P.title)+'</title><style>'+P.css+'</style></head><body>'+P.body+'</body></html>';}
function bhPrintHere(P){if(!P)return;var po=$('#printout');po.innerHTML='<style>'+P.css+'@media print{#printout{font-size:inherit}}</style>'+P.body;BH.lastPrint.mode='printout';
 setTimeout(function(){window.print();setTimeout(function(){po.innerHTML='';},1500);},60);}
function bhPrint(){var child=bhKid(),w=bhWeek();if(!child)return;var P=bhPrintHtml(child,w);BH.printHtml=P;BH.lastPrint={child:child,week:w,at:Date.now(),mode:'',html:bhDocHtml(P)};
 if(rlIsTouch()){var s=SM.behavior,sh=$('#sheet');FORM={s:s,mode:'bhprint',f:{}};
  sh.setAttribute('style',vars(s));sh.innerHTML='<div class="sh-h"><div class="badge">'+ic('print')+'</div><h2>Ready to print</h2><button class="x" data-act="close" aria-label="Close">×</button></div>'+
   '<div class="sh-b"><p><b>'+esc(child)+'</b> · '+esc(bhRange(w))+'</p><p class="hint">Tap Print, then choose your printer — or use Share in that screen to save it as a PDF.</p></div>'+
   '<div class="sh-f"><span class="grow"></span><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-bhprintgo="1">'+ic('print')+' Print</button></div>';
  sh.classList.add('on');sh.setAttribute('aria-hidden','false');$('#shade').classList.add('on');document.body.style.overflow='hidden';document.body.classList.add('sheeton');BH.lastPrint.mode='sheet';return;}
 var old=$('#bhprintf');if(old)old.remove();var f=document.createElement('iframe');f.id='bhprintf';f.title='Print';f.setAttribute('aria-hidden','true');
 f.style.cssText='position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
 f.onload=function(){var fire=function(){try{f.contentWindow.focus();f.contentWindow.print();BH.lastPrint.mode='dialog';}catch(x){bhPrintHere(P);}};
  try{var fd=f.contentDocument;(fd&&fd.fonts&&fd.fonts.ready?fd.fonts.ready:Promise.resolve()).then(function(){setTimeout(fire,80);});}catch(x){fire();}};
 f.srcdoc=BH.lastPrint.html;document.body.appendChild(f);}

/* ---------- v11: color labels for library items ----------
   She picks a color for any file/link herself, like a label. Stored the same way as favorites/tags/notes, so it syncs phone ↔ Mac:
   Drive files -> f.color on the "prek_rlm_<fileId>" doc (sec rlm); links / videos / older uploads -> f.color on their prek_lib_ doc.
   What each color means (optional names, e.g. Red = "Use this week") -> one doc "prek_rlcolors" {sec:'rlcolors', f:{names:{red:'…'}}}.
   Filter: UI.rlColor (one color key) shows only that color, together with the type chips / search / collection. */
var RLC=[{k:'red',l:'Red',c:'#E0524A'},{k:'orange',l:'Orange',c:'#EE8A35'},{k:'yellow',l:'Yellow',c:'#E8B923'},{k:'green',l:'Green',c:'#43A660'},{k:'teal',l:'Teal',c:'#1FA39B'},
 {k:'blue',l:'Blue',c:'#3B7DDD'},{k:'purple',l:'Purple',c:'#8A5CCB'},{k:'pink',l:'Pink',c:'#E2629F'},{k:'brown',l:'Brown',c:'#9A6A45'},{k:'gray',l:'Gray',c:'#7C8593'}];
var RLCM={};RLC.forEach(function(x){RLCM[x.k]=x;});
function rlColorKey(v){v=String(v||'');return RLCM[v]?v:'';}
function rlColorNames(){var d=DB.prek_rlcolors;return d&&!d.hidden&&d.f&&d.f.names||{};}
function rlColorName(k){var n=String(rlColorNames()[k]||'').trim();return n||(RLCM[k]?RLCM[k].l:'');}
function rlColorNamed(k){return !!String(rlColorNames()[k]||'').trim();}
function rlColorAttr(i){if(!i.ec)return '';return ' style="--lc:'+RLCM[i.ec].c+'"';}
function rlColorDot(i,cls){if(!i.ec)return '';var inh=!i.color,n=rlColorName(i.ec)+(inh&&i.ecf?' · from '+rlColName(i.ecf)+' folder':'');return '<i class="rlcd'+(inh?' inh':'')+(cls?' '+cls:'')+'" style="--lc:'+RLCM[i.ec].c+'" role="img" aria-label="Color label: '+esc(n)+'" title="'+esc(n)+'"></i>';}
/* the swatch row (menu, edit sheet, color sheet) */
function rlSwatches(cur,attr,role){cur=rlColorKey(cur);
 return '<div class="rlsw" role="group" aria-label="Color label">'+RLC.map(function(x){var on=cur===x.k,n=rlColorName(x.k);
   return '<button type="button" class="rlswb'+(on?' on':'')+'" '+attr+'="'+x.k+'"'+(role?' role="'+role+'"':'')+' aria-pressed="'+on+'" aria-label="'+esc(n)+'" title="'+esc(n)+'" style="--lc:'+x.c+'">'+(on?ic('check',3.2):'')+'</button>';}).join('')+
  '<button type="button" class="rlswb none'+(!cur?' on':'')+'" '+attr+'=""'+(role?' role="'+role+'"':'')+' aria-pressed="'+!cur+'" aria-label="No color" title="No color"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></div>';}
/* set (or clear) the color on one or more items; Undo puts the old colors back */
function rlColorApply(keys,col,quiet){col=rlColorKey(col);var before=[];
 [].concat(keys).map(rlFind).filter(Boolean).forEach(function(i){before.push({key:i.key,c:i.color||''});rlColorSet1(i,col);});
 if(!before.length)return;if(!quiet){rlSelClear(true);if(route().sec==='lib'&&!$('#sheet.on'))libRefreshList();var sd=$('.rlside');if(sd)sd.innerHTML=rlSideHtml();}
 if(quiet)return;var n=before.length;
 toast(col?(n>1?n+' items':'Color')+' → '+rlColorName(col)+' ✓':(n>1?'Color taken off '+n+' items':'Color taken off'),function(){before.forEach(function(b){var it=rlFind(b.key);if(it)rlColorSet1(it,b.c);});if(route().sec==='lib'&&!$('#sheet.on'))libRefreshList();toast('Colors put back');});}
function rlColorSet1(i,col){if(i.k==='d'){rlSetMeta(i.id,{color:col});return;}var d=DB[i.id];if(!d)return;d=JSON.parse(JSON.stringify(d));d.f=d.f||{};if(col)d.f.color=col;else delete d.f.color;save(d,true);}
/* the color sheet: several selected items (or one, from anywhere) */
function rlColorSheet(keys){keys=[].concat(keys).filter(function(k){return rlFind(k);});if(!keys.length){toast('That item was removed');return;}if(FORM)closeSheet();rlMenuClose();
 var i=rlFind(keys[0]),same=keys.every(function(k){return (rlFind(k).color||'')===(i.color||'');}),cur=same?i.color||'':'-';
 FORM={s:SM.lib,lib:1,mode:'color',keys:keys,f:{}};
 var body='<div class="wkwhat"><span class="wth">'+rlMini(i)+'</span><b>'+esc(keys.length>1?keys.length+' resources':i.title)+'</b></div>'+
  '<div class="wkh">Pick a color</div><div class="rlcolpick">'+RLC.map(function(x){var on=cur===x.k;return '<button type="button" class="rlcp'+(on?' on':'')+'" data-rlcolset="'+x.k+'" aria-pressed="'+on+'"><i style="--lc:'+x.c+'">'+(on?ic('check',3.2):'')+'</i><span>'+esc(rlColorName(x.k))+'</span></button>';}).join('')+
  '<button type="button" class="rlcp none'+(cur===''?' on':'')+'" data-rlcolset="" aria-pressed="'+(cur==='')+'"><i></i><span>No color</span></button></div>'+
  '<p class="hint">Colors are your own labels. <button type="button" class="lnk" data-rlcolnames="1">Name your colors</button> (like Red = “Use this week”).</p>';
 rlSheet(keys.length>1?'Color for '+keys.length+' items':'Color label',body,'<span class="grow"></span><button class="btn" data-act="close">Cancel</button>');}
/* name what each color means */
function rlColorNamesSheet(){if(FORM)closeSheet();rlMenuClose();var nm=rlColorNames();FORM={s:SM.lib,lib:1,mode:'colnames',f:{}};
 var body='<p class="hint" style="margin-top:0">Give a color a meaning if you like — it shows on the filter and when you pick a color. Leave it empty to keep the plain color name.</p><div class="rlcolnames">'+
  RLC.map(function(x){return '<label class="rlcn"><i style="--lc:'+x.c+'"></i><span class="sr">'+x.l+'</span><input type="text" maxlength="28" data-rlcn="'+x.k+'" value="'+esc(nm[x.k]||'')+'" placeholder="'+x.l+'" aria-label="Name for '+x.l+'"></label>';}).join('')+'</div>';
 rlSheet('Name your colors',body,'<span class="grow"></span><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="save" id="l_save">Save</button>');}
function rlColorNamesSave(){var names={};$$('[data-rlcn]').forEach(function(e){var v=e.value.trim().slice(0,28);if(v)names[e.getAttribute('data-rlcn')]=v;});
 var id='prek_rlcolors',d=DB[id]?JSON.parse(JSON.stringify(DB[id])):{id:id,sec:'rlcolors',f:{}};d.f=d.f||{};d.f.names=names;delete d.hidden;
 closeSheet();save(d,true);render();toast('Color names saved ✓');}
/* filter row under the type chips */
function rlColorChips(scope){var cnt={},any=0,fc=UI.rlColor||'';scope.forEach(function(i){if(i.ec){cnt[i.ec]=(cnt[i.ec]||0)+1;any++;}});
 if(!any&&!fc)return '';
 return '<div class="chips rlcolchips" role="group" aria-label="Show one color"><span class="rlcolh">Colors</span>'+RLC.filter(function(x){return cnt[x.k]||fc===x.k;}).map(function(x){var on=fc===x.k;
   return '<button class="chip rlcchip'+(on?' on':'')+'" data-rlcolf="'+x.k+'" aria-pressed="'+on+'" title="'+(on?'Show all colors':'Show only '+esc(rlColorName(x.k)))+'" style="--lc:'+x.c+'"><i class="rlcd"></i>'+esc(rlColorName(x.k))+' · '+(cnt[x.k]||0)+'</button>';}).join('')+
  (fc?'<button class="chip" data-rlcolf="">All colors</button>':'')+'<button class="chip rlcnbtn" data-rlcolnames="1" title="Name what each color means">'+ic('pen')+'<span>Name colors</span></button></div>';}
function v11Click(e,t){var el;
 if((el=t.closest('[data-rlcolmenu]'))){e.stopPropagation();e.preventDefault();var k=$('#rlmenu')&&$('#rlmenu').getAttribute('data-k');rlMenuClose();if(k)rlColorApply([k],el.getAttribute('data-rlcolmenu'));return true;}
 if((el=t.closest('[data-rlcolset]'))){e.preventDefault();if(FORM&&FORM.mode==='color'){var ks=FORM.keys;closeSheet();rlColorApply(ks,el.getAttribute('data-rlcolset'));}return true;}
 if((el=t.closest('[data-rlcolform]'))){e.preventDefault();if(FORM){FORM.f.color=el.getAttribute('data-rlcolform');var w=el.closest('.rlsw');if(w)w.outerHTML=rlSwatches(FORM.f.color,'data-rlcolform');}return true;}
 if((el=t.closest('[data-rlcolor]'))){e.stopPropagation();e.preventDefault();rlColorSheet(el.getAttribute('data-rlcolor'));return true;}
 if((el=t.closest('[data-rlselcolor]'))){rlColorSheet(rlSelKeys());return true;}
 if((el=t.closest('[data-rlcolnames]'))){e.preventDefault();rlColorNamesSheet();return true;}
 if((el=t.closest('[data-rlcolf]'))){var c=el.getAttribute('data-rlcolf');UI.rlColor=UI.rlColor===c?'':c;UI.rlMore=0;saveUI();libRefreshList();return true;}
 return false;}

/* ---------- v12: folder colors ----------
   She can color a Drive folder (Pre-K, Cricut, Planner, any subfolder) with the same 10 colors as v11 file labels.
   Stored in ONE doc "prek_rlfolders" {sec:'rlfolders', f:{c:{<driveFolderId>:'pink'}}} (kind prek via save(), no top-level remind) so it syncs phone ↔ Mac.
   Inheritance: a subfolder without its own color uses its nearest colored parent; a file without its own v11 color uses its folder's color.
   item.color = the file's OWN color (v11, unchanged); item.ec = effective color (own, else folder's); item.ecf = folder the inherited color comes from.
   Own color = solid dot; inherited = ring dot (same color stripe). Colored folders show a tinted folder icon (solid = own, light = inherited). */
var RLF={hold:null,eat:0};
function rlFolderMap(){var d=DB.prek_rlfolders;return d&&!d.hidden&&d.f&&d.f.c||{};}
function rlFolderOwn(id){return rlColorKey(rlFolderMap()[id]);}
/* {color, from} for a folder: its own color, else the nearest colored parent's */
function rlFolderEC(id){var F=rlFolders(),m=rlFolderMap(),g=0,x=id;while(x&&F[x]&&g++<30){var c=rlColorKey(m[x]);if(c)return {c:c,from:x,own:x===id};x=F[x].p;}return {c:'',from:'',own:false};}
function rlInherit(out){var memo={};out.forEach(function(i){i.ecf='';if(i.color){i.ec=i.color;return;}var col=rlColOf(i);if(!col){i.ec='';return;}
 var e=memo[col]||(memo[col]=rlFolderEC(col));i.ec=e.c;i.ecf=e.c?e.from:'';});}
var RLF_SVG='<path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h4.6l2 2.2h8.4A1.5 1.5 0 0 1 21 9.7v8.8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/>';
/* folder icon: tinted when the folder has a color (own or inherited), else the old emoji / outline icon */
function rlFIcon(f,depth){var e=rlFolderEC(f.id);if(!e.c)return rlEmoji(f.n,depth);var n=rlColorName(e.c);
 return '<svg class="rlfc'+(e.own?'':' inh')+'" style="--lc:'+RLCM[e.c].c+'" viewBox="0 0 24 24" role="img" aria-label="'+esc(n)+(e.own?'':' (from '+esc(rlColName(e.from))+')')+'"><title>'+esc(n)+(e.own?'':' · from '+esc(rlColName(e.from)))+'</title>'+RLF_SVG+'</svg>';}
function rlFIconId(id){var F=rlFolders();return F[id]?rlFIcon(F[id],rlPath(id).length-1):ic('folder');}
function rlFolderColorBtn(id){var e=rlFolderEC(id),nm=rlColName(id);
 return '<button class="rlren rlfcolb" data-rlfcol="'+id+'" aria-label="Folder color for '+esc(nm)+(e.c?' (now '+esc(rlColorName(e.c))+')':'')+'" title="Folder color">'+(e.c?'<i class="rlcd'+(e.own?'':' inh')+'" style="--lc:'+RLCM[e.c].c+'"></i>':'<i class="rlcwheel" aria-hidden="true"></i>')+'</button>';}
/* the sheet: pick a color for a folder */
function rlFolderSheet(id){var F=rlFolders()[id];if(!F){toast('That folder isn’t in your library any more');return;}if(FORM)closeSheet();rlMenuClose();
 var own=rlFolderOwn(id),par=F.p?rlFolderEC(F.p):{c:''},nm=rlNice(F.n),kids=(rlKids()[id]||[]).length;
 FORM={s:SM.lib,lib:1,mode:'fcolor',id:id,f:{}};
 var path=rlPath(id).map(function(p){return rlNice(p.n);}).join(' › ');
 var body='<div class="wkwhat rlfwhat"><span class="rlfbig">'+rlFIcon(F,rlPath(id).length-1)+'</span><b>'+esc(nm)+(path!==nm?'<small>'+esc(path)+'</small>':'')+'</b></div>'+
  '<div class="wkh">Folder color</div><div class="rlcolpick">'+RLC.map(function(x){var on=own===x.k;return '<button type="button" class="rlcp'+(on?' on':'')+'" data-rlfcolset="'+x.k+'" aria-pressed="'+on+'"><i style="--lc:'+x.c+'">'+(on?ic('check',3.2):'')+'</i><span>'+esc(rlColorName(x.k))+'</span></button>';}).join('')+
  '<button type="button" class="rlcp none'+(!own?' on':'')+'" data-rlfcolset="" aria-pressed="'+(!own)+'"><i></i><span>No color</span></button></div>'+
  '<p class="hint">Files'+(kids?' and folders':'')+' inside show this color too, unless one has its own color.'+(par.c?' With “No color”, this folder uses '+esc(rlColName(par.from))+'’s color ('+esc(rlColorName(par.c))+').':'')+' <button type="button" class="lnk" data-rlcolnames="1">Name your colors</button></p>';
 rlSheet('Folder color',body,'<span class="grow"></span><button class="btn" data-act="close">Cancel</button>');}
function rlFolderSet(id,col){var d=DB.prek_rlfolders?JSON.parse(JSON.stringify(DB.prek_rlfolders)):{id:'prek_rlfolders',sec:'rlfolders',f:{}};
 d.f=d.f||{};d.f.c=d.f.c||{};if(col)d.f.c[id]=col;else delete d.f.c[id];delete d.hidden;save(d,true);}
function rlFolderRefresh(){if(route().sec!=='lib')return;if($('#sheet.on'))return;libRefreshList();var sd=$('.rlside');if(sd)sd.innerHTML=rlSideHtml();var cb=$('.rlcolbtn');if(cb)cb.outerHTML=rlScopeBtn();}
function rlFolderApply(id,col,quiet){col=rlColorKey(col);var F=rlFolders()[id];if(!F)return;var was=rlFolderOwn(id);if(FORM&&FORM.mode==='fcolor')closeSheet();
 rlFolderSet(id,col);rlFolderRefresh();if(quiet)return;var nm=rlNice(F.n);
 toast(col?nm+' → '+rlColorName(col)+' ✓':'Color taken off '+nm,function(){rlFolderSet(id,was);rlFolderRefresh();toast('Folder color put back');});}
/* the phone "folder picker" button (opens the folder tree) */
function rlScopeBtn(){var c=UI.rlCol||'',icon=c&&rlFolders()[c]?rlFIconId(c):ic('folder');
 return '<button class="rlcolbtn" data-rlside="1" aria-expanded="'+(UI.rlSide?'true':'false')+'">'+icon+'<span>'+esc(rlScopeName())+'</span>'+ic('down')+'</button>';}
function v12Click(e,t){var el;
 if((el=t.closest('[data-rlfcol]'))){e.preventDefault();e.stopPropagation();rlFolderSheet(el.getAttribute('data-rlfcol'));return true;}
 if((el=t.closest('[data-rlfcolset]'))){e.preventDefault();if(FORM&&FORM.mode==='fcolor')rlFolderApply(FORM.id,el.getAttribute('data-rlfcolset'));return true;}
 return false;}
/* press-and-hold (touch/pen) or right-click on a folder row / folder chip -> folder color sheet */
function rlFolderOf(t){var r=t&&t.closest&&t.closest('.rlside .rln[data-rlnode], .rlsubc[data-rlcol]');if(!r)return '';return r.getAttribute('data-rlnode')||r.getAttribute('data-rlcol')||'';}
document.addEventListener('pointerdown',function(e){if(e.pointerType==='mouse'||document.body.classList.contains('rlmoving')||(typeof RLT8!=='undefined'&&RLT8.on))return;
 if(e.target.closest('[data-rltw],[data-rlfcol]'))return;var id=rlFolderOf(e.target);if(!id)return;
 RLF.hold={x:e.clientX,y:e.clientY,id:id,t:setTimeout(function(){var h=RLF.hold;RLF.hold=null;if(!h)return;if(navigator.vibrate)try{navigator.vibrate(15);}catch(x){}RLF.held=Date.now();RLF.eat=Date.now()+60000;rlFolderSheet(h.id);},500)};},true);
document.addEventListener('pointermove',function(e){var h=RLF.hold;if(h&&Math.abs(e.clientX-h.x)+Math.abs(e.clientY-h.y)>8){clearTimeout(h.t);RLF.hold=null;}},true);
['pointerup','pointercancel'].forEach(function(n){document.addEventListener(n,function(){if(RLF.hold){clearTimeout(RLF.hold.t);RLF.hold=null;}if(RLF.eat>Date.now()+1000)RLF.eat=Date.now();},true);});
/* the click that follows a hold (finger lifting) must not open the folder or tap a color in the sheet that just opened under it */
document.addEventListener('click',function(e){if(RLF.eat&&Date.now()-RLF.eat<700){RLF.eat=0;e.preventDefault();e.stopPropagation();}},true);
document.addEventListener('contextmenu',function(e){var id=rlFolderOf(e.target);if(!id)return;e.preventDefault();if(RLF.held&&Date.now()-RLF.held<1500)return;rlFolderSheet(id);});

/* ---------- v13: student colors ----------
   Each child in Students can have a color (same 10 as the v11 library labels, plain names). Stored as f.color on that student's own doc
   (sec 'students'); "No color" deletes the key. Renaming keeps it (it lives on the doc, not the name).
   Picked in the student form (swatch row, saved with Save) or quickly from the Students list: tap the avatar circle, press-and-hold a row (touch)
   or right-click a row (desktop) -> sheet with 10 colors + No color, applied at once, toast with Undo.
   Shown: Students row avatar filled with the color + a thin left edge; name chips (childChips, Behavior tally kids) and the kid pickers in forms get a dot + light tint. */
var STC={hold:null,eat:0,held:0};
function stColorMap(){var m={};docs('students').forEach(function(d){var c=rlColorKey(d.f&&d.f.color);if(c&&d.f.name)m[d.f.name]=c;});return m;}
function stCol(n){return stColorMap()[n]||'';}
/* class suffix / style attr / dot for a child's name button (empty strings for uncolored kids, so they look exactly as before) */
function stKC(n){var c=stCol(n);return c?' kcol'+(c==='yellow'?' klt':''):'';}
function stKS(n){var c=stCol(n);return c?' style="--kc:'+RLCM[c].c+'"':'';}
function stKD(n){return stCol(n)?'<i class="kdot" aria-hidden="true"></i>':'';}
/* Students list: avatar is a button that opens the color sheet */
function stAv(d,big){var f=d.f||{},c=rlColorKey(f.color),n=f.name||'';
 return '<button type="button" class="av'+(c?' kcol'+(c==='yellow'?' klt':''):'')+(big?' big':'')+'"'+(big?'':' data-stcol="'+d.id+'"')+(c?' style="--kc:'+RLCM[c].c+'"':'')+
  (big?' tabindex="-1" aria-hidden="true"':' aria-label="Color for '+esc(n)+(c?' (now '+RLCM[c].l+')':'')+'" title="Pick a color"')+'>'+esc((n||'?').charAt(0).toUpperCase())+'</button>';}
function stRowCls(f){var c=rlColorKey(f.color);return ' strow'+(c?' kcol':'');}
function stRowSt(f){var c=rlColorKey(f.color);return c?' style="--kc:'+RLCM[c].c+'"':'';}
/* swatch row for the student form (plain color names) */
function stSwatches(cur){cur=rlColorKey(cur);
 return '<div class="rlsw" role="group" aria-label="Color">'+RLC.map(function(x){var on=cur===x.k;
   return '<button type="button" class="rlswb'+(on?' on':'')+'" data-stcolform="'+x.k+'" aria-pressed="'+on+'" aria-label="'+x.l+'" title="'+x.l+'" style="--lc:'+x.c+'">'+(on?ic('check',3.2):'')+'</button>';}).join('')+
  '<button type="button" class="rlswb none'+(!cur?' on':'')+'" data-stcolform="" aria-pressed="'+!cur+'" aria-label="No color" title="No color"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></div>';}
function stColorFld(cur){return '<div class="fld rlcolfld stcolfld" data-f="color"><span>Color <em>(optional)</em></span>'+stSwatches(cur)+'<div class="hint">Their name buttons in IEP Notes, Behavior, Care Log and Communication show this color.</div></div>';}
/* quick sheet from the Students list */
function stColorSheet(id){var d=DB[id];if(!d||d.sec!=='students'){toast('That student was removed');return;}if(FORM)closeSheet();
 var s=SM.students,cur=rlColorKey(d.f.color),n=d.f.name||'';FORM={s:s,mode:'stcolor',id:id,f:{}};
 var body='<div class="stwhat">'+stAv(d,1)+'<b>'+esc(n)+'</b>'+(cur?'<small>'+RLCM[cur].l+' now</small>':'')+'</div><div class="wkh">Pick a color</div><div class="rlcolpick stcolpick">'+
  RLC.map(function(x){var on=cur===x.k;return '<button type="button" class="rlcp'+(on?' on':'')+'" data-stcolset="'+x.k+'" aria-pressed="'+on+'"><i style="--lc:'+x.c+'">'+(on?ic('check',3.2):'')+'</i><span>'+x.l+'</span></button>';}).join('')+
  '<button type="button" class="rlcp none'+(!cur?' on':'')+'" data-stcolset="" aria-pressed="'+(!cur)+'"><i></i><span>No color</span></button></div>'+
  '<p class="hint">'+esc(n)+'’s name buttons in IEP Notes, Behavior, Care Log and Communication show this color.</p>';
 var sh=$('#sheet');sh.setAttribute('style',vars(s));sh.className='';
 sh.innerHTML='<div class="sh-h" style="'+vars(s)+'"><div class="badge">'+s.ini+'</div><h2 id="stcolttl">Color for '+esc(n)+'</h2><button class="x" data-act="close" aria-label="Close">×</button></div><div class="sh-b" style="'+vars(s)+'">'+body+'</div><div class="sh-f" style="'+vars(s)+'"><span class="grow"></span><button class="btn" data-act="close">Cancel</button></div>';
 sh.classList.add('on');sh.setAttribute('aria-hidden','false');$('#shade').classList.add('on');document.body.style.overflow='hidden';document.body.classList.add('sheeton');}
function stColorSet(id,col){var d=DB[id];if(!d)return;d=JSON.parse(JSON.stringify(d));d.f=d.f||{};if(col)d.f.color=col;else delete d.f.color;save(d,true);}
function stColorApply(id,col,quiet){col=rlColorKey(col);var d=DB[id];if(!d)return;var was=rlColorKey(d.f&&d.f.color),n=d.f.name||'';if(FORM&&FORM.mode==='stcolor')closeSheet();
 stColorSet(id,col);render();if(quiet)return;
 toast(col?n+' → '+RLCM[col].l+' ✓':'Color taken off '+n,function(){stColorSet(id,was);render();toast('Color put back');});}
function v13Click(e,t){var el;
 if((el=t.closest('[data-stcol]'))){e.preventDefault();e.stopPropagation();stColorSheet(el.getAttribute('data-stcol'));return true;}
 if((el=t.closest('[data-stcolset]'))){e.preventDefault();if(FORM&&FORM.mode==='stcolor')stColorApply(FORM.id,el.getAttribute('data-stcolset'));return true;}
 if((el=t.closest('[data-stcolform]'))){e.preventDefault();if(FORM&&FORM.s&&FORM.s.id==='students'&&!FORM.mode){FORM.f.color=rlColorKey(el.getAttribute('data-stcolform'));var w=el.closest('.rlsw');if(w)w.outerHTML=stSwatches(FORM.f.color);}return true;}
 return false;}
/* press-and-hold (touch/pen) or right-click on a student row -> color sheet */
function stRowOf(t){var r=t&&t.closest&&t.closest('.row.strow[data-edit]');return r?r.getAttribute('data-edit'):'';}
document.addEventListener('pointerdown',function(e){if(e.pointerType==='mouse')return;if(e.target.closest('[data-stcol]'))return;var id=stRowOf(e.target);if(!id)return;
 STC.hold={x:e.clientX,y:e.clientY,id:id,t:setTimeout(function(){var h=STC.hold;STC.hold=null;if(!h)return;if(navigator.vibrate)try{navigator.vibrate(15);}catch(x){}STC.held=Date.now();STC.eat=Date.now()+60000;stColorSheet(h.id);},500)};},true);
document.addEventListener('pointermove',function(e){var h=STC.hold;if(h&&Math.abs(e.clientX-h.x)+Math.abs(e.clientY-h.y)>8){clearTimeout(h.t);STC.hold=null;}},true);
['pointerup','pointercancel'].forEach(function(n){document.addEventListener(n,function(){if(STC.hold){clearTimeout(STC.hold.t);STC.hold=null;}if(STC.eat>Date.now()+1000)STC.eat=Date.now();},true);});
/* the click when the finger lifts must not open the student form or tap a color in the sheet that just opened */
document.addEventListener('click',function(e){if(STC.eat&&Date.now()-STC.eat<700){STC.eat=0;e.preventDefault();e.stopPropagation();}},true);
document.addEventListener('contextmenu',function(e){var id=stRowOf(e.target);if(!id)return;e.preventDefault();if(STC.held&&Date.now()-STC.held<1500)return;stColorSheet(id);});

/* ---------- toast ---------- */
/* ---------- v14: School Google Calendar (read-only, live) ----------
   Source: the same Apps Script /exec the life planner uses -> api('gcalList',[from,to]) (server gcal.gs, Advanced Calendar service).
   It returns BOTH of Kenzi's calendars; we keep only k==='work' (kenzi_diskey@olemiss.k12.in.us). This app NEVER calls gcalPut/gcalDel.
   Cache: localStorage 'prek_sc' {ev:[slim events], from, to, at, x:{ev,from,to} (extra month fetched on navigation)} -> works offline.
   Slim event: {id, t, d, ed, tm?, et?, ad?, l?, n?, u?}. Duplicates (same title+date+time on the calendar twice) are folded.
   Her own Calendar entries win: a school event is hidden on a day where she already has an entry with the same/similar title. */
var SC=null;try{SC=JSON.parse(localStorage.getItem('prek_sc')||'null');}catch(e){SC=null;}
if(!SC||!SC.ev)SC={ev:[],from:'',to:'',at:0};
var scBusy=false,scErr='',scIdxC=null,scXBusy='';
function scSave(){try{localStorage.setItem('prek_sc',JSON.stringify(SC));}catch(e){}}
function scOn(){return !UI.scHide;}
function scSlim(e){var o={id:String(e.id||''),t:String(e.t||'(no title)').slice(0,200),d:e.d,ed:e.ed||e.d};
 if(e.ad)o.ad=1;if(e.tm){o.tm=e.tm;if(e.et)o.et=e.et;}if(e.l)o.l=String(e.l).slice(0,160);if(e.n)o.n=String(e.n).slice(0,600);if(e.u)o.u=String(e.u);if(o.ed<o.d)o.ed=o.d;return o;}
function scNorm(s){return String(s||'').toLowerCase().replace(/^\s*(work|school)\s*[:\-–]\s*/,'').replace(/[’']/g,'').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();}
var SCSTOP={the:1,a:1,an:1,and:1,of:1,'for':1,to:1,at:1,'in':1,on:1,after:1,with:1,no:1,day:0};
function scWords(s){return scNorm(s).split(' ').filter(function(w){return w.length>2&&!SCSTOP[w];});}
function scSim(a,b){var x=scWords(a),y=scWords(b);if(!x.length||!y.length)return scNorm(a)===scNorm(b)?1:0;var n=0;x.forEach(function(w){if(y.indexOf(w)>=0)n++;});return n/Math.min(x.length,y.length);}
function scClean(list){var seen={},out=[];(list||[]).forEach(function(e){if(!e||e.k!=='work'||!/^\d{4}-\d{2}-\d{2}$/.test(e.d||''))return;var o=scSlim(e),sig=scNorm(o.t)+'|'+o.d+'|'+(o.tm||'')+'|'+o.ed;if(seen[sig])return;seen[sig]=1;out.push(o);});return out;}
function scRange(){var t=today();return [addDays(t,-45),addDays(t,300)];}
function scStale(){return Date.now()-(SC.at||0)>10*60000;}
function scLoad(force){if(scBusy||!K||locked)return Promise.resolve();if(!force&&!scStale())return Promise.resolve();scBusy=true;var r=scRange();
 return api('gcalList',[r[0],r[1]]).then(function(d){if(!d||!d.ev)throw 'no data';var c=d.cals&&d.cals.work;
   if(c&&c.ok===false){scErr='School calendar didn’t load just now — showing the saved copy';scRerender();return;}
   SC={ev:scClean(d.ev),from:d.from||r[0],to:d.to||r[1],at:Date.now()};scErr='';scSave();scIdxC=null;scRerender();})
  .catch(function(e){if(String(e)==='locked')return;var was=scErr;scErr='Offline — showing the school calendar saved on this device';if(was!==scErr)scRerender();})
  .then(function(){scBusy=false;});}
function scEnsure(a,b){if(!K||locked||!SC.from)return;if(a>=SC.from&&b<=SC.to)return;if(SC.x&&a>=SC.x.from&&b<=SC.x.to)return;var key=a+b;if(scXBusy===key)return;scXBusy=key;
 api('gcalList',[a,b]).then(function(d){if(!d||!d.ev)return;SC.x={ev:scClean(d.ev),from:d.from||a,to:d.to||b};scSave();scIdxC=null;scRerender();}).catch(function(){}).then(function(){scXBusy='';});}
function scRerender(){var r=route();if($('#sheet.on'))return;var ae=document.activeElement;if(ae&&(ae.matches&&ae.matches('input,textarea,select')))return;
 if(r.sec==='calendar'||r.sec==='weekly'||r.sec==='home')render();}
function scAll(){var a=SC.ev||[];if(SC.x&&SC.x.ev){var have={};a.forEach(function(e){have[e.id+'|'+e.d]=1;});a=a.concat(SC.x.ev.filter(function(e){return !have[e.id+'|'+e.d];}));}return a;}
/* index: date -> school events on that day (multi-day all-day events appear on every day they cover) */
function scIdx(){if(scIdxC)return scIdxC;var m={};scAll().forEach(function(e){var d=e.d,n=0;while(d<=e.ed&&n<120){(m[d]=m[d]||[]).push(e);d=addDays(d,1);n++;}});scIdxC=m;return m;}
function scMine(date){var a=[];docs('calendar').forEach(function(d){if(d.f.date===date)a.push(d.f.what||'');});docs('meetings').forEach(function(d){if(d.f.date===date)a.push(d.f.title||d.f.type||'');});return a;}
function scDay(date){if(!scOn())return [];var a=(scIdx()[date]||[]),mine=scMine(date);
 a=a.filter(function(e){return !mine.some(function(t){return t&&scSim(t,e.t)>=0.8;});});
 return a.slice().sort(function(x,y){if(!!x.ad!==!!y.ad)return x.ad?-1:1;var p=x.tm||'',q=y.tm||'';return p<q?-1:p>q?1:(x.t<y.t?-1:1);});}
function scKey(e,date){return e.id+'|'+(date||e.d);}
function scFind(key){var p=String(key).split('|'),a=scAll();for(var i=0;i<a.length;i++)if(a[i].id===p[0])return a[i];return null;}
function scWhen(e,date){if(e.ad){if(e.ed>e.d)return 'All day · '+fmtMD(e.d)+' – '+fmtMD(e.ed);return 'All day';}return fmtT(e.tm)+(e.et&&e.et!==e.tm?' – '+fmtT(e.et):'');}
function scIcon(){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10 12 4l9 6"/><path d="M5 10v9h14v-9"/><path d="M10 19v-5h4v5"/></svg>';}
function scTag(){return '<span class="tag sctag">'+scIcon()+'School<span class="sctl"> calendar</span></span>';}
/* a row in Upcoming / Past / day list / dashboard */
function scRow(e,date,opts){opts=opts||{};var when=scWhen(e,date),meta=[e.ad?'':'',e.l].filter(Boolean).join(' · ');
 return '<div class="row scrow'+(opts.now?' now':'')+'" data-sce="'+esc(scKey(e,date))+'" role="button" tabindex="0"><i class="scdot">'+scIcon()+'</i><span class="rt"><b>'+esc(e.t)+scTag()+'</b><small>'+esc([when,meta].filter(Boolean).join(' · '))+'</small>'+(opts.side?'<small class="ms">'+esc(opts.side)+'</small>':'')+'</span>'+(opts.side?'<span class="side">'+esc(opts.side)+'</span>':'')+'<span class="chev">›</span></div>';}
/* merged list for one day: school all-day first, then her untimed entries, then everything timed by time */
function dayItems(date,mineDocs){var sc=scDay(date),out=[];
 sc.filter(function(e){return e.ad;}).forEach(function(e){out.push({sc:e,k:'0'});});
 (mineDocs||[]).forEach(function(d){out.push({me:d,k:d.f.time?'2'+d.f.time:'1'});});
 sc.filter(function(e){return !e.ad;}).forEach(function(e){out.push({sc:e,k:'2'+(e.tm||'')+'~'});});
 return out.map(function(x,i){x.i=i;return x;}).sort(function(a,b){return a.k<b.k?-1:a.k>b.k?1:a.i-b.i;});}
function scStatus(){var n=Object.keys(scIdx()).length,ago=SC.at?Math.round((Date.now()-SC.at)/60000):-1;
 var txt=scErr?scErr:!SC.at?(scBusy?'Loading the school calendar…':'School calendar not loaded yet'):ago<1?'Updated just now':'Updated '+(ago<60?ago+' min':Math.round(ago/60)+' h')+' ago';
 return '<button class="chip scchip'+(scOn()?' on':'')+'" data-scshow aria-pressed="'+scOn()+'" title="Show or hide the events from your school Google Calendar">'+scIcon()+'School calendar</button><span class="hint scst">'+esc(scOn()?txt:'School calendar hidden')+'</span>';}
function scSheet(key){var e=scFind(key);if(!e){toast('That school event isn’t on the calendar anymore');return;}if(FORM)closeSheet();
 var s=SM.calendar,date=String(key).split('|')[1]||e.d;FORM={s:s,mode:'sce',f:{}};
 var body='<div class="scinfo"><div class="scbig">'+scIcon()+'<span>From your school Google Calendar — read-only here. Change it in Google Calendar.</span></div>'+
  '<div class="scline"><b>When</b><span>'+esc(fmtLong(e.d)+(e.ed>e.d?' – '+fmtLong(e.ed):''))+'<br>'+esc(e.ad?'All day':scWhen(e))+'</span></div>'+
  (e.l?'<div class="scline"><b>Where</b><span>'+esc(e.l)+'</span></div>':'')+
  (e.n?'<div class="scline"><b>Details</b><span class="scnote">'+esc(e.n)+'</span></div>':'')+'</div>';
 var sh=$('#sheet');sh.setAttribute('style',vars(s));sh.className='';
 sh.innerHTML='<div class="sh-h" style="'+vars(s)+'"><div class="badge">'+scIcon()+'</div><h2>'+esc(e.t)+'</h2><button class="x" data-act="close" aria-label="Close">×</button></div><div class="sh-b" style="'+vars(s)+'">'+body+'</div>'+
  '<div class="sh-f" style="'+vars(s)+'">'+(e.u?'<a class="btn" href="'+esc(e.u)+'" target="_blank" rel="noopener">Open in Google Calendar</a>':'')+'<span class="grow"></span><button class="btn" data-sctodo="'+esc(key)+'">Add a to-do</button><button class="btn pri" data-act="close">Done</button></div>';
 sh.classList.add('on');sh.setAttribute('aria-hidden','false');$('#shade').classList.add('on');document.body.style.overflow='hidden';document.body.classList.add('sheeton');}
/* Weekly Plan: school events under each day */
function scChips(date){var a=scDay(date);if(!a.length)return '';
 return '<span class="scchips" aria-label="School calendar">'+a.map(function(e){return '<button class="scc'+(e.ad?' ad':'')+'" data-sce="'+esc(scKey(e,date))+'" title="'+esc(e.t+' — '+scWhen(e))+'">'+scIcon()+'<span>'+esc((e.ad?'':fmtT(e.tm)+' ')+e.t)+'</span></button>';}).join('')+'</span>';}
/* Dashboard: Today + coming up (her entries + school) */
function upNextHtml(){var t=today(),calS=SM.calendar,narrow=window.innerWidth<=700;
 function item(x,date,showDate){var when,ttl,attr,sc=!!x.sc;
  if(sc){when=x.sc.ad?'All day':fmtT(x.sc.tm);ttl=x.sc.t;attr='data-sce="'+esc(scKey(x.sc,date))+'"';}
  else if(x.todo){when='Due';ttl=x.todo.f.item;attr='data-edit="'+esc(x.todo.id)+'"';}
  else{when=x.me.f.time?fmtT(x.me.f.time):'All day';ttl=x.me.f.what;attr='data-edit="'+esc(x.me.id)+'"';}
  return '<button type="button" class="upi'+(sc?' sc':'')+'" '+attr+'><span class="upw">'+esc(showDate?fmtD(date):when)+'</span><span class="upt">'+esc(ttl)+(showDate&&!(sc&&x.sc.ad)&&when!=='All day'?' <em>'+esc(when)+'</em>':'')+'</span>'+(sc?'<span class="upb" title="School calendar">'+scIcon()+'<span>School</span></span>':'')+'</button>';}
 var mineT=docs('calendar').filter(function(d){return d.f.date===t;}),it=dayItems(t,mineT);
 docs('todo').filter(function(d){return !d.f.done&&d.f.due&&d.f.due<=t;}).forEach(function(d){it.push({todo:d});});
 var max=narrow?3:5,up=[];for(var i=1;i<=14&&up.length<max;i++){var dt=addDays(t,i),md=docs('calendar').filter(function(d){return d.f.date===dt;});
  dayItems(dt,md).forEach(function(x){if(x.sc&&x.sc.d<dt)return;if(up.length<max)up.push([dt,x]);});}
 var h='<section class="upnext" aria-label="Today and coming up"><div class="uph"><b>'+esc(fmtLong(t))+'</b><a class="uplink" href="#calendar/upcoming">See all ›</a></div><div class="upcols"><div class="upc"><div class="grp upg">Today</div>';
 h+=it.length?'<div class="upnl">'+it.map(function(x){return item(x,t,false);}).join('')+'</div>':'<div class="hint">Nothing on the calendar today.</div>';
 h+='</div>';if(up.length)h+='<div class="upc"><div class="grp upg">Coming up</div><div class="upnl">'+up.map(function(p){return item(p[1],p[0],true);}).join('')+'</div></div>';
 return h+'</div></section>';}
function scCount(a,b){var n=0,m=scIdx(),seen={};if(!scOn())return 0;for(var d=a;d<=b;d=addDays(d,1))scDay(d).forEach(function(e){if(!seen[e.id]){seen[e.id]=1;n++;}});return n;}
function v14Click(e,t){var el;
 if((el=t.closest('[data-sctodo]'))){var ev=scFind(el.getAttribute('data-sctodo'));closeSheet();if(ev)openForm('todo',null,{item:ev.t,due:ev.d});return true;}
 if((el=t.closest('[data-sce]'))){e.stopPropagation();e.preventDefault();scSheet(el.getAttribute('data-sce'));return true;}
 if((el=t.closest('[data-scshow]'))){UI.scHide=!UI.scHide;saveUI();scIdxC=null;render();if(!UI.scHide)scLoad(false);return true;}
 return false;}

var _tt=null;function toast(msg,undo){var t=$('#toast');t.innerHTML='<span>'+esc(msg)+'</span>'+(undo?'<button>Undo</button>':'');t.classList.add('on');clearTimeout(_tt);
 if(undo)t.querySelector('button').onclick=function(){t.classList.remove('on');undo();};_tt=setTimeout(function(){t.classList.remove('on');},undo?6000:2600);}

/* ---------- events ---------- */
document.addEventListener('click',function(e){var t=e.target,el;
 if(v14Click(e,t))return;
 if(v13Click(e,t))return;
 if(libClick(e,t))return;
 if(bhClick(e,t))return;
 if((el=t.closest('[data-tog]'))){e.stopPropagation();var d=DB[el.getAttribute('data-tog')];if(!d)return;var s=SM[d.sec],k=s.checkKey;d=JSON.parse(JSON.stringify(d));d.f[k]=!d.f[k];if(d.f[k])d.f.doneAt=Date.now();save(d);
  if(s.id==='todo'&&d.f[k])toast('Done ✓ — moved to Done',function(){var x=JSON.parse(JSON.stringify(DB[d.id]));x.f[k]=false;save(x);});return;}
 if((el=t.closest('[data-top]'))){var i=+el.getAttribute('data-top'),dd=dashDoc();dd.f=dd.f||{};noteSave();dd=dashDoc();var tp=dd.f.top||[{},{},{}];tp[i]=tp[i]||{};tp[i].done=!tp[i].done;dd.f.top=tp;save(dd,true);
  el.classList.toggle('on',!!tp[i].done);el.parentNode.classList.toggle('done',!!tp[i].done);return;}
 if((el=t.closest('[data-new]'))){var pr={};try{pr=JSON.parse(el.getAttribute('data-preset')||'{}');}catch(x){}openForm(el.getAttribute('data-new'),null,pr);return;}
 if((el=t.closest('[data-edit]'))){var dd2=DB[el.getAttribute('data-edit')];openForm(dd2?dd2.sec:'sub',el.getAttribute('data-edit'));return;}
 if((el=t.closest('[data-go]'))){go(el.getAttribute('data-go'));return;}
 if((el=t.closest('[data-cf]'))){var p=el.getAttribute('data-cf').split('|');UI['cf_'+p[0]]=p[1];saveUI();render();return;}
 if((el=t.closest('[data-kid]'))){var q=el.getAttribute('data-kid').split('|');UI['cf_'+q[0]]=q[1];if(q[0]==='behavior')UI.bhKid=q[1];saveUI();closeSheet();go(q[0]);return;}
 if((el=t.closest('[data-cal]'))){var n=+el.getAttribute('data-cal');if(!n){UI.calYM=today().slice(0,7);UI.calSel=today();}else{var ym=UI.calYM||today().slice(0,7),dt=new Date(+ym.slice(0,4),+ym.slice(5,7)-1+n,1);UI.calYM=iso(dt).slice(0,7);UI.calSel='';}saveUI();render();return;}
 if((el=t.closest('[data-day]'))){var k2=el.getAttribute('data-day');UI.calSel=UI.calSel===k2?'':k2;if(k2.slice(0,7)!==(UI.calYM||today().slice(0,7)))UI.calYM=k2.slice(0,7);saveUI();render();return;}
 if((el=t.closest('[data-wk]'))){var w=+el.getAttribute('data-wk');UI.wk=w?addDays(UI.wk||monday(),w):monday();saveUI();if(route().sub==='w')go('weekly');else render();return;}
 if((el=t.closest('[data-pick]'))&&t.closest('button')){var b=t.closest('button'),on=b.classList.contains('on');$$('button',el).forEach(function(x){x.classList.remove('on');});var key=el.getAttribute('data-pick');
  if(!on)b.classList.add('on');FORM.f[key]=on?'':b.getAttribute('data-val');return;}
 if((el=t.closest('[data-multi]'))&&t.closest('button')){var b2=t.closest('button'),k3=el.getAttribute('data-multi');b2.classList.toggle('on');FORM.f[k3]=$$('button.on',el).map(function(x){return x.getAttribute('data-val');});return;}
 if((el=t.closest('[data-cbox]'))){var k4=el.getAttribute('data-cbox');FORM.f[k4]=!FORM.f[k4];el.querySelector('.ck').classList.toggle('on',FORM.f[k4]);return;}
 if((el=t.closest('[data-act]'))){var a=el.getAttribute('data-act');
  if(a==='close')closeSheet();else if(a==='save')saveForm();else if(a==='delete')deleteForm();else if(a==='print')printSub();
  else if(a==='cleardone'){var gone=docs('todo').filter(function(d){return d.f.done;});if(!gone.length||!confirm('Clear '+gone.length+' done item'+(gone.length===1?'':'s')+'?'))return;var cp=JSON.parse(JSON.stringify(gone));gone.forEach(function(d){removeDoc(d.id);});toast('Cleared '+cp.length,function(){cp.forEach(function(d){save(d,true);});render();});}
  else if(a==='syncnow'){flush();scLoad(true);load().then(function(){toast('Synced ✓');});}
  else if(a==='export'){var blob=new Blob([JSON.stringify(Object.keys(DB).map(function(k){return DB[k];}),null,1)],{type:'application/json'}),u=URL.createObjectURL(blob),ln=document.createElement('a');ln.href=u;ln.download='prek-planner-backup-'+today()+'.json';document.body.appendChild(ln);ln.click();setTimeout(function(){URL.revokeObjectURL(u);ln.remove();},500);}
  return;}
});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&FORM){closeSheet();return;}
 if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('.row[role=button],.rlc[role=button]')){e.preventDefault();e.target.click();}
 if(e.key==='Enter'&&FORM&&e.target.matches('.sh-b input')){e.preventDefault();saveForm();}});
$('#shade').addEventListener('click',function(){closeSheet();});
$('#sync').addEventListener('click',function(){flush();load();scLoad(true);});
document.addEventListener('input',function(e){if(e.target.closest&&e.target.closest('[data-note]'))noteSaveSoon();});
document.addEventListener('focusout',function(e){if(e.target.closest&&e.target.closest('[data-note]'))setTimeout(function(){if(_tNote)noteSave();},0);});
window.addEventListener('pagehide',function(){if(_tNote)noteSave();});

/* ---------- boot ---------- */
render();if(K)load();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(function(){});
window.PREK={sc:function(){return SC;},scLoad:scLoad,scDay:scDay,scIdxReset:function(){scIdxC=null;},stColorApply:stColorApply,stColorSheet:stColorSheet,rlFolderApply:rlFolderApply,rlFolderEC:rlFolderEC,rlc:RLC,rlColorApply:rlColorApply,bh:BH,bhFind:bhFind,bhTodayTotal:bhTodayTotal,lib:LIB,rl:RL,DB:function(){return DB;},OUT:function(){return OUT;},load:load,flush:flush,save:save,removeDoc:removeDoc};
})();

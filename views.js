/* Screens. Web mirrors aiaccountant-app-main (get-started, tally-setup-v2); connector mirrors the
   v1.2.60 screenshots; Tally is the real screenshots with click areas on top. */
const LOGO_W='<img src="assets/favicon-dark.svg" alt="">', LOGO_B='<img src="assets/favicon-light.svg" alt="">';
const feat=a=>a.map(f=>`<div class="feat">${ic('check',14)}${f}</div>`).join('');

/* Shell in the ElevenLabs pattern: grey sidebar with a company switcher, slim bar with the page name, white canvas. */
const logo=()=>`<span class="logo">${LOGO_B}AI Accountant</span>`;
const company=()=>`<span class="sw"><i>${esc(bizName()[0].toUpperCase())}</i><span class="swn">${esc(bizName())}</span>${ic('chevron-down',14)}</span>`;
function appShell(page,side,on=0,title='Get started'){
  return `<div class="shell">${side?`<div class="side">${logo()}${company()}${side.map((s,i)=>`${s[4]?`<h6>${s[4]}</h6>`:''}<button class="${i===on?'on':''}" ${i===on?'aria-current="page"':''} data-a="page" data-v="${s[2]||''}" ${s[2]?`data-g="side-${s[2]}"`:''}>${ic(s[1],15)}${s[0]}${s[3]?`<em>${s[3]}</em>`:''}</button>`).join('')}${side===SETUP_SIDE?`<button class="inv" data-a="invite"><span>${ic('user-plus',15)}</span><b>Invite your accountant</b><small>They can connect Tally for you.</small></button>`:''}</div>`:''}
  <div class="col"><div class="top ${side?'':'solo'}">${logo()}${side?`<span class="tt1">${ic('panel-left-close',15)}${title}</span>`:''}${side?'':company()}${S.manual?`<button class="btn o tochat" data-a="obChat"><span class="obmini">${palSVG()}</span>${billsOn()?'Ask '+NAME:'Back to chat'}</button>`:''}<span class="guide">${ic('route',14)}Guide</span><span class="guide sq">${ic('tv',15)}</span><span class="av">${esc((S.ob.name||'T')[0].toUpperCase())}</span></div><div class="page body">${page}</div></div></div>`;
}

/* checklist mark: done = green tick, now = amber dashed ring, later = grey dashed ring */
const ck=(s,z=24,work)=>`<svg class="ck ${s} ${work?'work':''}" width="${z}" height="${z}" viewBox="0 0 24 24" aria-hidden="true">${s==='done'?'<circle class="f" cx="12" cy="12" r="11"/><path class="t" d="m7.5 12.4 3 3 6-6.4"/>':'<circle class="r" cx="12" cy="12" r="10" pathLength="60"/>'}</svg><span class="vh2">${{done:'Done: ',doing:'Now: ',later:'Later: '}[s]}</span>`;
const STEPS=[['Download and install the connector','Install the connector on the system where you run Tally.'],['Log in to the connector','Open the connector on the computer where it is installed.'],['Connect TallyPrime','Allow the connector to establish a secure Tally connection.'],['Choose your company','Select the Tally company that should sync with AI Accountant.'],['Sync your data','We will pull your books and prepare the integration.']];

function coRow(name,connected){
  return `<div class="co-row row"><div class="row" style="justify-content:flex-start;gap:12px"><span class="tile ctile">${ic('building-2')}</span><div><div class="b">${name}</div><div class="sm mut">Available in Gateway of Tally</div></div></div>
    <button class="btn" ${connected?'disabled':'data-a="webConnect" data-g="web-connect"'}>${connected?'Connected':'Connect'}</button></div>`;
}
function stepPane(i){
  const t=S.tally;
  if(i===0) return `<div class="sect row"><div class="row" style="justify-content:flex-start"><span class="tile">${ic('file-text',20)}</span><div><div class="b">AI_Accountant_Connector.exe</div><div class="sm mut">12 MB</div></div></div><button class="btn" data-a="download" data-g="download">${ic('download')}Download</button></div>
    <div class="row" style="justify-content:flex-start;flex-wrap:wrap"><span class="badge">Windows 10+</span><span class="badge">Works over remote desktop</span><span class="badge">Cloud Tally Users (<span style="color:var(--p)">Contact Us</span>)</span></div>
    <div class="foot" style="text-align:right"><button class="btn g" data-a="nextSt">Next step ${ic('arrow-right')}</button></div>`;
  if(i===1) return `<div class="sect row" style="justify-content:flex-start"><span class="tile">${ic('monitor',20)}</span><div><div class="b">Open AI Accountant Connector</div><div class="sm mut">Find it in your Start Menu or on your Desktop, then sign in with your AI Accountant email</div></div></div>
    <div class="row mut" style="justify-content:flex-start">${ic('circle')}<span class="b">Connector offline</span></div>`;
  if(i===2) return S.con.saved&&t.running
    ?`<div class="okbox"><i>${ic('check')}</i><div><div class="b">Tally Prime Detected on this machine</div><div class="sm">Gateway Server is running and accepting connections</div></div></div>`
    :`<div class="sect row" style="justify-content:flex-start"><span class="tile">${ic('refresh-cw',20)}</span><div><div class="b">${t.running?'Waiting for the connector to reach Tally':'Waiting for Tally Prime to open'}</div><div class="sm mut">This updates by itself.</div></div></div>`;
  if(i===3) return `<div style="display:flex;flex-direction:column;gap:12px">${coRow('Sample Traders',true)}${coRow('Sample Foods',true)}${coRow('Demo Retail',true)}${t.company?coRow('Inter Test',S.connected):''}</div>
    <div class="foot mut">Don't see your company? Open it in Gateway of Tally, and add to startup companies</div>`;
  return syncHTML();
}
function syncHTML(){
  const y=S.sync;if(!y)return'';
  const t=S.tally, lost=y.phase<4&&(!t.running||!t.company), pct=y.phase<0?0:y.pct, done=y.phase>=4;
  const m=done?100:Math.min(100,Math.max(0,Math.round((pct-10)/45*100))), v=done?100:Math.max(0,Math.round((pct-55)/45*100));
  return `<div class="cstrip">${[['Connector',0],['Tally',!t.running],['Inter Test',!t.company]].map(x=>`<div class="${x[1]&&!done?'off':''}"><i></i>${x[0]}</div>`).join('')}</div>
  <div class="sect" style="padding:18px 16px;display:flex;flex-direction:column;gap:14px">
  <div class="stages">${['Preparing','Masters','Vouchers','Done'].map((n,i)=>{const d=done||i<y.phase||(i===0&&y.phase>=0);return `<div class="${d?'d':i===Math.max(1,y.phase)?'c':''}">${n}<span>${d?ic('check',12):''}</span></div>`;}).join('')}</div>
  <div class="prog"><i style="width:${pct}%"></i></div>
  <div class="row sm mut"><span>${pct>10?'Masters '+m+'%':'Masters queued'}</span><span>${pct>55?'Vouchers '+v+'%':'Vouchers queued'}</span></div>
  ${done?`<div class="pend" style="border-style:solid"><div class="row" style="justify-content:flex-start;gap:14px"><span class="ok-dot" style="background:var(--okbg);color:var(--ok)">${ic('check')}</span><div><div class="b">Your workspace is ready.</div><div class="mut sm">Your chart of accounts, vendors, customers, and vouchers are loaded.</div></div></div>
      <button class="btn" style="width:100%;margin:14px 0 8px" data-a="enter" data-g="web-enter">${ic('arrow-right')}Enter AI Accountant</button><div class="mut sm" style="text-align:center">Voucher sync is complete.</div></div>`
  :`<div class="pend"><div class="row"><span class="row b" style="justify-content:flex-start;color:var(--fg)">${ic('clock-3')}${lost?'Sync paused':y.paused?'Sync paused':y.phase<0?'Sync is queued':'Preparing your workspace'}</span>
      <span><button class="btn o" style="height:30px" data-a="pause">${ic('pause',14)}${y.paused?'Resume':'Pause'}</button> <button class="btn o danger" style="height:30px" data-a="cancelSync">${ic('circle-x',14)}Cancel Sync</button></span></div>
      <div class="mut" style="margin-top:8px">${lost?'Open Tally and your company to continue.':y.phase<0?'We queued this company for sync. It will start automatically after the current sync finishes.':'We are syncing your Tally data and preparing your workspace.'}</div></div>`}
  </div>`;
}
/* the same five steps drive this page and the chat */
const setupFlags=()=>[S.installed,S.installed&&!S.con.signing,S.con.saved,S.connected,!!(S.sync&&S.sync.phase>=4)];
const setupAt=()=>{const i=setupFlags().findIndex(f=>!f);return i<0?5:i;};
function setupHTML(){
  const t=S.tally, online=S.installed&&!S.con.signing, detected=S.con.saved&&t.running;
  const flags=setupFlags(),cur=Math.min(4,setupAt());
  const pill=(n,on)=>`<div class="${on?'':'off'}"><i></i>${n} <span>${on?'Online':'Offline'}</span></div>`;
  return `<div class="setup"><div class="card"><h1>Set up Tally</h1><p class="mut">We'll walk you through it.</p>
    <div class="strip">${pill('Connector',online)}${pill('Tally',detected)}${pill('Company',S.connected&&!!t.company)}</div>
    <div class="pillstep">Step ${cur+1} of 5</div>
    ${STEPS.map((s,i)=>`<div class="st ${i===cur?'open':i>cur?'locked':S.sync?'dim':''}"><div class="sth">${ck(flags[i]?'done':i===cur?'doing':'later')}<div><h3>${s[0]}</h3><div class="mut">${s[1]}</div></div>${i<4&&!flags[i]?`<span class="dur">${ic('clock-3')}2 min</span>`:''}</div>${i===cur?`<div class="pane">${stepPane(i)}</div>`:''}</div>`).join('')}
  </div></div>`;
}
/* sample figures, so the page looks the way it does after a real sync */
function dashHTML(){
  const pc=(v,up)=>`<span class="pc ${up?'up':''}">${v}</span> <span class="mut sm">vs Previous period</span>`,bars=[38,52,45,61,58,72];
  return `<div class="dash"><p class="mut">${esc(bizName())}</p><h2 class="pt">Dashboard</h2><div class="tabs"><span class="on">Overview</span><span>Payables &amp; Receivables</span></div>
  <div class="kpis"><div class="kpi"><span class="mut">Gross Profit</span><b>₹4.82 L</b>${pc('+6.4%',1)}<div class="bars">${bars.map((h,i)=>`<i style="height:${h}%"><s>${['Jul','Aug','Sep','Oct','Nov','Dec'][i]}</s></i>`).join('')}</div></div>
  <div class="kpi"><span class="mut">Cash &amp; Bank Balance</span><b>₹7.15 L</b>${pc('-2.1%')}</div>
  <div class="kpi"><span class="mut">P&amp;L Summary</span>${[['Revenue','18.40'],['Cost of Sales','13.58'],['Gross Profit','4.82'],['Indirect Income','0.12'],['Indirect Expense','2.96'],['Net Profit','1.98']].map(r=>`<p><span>${r[0]}</span><b>₹${r[1]} L</b></p>`).join('')}</div></div>
  <div class="kpi" style="margin-top:16px;min-height:110px"><span class="row b" style="justify-content:flex-start">${ic('sparkles')}AI Insights <span class="badge">Beta</span></span><p class="mut" style="justify-content:center;border:0;padding-top:30px">No insights yet.</p></div></div>`;
}
const DASH_SIDE=[['Dashboard','layout-dashboard','dash'],['Voucher Desk','inbox','desk','New'],['Purchases','shopping-bag','','','Books'],['Sales','shopping-cart'],['Banking','landmark'],['Accounting','user-round-check'],['Inventory','file-stack'],['Sync Management','refresh-cw'],['GST','file-chart-column','suppliers','','Compliance'],['Tax & Compliance','file-check-2']];
const SETUP_SIDE=[['AI Accountant','settings'],['GST','file'],['Tax & Compliance','file-check']];

function webHTML(){
  const page=S.page==='signup'||S.page==='login'?authHTML():S.page==='welcome'?welcomeHTML():S.page==='setup'?appShell(setupHTML(),SETUP_SIDE,0,'Set up Tally'):S.page==='bill'&&cur()?billHTML():S.page==='suppliers'?appShell(suppliersHTML(),DASH_SIDE,8,'GST'):S.page==='desk'?appShell(deskHTML(),DASH_SIDE,1,'Voucher Desk'):appShell(dashHTML(),DASH_SIDE,0,'Dashboard');
  let over='';
  if(S.downloaded&&!S.installed&&S.install<0) over+=`<div class="dl"><div class="row" style="justify-content:flex-start"><span class="tile">${ic('file-text',20)}</span><div><div class="b">AI_Accountant_Connector.exe</div><div class="sm mut">12 MB · Done</div></div></div><button class="btn" style="margin-top:10px;width:100%" data-a="openFile" data-g="open-file">Open file</button></div>`;
  if(S.voucherModal){const bad=!(+S.vouchers>=100&&+S.vouchers<=5000);
    over+=`<div class="modal"><div class="dlg"><header>Connect Inter Test<button data-a="vBack" class="close" aria-label="Close">${ic('x',18)}</button></header><div class="c"><div>Choose how many historical vouchers Tally returns per request. The default is 1,000; a smaller size can reduce load on Tally.</div>
    <div class="b" style="margin:14px 0 6px">Vouchers per request</div><input id="vou" type="number" value="${esc(S.vouchers)}" style="width:190px"><div class="mut sm" style="margin-top:6px">Enter a value from 100 to 5,000.</div>
    <div class="row" style="justify-content:flex-end;margin-top:18px"><button class="btn o" data-a="vBack">Back</button><button class="btn" id="vgo" data-a="startSync" data-g="web-start" ${bad?'disabled':''}>Connect and start sync</button></div></div></div></div>`;}
  if(S.upload)over+=uploadHTML();if(S.a2t)over+=a2tHTML();
  return `<div class="tbar chrome"><span class="dots"><i></i><i></i><i></i></span><span class="nav">${ic('arrow-left',15)}${ic('arrow-right',15)}${ic('refresh-cw',13)}</span><span class="url">app.uat.korefi.io/${{dash:'dashboard',suppliers:'gst/suppliers',desk:'voucher-desk',login:'login',signup:'sign-up',welcome:'welcome',bill:'voucher-desk/'+(cur()?cur().id:'')}[S.page]||'get-started'}</span><button class="x" data-a="close" data-v="web" aria-label="Close browser">${ic('x',15)}</button></div>
  <div style="flex:1;min-height:0;display:flex;flex-direction:column;position:relative">${page}${over}</div>`;
}

function conHTML(){
  const t=S.tally,c=S.con,live=c.saved&&t.running;
  if(c.signing) return `<div class="body"><div class="login"><div><div class="logo" style="justify-content:center">${LOGO_B}AI Accountant</div><h2>Log In</h2><div class="mut sm">Log into AI Accountant to connect your tally</div><input value="${esc(myEmail())}" readonly><input type="password" value="••••••••••" readonly><button class="btn">Signing you in from your browser…</button></div></div></div>`;
  const card=(name,open,last,syncing)=>`<div class="cc"><div class="row"><span class="row b" style="justify-content:flex-start;gap:6px">${ic('building-2',13)}${name}</span><span class="chip ${open?'':'bad'}">${ic(open?'check':'circle-x',11)}${open?'Opened':'Closed'} in Tally</span></div>
    <div class="row" style="margin-top:8px"><span class="mut sm">Last sync: ${last}</span><span class="sync ${open?'':'dis'}">${ic('refresh-cw',11)}${syncing?'T2A syncing…':'Sync from Tally'}</span></div></div>`;
  let main;
  if(c.tab==='config') main=`<h2 style="text-align:center">Tally Configuration</h2>
    <div class="panel" style="margin-top:12px"><b>Current Configuration</b><div class="cols"><div class="panel"><div class="mut sm">Current URL</div>http://localhost</div><div class="panel"><div class="mut sm">Current Port</div>${c.saved?esc(c.field):'9000'}</div></div></div>
    <h2 style="text-align:center;margin:16px 0 8px">Update Configuration</h2><div class="sm">Local Host</div><input value="http://localhost" readonly><div class="sm" style="margin-top:8px">Port</div><input id="port" value="${esc(c.field)}" data-g="con-port">
    <div class="row" style="justify-content:center;margin-top:12px"><button class="btn cbtn" data-a="save" data-g="con-save">Save Configuration</button><button class="btn o cbtn" data-a="test" data-g="con-test">Test Connection</button></div>
    ${c.tested===true?`<div class="panel row" style="margin-top:12px"><div><b>Tally</b><div class="sm" style="color:var(--ok)">Connected</div></div><span style="color:var(--ok)">●</span></div><div class="okbox" style="margin-top:8px">${ic('check')}Connection successful</div>`:c.tested===false?`<div class="okbox danger" style="margin-top:12px;background:var(--badbg)">${ic('circle-x')}Couldn’t reach Tally on port ${esc(c.field)}. Check Tally is open and the port matches.</div>`:''}
    <div class="panel" style="margin-top:14px"><h4>${ic('info',14)}Configuration Help</h4><div class="sm mut" style="padding-top:8px">Port should be the port number your Tally Server runs on<br>• Open Tally Prime<br>• Go to F1: Help → Settings → Connectivity<br>• Select Client/Server Configuration<br>• TallyPrime acts as: Both<br>• Enable ODBC: Yes</div></div>`;
  else{
    const run=S.sync&&S.sync.phase<4;
    main=`<div class="row"><h2>Connection Status</h2><span>Tally <span style="color:${live?'var(--ok)':'var(--bad)'}">● ${live?'Connected':'Disconnected'}</span></span></div>
    <div class="row" style="margin-top:12px"><input placeholder="Search for Companies"><button class="btn o cbtn">${ic('refresh-cw',14)}Refresh</button></div>
    <div class="cols"><div class="panel"><h4>${ic('monitor-check',14)}Integrated Companies</h4>${card('Demo Retail',live,'11 mins ago · Completed')}${card('Sample Traders',live,'15 mins ago · Completed')}${S.connected?card('Inter Test',live&&!!t.company,run?'—':'just now · Completed',run):''}${card('Old Demo Co',false,'—')}</div>
    <div class="panel"><h4>${ic('monitor-x',14)}Non Integrated Companies</h4><p class="sm mut" style="padding-top:8px">These companies are not yet integrated. Open them in Tally Gateway and complete the integration from the AI Accountant Web Application</p>
    ${live&&t.company&&!S.connected?`<div class="cc"><div class="row"><span class="row b" style="justify-content:flex-start;gap:6px">${ic('building-2',13)}Inter Test</span><span class="chip">${ic('check',11)}Opened in Tally</span></div><button class="btn o cbtn" style="margin-top:8px;width:100%" data-a="toWeb">Connect in web app</button></div>`:'<p class="sm mut" style="text-align:center;padding:40px 0">No non-integrated companies found</p>'}</div></div>`;
  }
  return `<div class="body"><div class="cwrap"><div class="cside"><div class="cbrand"><div>${LOGO_B}AI Accountant</div><span class="sm mut">Tally Connector v1.2.60</span></div>
  <button class="${c.tab==='status'?'on':''}" data-a="tab" data-v="status">${ic('monitor',14)}Connection Status</button><button class="${c.tab==='config'?'on':''}" data-a="tab" data-v="config" data-g="con-config">${ic('settings',14)}Tally Configuration</button>
  <div class="row sm" style="margin-top:auto;padding:0 6px"><span style="overflow:hidden;text-overflow:ellipsis">${esc(myEmail())}</span> ${ic('copy',13)}</div><button>${ic('log-out',14)}Log out</button></div><div class="cmain">${main}</div></div></div>`;
}

/* Tally: coordinates are pixels in the screenshot; y0 is where the Tally app starts inside it. */
function tallyHTML(){
  const t=S.tally,m=t.menu;
  const scr=t.cfg?['clientserver',1443,31]:m==='help'?['help',1442,3]:m==='settings'?['settings',1442,31]:m==='connectivity'?['connectivity',1445,31]:m==='company'?['company',1440,31]:m==='select'?['select',1440,31]:['gateway',1443,31];
  const [name,W,y0]=scr;
  const pos=(x,y,w,h)=>`left:${x/W*100}%;top:${(y-y0)/827*100}%;width:${w/W*100}%;height:${h/827*100}%`;
  const hs=(x,y,w,h,attrs)=>`<div class="hs" style="${pos(x,y,w,h)}" ${attrs}></div>`;
  const ov=(x,y,w,h,text,style,attrs='')=>`<div class="ov" style="${pos(x,y,w,h)};${style}" ${attrs}>${text}</div>`;
  let o='';
  if(!t.cfg&&m!=='connectivity'&&m!=='select'){
    o+=hs(170,40,84,32,'data-a="menu" data-v="company" data-g="tally-company"')+hs(1288,y0===3?12:40,80,32,'data-a="menu" data-v="help" data-g="tally-help"');
  }
  if(!m&&!t.cfg) [['Demo Retail',212,1],['Demo Retail',268],['Sample Traders',284],['Sample Foods',300]].forEach(([n,y,b])=>o+=ov(20,y,180,17,b?`<b>${n}</b>`:n,'padding-left:6px'));
  if(!m&&!t.cfg&&t.company) o+=ov(20,324,605,18,'Inter Test<span style="margin-left:auto">1-Apr-27</span>','background:#fff;padding-left:6px');
  if(m==='help') o+=hs(1176,155,264,18,'data-a="menu" data-v="settings" data-g="tally-settings"');
  if(m==='settings') o+=hs(1033,328,138,18,'data-a="menu" data-v="connectivity" data-g="tally-connectivity"');
  if(m==='connectivity') o+=hs(375,193,544,18,'data-a="cfg" data-g="tally-cs"')+hs(1272,73,20,18,'data-a="esc"');
  if(m==='company') o+=hs(174,135,234,18,'data-a="menu" data-v="select" data-g="tally-select"');
  if(m==='select') for(let i=0;i<31;i++) o+=ov(299,304+i*16,320,16,'Sample Company '+String(i+1).padStart(2,'0'),'padding-left:6px');
  if(m==='select') o+=ov(291,288,708,17,'<b>Inter Test</b><span style="margin-left:36%"><i>(100079)</i></span><i style="margin-left:auto;padding-right:6px">1-Apr-26 to 31-Mar-27</i>','background:#FDC53A;padding-left:14px;cursor:pointer','data-a="company" data-g="tally-co"')+hs(1272,71,20,18,'data-a="esc"');
  if(t.cfg){
    o+=ov(687,456,84,16,`<b>${t.acts}</b>`,'background:#FCE9A8;padding-left:3px');
    o+=ov(688,475,70,15,`<b>${t.acts==='Both'?'Yes':'No'}</b>`,'background:#fff;padding-left:1px');
    o+=ov(688,492,70,16,`<b>${esc(t.port)}</b>`,'background:#fff;padding-left:1px');
    ['Both','Client','None','Server'].forEach((v,i)=>o+=ov(779,456+i*16,174,16,v,`background:${v===t.acts?'#FDC53A':'#E0EEFB'};padding-left:8px;cursor:pointer`,`data-a="acts" data-v="${v}" ${v==='Both'?'data-g="tally-both"':''}`));
    o+=hs(392,836,123,22,'data-a="accept" data-g="tally-accept"');
  }
  return `<div class="tshot"><img src="assets/tally-${name}.png" style="top:${-y0/827*100}%" alt="TallyPrime ${name}">${o}</div>`;
}

/* One conversation, from hello to the first bill.
   It fills the browser during setup. When the books are in, the same chat slides to the side of the product and stays there as the copilot.
   For the steps inside Tally the browser sits next to Tally (beside.js). It is still this chat.
   The thread is: what was asked and answered, what was said, what got done (green ticks), and one live step at the end. */
const AI=$('#ai');
const inChat=()=>S.page==='welcome';                     // full size, inside the browser
const asksNow=()=>S.chatSetup&&!S.ob.done;               // still on the two questions

/* ---------- what got done: real events leave a tick in the chat ---------- */
const NOTES=[[/^Tally connected on port/,()=>[STEPS[2][0],'Port '+S.con.field]],[/^Sync started/,()=>[STEPS[3][0],`Inter Test, ${(+S.vouchers).toLocaleString('en-IN')} vouchers per request`]],[/^Sync complete/,()=>[STEPS[4][0],'Accounts, vendors, customers and vouchers']],
  [/^Bill read in ([\d.]+s), (\d+)/,m=>['I read your bill',`${m[2]} fields in ${m[1]}`]],[/^Vendor added/,()=>['Vendor added']],[/^Bill approved/,()=>['Bill approved']]];
function note(e){if(/^Sync complete/.test(e))forget();if(!S.mode&&!S.manual)return;for(const[re,f]of NOTES){const m=e.match(re);if(m){const[ok,sub]=f(m);if(/^(Tally|Sync)/.test(e))S.chat=S.chat.filter(x=>x.ok!==ok);S.chat.push({ok,sub});return;}}}
const ticks=n=>{const sub=['','Signed in as '+myEmail(),'Port '+S.tally.port,'Inter Test','Accounts, vendors, customers and vouchers'];STEPS.slice(0,n).forEach((x,i)=>S.chat.push({ok:x[0],sub:sub[i]}));};   // steps already finished

/* ---------- the live step ---------- */
const rowsHTML=r=>`<ol class="lrows">${r.map(([s,t,d,x])=>`<li class="${s}">${ck(s,18,s==='doing'&&!!x)}<div><b>${t}</b>${d?`<small>${d}</small>`:''}${x&&x!==true?x:''}</div></li>`).join('')}</ol>`;
const bar=p=>`<div class="prog"><i style="width:${p}%"></i></div>`;
const btns=(...b)=>`<div class="obq">${b.join('')}</div>`;
function syncCard(){
  const y=S.sync,off=!S.tally.running||!S.tally.company,p=Math.max(0,y.phase<0?0:y.pct),m=Math.min(100,Math.max(0,Math.round((p-10)/45*100))),v=Math.max(0,Math.round((p-55)/45*100)),s=(a,b)=>a>=100?'done':b?'doing':'later';
  return rowsHTML([[s(p>10?100:0,y.phase>=0),'Getting ready'],[s(m,p>10),'Accounts, vendors and customers',m&&m<100?m+'%':''],[s(v,p>55),'Vouchers',v&&v<100?v+'%':'']])+bar(p)+btns(off?'':`<button class="btn o" data-a="pause">${y.paused?'Resume':'Pause'}</button>`,`<button class="btn o" data-a="cancelSync">Cancel sync</button>`);
}
function live(st){                                        // [key, small line, heading, body]
  const q=asking(),c=S.con,auto=S.mode==='auto';
  if(st.id==='suppliers')return supLive();
  if(st.id==='download')return['download','',STEPS[0][0],`<p class="obt">The connector is a small, free app that links Tally to AI Accountant. ${S.ob.dm?'It isn’t on this computer yet. ':''}Download it, then open the file to install it. I’ll check each step with you.</p><p class="obs">${ic('lock-keyhole',14)}<span>We only read your Tally. We never change or delete anything.</span></p>${btns(`<button class="btn xl" data-a="download" data-g="download">${ic('download',16)}Download the connector</button>`)}`];
  if(c.signing)return['login','',STEPS[1][0],`<p class="obt">I’m signing you in with this browser’s account, ${esc(myEmail())}.</p><p class="say think">Signing in…</p>`];
  if(st.plan===0&&S.downloaded){const i=S.install;
    return['install','',i>=0?'Installing the connector':'Open the file you just downloaded',
      rowsHTML([['done','Downloaded','AI_Accountant_Connector.exe'],[i>=0?'done':'doing',i>=0?'Opened':'Waiting for you to open it',i>=0?'':'It’s at the top right of your browser. I’ll notice when you open it.'],[i>=0?'doing':'later','Install','',i>=0?bar(i):'']])+(i<0?btns('<button class="btn o" data-a="dlAgain">Download again</button>'):'')];
  }
  if(q)return['ask'+(q.key||q.id),'',esc(st.ask),btns(`<button class="btn" data-a="grant" data-v="${st.key||st.id}">${st.yes}</button>`,'<button class="btn o" data-a="mode" data-v="manual">I’ll do it</button>')];
  if(st.id==='connect'){const bad=!(+S.vouchers>=100&&+S.vouchers<=5000);
    return['connect','',STEPS[3][0],`<p class="obt">I can see this company in Tally. Shall I connect it?</p><div class="cocard"><div class="coname">${ic('building-2',18)}<div><b>Inter Test</b><small>Open in Tally</small></div></div><label for="vou">Vouchers per request</label><input id="vou" type="number" inputmode="numeric" value="${esc(S.vouchers)}" aria-describedby="vouH"><small id="vouH">From 100 to 5,000. Choose fewer if Tally feels slow.</small></div>${btns(`<button class="btn" id="vgo" data-a="startSync" data-g="web-start" ${bad?'disabled':''}>Connect and start sync</button>`,'<button class="btn o" data-a="otherCo">Another company</button>')}`];}
  if(S.sync&&S.sync.phase<4){const off=!st.wait;
    return['sync'+(off?st.id:''),'',off?line(st):S.sync.paused?'The sync is paused':S.sync.phase<0?'Waiting for another sync to finish':STEPS[4][0],(off||S.sync.paused?'':`<p class="obt">${S.sync.phase<0?'Yours starts by itself after that.':'Keep Tally open. I’ll tell you here when it’s done.'}</p>`)+syncCard()];}
  if(st.done)return['done','',esc(st.say),billNote(st)];
  if(st.wait)return['w'+st.plan+st.say,'',esc(st.say),'<p class="say think">Working…</p>'];
  if(auto&&!st.user)return['auto'+st.plan,'',AUTO[st.plan]||esc(st.say),'<p class="say think">Working…</p>'];
  return['m'+stepKey(st),'',esc(line(st)),billNote(st)||(st.target&&!st.user?btns('<button class="btn o" data-a="one">Do this for me</button>'):'')];
}

/* ---------- the thread ---------- */
/* a finished step stays one short line, and opens to say what happened (22 Dec: nothing in the chat should feel hidden) */
const DONE={'Download and install the connector':'You downloaded the connector and installed it on this computer.',
  'Log in to the connector':'The connector is signed in to your account, so it knows whose books these are.',
  'Connect TallyPrime':'The connector found Tally on this computer and linked to it. It only reads your Tally.',
  'Choose your company':'This is the Tally company whose books I’ll work with.',
  'Sync your data':'I copied your accounts, suppliers, customers and entries so I can work with them. Nothing in Tally changed.',
  'I read your bill':'I read the bill and filled in each field for you to check.',
  'Bill approved':'You checked the entry and said OK, so it was sent to Tally.'};
const didHTML=m=>{const d=DONE[m.ok];
  return d?`<details class="didd"><summary>${ck('done',18)}<div><b>${esc(m.ok)}</b>${m.sub?`<small>${esc(m.sub)}</small>`:''}</div>${ic('chevron-down',14)}</summary><p>${d}</p></details>`
   :`${ck('done',18)}<div><b>${esc(m.ok)}</b>${m.sub?`<small>${esc(m.sub)}</small>`:''}</div>`;};
const FACE=()=>`<span class="obface">${palSVG()}</span>`;
function thread(st){
  const o=S.ob,L=[],add=(k,html,cls='')=>L.push([k,html,cls]);
  if(S.chatSetup)for(let i=1;i<=Math.min(o.step,2);i++){
    if(i===1&&(o.vf||o.dm))continue;const now=asksNow()&&i===o.step,s=OB[i],[a,q]=s.ask(o);if(!now&&!s.said(o))continue;      // set up manually, never asked
    if(now&&o.busy){add('think',FACE()+'<div class="say think">Thinking…</div>','turn');break;}
    const qa=o.qa.filter(x=>x.at===i).map(x=>`<div class="say me">${esc(x.q)}</div><p class="obt">${esc(x.a)}</p>`).join('');
    add('q'+i+(now?'now':''),now?FACE()+(a?`<p class="obt oblead">${a}</p>`:'')+`<h2 class="obh">${q}</h2>`+qa+s.ui(o)
      :`<p class="obt">${a} ${q}</p>${qa}<div class="obsaid">${S.downloaded?'':`<button class="link" data-a="obBack" data-v="${i}" aria-label="Change answer: ${esc(s.said(o))}">Change</button>`}<div class="say me">${esc(s.said(o))}</div></div>`,now?'turn now':'turn');
  }
  if(!asksNow())S.chat.forEach((m,i)=>add('c'+i,m.ok?didHTML(m):`<div class="say ${m.me?'me':''}">${esc(m.t)}</div>`,m.ok?'did':'turn'));
  if(!S.mode)return L;
  if(S.heard&&Voice.hands)add('heard',`<p class="mut sm">I heard “${esc(S.heard)}”, but that’s not something I can do.</p>`);
  if(S.confirm)add('cf','<div class="cf"><button class="btn" data-a="cYes">Yes</button><button class="btn o" data-a="cNo">No</button></div>');
  if(S.thinking){add('think',(S.settling?FACE():'')+'<div class="say think">Thinking…</div>','turn');if(S.settling)return L;}
  if(tallyShut())add('shut',shutHTML(),'turn now');
  if(st.id==='port'&&S.con.tested===false){add('ports',portsHTML(),'turn now');return L;}
  const[k,a,h,b]=live(st),lab=stepLab(h),sub=setupAt()===2?partsHTML():'';
  add('live-'+k,FACE()+(a?`<p class="obt oblead">${a}</p>`:'')+lab+`<h2 class="obh">${h}</h2>`+(S.ob.dm&&setupAt()===0&&!S.downloaded?`<ol class="obsteps">${STEPS.map((x,i)=>`<li${i?'':' class="now"'}>${x[0]}</li>`).join('')}</ol>`:'')+(st.id==='reopen'&&!asking()&&S.mode==='manual'?btns('<button class="btn" data-a="goTally">Open Tally</button>'):'')+b+sub,'turn now');
  return L;
}
/* change only what changed, so nothing replays, jumps or loses the cursor */
function paint(L){
  const box=$('#tin');let fresh=false;
  const old=new Map([...box.children].map(n=>[n.dataset.k,n])),want=new Set(L.map(x=>x[0]));
  old.forEach((n,k)=>{if(!want.has(k))n.remove();});
  let at=box.firstElementChild;
  for(const[k,html,cls]of L){
    let n=old.get(k);
    if(!n){n=document.createElement('section');n.dataset.k=k;n.className='obturn '+cls+' new';n.innerHTML=n._h=html;box.insertBefore(n,at);fresh=true;continue;}
    if(n!==at)box.insertBefore(n,at);else at=at.nextElementSibling;
    if(n._h!==html){const f=document.activeElement,id=n.contains(f)&&f.id,pct=n.querySelector('.prog i')?.style.width;n.innerHTML=n._h=html;slide(n.querySelector('.prog i'),pct);if(id)document.getElementById(id)?.focus({preventScroll:true});}
    n.className='obturn '+cls;
  }
  return fresh;
}
const calm=()=>FAST||matchMedia('(prefers-reduced-motion: reduce)').matches;
function toEnd(jump){requestAnimationFrame(()=>{const t=$('#thread'),hd=AI.querySelector('header').offsetHeight,n=t&&t.querySelector('#tin>:last-child');if(!n)return;
  const top=Math.min(t.scrollHeight-t.clientHeight,n.offsetTop+$('#tin').offsetTop-hd-16);                 // a tall step starts at its heading
  t.scrollTo({top:n.offsetHeight>t.clientHeight-hd-56?top:t.scrollHeight,behavior:jump||calm()?'auto':'smooth'});});}

/* ---------- where the chat sits ---------- */
function stage(){                                         // before the windows are drawn
  if(inChat()&&S.chatSetup&&S.mode&&billsOn()){S.page=homePage();track('Chat moved to the side of the product');}
  afterTally(nextStep());
}
function mount(){                                         // the chat is a part of the browser window
  const web=$('#w-web'),host=web&&(inChat()||S.mode)?web:$('#dock'),moved=AI.parentNode!==host;if(moved)host.append(AI);
  const next=!!web&&beside(),full=inChat()&&!next,slid=AI.classList.contains('full')!==full;AI.classList.toggle('full',full);AI.classList.toggle('zbeside',next);AI.classList.toggle('zsetup',inChat());if(web)web.classList.toggle('sided',host===web&&!full&&!next);
  if(slid&&!moved&&!calm())setTimeout(()=>toEnd(true),480);
  return moved||slid;
}
function drawAI(){
  const moved=mount(),st=nextStep(),at=setupAt(),names=STEPS.map(x=>x[0]),n=5;
  AI.dataset.menu=S.menu||'';AI.classList.toggle('asks',!S.mode||!S.installed)   /* who does the clicking matters only from Tally on */;
  $('#progBtn').hidden=asksNow();
  setHTML($('#progBtn'),`${ck(at>=n?'done':'doing',18)}<b>${at>=n?'Setup done':names[Math.max(0,at)]}</b><span>${Math.min(n,Math.max(0,at)+1)} of ${n}</span>${ic('chevron-down',14)}`);
  setHTML($('#progList'),names.map((t,i)=>`<li class="${i===at?'c':''}"${i===at?' aria-current="step"':''}>${ck(i<at?'done':i===at?'doing':'later',20)}${t}</li>`).join(''));
  setHTML($('#seg'),[['auto','Do it for me','I click, and ask before changing anything'],['manual','Guide me','I point, you click']].map(([v,l,d])=>`<button aria-pressed="${S.mode===v}" data-a="mode" data-v="${v}"><span>${l}<small>${d}</small></span>${S.mode===v?ic('check',15):''}</button>`).join(''));
  setHTML($('#modeBtn'),(S.mode==='auto'?'Do it for me':'Guide me')+ic('chevron-down',14));
  AI.style.setProperty('--hh',AI.querySelector('header').offsetHeight+'px');
  const fresh=paint(thread(st));if(fresh||moved)toEnd(moved);
  setHTML($('#chips'),vfChips()?vfChips():S.mode&&!S.settling?[...(S.con.tested===false&&st.plan===3?['Can’t connect']:CHIPS[st.plan]||[])].filter(q=>!S.chat.slice(-6).some(m=>m.me&&m.t===q)).slice(0,2).map(q=>`<button data-a="q" data-v="${q}">${q}</button>`).join(''):'');
  if(LIVE&&billsOn()&&!WebBill.warmed){WebBill.warmed=true;WebBill.warm();}
  vfDraw();drawFace();if(inChat()||S.manual&&S.page==='setup'&&!billsOn())keep();                          // a refresh comes back to this step
}
/* typed, spoken or sent: the same box works before, during and after setup */
function sendText(v){
  if(!v)return;if(asksNow()){S.ob.text=v;A.obAsk();render();return;}
  const st=nextStep();if(st.chat&&/^(yes|yeah|yep|ok|okay|sure|go ahead|haan)\b/i.test(v)){const go={download:'download',connect:'startSync'}[st.id];if(go){A[go]();render();return;}}
  answer(v);
}
Object.assign(A,{
  dlAgain:()=>toast('Downloaded again (simulated)'),
  otherCo:()=>{S.tally.company=null;S.tally.menu=null;S.chat.push({me:1,t:'Another company'},{t:'Open it in Tally and I’ll pick it up here. In this prototype only Inter Test can be opened.'});delete S.grants.company;show('tally');}
});
/* the round button turns into send as soon as there is text, also before setup starts */
$('#askIn').addEventListener('input',e=>$('.askrow').classList.toggle('typing',!Voice.listening&&!!e.target.value.trim()));

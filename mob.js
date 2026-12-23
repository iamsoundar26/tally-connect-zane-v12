/* v12: on a phone, Tally can't be connected (it runs on a Windows computer, with the connector and Neo).
   So after the demo the phone says that plainly, lets the user start on WhatsApp with one bill,
   and gives three ways to finish on the computer. Parts that need Engineering are marked "To confirm". */
const MOBHOW=[['link','Send me the link','send','On WhatsApp, to open on your computer'],
  ['remind','Remind me later','bell','Tonight, tomorrow or another day'],
  ['now','I’m at my computer now','monitor','Open a short address and scan a code']];
const MOBWHEN=['Tonight, 8 pm','Tomorrow, 10 am','Monday, 10 am'];
const mb=()=>{const m=dm();return m.mob||(m.mob={bill:0,how:'',when:'',scan:0,done:0,stop:0});};
const BILLNAME='Model Traders · ₹18,880';

function mobBillCard(b){
  if(b.bill===1)return `${FACE()}<div class="say think">Opening WhatsApp…</div>`;
  if(b.bill===2)return `<div class="mbwa"><div class="mbwah"><span class="waic">${ic('message-circle',14)}</span><b>AI Accountant on WhatsApp</b><i class="dmconf">Sample</i></div>
    <div class="wab me">${ic('image',14)}<span>bill-model-traders.jpg</span></div>
    <div class="wab">Got it. Bill from ${BILLNAME}. I’ll keep it ready, so it’s waiting when your Tally is connected.</div></div>
    <p class="mut sm">To confirm with Engineering: the WhatsApp bot reading a bill and keeping it.</p>`;
  return `<div class="mbcard"><div class="mbh"><span class="jdot">${ic('message-circle',18)}</span><div><b>Start now: send me one bill</b><small>Send a photo of a bill on WhatsApp. I’ll read it and keep it ready, so it’s waiting when Tally is connected.</small></div></div>
    ${btns('<button class="btn wag" data-a="mbBill">'+ic('message-circle',18)+'Send a bill on WhatsApp</button>')}<p class="mut sm">Optional. You can skip this.</p></div>`;
}
function mobWait(b){
  const t=b.how==='now'?['monitor-check','Your setup is open on your computer','Linked to this phone · just now']
    :b.how==='remind'?['bell','Your setup is waiting','I’ll remind you on WhatsApp · '+b.when]:['send','Your setup is waiting','Link sent to your WhatsApp · just now'];
  return `<div class="jstat"><span class="jdot">${ic(t[0],18)}</span><div><b>${t[1]}</b><small>${esc(t[2])}${b.bill===2?' · 1 bill ready for Tally':''}</small></div><span class="jpulse" aria-label="Waiting"></span></div>
  ${btns(b.how==='link'?'<button class="btn o" data-a="mbAgain">Send again</button>':'',b.how==='remind'?'<button class="btn o" data-a="mbWhen" data-v="">Change time</button>':'','<button class="btn o" data-a="mbHow" data-v="">Choose another way</button>')}
  <div class="mbsteps"><h4>What happens on your computer</h4><ol>
    <li><b>Open the link</b><small>You’re already signed in, so there’s no new password. <i class="dmconf">To confirm</i></small></li>
    <li><b>Download the AI Accountant app</b><small>It has Neo and the connector, the small app that links Tally to AI Accountant. <i class="dmconf">To confirm: one download or two</i></small></li>
    <li><b>Connect Tally</b><small>${b.bill===2?'The bill you sent on WhatsApp will be waiting for your OK.':'Then send me bills on WhatsApp, or upload them on the computer.'}</small></li></ol></div>
  ${b.how!=='now'?`<div class="mbnudge"><h4>Reminders on WhatsApp</h4><p class="mut sm">At most 2, only about your setup. Each one lets you stop them.</p>
    <div class="wab">${b.bill===2?'Your bill from Model Traders is still waiting to go into Tally.':'Your AI Accountant setup is ready to finish.'} Open this on your computer: aiaccountant.com/s/7KQ2<small>Reply STOP to stop reminders</small></div>
    ${b.stop?'<p class="mut sm">Reminders are off. You can still open the link any time.</p>':'<button class="link sm" data-a="mbStop">Stop reminders</button>'}<i class="dmconf">To confirm: WhatsApp message templates</i></div>`:''}
  <p class="mut sm">Prototype: nothing is really sent.</p>`;
}
function mobTurns(L){
  const b=mb(),add=(k,h)=>L.push([k,h,'turn']);
  add('mb-turn',`${FACE()}<h2 class="obh">Tally is on your computer, so we’ll finish there</h2><p class="obt">AI Accountant works with Tally on a Windows computer. You can start on this phone now, and I’ll help you finish on the computer.</p>`);
  add('mb-bill',mobBillCard(b));
  if(!b.how){add('mb-how',`${FACE()}<h3 class="mbt">How do you want to finish on your computer?</h3><div class="obo mbo">${MOBHOW.map(([k,t,i,s])=>`<button data-a="mbHow" data-v="${k}">${ic(i,18)}<span><b>${t}</b><small>${s}</small></span></button>`).join('')}</div>`);}
  else{
    add('mb-how',`<p class="obt">How do you want to finish on your computer?</p><div class="obsaid"><button class="link" data-a="mbHow" data-v="" aria-label="Change answer">Change</button><div class="say me">${label(MOBHOW,b.how)}</div></div>`);
    if(b.how==='link')add('mb-end',`${FACE()}<p class="obt">Done. I’ve sent the link to your WhatsApp. Open it on the computer that has Tally.</p>${mobWait(b)}`);
    if(b.how==='remind'){
      if(!b.when)add('mb-when',`${FACE()}<p class="obt">When should I remind you? I’ll send the link on WhatsApp.</p><div class="mbchips">${MOBWHEN.map(w=>`<button class="btn o" data-a="mbWhen" data-v="${w}">${w}</button>`).join('')}</div>`);
      else{add('mb-when',`<div class="say me">${esc(b.when)}</div>`);add('mb-end',`${FACE()}<p class="obt">Okay. I’ll remind you on WhatsApp, ${esc(b.when.toLowerCase())}, with the link.</p>${mobWait(b)}`);}}
    if(b.how==='now'){
      if(!b.scan)add('mb-now',`${FACE()}<p class="obt">On your computer, open this address. Then scan the code it shows with this phone.</p>
        <div class="jcode"><div><small>1. On your computer, open</small><b>aiaccountant.com/start</b></div><div><small>2. With this phone</small><b>Scan the code</b></div><i class="dmconf">To confirm with Engineering</i></div>
        ${btns('<button class="btn" data-a="mbScan">'+ic('qr-code',18)+'Scan the code</button>')}<p class="mut sm">Can’t scan? That page also shows a short code you can type.</p>`);
      else if(b.scan===1)add('mb-now',`${FACE()}<div class="say think">Opening the camera…</div>`);
      else if(!b.done)add('mb-now',`${FACE()}<h3 class="mbt">Is this your computer?</h3><div class="jcard"><span class="jdot">${ic('monitor',18)}</span><div><b>Windows computer · Chrome</b><small>Opened aiaccountant.com/start just now</small></div></div>
        ${btns('<button class="btn" data-a="mbYes">Yes, that’s my computer</button>','<button class="btn o" data-a="mbNo">No, it isn’t</button>')}`);
      else add('mb-end',`${FACE()}<h2 class="obh">You’re signed in on your computer</h2><p class="obt">Carry on there. I’ll guide you through connecting Tally${b.bill===2?', and your bill will be waiting':''}.</p>${mobWait(b)}`);}
  }
  L[L.length-1][2]='turn now';
}
const demoTurnsV11=demoTurns;
demoTurns=function(){
  const L=demoTurnsV11(),m=dm();
  if(!m||!isPhone()||!m.goal||m.phase!=='tally')return L;  // on a computer, nothing changes
  const i=L.findIndex(x=>x[0]==='dm-q');if(i<0)return L;
  L.splice(i);mobTurns(L);return L;
};
Object.assign(A,{
  mbBill:()=>{const b=mb(),id=S.run;b.bill=1;track('Phone: send a bill on WhatsApp');render();toEnd();
    wait(FAST?50:1400).then(()=>{if(id!==S.run||mb()!==b)return;b.bill=2;track('Phone: bill kept for Tally (simulated)');render();toEnd();});},
  mbHow:v=>{const b=mb();Object.assign(b,{how:v||'',when:'',scan:0,done:0});if(v)track('Phone: finish on computer: '+v);toEnd();},
  mbWhen:v=>{mb().when=v||'';if(v)track('Phone: remind me '+v);toEnd();},
  mbScan:()=>{const b=mb(),id=S.run;b.scan=1;track('Phone: scan the code');render();toEnd();
    wait(FAST?50:1300).then(()=>{if(id!==S.run||mb()!==b)return;b.scan=2;render();toEnd();});},
  mbYes:()=>{mb().done=1;track('Phone: computer confirmed (simulated)');toEnd();},
  mbNo:()=>{mb().scan=0;toast('Okay. Nothing was linked. Try the code again on your computer.');},
  mbAgain:()=>toast('Sent again. In the prototype nothing is really sent.'),
  mbStop:()=>{mb().stop=1;track('Phone: stopped reminders');},
});

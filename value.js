/* Version 11: value first. Before any sign-up, Zane checks one supplier's GST filings in the chat and writes the message to send.
   The check is saved in S.ob.vf, so it stays in the same conversation through sign-up, Tally setup and the result for all suppliers.
   Suppliers and amounts are made up. Real GST numbers are never looked up here. */
const VM=['Jun','Jul','Aug','Sep','Oct','Nov'];
const gstEnd=s=>[...'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find(c=>gstOk(s+c));
const SUP=[
 {g:'29AAAAA0000A1Z',n:'Model Traders',at:'Bengaluru, Karnataka',since:2019,ok:1,f:'111100',ex:'Missed filings',h:'Model Traders hasn’t filed October and November',
  p:'Their bills for those months may be missing from your GSTR-2B. Until they file, that GST credit may have to wait.',
  en:'Hi Model Traders team, your GSTR-1 for October and November 2026 is not showing as filed. Our GST credit on your bills is waiting for this. Can you please file it and tell us the date? Thank you.',
  hi:'नमस्ते, अक्टूबर और नवंबर 2026 का आपका GSTR-1 अभी फाइल नहीं दिख रहा है। इस कारण आपके बिलों पर हमारा GST क्रेडिट रुका हुआ है। कृपया इसे फाइल करके हमें तारीख बता दें। धन्यवाद।'},
 {g:'27AAACB0000B1Z',n:'Example Packaging',at:'Pune, Maharashtra',since:2017,ok:1,f:'111111',ex:'All filed',h:'Example Packaging has filed every month',p:'Nothing to follow up here.'},
 {g:'33AAAFC0000C1Z',n:'Demo Steel Works',at:'Chennai, Tamil Nadu',since:2018,ok:0,f:'111000',ex:'GST cancelled',h:'Demo Steel Works’ GST number is cancelled',
  p:'It shows as cancelled from September. Check with them before you pay GST on a new bill.',
  en:'Hi Demo Steel Works team, your GST number is showing as cancelled from September 2026. Can you please confirm your current GST number before we process your next bill? Thank you.',
  hi:'नमस्ते, आपका GST नंबर सितंबर 2026 से रद्द दिख रहा है। अगला बिल प्रोसेस करने से पहले कृपया अपना मौजूदा GST नंबर बता दें। धन्यवाद।'}];
SUP.forEach(s=>s.g+=gstEnd(s.g));
const late=(n,m,amt)=>({n,m,amt,en:`Hi ${n} team, your GSTR-1 for November 2026 is not showing as filed. Our GST credit on your bills is waiting for this. Can you please file it and tell us the date? Thank you.`,hi:'नमस्ते, नवंबर 2026 का आपका GSTR-1 अभी फाइल नहीं दिख रहा है। इस कारण आपके बिलों पर हमारा GST क्रेडिट रुका हुआ है। कृपया इसे फाइल करके हमें तारीख बता दें। धन्यवाद।'});
const WAITING=[{...SUP[0],m:'Oct, Nov',amt:72400},{...SUP[2],m:'Cancelled from Sep',amt:48600},late('Placeholder Chemicals','Nov',36900),late('Specimen Tools','Nov',26300)];
const rs=n=>'₹'+n.toLocaleString('en-IN'),TOTAL=rs(WAITING.reduce((t,w)=>t+w.amt,0));
const isPhone=()=>innerWidth<=600;
const newVf=()=>({stage:'ask',items:[],err:'',num:'',when:'',lang:{},text:{}});
const vf=()=>S.ob&&S.ob.vf,vChecked=()=>{const v=vf();return v?v.items.filter(x=>x.k==='check').map(x=>SUP[x.i]):[];};
const vfOpen=()=>!!vf()&&S.ob.step===0&&!vf().items.length;           // the very first screen: one question, one box

/* ---------- what it looks like ---------- */
const cell=(s,r,k,n)=>{const at=r*6+k;if(at>=n)return'<span class="vc"></span>';const ok=s.f[k]==='1';return `<span class="vc ${ok?'y':'n'} ${at===n-1?'fresh':''}"><i>${ok?'Filed':'Not filed'}</i>${ic(ok?'check':'x',16)}</span>`;};
function checkHTML(x){
  const s=SUP[x.i],n=x.n;
  return `<div class="say me">${x.ex?'Try an example: '+s.ex.toLowerCase():s.g}</div>`+(n<0?'<div class="say think">Finding this supplier…</div>'
  :`<div class="vcard" aria-live="off"><div class="vwho"><div><b>${s.n}</b><small>${s.at}. Registered since ${s.since}</small></div><span class="vtag ${s.ok?'y':'n'}">${s.ok?'GST active':'GST cancelled'}</span></div>
  <div class="vgrid"><span></span>${VM.map(m=>`<small>${m}</small>`).join('')}${['GSTR-1','GSTR-3B'].map((l,r)=>`<small class="vl">${l}</small>${VM.map((m,k)=>cell(s,r,k,n)).join('')}`).join('')}</div></div>${n<12?`<div class="say think">Checking ${n<6?'GSTR-1':'GSTR-3B'} for ${VM[n%6]}…</div>`:''}`);
}
function msgHTML(id,s){                          // the finished work: a message that can be changed, copied or sent
  const v=vf()||(S.vm=S.vm||newVf()),l=v.lang[id]||'en',t=v.text[id+l]??s[l];
  return `<div class="vmsg"><div class="vmt"><b>Message to ${s.n}</b><span class="vlang" role="group" aria-label="Language">${[['en','English'],['hi','हिन्दी']].map(([k,n])=>`<button type="button" data-a="vfLang" data-v="${id}|${k}" aria-pressed="${l===k}">${n}</button>`).join('')}</span></div>
  <textarea id="vt-${id}" data-vt="${id+l}" aria-label="Message to ${s.n}">${esc(t)}</textarea>${btns('<button class="btn" data-a="vfSend">Send on WhatsApp</button>',`<button class="btn o" data-a="vfCopy" data-v="${id}">Copy message</button>`)}</div>`;
}
const SSO=()=>['Google','Microsoft'].map(p=>`<button class="btn o" data-a="obSso" data-v="${p}"><img src="assets/${p.toLowerCase()}.webp" width="18" height="18" alt="">Continue with ${p}</button>`).join('');
function valueTurns(){
  const v=vf(),o=S.ob;if(!v||!S.chatSetup)return[];
  const L=[],add=(k,h,c='turn')=>L.push([k,h,c]),pre=o.step===0,n=vChecked().length;
  const again=pre&&v.stage==='ask'&&v.items.length;
  add('v0',vfOpen()?`${FACE()}<h1 class="obh vh1">Is a supplier holding up your GST credit?</h1><p class="obt">I’m ${NAME}. Give me one supplier’s GST number and I’ll check if they have filed. It’s printed on any bill from them.</p>`
    :`<p class="obt">I’m ${NAME}. Give me one supplier’s GST number and I’ll check if they have filed.</p>`,vfOpen()?'turn now':'turn');
  v.items.forEach((x,j)=>{
    if(x.k==='qa')return add('vq'+j,`<div class="say me">${esc(x.q)}</div><p class="obt vsay">${esc(x.a)}</p>`);
    const s=SUP[x.i];add('vc'+j,checkHTML(x));
    if(x.done)add('vr'+j,`${pre?FACE():''}<h2 class="obh ${s.en?'vbad':''}">${s.h}</h2><p class="obt vsay">${s.p}${s.en?' I’ve written a message for them.':''}</p>${s.en?msgHTML('c'+j,s):''}`,'turn now');
  });
  const live=(k,h,p,b)=>add('v-'+k,`${n&&k==='more'?'':FACE()}<h2 class="obh">${h}</h2>${p?`<p class="obt">${p}</p>`:''}${b||''}`,'turn now');
  const me=(k,t)=>add(k,`<div class="say me">${t}</div>`);
  if(again)live('ask','Which supplier should I check?','Type their GST number below, or pick an example.');
  if(v.stage==='more')live('more',n>1?`That’s ${n} suppliers. Shall I check all of them?`:'That was one supplier. Shall I check all of them?','Your supplier list is already in Tally. I’ll show who hasn’t filed, and how much GST credit is waiting.',btns('<button class="btn" data-a="vfAll">Yes, check all my suppliers</button>','<button class="btn o" data-a="vfMore">Check one more</button>'));
  if(['save','num','when','end','in'].includes(v.stage))me('vyes','Yes, check all my suppliers');
  if(v.stage==='save')o.sso?add('v-sso',`${FACE()}<div class="say think">Opening ${o.sso}…</div>`):live('save','Let’s save this check first','Then we connect Tally and carry on right here.',btns(SSO(),'<button class="btn o" data-a="vfEmail">Use email</button>'));
  if(v.stage==='num')live('num','Where should I send the link?','Open it on the computer that has Tally. This chat will be waiting there.',`<form class="vnum" data-f="vfNum" novalidate><label for="vnum">WhatsApp number</label><div><input id="vnum" type="tel" inputmode="numeric" maxlength="10" autocomplete="tel-national" value="${esc(v.num)}" placeholder="10-digit number" aria-describedby="vnumE"><button class="btn">Send me the link</button></div><p class="obe" id="vnumE" role="alert">${v.err}</p></form>`);
  if(['when','end'].includes(v.stage))me('vnumd',esc(v.num));
  if(v.stage==='when')live('when','When will you be at that computer?','I’ll remind you once, at that time.',`<div class="obo">${['Today at 6 pm','Tomorrow at 10 am','Monday at 10 am'].map(t=>`<button data-a="vfWhen" data-v="${t}">${ic('clock-3',18)}<b>${t}</b></button>`).join('')}</div>`);
  if(v.stage==='end'){me('vwhen',v.when);live('end','Your link and reminder are set','Open the link on the Tally computer. We’ll connect Tally there and check all your suppliers.',`${PHONE?btns('<button class="btn" data-a="vfWa">Open WhatsApp</button>'):''}<p class="mut sm">In this prototype nothing is really sent.${PHONE?'':' Open this page on a computer to see the rest.'}</p>`);}
  return L;
}
const baseThread=thread;thread=st=>[...valueTurns(),...baseThread(st)];
const vfChips=()=>{const v=vf();return v&&S.ob.step===0&&v.stage==='ask'?`<span>No number with you? See an example</span>${SUP.map((s,i)=>`<button data-a="vfEx" data-v="${i}">${s.ex}</button>`).join('')}`:'';};
const vfHint=()=>{const v=vf();if(!v||S.ob.step)return'';return v.stage==='ask'?'Supplier’s GST number':'Answer, or ask me anything';};
function vfDraw(){                               // small changes around the thread
  const v=vf(),pre=!!v&&S.ob.step===0;AI.classList.toggle('vpre',pre);AI.classList.toggle('vopen',vfOpen()&&inChat());
  let e=$('#vfErr');if(!e){e=Object.assign(document.createElement('p'),{id:'vfErr',className:'obe'});e.setAttribute('role','alert');$('.askrow').after(e);}
  const t=pre&&v.stage==='ask'?v.err:'';if(e.textContent!==t)e.textContent=t;$('#send').setAttribute('aria-label',vfOpen()?'Check supplier':'Send');
}

/* ---------- what it does ---------- */
const later=(ms,f)=>{const id=S.run,o=S.ob;return wait(ms).then(()=>{if(id===S.run&&S.ob===o){f();render();}});};
async function vfCheck(i,ex){
  const v=vf(),x={k:'check',i,ex,n:-1,done:false};if(v.stage!=='ask')return;Object.assign(v,{stage:'busy',err:''});v.items.push(x);track('Checked a supplier'+(ex?' (example)':''));render();
  await later(1000,()=>{x.n=0;});for(let k=1;k<=12;k++)await later(k===1?600:210,()=>{x.n=k;});
  await later(500,()=>{x.done=true;Pal.react(SUP[i].en?'care':'happy',2000);track('Saw the result');});
  await later(1800,()=>{v.stage='more';});
}
/* on a phone the answer stays at the top of the screen; the next question waits below it */
const toEnd0=toEnd;toEnd=jump=>{const v=vf(),x=v&&v.items[v.items.length-1];
  if(!isPhone()||!v||S.ob.step||!x||x.k!=='check'||!x.done||!['busy','more'].includes(v.stage))return toEnd0(jump);
  requestAnimationFrame(()=>{const t=$('#thread'),n=t.querySelector(`[data-k="vr${v.items.length-1}"]`);if(n)t.scrollTo({top:n.offsetTop+$('#tin').offsetTop-AI.querySelector('header').offsetHeight-12,behavior:jump||calm()?'auto':'smooth'});});};
const VQA=[[/(where|find).*(gst|number)|gst number/i,'It’s on any bill from that supplier, near their name. It has 15 letters and numbers.'],[/(safe|secur|privacy|private|store)/i,'I only look at filing details that the GST portal shows to everyone. I don’t need your books for this check.'],[/(gstr|2b|credit|itc)/i,'When a supplier files GSTR-1, their bills reach your GSTR-2B. That is where you see the GST credit you can claim. Please confirm any claim with your CA.'],[/(price|cost|pay|free)/i,'This check needs no sign-up and no card.']];
function valueSay(q){
  const v=vf(),t=q.toUpperCase().replace(/\s/g,''),m=t.match(/\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]Z[0-9A-Z]/);S.ob.text='';v.err='';
  if(v.stage==='ask'){
    if(m&&gstOk(m[0])){const i=SUP.findIndex(s=>s.g===m[0]);if(i>=0)return vfCheck(i);v.err='This prototype can’t look up real GST numbers yet. Pick an example.';return;}
    if(m||/^\d{2}[A-Z0-9]{6,}$/.test(t)){v.err='That GST number doesn’t look right. Check the 15 letters and numbers on the bill.';$('#askIn').value=q;return;}
    if(/example|sample/i.test(q))return vfCheck(0,true);
  }
  if(v.stage==='more'&&/^(yes|yeah|yep|ok|okay|sure|go ahead|haan)\b/i.test(q))return A.vfAll();
  if(v.stage==='busy')return;
  const hit=[...VQA,...OBQA].find(x=>x[0].test(q));v.items.push({k:'qa',q,a:hit?hit[1]:v.stage==='ask'?'I can check a supplier for you. Type their GST number, or pick an example.':'I can’t answer that yet. Pick one of the options to carry on.'});toEnd();
}
const send0=A.send;
Object.assign(A,{
  send:()=>{if(vf()&&S.ob.step===0&&vf().stage==='ask'&&!$('#askIn').value.trim()){vf().err='Type a supplier’s GST number, or pick an example.';$('#askIn').focus();return;}send0();},
  vfEx:i=>{$('#askIn').value='';vfCheck(+i,true);},
  vfMore:()=>{const v=vf();v.stage='ask';v.items.push({k:'qa',q:'Check one more',a:'Sure.'});if(!isPhone())$('#askIn').focus();},
  vfAll:()=>{vf().stage=isPhone()?'num':'save';track('Wants to check all suppliers');},
  vfEmail:()=>A.obAuth('signup'),
  vfLogin:()=>A.obAuth('login'),
  vfBack:()=>{S.page='welcome';},
  vfNum:()=>{const v=vf();v.num=($('#vnum').value||'').replace(/\D/g,'');v.err=/^[6-9]\d{9}$/.test(v.num)?'':'Enter a 10-digit mobile number.';if(v.err)return setTimeout(()=>$('#vnum')?.focus(),0);v.stage='when';track('Asked for the link on WhatsApp');},
  vfWhen:t=>{Object.assign(vf(),{when:t,stage:'end'});track('Chose a reminder');},
  vfWa:()=>{const s=vChecked().pop();parent.postMessage({zane:'wa',n:s.n,h:s.h,when:vf().when},location.origin);},
  vfLang:x=>{const[id,l]=x.split('|');(vf()||S.vm).lang[id]=l;},
  vfSend:()=>toast('In the real product, WhatsApp opens with this message'),
  vfCopy:async id=>{const t=$('#vt-'+id);try{await navigator.clipboard.writeText(t.value);toast('Message copied');}catch(e){t.select();toast('Press Ctrl+C to copy');}},
  supOpen:i=>{S.supOpen=S.supOpen===+i?-1:+i;},
  supFirst:()=>{S.page='suppliers';S.supOpen=0;track('Opened a supplier message');},
  supNext:()=>{S.supDone=true;S.page='dash';S.chat.push({me:1,t:'Do my first bill'});track('Moved on to the first bill');},
});
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.vt;if(k)(vf()||S.vm).text[k]=e.target.value;if(e.target.id==='askIn'&&vf()&&vf().err){vf().err='';vfDraw();}});

/* ---------- after the sync: every supplier, with rupees ---------- */
const wantsSup=()=>S.ob.goal==='suppliers'&&!S.supDone;
const homePage=()=>wantsSup()?'suppliers':'dash';
const supStep=()=>wantsSup()?{id:'suppliers',plan:7,chat:true,user:true,say:'4 of your 48 suppliers haven’t filed.'}:null;
const supLive=()=>['suppliers','',`${TOTAL} of GST credit is waiting`,`<p class="obt">4 of your 48 suppliers haven’t filed or are cancelled. I’ve written a message for each one.</p>${btns('<button class="btn" data-a="supFirst">Open the first message</button>','<button class="btn o" data-a="supNext">Do my first bill</button>')}`];
function suppliersHTML(){
  const seen=vChecked().map(s=>s.n),fine=seen.filter(n=>!WAITING.some(w=>w.n===n));
  return `<div class="dash sup"><h2 class="pt">Supplier GST filings</h2><p class="mut">48 suppliers from ${esc(bizName())}, June to November 2026. Sample figures.</p>
  <div class="supbig"><b>${TOTAL}</b><span>GST credit waiting on 4 suppliers</span></div>
  <table class="supt"><thead><tr><th>Supplier</th><th>Not filed</th><th class="r">Credit waiting</th><th><span class="sr">Message</span></th></tr></thead><tbody>
  ${WAITING.map((w,i)=>`<tr><td><b>${w.n}</b>${seen.includes(w.n)?'<small>You checked this one</small>':''}</td><td>${w.m}</td><td class="r">${rs(w.amt)}</td><td class="r"><button class="btn o" data-a="supOpen" data-v="${i}" aria-expanded="${S.supOpen===i}">${S.supOpen===i?'Close':'Message'}</button></td></tr>${S.supOpen===i?`<tr class="supm"><td colspan="4">${msgHTML('w'+i,w)}</td></tr>`:''}`).join('')}</tbody></table>
  <p class="supok">${ck('done',18)}The other 44 suppliers have filed every month.${fine.length?` That includes ${fine.join(' and ')}.`:''}</p></div>`;
}

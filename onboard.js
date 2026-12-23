/* Version 10: log in, sign up, and the two questions that start the chat (chat.js shows them).
   They are answered with one click or in the user's own words, and can be changed later.
   Then the same chat carries on with the connector, Tally, the sync and the first bill. */
const PHONE=new URLSearchParams(location.search).has('phone');   // inside mobile.html: no prototype bar, always starts new
const SAVE='zane.onboarding.12'+(PHONE?'.phone':'');if(PHONE){document.documentElement.classList.add('inphone');try{localStorage.removeItem(SAVE);}catch(e){}document.getElementById('bar').hidden=true;}
const newOb=()=>({step:0,name:'',first:'',last:'',email:'',pw:'',terms:false,show:false,sso:'',err:{},biz:'',goal:'',where:'',sent:false,ca:'',mode:'auto',qa:[],busy:false,done:false});
const bizName=()=>S.connected?'Inter Test':S.ob&&S.ob.biz||'My company';   // a guess from the email until Tally tells us
const myEmail=()=>S.ob&&S.ob.email||'you@yourcompany.com';

/* the name in a work email is a first guess, until Tally gives the real one; a personal email tells us nothing */
function guessBiz(e){const d=(e.split('@')[1]||'').split('.')[0];return !d||/^(gmail|yahoo|hotmail|outlook|icloud|rediffmail|proton|live)$/i.test(d)?'':d.split(/[-_]/).map(w=>w[0].toUpperCase()+w.slice(1)).join(' ');}

const GOALS=[['bills','Record purchase bills','file-text',/bill|purchase|vendor/i,''],['bank','Match my bank statement','landmark',/bank|statement|reconcil/i,'match your bank statement, under Banking'],['sales','Create sales invoices','shopping-cart',/sale|invoice|customer/i,'create sales invoices, under Sales'],['suppliers','Check my suppliers’ GST filings','file-chart-column',/gst|filing|supplier/i,'check your suppliers, under GST']];
const WHERE=[['here','Yes, on this computer','monitor',/^(yes|yeah|yep|haan)\b|\b(this|here|same)\b/i],['other','No, on another computer','monitor-check',/^no\b|\b(other|another|office|server)\b/i],['cloud','It’s on the cloud','cloud',/cloud|hosted|remote/i],['ca','My accountant has it','user-plus',/accountant|\bca\b/i]];
const label=(list,v)=>(list.find(x=>x[0]===v)||[0,v])[1];

/* ---------- what Zane asks, what the user answered, and the controls ---------- */
const OB=[null,
 {ask:o=>[`Hi${o.name?' '+esc(o.name.split(' ')[0]):''}, I’m ${NAME}. I’ll set up AI Accountant with you, and I’ll stay with you after that.`,'What would you like off your plate first?'],
  said:o=>label(GOALS,o.goal),
  ui:()=>`<div class="obo">${GOALS.map(g=>`<button data-a="obGoal" data-v="${g[0]}">${ic(g[2],18)}<b>${g[1]}</b></button>`).join('')}</div><p class="mut sm">Something else? Type it below.</p>`},
 {ask:o=>[o.goal==='suppliers'?(o.vf?'Saved. ':'')+'Your supplier list is in Tally, so that’s what we connect next.':o.goal==='bills'?'We’ll do your first bill together as soon as Tally is connected.':'I’ll remember that. Once Tally is connected, we’ll do one bill so you can see an entry reach Tally. Yours comes right after.','Is TallyPrime installed on this computer?'],
  said:o=>o.where?label(WHERE,o.where):'',
  ui:o=>{
   if(!o.where||o.where==='here')return `<div class="obo">${WHERE.map(g=>`<button data-a="obWhere" data-v="${g[0]}">${ic(g[2],18)}<b>${g[1]}</b></button>`).join('')}</div>`;
   const T={other:['The connector has to go on the computer that has Tally. That computer needs Windows 10 or later, with TallyPrime open and internet on. I’ll email you a link with these steps. Open it there and we’ll carry on from this point.','Email me the link',`Sent to ${esc(o.email)}. Open it on the computer that has Tally.`],cloud:['Cloud Tally needs a short setup with our team. I’ll pass on what you’ve told me, so you won’t repeat it.','Ask the team to contact me',`Sent. They’ll write to ${esc(o.email)}.`],ca:['No problem. Your accountant can connect Tally and you’ll both see the same books. What’s their email?','Send the invite','Invite sent. I’ll tell you when they’ve connected Tally.']}[o.where];
   if(o.sent)return `<div class="say me">${label(WHERE,o.where)}</div><p class="obt">${T[2]}</p><p class="mut sm">In this prototype nothing is really sent.</p><div class="obq"><button class="btn" data-a="obWhere" data-v="here">I’m on that computer now</button><button class="btn o" data-a="obWhere" data-v="">Choose again</button></div>`;
   return `<div class="say me">${label(WHERE,o.where)}</div><p class="obt">${T[0]}</p><form class="obf" data-f="obSend">${o.where==='ca'?`<input id="obCa" type="email" data-o="ca" value="${esc(o.ca||'')}" placeholder="name@firm.com" aria-label="Accountant’s email">${o.err.ca?`<p class="obe" role="alert">${o.err.ca}</p>`:''}`:''}<div class="obq"><button class="btn">${T[1]}</button><button type="button" class="btn o" data-a="obWhere" data-v="">Choose again</button></div></form>`;}},
];

/* questions people ask before they trust us */
const OBQA=[[/(safe|secur|privacy|private|read|delete|change)/i,'We only read your Tally. We never change or delete anything, and nothing goes into Tally without your OK.'],[/(how long|time|minutes)/i,'There are two short questions, then we connect Tally. The sync depends on how much data you have, so I won’t guess.'],[/(connector|install|download)/i,'The connector is a small app for the computer that has Tally. It passes your books to AI Accountant.'],[/(price|cost|pay|free)/i,'I don’t have prices here. I won’t ask for a card during setup.'],[/(who|what) are you|your name|human|robot|\bai\b/i,`I’m ${NAME}, your assistant in AI Accountant. I’m software, not a person. I’ll help with setup and with your daily work.`]];

/* ---------- pages ---------- */
/* Log in follows the updated screen (17 Dec 2026). Sign up is our own design in the same style: the app's fields and password rules, and a look at the chat that comes next.
   The reviews and numbers are the placeholders in that screen; the first and third quotes were cut off there and are completed here. */
const TST=[['The automation is so smooth, our books are always up to date. We finally have time to focus on growth.','Priya Shah','Finance Lead at Northwind Co.'],['Setup took minutes and the reports are crystal clear. We can finally make decisions with confidence.','Jordan Lee','Ops Manager at Brightside Labs'],['Onboarding was seamless and quick. We’re saving hours every week on reconciliations.','Customer name','Atlas Retail']];
let tst=0;const turn=n=>{tst=(n+3)%3;const a=$('.au');if(a)a.dataset.n=tst;};
setInterval(()=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!$('.aul:hover,.aul:focus-within'))turn(tst+1);},6000);
document.addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b)turn(+b.dataset.t);});
function strength(v){                             // lib/auth/password-policy.ts
  if(!v)return null;
  if(v.length>64)return[1,'Too weak','Password must be at most 64 characters.'];
  if(v.length<8)return[1,'Too weak','Use at least 8 characters.'];
  if(!/[A-Z]/.test(v))return[2,'Almost there','Add an uppercase letter (A-Z)'];
  if(!/[^A-Za-z0-9\s]/.test(v))return[2,'Almost there','Add a special character (!@#$%^&* etc.).'];
  return[3,'Strong','Great - your password looks strong'];
}
const sCls=x=>x?['','s1','s2x','s3'][x[0]]:'';
const strHTML=x=>x?`<div aria-hidden="true">${[1,2,3].map(i=>`<i class="${i<=x[0]?'on':''}"></i>`).join('')}</div><p>${ic(x[0]===3?'circle-check':'circle-alert',14)}${x[2]}</p>`:'';
const canAuth=()=>{const o=S.ob;return S.page==='login'?!!(o.email&&o.pw):!!(o.first.trim()&&isMail(o.email.trim())&&(strength(o.pw)||[0])[0]===3&&o.terms);};
function authHTML(){
  const o=S.ob,up=S.page==='signup',x=up?strength(o.pw):null;
  const f=(k,l,type,icon,ph,ac,req=1)=>{const pw=k==='pw';return `<div class="af ${pw?sCls(x):''}" ${pw?'id="afPw"':''}><div><label for="su-${k}">${l}${req?'':' <i>(optional)</i>'}</label>${pw&&up?`<span class="strl">${x?x[1]:''}</span>`:''}</div><div class="afi">${ic(icon,14)}<input id="su-${k}" class="${k}" data-o="${k}" type="${pw&&o.show?'text':type}" value="${esc(o[k]||'')}" placeholder="${ph}" autocomplete="${ac}" ${req?'aria-required="true"':''} aria-invalid="${!!o.err[k]}" aria-describedby="sue-${k}">${pw?`<button type="button" class="eye" data-a="obEye" aria-label="${o.show?'Hide':'Show'} password">${ic(o.show?'eye':'eye-off',14)}</button>`:''}</div><p class="obe" id="sue-${k}">${o.err[k]||''}</p>${pw&&up?`<div class="str" role="status">${strHTML(x)}</div>`:''}</div>`;};
  const left=up?`<div class="aul"><h2>Set up in one chat with ${NAME}</h2><div class="pv"><div class="pvq"><span>${palSVG()}</span><p>${vChecked().length?'Shall I check all your suppliers?':`Hi, I’m ${NAME}. What would you like help with first?`}</p></div><p class="pva">${vChecked().length?'Yes, check them all':'Record purchase bills'}</p>
    <ol>${STEPS.map(([t])=>`<li>${ck('done',18)}${t}</li>`).join('')}</ol></div><p class="pvn">Prefer to do it yourself? You can set up manually too.</p></div>`
  :`<div class="aul"><h2>Trusted by businesses and CAs</h2><div class="tst">${TST.map(([q,n,w],i)=>`<figure data-i="${i}">${ic('sparkles',16)}<blockquote>“${q}”</blockquote><figcaption><div><b>${n}</b><small>${w}</small></div><span role="img" aria-label="5 out of 5 stars">${ic('star',11).repeat(5)}</span></figcaption></figure>`).join('')}</div><div class="tdots">${TST.map((t,i)=>`<button type="button" data-t="${i}" aria-label="Review ${i+1}"></button>`).join('')}</div><dl>${[['98%','Time saved'],['1,000+','Firms onboarded'],['95%','Accuracy']].map(([a,b])=>`<div><dt>${b}</dt><dd>${a}</dd></div>`).join('')}</dl></div>`;
  if(o.sso)return `<div class="au" data-n="${tst}">${left}<div class="aur"><section class="auf opening">${o.sso==='WhatsApp'?`<span class="waic big">${ic('message-circle',22)}</span>`:`<img src="assets/${o.sso.toLowerCase()}.webp" width="32" height="32" alt="">`}<div><h1>Opening ${o.sso}...</h1><p>You'll return to AI Accountant automatically</p></div><div class="dotx" aria-hidden="true"><i></i><i></i><i></i><i></i></div><ul><li>${ic('lock-keyhole',14)} This connection is encrypted</li>${o.sso==='WhatsApp'?'<li>• We only receive your name and phone number</li><li>• Nothing is sent to your contacts</li>':`<li>• We only receive your name and email from ${o.sso}</li><li>• We never store your ${o.sso} password</li>`}</ul></section></div></div>`;
  return `<div class="au" data-n="${tst}">${left}<div class="aur"><section class="auf">${o.step===0&&(o.vf||(o.dm&&o.dm.goal))?'<button type="button" class="lk" data-a="vfBack" style="margin-bottom:16px">Back to chat</button>':''}<h1>${up?'Create your account':'Welcome Back'}</h1><p>${up?(vChecked().length?'Your supplier check will be saved. ':'')+'Next, '+NAME+' helps you connect Tally':'Continue where you left off'}</p>
  ${isPhone()?`<div class="sso wa1"><button type="button" class="btn o wa" data-a="obSso" data-v="WhatsApp"><span class="waic">${ic('message-circle',18)}</span><span>Continue with WhatsApp</span></button></div><div class="or">or use email</div>`:''}<form data-f="${up?'obSignup':'obLogin'}" novalidate>${up?`<div class="au2">${f('first','First Name','text','user-round','E.g. Devesh','given-name')}${f('last','Last Name','text','user-round','E.g. Ranjan','family-name',0)}</div>`:''}${f('email','Email','email','mail','name@company.com','email')}${f('pw','Password','password','key-round',up?'At least 8 characters':'Your password',up?'new-password':'current-password')}
  ${up?`<div class="terms"><input type="checkbox" id="su-terms" data-o="terms" ${o.terms?'checked':''} aria-required="true"><label for="su-terms">I agree to the <button type="button" class="lk" data-a="obLink">Terms of Service</button> and <button type="button" class="lk" data-a="obLink">Privacy Policy.</button></label></div>`:'<button type="button" class="lk fp" data-a="obLink">Forgot password?</button>'}
  <button class="btn" id="auGo" ${canAuth()?'':'disabled'}>${up?'Create Account':'Log in'}</button></form>
  <div class="or">or</div><div class="sso">${['Google','Microsoft'].map(p=>`<button type="button" class="btn o" data-a="obSso" data-v="${p}" title="Continue with ${p}"><img src="assets/${p.toLowerCase()}.webp" width="20" height="20" alt=""><span>Continue with ${p}</span></button>`).join('')}</div>
  <p class="alt">${up?'Already have an account?':'New to AI Accountant?'} <button type="button" class="lk" data-a="obAuth" data-v="${up?'login':'signup'}"><b>${up?'Log in':'Create Account'}</b></button></p>
  <p class="proto">Prototype: the reviews and numbers are samples. Don’t use a real password. <button type="button" class="lk" data-a="obFill">Fill in sample details</button></p></section></div></div>`;
}
/* while typing, only the parts that change are touched, so the caret stays where it is */
function authLive(){
  const b=$('#auGo');if(!b)return;b.disabled=!canAuth();const o=S.ob;
  for(const k of ['first','last','email','pw']){const i=$('#su-'+k);if(i){i.setAttribute('aria-invalid',!!o.err[k]);$('#sue-'+k).textContent=o.err[k]||'';}}
  if(S.page==='signup'){const x=strength(o.pw),w=$('#afPw');w.className='af '+sCls(x);w.querySelector('.strl').textContent=x?x[1]:'';w.querySelector('.str').innerHTML=strHTML(x);}
}
const welcomeHTML=()=>'<div style="flex:1"></div>';      // the chat lies over this page
/* sample answers for the Skip buttons */
const demoOb=()=>({...newOb(),step:2,where:'here',name:'Asha Rao',email:'asha@inter-test.in',biz:'Inter Test',goal:'bills',done:true});

/* ---------- behaviour ---------- */
const keep=()=>{if(FAST||!S.ob.step)return;try{const{pw,show,sso,terms,err,busy,text,...o}=S.ob;localStorage.setItem(SAVE,JSON.stringify({...o,dl:S.downloaded,inst:S.installed,man:S.manual}));}catch(e){}};
const forget=()=>{try{localStorage.removeItem(SAVE);}catch(e){}};
function bringBack(o){                           // same question or step as before, also after the download
  const{dl,inst,man,...a}=o;S.ob={...newOb(),...a};Object.assign(S,{page:man?'setup':'welcome',manual:!!man,chatSetup:!man,mode:a.done&&!man?a.mode:null,downloaded:!!dl,installed:!!inst,install:inst?100:-1});
  if(inst)ticks(2);track(man?'Came back to manual setup':'Came back to the chat');
}
function resume(){if(FAST)return;try{const o=JSON.parse(localStorage.getItem(SAVE));if(o&&o.step>0){bringBack(o);render();}}catch(e){}}
function nextQ(to){                               // a short pause, so the next question reads as a reply
  const o=S.ob,id=S.run,from=to-1;if(o.back>to)to=o.back;o.back=0;if(to>2)return finish(from);o.err={};o.text='';o.step=to;o.busy=true;keep();track(from&&!o.fresh?`Answered question ${from}`:'Account created');o.fresh=false;
  wait(550).then(()=>{if(id!==S.run||S.ob!==o)return;o.busy=false;Pal.react('happy',900);render();$('#askIn')?.focus({preventScroll:true});});
}
function finish(n){                               // the chat goes on: nextStep() decides what comes now
  const o=S.ob,id=S.run;Object.assign(o,{step:2,busy:false,done:true,text:'',err:{}});track(`Answered question ${n}`);S.mode=o.mode;S.settling=S.thinking=true;keep();
  wait(550).then(()=>{if(id!==S.run)return;S.settling=S.thinking=false;Pal.react('happy',900);render();});
}
const reply=(q,a)=>{S.ob.qa.push({at:S.ob.step,q,a});S.ob.text='';keep();toEnd();};
const isMail=e=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
Object.assign(A,{
  obFill:()=>{Object.assign(S.ob,{first:'Asha',last:'Rao',email:'asha@inter-test.in',pw:'Sample@123',terms:true,err:{}});},
  obAuth:v=>{S.page=v;Object.assign(S.ob,{pw:'',show:false,err:{}});setTimeout(()=>$(v==='signup'?'#su-first':'#su-email')?.focus(),0);},
  obEye:()=>{S.ob.show=!S.ob.show;},
  obLink:()=>toast('This opens the real page in the product'),
  obSso:p=>{const o=S.ob,id=S.run;o.sso=p;track('Continue with '+p);wait(1600).then(()=>{if(id!==S.run||S.ob!==o)return;o.sso='';Object.assign(o,{first:'Asha',last:'Rao',email:'asha@inter-test.in'});A.obEnter();render();});},
  obSignup:()=>{if(canAuth())A.obEnter();},
  obLogin:()=>{const o=S.ob,e=o.err={};o.email=o.email.trim();if(!isMail(o.email)){e.email='Please enter a valid email';setTimeout(()=>$('#su-email')?.focus(),0);return;}
    let s=null;try{s=JSON.parse(localStorage.getItem(SAVE));}catch(x){}
    if(s&&s.step&&s.email===o.email)bringBack(s);else A.obEnter();},
  obEnter:()=>{const o=S.ob;o.name=[o.first,o.last].map(x=>x.trim()).filter(Boolean).join(' ');o.email=o.email.trim();o.pw='';o.biz=guessBiz(o.email);S.page='welcome';S.chatSetup=true;if(vChecked().length){o.goal='suppliers';o.vf.stage='in';o.fresh=true;nextQ(2);}else{o.vf=null;nextQ(1);}},
  obGoal:v=>{S.ob.goal=v;nextQ(2);},
  obWhere:v=>{const o=S.ob;Object.assign(o,{where:v,sent:false,err:{},text:''});if(v==='here')return nextQ(3);keep();if(v)track('Tally is elsewhere: '+v);toEnd();if(v==='ca')setTimeout(()=>$('#obCa')?.focus(),0);},
  obSend:()=>{const o=S.ob;o.err={};if(o.where==='ca'&&!isMail((o.ca||'').trim())){o.err.ca='Please enter a valid email';setTimeout(()=>$('#obCa')?.focus(),0);return;}o.sent=true;keep();track('Sent a link: '+o.where);toEnd();},
  obBack:v=>{const o=S.ob,back=o.done?3:Math.max(o.back||0,o.step);S.mode=null;S.settling=S.thinking=false;Object.assign(o,{back,done:false,step:+v,err:{},busy:false});keep();track('Changed answer '+v);toEnd();},
  /* the same setup in two ways; what is already done stays done when the user switches */
  obManual:()=>{if(S.mode)S.ob.mode=S.mode;Object.assign(S,{page:'setup',manual:true,chatSetup:false,mode:null,settling:false,thinking:false,confirm:null,menu:''});show('web');Voice.hush();track('Chose manual setup');},
  obChat:()=>{const o=S.ob,ready=billsOn();if(ready){o.done=true;}
    Object.assign(S,{manual:false,chatSetup:true,voucherModal:false,mode:o.done?o.mode:null,page:ready?(S.page==='setup'?homePage():S.page):'welcome'});track(ready?'Asked for Zane':'Back to the chat');},
  obAsk:()=>{const o=S.ob,q=(o.text||'').trim();if(!q||o.busy)return;if(o.step===0&&o.vf)return valueSay(q);
    const ques=/\?$|^(what|why|how|is|are|who|do|does|can|will|where)\b/i.test(q),hit=OBQA.find(x=>x[0].test(q));
    if(ques)return reply(q,hit?hit[1]:'I can’t answer that yet. I know about safety, the connector and these questions.');
    if(o.step===1){const x=GOALS.find(x=>x[3].test(q));return A.obGoal(x?x[0]:q);}
    if(o.step===2){const x=[...WHERE].reverse().find(x=>x[3].test(q));if(x){o.text='';return A.obWhere(x[0]);}}
    reply(q,hit?hit[1]:'I didn’t catch that. Pick one of the options, or ask me a question.');},
});
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.o;if(!k)return;S.ob[k]=e.target.type==='checkbox'?e.target.checked:k==='pw'?e.target.value.replace(/\s/g,''):e.target.value;if(e.target.closest('.au')){delete S.ob.err[k];authLive();}});
document.addEventListener('focusout',e=>{if(e.target.id!=='su-email'||!e.target.value||!e.target.isConnected)return;S.ob.err.email=isMail(e.target.value.trim())?'':'Please enter a valid email';authLive();});
document.addEventListener('submit',e=>{const f=e.target.dataset.f;if(!f)return;e.preventDefault();A[f]();render();});

/* the same assistant remembers the chat later, in the panel beside Tally */
const about=()=>!S.ob.goal?'':`First on your list: ${label(GOALS,S.ob.goal).toLowerCase()}.`;
BRAIN.unshift(
  [/what.*(know|remember).*(me|us|business)/,()=>S.ob.done?`${S.ob.name?'You’re '+S.ob.name.split(' ')[0]+(S.connected||S.ob.biz?' from '+bizName():'')+'. ':''}${about()}`:'Not much yet. You skipped my questions.','happy'],
  [/(what|anything).*next|what now/,()=>{const g=nextStep().done&&S.ob.done&&S.ob.goal&&S.ob.goal!=='bills'&&GOALS.find(x=>x[0]===S.ob.goal);return nextStep().done&&S.ob.done&&S.ob.goal&&S.ob.goal!=='bills'?`You told me what you wanted first. Next we ${g?g[4]:'look at: '+S.ob.goal}. This prototype stops here.`:null;},'happy']);

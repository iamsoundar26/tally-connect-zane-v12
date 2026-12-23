/* Steps inside Tally stay in the same browser chat. While Tally or the connector is needed, the browser and Tally sit side by side:
   the chat says what to do and asks, the pointer shows where. When that part is done the browser is full size again. */
const tallyJob=st=>!!(S.chatSetup&&S.mode&&!S.manual&&S.installed&&!S.con.signing&&(st.win==='tally'||st.win==='connector'));
const beside=(st=nextStep())=>S.wins.web.open&&(!!S.bye||tallyJob(st)&&(S.wins.tally.open||S.wins.connector.open));
const webFront=()=>S.wins.web.open&&(S.focus==='web'||beside());
const tallyShut=()=>S.mode&&!S.manual&&billsOn()&&!S.tally.running&&!S.hno;
/* of the windows next to the chat, the one on top */
const topWin=()=>['tally','connector','installer'].filter(k=>S.wins[k].open&&$('#w-'+k)).sort((a,b)=>$('#w-'+b).style.zIndex-$('#w-'+a).style.zIndex)[0];
/* where a window goes while the two are side by side */
function besideBox(k,W,H){
  const wide=W>900,cw=wide?408:W-16,ch=wide?H-16:Math.round(H*.5);
  if(k==='web')return{left:wide?W-cw-8:8,top:wide?8:H-ch-6,width:cw,height:ch};
  return{w:wide?W-cw-28:W-16,h:wide?H-16:H-ch-18};
}
/* Connect Tally Prime has three parts */
const partsHTML=()=>{const t=S.tally,both=t.acts==='Both'&&t.seen&&!t.cfg;return rowsHTML([[t.running?'done':'doing','Open TallyPrime'],[t.running&&both?'done':t.running?'doing':'later','Turn on connectivity'],[t.running&&both?'doing':'later','Enter the port in the connector']]);};
const stepLab=h=>{const n=setupAt();return n<5?`<p class="obstep">Step ${n+1} of 5${h===STEPS[n][0]?'':' · '+STEPS[n][0]}</p>`:'';};
const portsHTML=()=>`${FACE()}${stepLab('')}<h2 class="obh">The ports don’t match</h2><p class="obt">Tally uses port ${esc(S.tally.port)}. The connector has ${esc(S.con.field)||'none'}.</p>${btns('<button class="btn" data-a="one">Fix it for me</button>')}${partsHTML()}`;
const shutHTML=()=>`<h2 class="obh">Tally is closed</h2><p class="obt">New bills can’t reach it until it’s open again.</p>${btns('<button class="btn" data-a="goTally">Open Tally</button>','<button class="btn o" data-a="hNo">Not now</button>')}`;
/* the part in Tally is finished: the next step is already in the chat, so the browser simply grows back */
function afterTally(st){
  const job=tallyJob(st);
  if(S.tally.running)S.hno=false;
  if(S.hwas&&!job&&!S.bye&&S.chatSetup&&S.mode&&!S.manual){
    const id=S.run,go=()=>{if(id!==S.run)return;S.bye=false;show('web');};S.bye=true;track('Tally part done, browser full size');if(FAST)setTimeout(go,0);else wait(1100).then(go);}
  S.hwas=job;
}
Object.assign(A,{goTally:()=>{S.hno=false;show('tally');if(!tallyJob(nextStep()))focusWin('web');},hNo:()=>{S.hno=true;}});

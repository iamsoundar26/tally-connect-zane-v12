/* One brain for voice and chat. Each rule: what people say, what Zane does or answers, how she feels.
   Replies are written by hand. A live model can replace talk() later, see VERSIONS.md. */
const LINES={download:'Let’s install the connector.',openfile:'Open the file you just downloaded. I’ll notice when you do.',
   // spoken and shown beside the cursor
  opentally:'Let’s open TallyPrime. It’s in the taskbar.',help:'Now let’s find your port. Click F1: Help.',set:'Good. Now choose Settings.',conn:'Now Connectivity, at the bottom.',
  cs:'Open Client/Server configuration.',both:'Tally can’t share its data yet. Set this to Both.',tab:'Now tell the connector. Open Tally Configuration.',
  test:'Let’s check it works. Click Test Connection.',save:'It works! Save it so you never do this again.',
  comp:'Last thing in Tally. Click K: Company.',sel:'Choose Select.',pick:'There it is. Pick Inter Test.',back:'Back to the setup page.',
  connect:'Found your company! Click Connect.',start:'Your choice: pick how many vouchers per request, then start.',enter:'All done! Come on in.',reopen:'Tally closed, so the sync paused. Open it again here.',
  desk:'You’re connected! Now let’s do your first bill. Open Voucher Desk.',desk2:'Go back to Voucher Desk.',upload:'Click Upload Documents.',pickbill:'Choose a bill from your computer, or drop it here.',updone:'It’s uploaded. Click Done.',openbill:'I’ve read it. Click the file to check it.',
  a2t:'Approved! Now click Sync to send it to Tally.',a2tgo:'Click Sync to Tally.',a2tdone:'It’s in Tally. Click Done.',reopen2:'Open Tally so I can send the bill.'};
const line=st=>st.id==='connect'&&st.chat?'I can see your company. Shall I connect this one?':st.id==='accept'?`Your port is ${S.tally.port}. I’ll remember it. Click Accept.`:st.id==='port'?`Type ${S.tally.port} here. That’s the port from Tally.`:st.id==='upload'?st.say:LINES[st.id]||st.say;
/* how each step line should sound */
const lineMood=st=>({save:'happy',connect:'happy',enter:'proud',reopen:'worry',start:'curious',desk:'proud',openbill:'happy',fill:'care',a2t:'happy',a2tdone:'proud'})[st.id]||'point';
const AUTO=['','I’ll open TallyPrime for you.','Let me find your port.','Now I’ll connect them.','Next, your company.','Almost there.','Your books are syncing. Just keep Tally open.','We did it!','Let’s do your first bill.','Reading your bill.','I’ve read it. Let’s check it together.','Now let’s send it to Tally.','Your first bill is in Tally. Well done!'];

const again=()=>{Buddy.again();lastSaid='';};
const go=m=>{if(S.mode!==m)A.mode(m);again();};
const billsOn=()=>S.sync&&S.sync.phase>=4;
const BRAIN=[
  [/(where|who|is|are).*(bill|document|invoice|file).*(go|sent|stay|safe|see|stored|private|kept)/,()=>'In this prototype your bill stays on this computer. It is read here and nothing is sent out. The real product uploads it to your AI Accountant workspace.','calm'],
  [/what.*(you )?(check|checked|verify)/,()=>{const d=cur()||S.docs[0];if(!d||!d.lines.length)return'After I read a bill, I check the total, the kind of GST, the GSTIN and repeated invoice numbers.';const c=checks(d),b=c.filter(x=>!x.ok);return b.length?`I checked ${c.length} things. Look at this: ${b.map(x=>x.text).join(' ')}`:`I checked ${c.length} things: the total, the GST, the GSTIN and repeats. All fine.`;},'think'],
  [/what.*(change|happen|add|post).*tally|what.*tally.*(change|get)/,()=>'One purchase voucher for each bill you approved. If the vendor or a ledger is not in Tally yet, it is created too. Nothing else is touched.','calm'],
  [/(don'?t have|no|without)( a| any)? (bill|invoice)/,()=>{if(!billsOn())return null;setTimeout(()=>{A.sample();render();},500);return'No problem. Here is a sample bill. I’ll read it like a real one.';},'happy'],
  [/\b(do it for me|you do it|do everything|take over|do it yourself|automatic)/,()=>{go('auto');return'Happy to. I’ll ask before I change anything.';},'happy'],
  [/\b(guide me|show me how|i'?ll do it|let me do it|manual)/,()=>{go('manual');return'Great. Follow me.';},'point'],
  [/^(yes|yeah|yep|ok|okay|sure|do it|go ahead|haan|ha)\b/,()=>{const q=asking();if(!q){if(S.offered===stepKey(nextStep())){S.offered='';setTimeout(doOne,600);return'Sure, I’ll do this one.';}again();return line(nextStep());}A.grant(q.key||q.id);return'On it.';},'happy'],
  [/^(no|nope|not now|don'?t|nahi)\b/,()=>{if(!asking())return null;go('manual');return'No problem. I’ll point and you click.';},'calm'],
  [/\b(shut up|be quiet|mute|stop talking|silent)\b/,()=>{if(Voice.on)Voice.toggle();return'Okay, I’ll stay quiet and only write.';},'calm'],
  [/\b(say (that|it) again|repeat|pardon|come again)\b/,()=>{again();return line(nextStep());},'point'],
  [/\b(do|click|finish) (this|that) (one|step)|just this (one|step)/,()=>{setTimeout(doOne,600);return'Sure, I’ll do this one.';},'happy'],
  [/(not working|useless|annoying|frustrat|confus|hate|difficult|too hard|irritat|fed up)/,()=>'Sorry, this part is fiddly, and it’s not your fault. Say “do it for me” and I’ll take over.','care'],
  [/(test fail|connection fail|can'?t connect|cannot connect|firewall|error|refused)/,()=>`Check three things: Tally is open, “acts as” is Both, and the port here matches Tally${S.tally.seen?' ('+S.tally.port+')':''}. If it still fails, a firewall may be blocking it.`,'worry'],
  [/(vouchers? per|how many vouchers?|batch|per request)/,()=>'It is how many vouchers Tally sends at a time. 1,000 is the default. Choose fewer if Tally feels slow. It’s your call.','think'],
  [/(safe|secur|privacy|private|read only|change my|delete)/,()=>'During setup we only read your books. After that, entries are added to Tally only when you choose to sync them.','calm'],
  [/(listen|record|microphone|mic\b)/,()=>Human.hears?'I listen only after you click the mic. Your voice is read on this computer, and nothing is saved or sent out.':'I listen only after you click the mic. This page doesn’t save your voice, but your browser may send it to its own speech service.','listen'],
  [/(what|why).*(connector|install|download|file)/,()=>'The connector is a small app for the computer that has Tally. It passes your books to AI Accountant. Without it, a website can’t reach Tally.','think'],
  [/(client.?server|acts as|\bboth\b|odbc)/,()=>'“Both” lets Tally share its data with the connector on this computer. Without it, the connector can’t reach Tally.','think'],
  [/\bport\b/,()=>`It’s the door Tally listens on. Any number is fine, it only has to match. ${S.tally.seen?'Yours is '+S.tally.port+'.':'I’ll show you where Tally keeps it.'}`,'think'],
  [/(close|shut|turn off|quit).*(browser|tab|website|page)|(browser|tab|website|page).*(close|shut)/,()=>'Yes, you can close the browser. The sync carries on as long as Tally stays open.','happy'],
  [/(close|shut|turn off|quit).*(tally|computer|laptop|pc)|tally.*(close|open all)/,()=>'Please keep Tally open with your company loaded. If it closes, the sync pauses and continues when you open it again.','care'],
  [/(how long|how much time|when will|time.*(take|left)|minutes|hours)/,()=>'It depends on how much data you have, so I won’t guess. I’ll tell you when it’s done.','calm'],
  [/(company|companies).*(missing|not|find|where|see)|(missing|don'?t see|can'?t (see|find)).*compan/,()=>'It has to be open in Tally first. Click K: Company, then Select, and pick it. It then appears on the setup page.','think'],
  [/(accountant|someone else|invite|my ca\b)/,()=>'If your accountant has Tally, use Invite on the first page. They can finish this part for you.','calm'],
  [/(who are you|your name|what are you|are you (a )?(human|real|ai|bot))/,()=>`I’m ${NAME}, your assistant in AI Accountant. I’m software, not a person. I point, I explain, and I can click for you.`,'happy'],
  [/(human|support|call me|real person|agent)/,()=>'In this prototype I can’t reach a person. In the product, I’d hand you to support with your exact step.','care'],
  [/(thank|great|awesome|nice|well done|good job|love)/,()=>'Happy to help!','proud'],
  [/^(hi|hello|hey|namaste|good (morning|afternoon|evening))\b/,()=>`Hello! ${line(nextStep())}`,'happy'],
  [/(where|next|what now|stuck|lost|help|what (do|should) i|show me)/,()=>{const s=nextStep();again();return s.wait?'Nothing for you to do right now. I’m watching the sync.':line(s);},'point']];
function talk(q,quiet){
  const c=command(q);if(c)return c;
  const s=q.toLowerCase().replace(/’/g,"'").trim();
  for(const[re,fn,mood]of BRAIN)if(re.test(s)){const r=fn();if(r)return[r,mood];}
  return quiet?null:['I don’t know that one yet. Try asking about the port, your data, a missing company, or say “what next?”','care'];
}
function heardHandsFree(q){                      // ignores talk that is not for her
  if(/^(ok|okay|yes|yeah|no|sure|ha|haan)\W*$/i.test(q)&&!S.confirm&&!asking()&&S.offered!==stepKey(nextStep()))return;
  const id=S.run,r=talk(q,true);if(!r){S.heard=q;drawAI();return;}
  S.heard='';S.chat.push({me:1,t:q},{t:r[0]});track('Said: '+q);Pal.react(r[1],2600);lastSaid=stepKey(nextStep());Voice.say(r[0],false,r[1]);if(id===S.run)render();
}
function answer(q){
  const id=S.run;S.chat.push({me:1,t:q});track('Asked: '+q);S.thinking=true;Pal.react('think',900);drawAI();
  wait(650).then(()=>{if(id!==S.run)return;S.thinking=false;const[a,m]=talk(q);S.chat.push({t:a});Pal.react(m,2600);lastSaid=stepKey(nextStep());Voice.say(a,false,m);render();});
}

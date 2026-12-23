/* Voice control: say it (or type it) and Zane does it. Loaded after brain.js, and checked before the questions.
   Anything that changes Tally or starts/stops a sync is asked back first, because speech can be misheard. */
const THINGS=[ // what people say, the control, what it is called, question to ask first
  [/^(f1|f 1|help|f1 help)$/,'tally-help','F1: Help'],
  [/^settings?$/,'tally-settings','Settings'],
  [/^connectivity$/,'tally-connectivity','Connectivity'],
  [/^client.{0,3}server( config\w*)?$/,'tally-cs','Client/Server configuration'],
  [/^both$/,'tally-both','Both','Turn on Tally’s connectivity by setting it to Both?'],
  [/^accept$/,'tally-accept','Accept'],
  [/^(company|k company|company menu)$/,'tally-company','K: Company'],
  [/^select( company)?$/,'tally-select','Select'],
  [/^(tally )?config\w*$/,'con-config','Tally Configuration'],
  [/^test( the)?( connection)?$/,'con-test','Test Connection'],
  [/^save( the)?( config\w*| port| it)?$/,'con-save','Save Configuration',()=>`Save port ${S.con.field} in the connector?`],
  [/^inter ?test$/,'tally-co|web-connect','Inter Test'],
  [/^connect( inter ?test| (my |the )?company)?$/,'web-connect','Connect'],
  [/^(start|begin)( the)? sync$|^sync( now)?$/,'web-start','Connect and start sync',()=>`Start the sync with ${S.vouchers} vouchers per request?`],
  [/^(enter|finish|enter ai accountant)$/,'web-enter','Enter AI Accountant'],
  [/^(voucher desk|voucher)$/,'side-desk|bill-back','Voucher Desk'],[/^dashboard$/,'side-dash|web-enter','Dashboard'],
  [/^upload( documents?| a bill| bill| another( bill)?)?$/,'desk-upload','Upload Documents'],
  [/^add( the)?( vendor)?$/,'bill-vendor','Add',()=>`Add ${cur()?cur().vendor:'this vendor'} as a vendor?`],
  [/^approve( it| the bill| bill| and next)?$/,'bill-approve','Approve & Next',()=>{const d=cur(),b=d?checks(d).filter(c=>!c.ok).length:0;return b?`There ${b===1?'is 1 thing':'are '+b+' things'} to look at. Approve this bill anyway?`:'Approve this bill?';}],
  [/^(send( it)?|sync( it)?|push( it)?) to tally$/,'a2t-go|desk-sync','Sync',()=>'Send the approved bills to Tally?']];
const APPS=[[/^(tally|tally ?prime)$/,'tally','TallyPrime'],[/^(the )?(connector|ai ?a connector|connector app)$/,'connector','the connector'],[/^(the )?(browser|web ?site|web ?app|chrome|setup( page)?|ai accountant)$/,'web','the browser']];
const SAYLIST=[['Move around','“Open Tally”, “Open the connector”, “Go to the browser”'],['Click','“Click Settings”, “Choose Both”, “Test connection”, “Click Accept”'],['Fill in','“Type port 9090”, “Set vouchers to 500”'],['Sync','“Start sync”, “Pause sync”, “Resume sync”, “Cancel sync”'],['First bill','“Voucher Desk”, “Upload”, “Use a sample bill”, “Approve”, “Send it to Tally”'],['Let Zane do it','“Do this step”, “Do it for me”, “I’ll do it”, “Stop”'],['Ask','“What next?”, “What is a port?”, “Say that again”']];

const visible=g=>g.split('|').map(x=>$(`[data-g="${x}"]`)).find(Boolean);
const confirmThen=(text,fn)=>{S.confirm={text,fn};return text;};
async function press(g){                          // fly there, then click
  const s=S;if(s.doing)return;s.doing=true;
  try{
    let el=visible(g);if(!el)return;const id=el.dataset.g,w=el.closest('.win');
    if(w&&S.focus!==w.dataset.win){focusWin(w.dataset.win);render();}
    if(await Buddy.drive(()=>$(`[data-g="${id}"]`),FAST)){await wait(200);el=$(`[data-g="${id}"]`);if(el&&s===S){el.click();track('By voice or chat: '+id);}}
  }finally{s.doing=false;}
}
const byHand=()=>{if(S.mode==='auto')go('manual');};  // a direct command means the user is in charge now
function openApp(k,name){byHand();setTimeout(()=>show(k),300);return`Opening ${name}.`;}

const COMMANDS=[
  [/(use|try|show|take)?.*\bsample( bill)?$/,()=>{if(!S.sync||S.sync.phase<4)return'We’ll do a bill as soon as your company is connected.';if(S.upload&&S.upload.files&&!S.upload.done)return'I’m already adding a file.';setTimeout(()=>{A.sample();render();},500);return'Here is a sample bill. I’ll read it like a real one.';},'happy'],
  [/^(stop|wait|hold on|cancel that)$/,()=>{S.confirm=null;Voice.hush();if(S.mode==='auto'){go('manual');return'Stopped. You’re in charge now.';}return'Okay, I’ve stopped.';},'calm'],
  [/(what can i say|voice commands?|list( of)? commands|what can you do)/,()=>{setTimeout(()=>A.sayList(),300);return'Here is what you can say.';},'happy'],
  [/^(pause)( the)?( sync)?$/,()=>{if(!S.sync||S.sync.phase>=4)return'Nothing is syncing right now.';if(S.sync.paused)return'It’s already paused.';A.pause();return'Sync paused. Say “resume sync” when you’re ready.';},'calm'],
  [/^(resume|continue)( the)?( sync)?$/,()=>{if(!S.sync||S.sync.phase>=4)return'Nothing is paused right now.';if(!S.sync.paused)return'It’s already running.';A.pause();return'Carrying on.';},'happy'],
  [/^(cancel|stop)( the)? sync$/,()=>S.sync&&S.sync.phase<4?confirmThen('Cancel the sync? You’d need to start it again.',()=>{if(!S.sync||S.sync.phase>=4)return'The sync already finished, so I left it.';A.cancelSync();return'Sync cancelled.';}):'Nothing is syncing right now.','curious'],
  [/^close( the)? (tally|tally ?prime)$/,()=>!S.tally.running?'Tally is already closed.':confirmThen(S.sync&&S.sync.phase<4?'Close Tally? The sync will pause.':'Close Tally? We still need it for setup.',()=>{A.close('tally');return'Tally is closed.';}),'care'],
  [/(?:vouchers?\D*(\d[\d,\s]*)|^(?:set\D*)?(\d[\d,\s]*) vouchers?)/,m=>{const n=+(m[1]||m[2]).replace(/\D/g,'');if(!(n>=100&&n<=5000))return'It has to be between 100 and 5,000.';
    if(!S.voucherModal)return'I can set that when you connect your company.';S.vouchers=String(n);return`Set to ${n} per request. Say “start sync” when you’re ready.`;},'happy'],
  [/(?:\bport\b|^(?:type|enter|set))\D*((?:\d[\s,]*){2,5})$/,m=>{const p=m[1].replace(/\D/g,'');if(!(+p>0&&+p<65536))return'A port is a number up to 65535. Please say it again.';
    if(S.focus!=='connector'||S.con.tab!=='config')return`I’ve got ${p}, but the port box isn’t open. Say “open the connector”, then “Tally configuration”.`;
    byHand();S.con.field=p;S.con.tested=null;track('Port '+p+' filled in by voice or chat');return`Typed ${p}. Say “test connection” next.`;},'happy'],
  [/^(?:(click|press|tap|open|choose|select|pick|go to|switch to|go back to|set it to|set to|turn on)(?: on)?(?: the)? ?(.*)|(.+))$/,m=>{
    const what=(m[2]||m[3]||m[1]||'').replace(/ (button|option|menu|tab|window|app)$/,'').trim();
    const app=m[1]&&APPS.find(a=>a[0].test(what));if(app)return openApp(app[1],app[2]);
    const t=THINGS.find(x=>x[0].test(what));
    if(!t)return m[1]&&m[2]&&what.split(' ').length<4?`I don’t know a button called “${what}”. ${S.mode?'Next: '+line(nextStep()):''}`:null;
    const el=visible(t[1]);if(!el||el.disabled)return`I can’t see ${t[2]} right now. ${line(nextStep())}`;
    if(t[1]==='con-save'&&S.con.tested!==true)return'Let’s check it first. Say “test connection”.';
    byHand();const q=typeof t[3]==='function'?t[3]():t[3];
    if(q)return confirmThen(q,()=>{setTimeout(()=>press(t[1]),300);return'On it.';});
    setTimeout(()=>press(t[1]),300);return`Clicking ${t[2]}.`;},'happy']];

/* answer to a question Zane asked back */
function settle(yes){const c=S.confirm;if(!c)return null;S.confirm=null;return yes?c.fn():'Okay, I left it as it is.';}
function command(q){
  const s=q.toLowerCase().replace(/’/g,"'").replace(/[.?!]+$/,'').replace(/^((hey|hi|ok|okay|please|zane|neo|penny|can you|could you|now)[, ]+)+(?=\w)/,'').replace(/ please$/,'').trim();
  if(S.confirm){if(/^(yes|yeah|yep|ok|okay|sure|do it|go ahead|haan|ha)\b/.test(q.toLowerCase()))return[settle(true),'happy'];if(/^(no|nope|not now|don'?t|nahi|cancel|stop)\b/.test(s))return[settle(false),'calm'];S.confirm=null;}
  for(const[re,fn,mood]of COMMANDS){const m=s.match(re);if(m){const r=fn(m);if(r)return[r,S.confirm?'curious':/can’t see|don’t know|has to be|isn’t open/.test(r)?'care':mood];}}
  return null;
}

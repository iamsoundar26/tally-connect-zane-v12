/* Zane's human voice: Kokoro, a free model that runs on this computer through serve.py. Nothing is sent out.
   If it is not there, voice.js uses the browser's voice. */
const Human=(()=>{
  const ABOUT={af_heart:['Heart','Warm, American'],af_bella:['Bella','Lively, American'],bf_emma:['Emma','Calm, British'],hf_alpha:['Alpha','Hindi voice, a trial'],
    am_michael:['Michael','Deep, American'],am_fenrir:['Fenrir','Brighter, American'],bm_george:['George','Calm, British'],hm_omega:['Omega','Hindi voice, a trial']};
  let ctx=null,src=null,tick=0,connected=false,hears=false,voice='am_fenrir',note='';
  if(!LIVE)try{voice=ABOUT[localStorage.pennyVoice]?localStorage.pennyVoice:voice;}catch(e){}
  const kept=new Map(),post=(u,b,signal)=>fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b),signal});
  async function load(text,mood,signal){
    const k=voice+(LIVE?'':mood)+text;if(kept.has(k))return kept.get(k);
    if(LIVE){const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(voice+'|'+text)))].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,16);
      const r=await fetch(`voice/${h}.m4a`,{signal});if(!r.ok)throw new Error('This line was not recorded.');const b=await r.arrayBuffer();kept.set(k,b);return b;}
    const r=await post('/api/voice',{text,mood,voice,keep:!/a button called/.test(text)},signal);
    if(!r.ok){const e=new Error((await r.json().catch(()=>({}))).error||'No voice');e.code=r.status;throw e;}
    const b=await r.arrayBuffer();kept.set(k,b);return b;
  }
  const stop=()=>{clearInterval(tick);if(src){src.onended=null;try{src.stop();}catch(e){}src=null;}};
  const g={
    get connected(){return connected;},get hears(){return hears;},get voice(){return voice;},get note(){return note;},ABOUT,stop,
    async check(){if(LIVE){connected=!!crypto.subtle;return;}try{const r=await fetch('/api/voice/status');const j=r.ok?await r.json():{};connected=!!j.ready;hears=!!j.listens&&!!navigator.mediaDevices;}catch(e){connected=false;}},
    choose(v){if(ABOUT[v]){voice=v;try{localStorage.pennyVoice=v;}catch(e){}}},
    /* true = played or no longer wanted, false = use the computer voice */
    async play(text,mood,wanted,onStart,onEnd){
      const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);
      try{
        const raw=await load(text,mood,c.signal);ctx=ctx||new AudioContext();if(ctx.state==='suspended')await ctx.resume();
        const buf=await ctx.decodeAudioData(raw.slice(0));if(!wanted())return true;
        stop();const s=src=ctx.createBufferSource(),an=ctx.createAnalyser(),d=new Uint8Array(512);an.fftSize=512;s.buffer=buf;s.connect(an);an.connect(ctx.destination);
        s.onended=()=>{clearInterval(tick);if(src===s)src=null;onEnd();};s.start();note='';onStart();
        tick=setInterval(()=>{an.getByteTimeDomainData(d);let m=0;for(const v of d)m=Math.max(m,Math.abs(v-128));Pal.mouth(m/90);},50); // the mouth follows the real sound
        return true;
      }catch(e){if(e.name!=='AbortError')note=e.message+' Using the computer’s voice for now.';return !wanted();}
      finally{clearTimeout(t);}
    },
    /* quietly make every line for this voice once, so nothing waits later */
    async prepare(lines,show=()=>{}){
      const v=voice;let n=0;
      for(const[text,mood]of lines){if(v!==voice)return;try{await load(text,mood);}catch(e){if(!LIVE){show(n,lines.length,e.message);return;}}show(++n,lines.length,'');}
    }
  };
  return g;
})();

/* ---------- "Zane's voice" window, opened from the prototype bar ---------- */
const SAMPLE=['Hi, I’m Zane. Let’s connect your Tally together.','happy'];
function voiceLines(){
  const p=S.tally.port,d=x=>x.replace(/\b\d{4,5}\b/g,n=>n.split('').join(' '));
  return[SAMPLE,['May I open TallyPrime?','curious'],['Tally’s connectivity is off. May I turn it on?','curious'],['Which company should I open in Tally?','curious'],
    ...AUTO.filter(Boolean).map((t,i,a)=>[t,i===a.length-1?'proud':'point']),...Object.entries(LINES).map(([k,t])=>[t,lineMood({id:k})]),
    [`Type ${p} here. That’s the port from Tally.`,'point'],[`Your port is ${p}. I’ll remember it. Click Accept.`,'point'],
    ['Take your time. Want a hand?','care'],['I couldn’t reach Tally. Let’s check the port together.','worry'],['You’re connected. Well done!','proud'],
    ...BRAIN.map(b=>[(String(b[1]).match(/^\(\)=>'([^']+)'$/)||[])[1],b[2]]).filter(x=>x[0])].map(([t,m])=>[d(t),m]);
}
const progress=(n,t,m)=>{const p=$('#vprog');if(p)p.innerHTML=m?`<span class="danger">${esc(m)}</span>`:n===t?'All lines are ready.':`<div class="prog"><i style="width:${n/t*100}%"></i></div>Getting lines ready: ${n} of ${t}`;};
function voiceSheet(){
  const s=$('#sheet');s.style.display='flex';
  s.innerHTML=`<div class="dlg" role="dialog" aria-modal="true" aria-label="Zane’s voice" style="width:min(480px,100%)"><header>Zane’s voice<button data-a="voiceClose" class="close" aria-label="Close">${ic('x',18)}</button></header><div class="c vs">
    ${Human.connected?`<p class="mut">Pick a voice to hear it.${Voice.on?'':' Zane is muted now, so turn the voice on first.'}</p>${[['Female','f'],['Male','m']].map(([g,k])=>`<div><h4 class="vh">${g}</h4><div class="vgrid">${Object.entries(Human.ABOUT).filter(([v])=>v[1]===k).map(([v,t])=>`<button class="vopt ${v===Human.voice?'on':''}" aria-pressed="${v===Human.voice}" data-a="voicePick" data-v="${v}"><b>${t[0]}</b><span class="mut sm">${t[1]}</span></button>`).join('')}</div></div>`).join('')}
      <div id="vprog" class="sm mut" aria-live="polite"></div>${Human.note?`<p class="sm danger">${esc(Human.note)}</p>`:''}`
    :'<p>Zane uses the browser’s voice now. For the human voice, open this page with <b>python3 serve.py</b> from the tally-connect folder.</p>'}
    <p class="mut sm">The voice is Kokoro, a free model on this computer. What Zane says is not sent anywhere.</p></div></div>`;
}
function voiceActions(){Object.assign(A,{
  voice:()=>{voiceSheet();if(Human.connected)Human.prepare(voiceLines(),progress);},
  voiceClose:()=>{$('#sheet').style.display='none';},
  voicePick:v=>{Human.choose(v);voiceSheet();Voice.say(SAMPLE[0],false,SAMPLE[1]);Human.prepare(voiceLines(),progress);}
});}

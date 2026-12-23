/* Voice in and out. Listening happens on this computer through ear.js and serve.py.
   Without them it falls back to the browser: Chrome then sends the sound to Google, and Brave blocks it. */
const Voice=(()=>{
  const R=()=>window.SpeechRecognition||window.webkitSpeechRecognition,syn=window.speechSynthesis;
  let on=true,rec=null,state='idle',want=0,heard='',current=null,hands=false,hrec=null,last=0,spokeAt=0,ear=null,finish=()=>{};
  const WHY={NotAllowedError:'I can’t hear you. Allow the microphone in the address bar, then click the mic again.',NotFoundError:'I can’t find a microphone. You can type to me.',NotReadableError:'Another app is using the microphone. Close it and try again.'},
    BLOCKED='This browser blocks its speech service. Open this page with serve.py, use Chrome, or type to me.';
  const pick=()=>{const v=syn.getVoices();return v.find(a=>/Tara|Neerja|Heera/.test(a.name))||v.find(a=>/^en[-_]IN/.test(a.lang))||v.find(a=>/^en[-_]GB/.test(a.lang))||v.find(a=>/^en/.test(a.lang));};
  const spoken=t=>t.replace(/T2A/g,'').replace(/\b\d{4,5}\b/g,n=>n.split('').join(' '));
  const hush=()=>{if(syn)syn.cancel();Human.stop();current=null;Pal.talking(false);};
  const voice={
    get on(){return on;},get listening(){return state==='listening';},get hands(){return hands;},
    toggle(){on=!on;if(!on)hush();return on;},hush,
    say(text,polite,mood='calm'){                    // polite: skip it if something is still being said
      if(!on||FAST||state==='listening')return;
      if(polite&&current)return;hush();
      if(!Human.connected)return voice.plain(text);
      const me=current={playing:false};
      Human.play(spoken(text),mood,()=>current===me&&on,()=>{me.playing=true;Pal.talking(true,true);},()=>{if(current===me){current=null;spokeAt=Date.now();Pal.talking(false);}})
        .then(ok=>{if(!ok&&current===me)voice.plain(text);});
    },
    plain(text){                                     // the computer's own voice
      if(!syn){current=null;return;}
      const u=current=new SpeechSynthesisUtterance(spoken(text).replace(/[“”]/g,''));const v=pick();if(v){u.voice=v;u.lang=v.lang;}u.rate=1.03;u.pitch=1.08;
      u.onstart=()=>{if(current===u)Pal.talking(true);};u.onend=u.onerror=()=>{if(current===u){current=null;spokeAt=Date.now();Pal.talking(false);}};
      syn.speak(u);
    },
    start(){                                         // she stops talking the moment you start
      hush();if(hands)return;if(Human.hears)return voice.listenHere();if(!R()){voice.onError('This browser can’t listen. Use Chrome or Edge, or type to me.');return;}
      if(state!=='idle')return;const id=++want;state='listening';heard='';
      rec=new(R())();rec.lang='en-IN';rec.interimResults=true;rec.continuous=true;
      rec.onresult=e=>{heard=[...e.results].map(r=>r[0].transcript).join(' ').trim();voice.onText(heard);};
      let err='';
      rec.onerror=e=>{err={'not-allowed':'I can’t hear you. Allow the microphone in the address bar, or type to me.','service-not-allowed':'I can’t hear you. Allow the microphone in the address bar, or type to me.','audio-capture':'I can’t find a microphone. You can type to me.','network':navigator.onLine?BLOCKED:'There is no internet, and voice needs it here. You can type to me.'}[e.error]||err;};
      rec.onend=()=>{if(id!==want)return;state='idle';voice.onChange();if(heard)voice.onHeard(heard);else if(err)voice.onError(err);else voice.onError('I didn’t catch that. Hold the button while you speak.');};
      try{rec.start();}catch(e){state='idle';voice.onError('The microphone did not start. Try again.');}
      voice.onChange();
    },
    stop(){if(Human.hears)return finish();if(!rec||state!=='listening')return;const id=want;rec.stop();setTimeout(()=>{if(id===want&&state==='listening'){voice.cancel();voice.onChange();heard?voice.onHeard(heard):voice.onError('The microphone did not answer. Try again, or type to me.');}},3000);},
    cancel(){want++;if(ear){ear.close();ear=null;}if(rec)try{rec.abort();}catch(e){}state='idle';},
    /* on this computer: Ear records, the Mac reads. Stops by itself after a pause. */
    async listenHere(){
      if(state!=='idle')return;const id=++want;state='listening';voice.onChange();
      const fail=e=>{if(id!==want)return;want++;state='idle';if(ear){ear.close();ear=null;}voice.onChange();voice.onError(WHY[e.name]||'The microphone did not start. Try again, or type to me.');};
      const done=async b=>{
        if(id!==want)return;want++;const mine=want;state='idle';clearTimeout(limit);if(ear){ear.close();ear=null;}voice.onChange();
        if(!b)return voice.onError('I didn’t hear anything. Click the mic and speak.');
        try{const t=await Ear.read(b);if(mine!==want)return;t?voice.onHeard(t):voice.onError('I didn’t catch that. Please say it again.');}catch(e){voice.onError('I couldn’t read that. Try again, or type to me.');}
      };
      let limit=0;finish=()=>{if(ear)done(ear.take());};   // before the mic opens (permission question) a release means nothing
      try{const e=await Ear.open(done);if(id!==want)return e.close();ear=e;limit=setTimeout(()=>{if(ear&&!ear.spoke())done(null);},8000);}catch(e){fail(e);}
    },
    handsFree(v){                                    // keeps listening until turned off, or 2 minutes of silence
      if(v===hands)return;hands=v;
      if(!v&&ear){ear.close();ear=null;}if(!v){const h=hrec;hrec=null;if(h)try{h.abort();}catch(e){}voice.onChange();return;}
      if(Human.hears){voice.cancel();last=Date.now();const id=want,off=m=>{voice.handsFree(false);voice.onError(m);};voice.onChange();
        Ear.open(async b=>{if(!hands||id!==want||(current&&current.playing!==false)||Date.now()-spokeAt<500)return;try{const t=await Ear.read(b);if(t&&hands){last=Date.now();voice.onHands(t);}}catch(e){}})
          .then(e=>{if(!hands||id!==want)return e.close();ear=e;const t=setInterval(()=>{if(!hands||id!==want)return clearInterval(t);if(Date.now()-last>120000){clearInterval(t);off('I stopped listening because it was quiet. Turn hands-free on again when you need it.');}},2000);}).catch(e=>off(WHY[e.name]||'The microphone did not start. Try again.'));return;}
      if(!R()){hands=false;voice.onError('This browser can’t listen. Use Chrome or Edge, or type to me.');return;}
      voice.cancel();last=Date.now();
      const go=()=>{
        if(!hands)return;const r=hrec=new(R())();r.lang='en-IN';r.continuous=true;r.interimResults=true;
        r.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++){const t=e.results[i][0].transcript.trim();
          if((current&&current.playing!==false)||Date.now()-spokeAt<500){if(/^(stop|quiet|wait)\b/i.test(t))voice.hush();continue;}   // do not answer her own voice
          if(e.results[i].isFinal&&t){last=Date.now();voice.onHands(t);}}};
        r.onerror=e=>{const m={'not-allowed':1,'service-not-allowed':1}[e.error]?'I can’t hear you. Allow the microphone in the address bar.':e.error==='audio-capture'?'I can’t find a microphone.':e.error==='network'?BLOCKED:'';if(m&&hands){voice.handsFree(false);voice.onError(m);}};
        r.onend=()=>{if(hrec!==r||!hands)return;if(Date.now()-last>120000){voice.handsFree(false);voice.onError('I stopped listening because it was quiet. Turn hands-free on again when you need it.');return;}setTimeout(()=>{if(hrec===r)go();},300);};
        try{r.start();}catch(e){voice.handsFree(false);voice.onError('The microphone did not start. Try again.');}
      };
      go();voice.onChange();
    },
    onHands(){},onText(){},onHeard(){},onError(){},onChange(){}
  };
  if(syn)syn.getVoices();
  return voice;
})();

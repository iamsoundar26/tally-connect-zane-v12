/* Listening without the browser's speech service (Brave blocks it, Chrome sends it to Google).
   Records here, then serve.py reads it with the speech model built into macOS. The sound stays on this computer. */
const Ear=(()=>{
  const FIX=[[/\btall?[iye]+\b/gi,'Tally'],[/\b(the|start|pause|resume|stop|cancel) (sink|sing|think)\b/gi,'$1 sync'],[/\b(bought|pot|poet|part|boat|fort)(?= \d)/gi,'port'],[/\bwhat(?: is|'s|’s) (?:a|the|my) (pot|poet|part|boat|bought|fort)\b/gi,'What is a port'],[/(\d),(?=\d{3}\b)/g,'$1']];
  const tidy=t=>FIX.reduce((s,[a,b])=>s.replace(a,b),t).trim();
  function wav(parts,rate){
    const n=parts.reduce((s,p)=>s+p.length,0),v=new DataView(new ArrayBuffer(44+n*2)),w=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
    w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
    let o=44;for(const p of parts)for(const x of p){v.setInt16(o,Math.max(-1,Math.min(1,x))*32767,true);o+=2;}return v.buffer;
  }
  return{
    async read(buf){
      const r=await fetch('/api/listen',{method:'POST',headers:{'Content-Type':'audio/wav'},body:buf});
      if(!r.ok)throw new Error('reader');return tidy((await r.json()).text);
    },
    /* pause(buf): someone spoke and then went quiet. Returns {take, close}. */
    async open(pause){
      const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}});
      const ctx=new AudioContext();if(ctx.state==='suspended')await ctx.resume();
      const src=ctx.createMediaStreamSource(stream),node=ctx.createScriptProcessor(2048,1,1),sec=2048/ctx.sampleRate;
      let parts=[],floor=.004,loud=0,quiet=0,spoke=false;
      const take=()=>{const b=spoke?wav(parts,ctx.sampleRate):null;parts=[];spoke=false;loud=quiet=0;return b;};
      node.onaudioprocess=e=>{
        const d=new Float32Array(e.inputBuffer.getChannelData(0));let s=0;for(const x of d)s+=x*x;const level=Math.sqrt(s/d.length);
        parts.push(d);if(parts.length*sec>60)parts.shift();
        if(level>Math.max(.01,floor*3)){loud+=sec;quiet=0;if(loud>.12)spoke=true;}
        else{floor=floor*.95+level*.05;quiet+=sec;if(quiet>.3&&!spoke){loud=0;while(parts.length*sec>.6)parts.shift();}if(spoke&&quiet>1.1)pause(take());}
      };
      src.connect(node);node.connect(ctx.destination);
      return{take,spoke:()=>spoke,close(){node.onaudioprocess=null;stream.getTracks().forEach(t=>t.stop());ctx.close();}};
    }
  };
})();

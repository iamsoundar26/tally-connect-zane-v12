/* Zane, a soft blue cloud that travels with a blue arrow. The arrow points, the cloud reacts. Same drawing as version 8.
   The arrow and its flight (arc, 0.6-1.4s, size pulse) are ported from Clicky, MIT, see LICENSE-clicky.txt. */
const NAME='Zane';
const MOODS={ // eyes, brows, mouth path, tilt, when it is used
  calm:    ['open','none','',0,'Nothing to do yet. Eyes follow your mouse.'],
  point:   ['open','none','M33 43q4.5 4 9 0',0,'Showing you where to click.'],
  curious: ['open','one','M33 46q4 2 8 -1',8,'Asking for permission before a change.'],
  listen:  ['wide','up','M35 45a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',6,'You are talking.'],
  think:   ['up','one','M33 46h8',-6,'Working out an answer.'],
  happy:   ['smile','none','M29 43q8 11 16 0z',0,'A step is done.'],
  proud:   ['smile','up','M28 42q9 14 18 0z',0,'Everything is connected.'],
  care:    ['open','worry','M32 46q5 2 10 0',5,'You have been on one step for a while, or clicked elsewhere.'],
  worry:   ['wide','worry','M31 48q6 -5 12 0',-4,'The connection test failed, or the sync paused.'],
  sleepy:  ['closed','none','M34 46q3 1.5 6 0',4,'Waiting for a long sync.']};
document.body.insertAdjacentHTML('afterbegin',`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <path id="cl" d="M18 52C8 53 2 46 6 39C0 32 5 22 14 23C15 12 26 8 34 13C42 6 55 10 54 21C63 24 64 36 57 40C58 50 49 55 41 51C35 58 24 57 18 52Z"/>
  <radialGradient id="clg" cx=".36" cy=".22" r=".85"><stop offset="0" stop-color="#8FC9F8"/><stop offset=".5" stop-color="#5BA3E8"/><stop offset="1" stop-color="#3B7CCB"/></radialGradient>
  <linearGradient id="arg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F7BFF"/><stop offset="1" stop-color="#6FB0FF"/></linearGradient>
  <clipPath id="clc"><use href="#cl"/></clipPath><filter id="clb" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter></defs></svg>`);
const palSVG=()=>`<svg class="pal" viewBox="0 0 64 64" aria-hidden="true">
  <use href="#cl" class="pb"/><use href="#cl" fill="url(#clg)"/>
  <g clip-path="url(#clc)"><g filter="url(#clb)" fill="none" stroke-linecap="round">
    <path d="M14 24q5 0 8 5M34 13q-2 5 1 9M54 22q-6 1-8 5M6 39q5 2 9-1M57 40q-5 1-8-2M41 51q-4-1-5-5" stroke="#2F6CB8" stroke-opacity=".5" stroke-width="3"/>
    <path d="M17 18q6-7 13-4M42 12q6-2 9 4M7 30q1-4 5-4" stroke="#fff" stroke-opacity=".75" stroke-width="3.4"/></g></g>
  <g transform="translate(-5 -2)">
  <g class="pk"><ellipse cx="26" cy="41" rx="3.4" ry="2"/><ellipse cx="49" cy="41" rx="3.4" ry="2"/></g>
  <g class="pe open"><g class="lid"><g class="pu"><ellipse cx="30" cy="33" rx="3" ry="4.2"/><ellipse cx="45" cy="32" rx="3" ry="4.2"/><circle class="gl" cx="29" cy="31.2" r="1"/><circle class="gl" cx="44" cy="30.2" r="1"/></g></g></g>
  <path class="pe smile" d="M26 34q4-6 8 0M41 33q4-6 8 0"/><path class="pe closed" d="M26 33q4 3.5 8 0M41 32q4 3.5 8 0"/>
  <path class="pw worry" d="M25 27l7-3M50 26l-7-3"/><path class="pw up" d="M26 25q4-3 8 0M41 24q4-3 8 0"/><path class="pw one" d="M41 23q4-4 8 0"/>
  <path class="pm" d=""/><ellipse class="pt" cx="37.5" cy="44" rx="3.6" ry="3"/></g></svg>`;

const Pal=(()=>{ // the face: one mood for every copy on the screen
  let base='calm',over=null,timer=0,talk=0,gx=innerWidth/2,gy=innerHeight/2;
  const set=(p,m)=>{const d=MOODS[m];p.dataset.eye=d[0];p.dataset.brow=d[1];p.dataset.mood=m;p.querySelector('.pm').setAttribute('d',d[2]);p.style.setProperty('--tilt',d[3]+'deg');};
  const paint=()=>document.querySelectorAll('.pal:not(.fixed)').forEach(p=>{const m=over||base;if(p.dataset.mood!==m)set(p,m);});
  addEventListener('mousemove',e=>{gx=e.clientX;gy=e.clientY;});
  setInterval(()=>{paint();document.querySelectorAll('.pal:not(.fixed)').forEach(p=>{const r=p.getBoundingClientRect(),dx=gx-r.left-r.width*.6,dy=gy-r.top-r.height*.5,d=Math.hypot(dx,dy)||1,u=p.dataset.eye==='up'?[1,-3]:[dx/d*2,dy/d*2.2];
    p.querySelector('.pu').setAttribute('transform',`translate(${u[0].toFixed(1)} ${u[1].toFixed(1)})`);});},60);
  return{set,get mood(){return over||base;},base(m){base=m;},
    react(m,ms=1500){over=m;clearTimeout(timer);timer=setTimeout(()=>over=null,ms);paint();if(m==='happy'||m==='proud')document.querySelectorAll('.pal:not(.fixed)').forEach(p=>{p.classList.remove('hop');void p.getBoundingClientRect();p.classList.add('hop');});},
    mouth(v){document.querySelectorAll('.pal .pt').forEach(t=>t.setAttribute('ry',(.8+Math.min(1,v)*3.4).toFixed(1)));},
    talking(on,live){clearInterval(talk);document.body.classList.toggle('talking',on);if(on&&!live)talk=setInterval(()=>document.querySelectorAll('.pal .pt').forEach(t=>t.setAttribute('ry',1+Math.random()*4)),110);}};
})();

const Buddy=(()=>{
  const SZ=66,el=document.createElement('div');el.id='buddy';el.innerHTML=`<svg class="tri" width="22" height="22" viewBox="0 0 22 22"><g stroke-linejoin="round" stroke-linecap="round"><path d="M11 5 16.6 16.4 11 14 5.4 16.4z" fill="#fff" stroke="#fff" stroke-width="7.6"/><path d="M11 5 16.6 16.4 11 14 5.4 16.4z" fill="url(#arg)" stroke="url(#arg)" stroke-width="4"/></g></svg><div class="body"><div class="bob">${palSVG()}</div></div><span class="bub"><em></em><s></s><b></b></span>`;document.body.appendChild(el);
  const body=el.querySelector('.body'),tri=el.querySelector('.tri'),bub=el.querySelector('.bub'),txt=el.querySelector('em'),rest=el.querySelector('s'),act=el.querySelector('.bub b'),spot=document.getElementById('spot');
  let x=innerWidth/2,y=innerHeight/2,mx=x,my=y,mode='hidden',key=null,get=null,flight=0,typed=0;
  addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;});
  const aim=n=>{const r=n.getBoundingClientRect();return n.dataset.g==='drop'?[r.right-90,r.bottom-78]:n.matches('input,select')?[r.right-34,r.top+r.height*.62]:[r.left+Math.min(r.width*.7,230),r.top+r.height*.7];};
  const draw=(lean=0,s=1,rot=-35)=>{el.style.transform=`translate(${x-6}px,${y-4}px)`;el.classList.toggle('up',y+SZ>innerHeight);tri.style.transform=`rotate(${rot}deg) scale(${s})`;body.style.transform=`rotate(${lean}deg) scale(${s})`;};
  const quiet=()=>{bub.className='bub';txt.textContent=rest.textContent='';act.innerHTML='';typed++;side=null;spot.style.display='none';};
  let side=null,looked=0;
  /* four places around Zane; take the first that does not hide another button. Looked at a few times a second, not every frame. */
  function place(){
    const w=bub.offsetWidth,h=bub.offsetHeight,n=mode==='point'&&get(),r=n&&n.getBoundingClientRect(),up=r?r.top-y-h-10:-h-6;
    const at={br:[SZ-2,18],bl:[-w-6,18],tr:[y+SZ>innerHeight?SZ:4,up],tl:[-w+20,up]};
    if(!side||performance.now()-looked>300){looked=performance.now();
      const win=n&&n.closest('.win'),others=win?[...win.querySelectorAll('button,input,[data-a]')].filter(o=>o!==n&&!o.contains(n)).map(o=>Object.assign(o.getBoundingClientRect(),{weight:o.readOnly?.1:1})):[],pan=document.getElementById('ai').getBoundingClientRect();if(pan.width&&n&&(n.closest('#w-web')||beside()))others.push(Object.assign(pan,{weight:5}));
      const hit=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
      const cost=k=>{const l=x+at[k][0],t=y+at[k][1],b={left:l,top:t,right:l+w,bottom:t+h};if(l<6||t<6||b.right>innerWidth-6||b.bottom>innerHeight-6)return 1e7;return others.reduce((s,o)=>s+hit(b,o)*(o.weight||1),0)+(r?hit(b,r)*3:0);};
      const c=Object.fromEntries(Object.keys(at).map(k=>[k,cost(k)])),best=Object.keys(at).reduce((a,k)=>c[k]<c[a]?k:a);
      if(!side||c[best]<c[side]-200)side=best;}
    bub.style.left=at[side][0]+'px';bub.style.top=at[side][1]+'px';bub.style.transformOrigin=(side[1]==='r'?'0':'100%')+' '+(side[0]==='b'?'0':'100%');
  }
  function fly(find,fast){
    if(mode==='hidden'){const f=[...document.querySelectorAll('#ai .obface,#face')].map(n=>n.getBoundingClientRect()).filter(r=>r.width).pop();if(f){x=f.left;y=f.top;}}   // leaves from the face in the chat
    const id=++flight,x0=x,y0=y,start=performance.now();quiet();mode='fly';el.style.display='block';
    return new Promise(done=>{const step=()=>{
      if(id!==flight)return done(false);
      const n=find();if(!n)return done(false);
      const[x1,y1]=aim(n),d=Math.hypot(x1-x0,y1-y0),ms=fast?20:Math.min(Math.max(d/800,.6),1.4)*1000;
      const p=Math.min(1,(performance.now()-start)/ms),t=p*p*(3-2*p),u=1-t,cx=(x0+x1)/2,cy=(y0+y1)/2-Math.min(d*.2,80);
      x=u*u*x0+2*u*t*cx+t*t*x1;y=u*u*y0+2*u*t*cy+t*t*y1;
      if(p>=1){draw();return done(true);}
      const tx=2*u*(cx-x0)+2*t*(x1-cx),ty=2*u*(cy-y0)+2*t*(y1-cy);   // the arrow turns along its path
      draw(Math.max(-22,Math.min(22,(x1-x0)/25))*Math.sin(p*Math.PI),1+Math.sin(p*Math.PI)*.25,Math.atan2(ty,tx)*180/Math.PI+90);setTimeout(step,16);};step();});
  }
  async function type(text,fast,buttons=''){
    const id=++typed;txt.textContent='';rest.textContent=text;act.innerHTML=buttons;side=null;bub.className='bub on';
    for(let i=1;i<=text.length;i++){if(id!==typed)return;txt.textContent=text.slice(0,i);rest.textContent=text.slice(i);if(!fast)await new Promise(r=>setTimeout(r,18+Math.random()*18));}
  }
  setInterval(()=>{
    if(mode==='follow'){x+=(mx+30-x)*.2;y+=(my+26-y)*.2;draw();}
    if(mode==='point'){const n=get();if(!n){spot.style.display='none';return;}
      [x,y]=aim(n);draw();const r=n.getBoundingClientRect();
      Object.assign(spot.style,{display:'block',left:r.left-4+'px',top:r.top-4+'px',width:r.width+8+'px',height:r.height+8+'px'});
      el.classList.toggle('near',mx>x-10&&mx<x+SZ&&my>y-10&&my<y+SZ);}      // step aside when the mouse is here
    else el.classList.remove('near');
    place();
  },16);
  return{
    async point(k,find,text,fast){if(key===k)return;key=k;get=find;if(await fly(find,fast)&&key===k){mode='point';type(text,fast);}else if(key===k)key=null;},
    drive(find,fast){key=null;return fly(find,fast);},
    again(){key=null;},
    say(text,buttons){if(mode==='point')type(text,FAST,buttons);},
    follow(){if(mode==='follow')return;flight++;key=null;quiet();mode='follow';el.style.display='block';},
    hide(){if(mode==='hidden')return;flight++;key=null;quiet();mode='hidden';el.style.display='none';}
  };
})();

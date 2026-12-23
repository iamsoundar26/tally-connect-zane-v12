/* What the published site does instead of ../serve.py: Zane's lines are recorded files, and bills are read inside the browser.
   A bill never leaves the visitor's computer. Only the free reading tools are downloaded, the first time they are needed. */
const LIVE=!['127.0.0.1','localhost'].includes(location.hostname)||new URLSearchParams(location.search).has('live');
if(LIVE&&!new URLSearchParams(location.search).has('bar'))document.getElementById('bar').hidden=true;   // ?bar shows the prototype controls again
const WebBill=(()=>{
  const CDN='https://cdn.jsdelivr.net/',once=f=>{let p;return()=>p=p||f().catch(e=>{p=null;throw e;});};
  const script=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>no(Error('reader'));document.head.append(s);});
  const pdfjs=once(async()=>{const m=await import(CDN+'npm/pdfjs-dist@4.10.38/build/pdf.min.mjs');
    m.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([`import "${CDN}npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";`],{type:'text/javascript'}));return m;});
  const rules=once(async()=>{await script(CDN+'pyodide/v0.28.3/full/pyodide.js');const[py,src]=await Promise.all([loadPyodide({indexURL:CDN+'pyodide/v0.28.3/full/'}),fetch('bill_rules.py').then(r=>r.text())]);   // the same rules as on the Mac
    py.FS.writeFile('bill_rules.py',src);py.runPython('import sys,json\nsys.path.insert(0,".")\nimport bill_rules');return o=>{py.globals.set('raw',JSON.stringify(o));return JSON.parse(py.runPython('json.dumps(bill_rules.fields(json.loads(raw)))'));};});
  const ocr=once(async()=>{await script(CDN+'npm/tesseract.js@5.1.1/dist/tesseract.min.js');return Tesseract.createWorker('eng');});
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);return[c,g];};
  /* pieces on one row that nearly touch become one line, as a person would read them */
  function join(a,W,H,words){
    a.sort((p,q)=>Math.abs(p.b-q.b)<Math.min(p.h,q.h)*.4?p.x-q.x:p.b-q.b);const out=[];
    for(const p of a){const l=out.at(-1);if(l&&Math.abs(l.b-p.b)<Math.min(l.h,p.h)*.4&&p.x-l.r<p.h*.9&&p.x-l.r>-p.h*.5){l.t+=((words||p.x-l.r>p.h*.12)&&!/\s$/.test(l.t)&&!/^\s/.test(p.t)?' ':'')+p.t;l.r=Math.max(l.r,p.r);l.h=Math.max(l.h,p.h);l.c=Math.min(l.c,p.c);}else out.push({...p});}
    return out.map(l=>({t:l.t.trim(),x:l.x/W,y:(l.b-l.h)/H,w:(l.r-l.x)/W,h:l.h/H,c:l.c})).filter(l=>l.t);
  }
  async function scan(c){const{data}=await(await ocr()).recognize(c);
    return join(data.words.filter(w=>w.text.trim()&&(w.confidence>25||/[A-Z0-9]{4}/.test(w.text))).map(w=>({t:w.text,x:w.bbox.x0,r:w.bbox.x1,b:w.line.bbox.y1,h:Math.max(8,(w.line.bbox.y1-w.line.bbox.y0)*.9),c:w.confidence/100})),c.width,c.height,true);}
  async function small(c){const k=Math.min(1,1500/Math.max(c.width,c.height)),[s,g]=canvas(Math.round(c.width*k),Math.round(c.height*k));g.drawImage(c,0,0,s.width,s.height);return{w:s.width,h:s.height,img:s.toDataURL('image/jpeg',.82)};}
  async function read(data,type){
    const pages=[];let text='',total=1;
    if(type==='application/pdf'){
      const lib=await pdfjs();let pdf;try{pdf=await lib.getDocument({data:new Uint8Array(data)}).promise;}catch(e){throw Error(e.name==='PasswordException'?'locked':/InvalidPDF|MissingPDF|FormatError/.test(e.name)?'damaged':'reader');}
      total=pdf.numPages;
      for(let n=1;n<=Math.min(total,12);n++){
        const p=await pdf.getPage(n),one=p.getViewport({scale:1}),v=p.getViewport({scale:Math.min(2200/Math.max(one.width,one.height),4)}),[c,g]=canvas(Math.round(v.width),Math.round(v.height));await p.render({canvasContext:g,viewport:v}).promise;
        const parts=(await p.getTextContent()).items.filter(i=>i.str&&i.str.trim()).map(i=>{const m=lib.Util.transform(v.transform,i.transform),h=Math.hypot(m[2],m[3]);return{t:i.str,x:m[4],r:m[4]+i.width*v.scale,b:m[5]+h*.2,h,c:1};});
        const lines=parts.map(i=>i.t).join('').length>40?join(parts,v.width,v.height):await scan(c);   // a scanned page has no text of its own
        if(parts.length)text+=parts.map(i=>i.t).join('\n')+'\n';pages.push({...await small(c),lines});
      }
    }else{
      let im;try{im=await createImageBitmap(new Blob([data],{type}),{imageOrientation:'from-image'});}catch(e){throw Error('damaged');}
      const k=Math.min(2600/Math.max(im.width,im.height),im.width<1200?2:1),[c,g]=canvas(Math.round(im.width*k),Math.round(im.height*k));g.imageSmoothingQuality='high';g.drawImage(im,0,0,c.width,c.height);
      pages.push({...await small(c),lines:await scan(c)});
    }
    const out=(await rules())({pages:pages.map(p=>({lines:p.lines})),text});
    return{...out,pages:pages.map(({w,h,img})=>({w,h,img})),total_pages:total};
  }
  return{read,warm(){pdfjs().catch(()=>{});rules().catch(()=>{});}};
})();

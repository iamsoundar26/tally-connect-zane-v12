/* First bill: Voucher Desk, upload, review, Sync to Tally. Screens mirror aiaccountant-app-main
   (components/inbox, accounts-payable/tally/create-voucher, sync-management/initiate-sync-modal).
   The file is real: it comes from this computer and is read on this computer by ../bill-reader through serve.py. */
const VENDORS=['City Electricals','Metro Couriers','Office Hub','Sample Stationers'];             // what a synced company would hold
const LEDGERS=['Purchase Accounts','Printing & Stationery','Office Expenses','Repairs & Maintenance','Telephone & Internet','Travelling Expenses','Professional Fees','Staff Welfare','Discount Received'];
const GUESS=[[/discount/,'Discount Received'],[/paper|toner|\bink\b|stationer|printer|\bfiles?\b|\bpens?\b/,'Printing & Stationery'],[/internet|broadband|telephone|mobile|recharge/,'Telephone & Internet'],[/travel|flight|hotel|taxi|\bcab\b/,'Travelling Expenses'],[/repair|mainten|clean|electric|service charge/,'Repairs & Maintenance'],[/audit|consult|legal|retainer|accounting|filing|professional|advis/,'Professional Fees'],[/\btea\b|coffee|biscuit|snack|pantry|water/,'Staff Welfare']];
const ledgerFor=t=>(GUESS.find(g=>g[0].test(t.toLowerCase()))||[,'Purchase Accounts'])[1];
const STATE={'01':'Jammu and Kashmir','02':'Himachal Pradesh','03':'Punjab','04':'Chandigarh','05':'Uttarakhand','06':'Haryana','07':'Delhi','08':'Rajasthan','09':'Uttar Pradesh','10':'Bihar','11':'Sikkim','12':'Arunachal Pradesh','13':'Nagaland','14':'Manipur','15':'Mizoram','16':'Tripura','17':'Meghalaya','18':'Assam','19':'West Bengal','20':'Jharkhand','21':'Odisha','22':'Chhattisgarh','23':'Madhya Pradesh','24':'Gujarat','26':'Dadra and Nagar Haveli and Daman and Diu','27':'Maharashtra','29':'Karnataka','30':'Goa','31':'Lakshadweep','32':'Kerala','33':'Tamil Nadu','34':'Puducherry','35':'Andaman and Nicobar Islands','36':'Telangana','37':'Andhra Pradesh','38':'Ladakh'};
const inr=n=>(n<0?'-':'')+'₹'+Math.abs(n).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const plain=n=>inr(n).replace('₹','');
const size=b=>b<1024*1024?Math.max(1,Math.round(b/1024))+' KB':(b/1048576).toFixed(b%1048576?1:0)+' MB';
const day=(d,o)=>d.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric',...o});
const num=v=>{const n=parseFloat(String(v).replace(/[^\d.-]/g,''));return isFinite(n)?n:0;};
const gstOk=g=>{const A='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';if(!/^\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/.test(g))return false;let s=0;for(let i=0;i<14;i++){const p=A.indexOf(g[i])*(i%2?2:1);s+=Math.floor(p/36)+p%36;}return A[(36-s%36)%36]===g[14];};

/* ---------- the bill as data ---------- */
const docs=()=>S.docs, cur=()=>S.docs.find(d=>d.id===S.doc);
const sum=d=>{const sub=d.lines.reduce((s,l)=>s+num(l.v),0),tax=d.taxes.reduce((s,t)=>s+num(t.v),0);return{sub,tax,total:Math.round((sub+tax+num(d.round))*100)/100};};
const known=d=>S.vendors.includes(d.vendor);
const REQ=[['date','the bill date'],['no','the invoice number'],['vendor','the vendor'],['amount','the amount']];
const missing=d=>REQ.find(([k])=>S.typing===k||(k==='amount'?!(sum(d).total>0):!d[k]));
function checks(d){
  const t=sum(d),out=[],add=(ok,text)=>out.push({ok,text}),from=STATE[d.gstin.slice(0,2)],to=d.pos||STATE[(d.read.buyerGstin||{v:''}).v.slice(0,2)];
  if(d.read.total&&t.total>0)Math.abs(t.total-d.read.total.v)<=1?add(1,`The lines and tax add up to the bill total, ${inr(d.read.total.v)}.`):add(0,`The lines and tax add up to ${inr(t.total)}, but the bill says ${inr(d.read.total.v)}.`);
  const k=d.taxes.map(x=>x.k),igst=k.includes('IGST'),split=k.includes('CGST')||k.includes('SGST');
  if(from&&to&&(igst||split)){const same=from===to;
    same===split&&same!==igst?add(1,same?`CGST and SGST are right: seller and supply are both in ${to}.`:`IGST is right: ${from} to ${to}.`)
      :add(0,same?`IGST is charged, but the seller and the place of supply are both ${to}. Ask the vendor.`:`CGST and SGST are charged, but this goes from ${from} to ${to}. Ask the vendor.`);}
  if(d.gstin)gstOk(d.gstin)?add(1,'The vendor’s GSTIN passes its check digit.'):add(0,'The vendor’s GSTIN does not pass its check digit. Compare it with the bill.');
  const twin=d.no&&S.docs.find(o=>o!==d&&o.status!=='failed'&&o.no===d.no&&o.vendor===d.vendor);
  if(d.no)twin?add(0,`${twin.name} has the same vendor and invoice number.`):add(1,'No other bill here has this invoice number.');
  if(d.date&&new Date(d.date)>new Date())add(0,'The bill date is in the future.');
  if(d.usd)add(0,'This bill is in US dollars. The form is in rupees.');
  return out;
}

/* ---------- next step ---------- */
function billStep(){
  const w=(id,plan,target,say,x={})=>({id,plan,win:'web',target,say,...x}),u=S.upload;
  if(u){
    if(!u.files)return w('pickbill',8,'drop','Choose a bill from your computer',{user:true});
    if(!u.done)return{wait:true,plan:9,say:'Adding your file…'};
    return w('updone',9,'up-done','Click Done');
  }
  const open=S.docs.filter(d=>d.status!=='failed'),next=open.find(d=>d.status==='review')&&(cur()&&cur().status==='review'?cur():open.find(d=>d.status==='review'));
  if(next){
    const d=next,k=d.id;
    if(S.page!=='bill'||S.doc!==d.id)return (S.page==='dash'||S.page==='suppliers')?w('desk',8,'side-desk','Open Voucher Desk'):w('openbill',10,'row-'+d.id,'Open the bill',{k});
    const m=missing(d);
    if(d.vendor&&!known(d)&&S.typing!=='vendor')return w('vendor',10,'bill-vendor',`${d.vendor} isn’t in your Tally yet. Click Add.`,{k,key:'vendor'+k,ask:`${d.vendor} isn’t in your Tally yet. May I add it as a vendor?`,yes:'Add vendor'});
    if(m)return w('fill',10,'f-'+m[0],m[0]==='amount'?'I couldn’t find the amount. Please type it here.':`I couldn’t read ${m[1]}. Please fill it in here.`,{k:k+m[0],user:true});
    const bad=checks(d).filter(c=>!c.ok).length;
    return w('approve',10,'bill-approve',bad?`I filled it in. Please look at ${bad===1?'one thing':bad+' things'} in my list, then approve.`:d.read.total&&!d.edited.size?'I filled it in, and everything adds up. Compare it with the bill, then approve.':'Compare the form with the bill, then approve.',{k,user:true});
  }
  if(open.some(d=>d.status==='extracting'))return{wait:true,plan:9,reading:true,say:'Reading your bill…'};
  if(open.some(d=>d.status==='approved'&&d.sync!=='Synced')){
    const a=S.a2t,g={key:'a2t',ask:'Approved! May I send it to Tally now?',yes:'Send to Tally'};
    if(!a||a.state!=='done'){
      if(!S.tally.running)return{id:'reopen2',plan:11,target:'task-tally',say:'Open Tally so I can send the bill'};
      if(!S.tally.company)return companyStep(11);
    }
    if(a&&a.state==='run')return{wait:true,plan:11,sending:true,say:'Sending it to Tally…'};
    if(a)return w('a2tgo',11,'a2t-go','Click Sync to Tally',g);
    if(S.page!=='desk')return w('desk2',11,S.page==='bill'?'bill-back':'side-desk','Go back to Voucher Desk',g);
    return w('a2t',11,'desk-sync','Approved! Now click Sync to send it to Tally.',g);
  }
  if(S.a2t&&S.a2t.state==='run')return{wait:true,plan:11,sending:true,say:'Sending it to Tally…'};
  if(S.a2t)return w('a2tdone',11,'a2t-done','It’s in Tally. Click Done.');
  if(open.length)return{done:true,plan:12,say:open.length>1?`All ${open.length} bills are in Tally.`:'Your first bill is in Tally.'};
  if(S.page==='desk'||S.page==='bill')return w('upload',8,'desk-upload',S.docs.length?'I couldn’t open that file. Try another one.':'Click Upload Documents');
  return w('desk',8,'side-desk','You’re connected! Now let’s do your first bill. Open Voucher Desk.');
}
/* under the step, in Zane's panel */
function billNote(st){
  if(st.id==='pickbill')return`<div class="acts2"><button class="btn o" data-a="sample">Use a sample bill</button></div><p class="mut sm" style="margin-top:8px">Your bill is read on this computer. It isn’t sent anywhere.</p>`;
  if(st.id==='approve'){const c=checks(cur());return`<ul class="chk">${c.sort((a,b)=>a.ok-b.ok).map(x=>`<li class="${x.ok?'ok':'no'}">${ic(x.ok?'check':'triangle-alert',14)}<span>${esc(x.text)}</span></li>`).join('')}</ul>`;}
  if(st.done){const D=S.docs.filter(d=>d.sync==='Synced'),f=D.reduce((s,d)=>s+d.filled,0),e=D.reduce((s,d)=>s+d.edited.size,0),c=D.flatMap(checks),ok=c.filter(x=>x.ok).length,ms=D.reduce((s,d)=>s+d.ms,0);
    return`<ul class="chk"><li class="ok">${ic('check',14)}<span><b>${f} ${f===1?'field':'fields'}</b> filled from the bill. You changed ${e||'none'}.</span></li><li class="ok">${ic('check',14)}<span><b>${ok} of ${c.length} checks</b> passed${ok<c.length?', and you decided on the rest':''}.</span></li>${ms?`<li class="ok">${ic('check',14)}<span>Read in <b>${(ms/1000).toFixed(1)} seconds</b>.</span></li>`:''}</ul><div class="acts2"><button class="btn" data-a="up">${ic('upload',15)}Upload another</button></div>`;}
  return'';
}

/* ---------- screens ---------- */
const spin=(n=16)=>ic('loader-circle',n,'spin');
const STAT={extracting:['Extracting','muted'],review:['Needs Review','need'],approved:['Approved','good'],failed:['Exception','bad']};
const stat=d=>`<span class="stat ${STAT[d.status][1]}">${d.status==='extracting'?spin(10):''}${STAT[d.status][0]}</span>`;
const SYN={'Not Synced':['cloud-off',''],'Sync In Progress':['cloud-upload','#FFA800'],Synced:['cloud','var(--p)']};
const syn=d=>d.status==='approved'?`<span class="syn" style="color:${SYN[d.sync][1]||'var(--mut)'}" title="${d.sync}">${ic(SYN[d.sync][0])}</span>`:'—';
const TABS=[['all','All',()=>1],['review','Needs Review',d=>d.status==='review'],['approved','Approved',d=>d.status==='approved'],['failed','Exceptions',d=>d.status==='failed']];
function deskHTML(){
  const rows=S.docs.filter(TABS.find(t=>t[0]===S.tab)[2]),ex=S.tab==='failed';
  return`<div class="desk"><div class="row"><h2 class="pt">Voucher Desk</h2><span class="row"><button class="btn o" data-a="a2t" data-g="desk-sync">${ic('refresh-cw')}Sync</button><button class="btn" data-a="up" data-g="desk-upload">${ic('upload')}Upload Documents</button></span></div>
  <div class="tabs">${TABS.map(t=>`<button class="${S.tab===t[0]?'on':''}" data-a="tabDesk" data-v="${t[0]}">${t[1]}<span class="cnt">${S.docs.filter(t[2]).length}</span></button>`).join('')}</div>
  <div class="tbl"><div class="tool"><span class="srch">${ic('search',15)}Search</span><span class="flt">${ic('sliders-horizontal',14)}Filters</span></div>
  ${rows.length?`<div class="scr"><table><thead><tr>${['File','Vendor','Voucher type','Status',ex?'Reason':'Amount','Sync Status','Source','User','Received'].map(h=>`<th class="${h==='Amount'?'r':''}">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(d=>`<tr>
    <td><div class="fcell"><span class="fic ${d.pdf?'pdf':''}">${ic(d.pdf?'file-text':'image',18)}</span><div>${d.status==='failed'?`<span class="fn" title="${esc(d.name)}">${esc(d.name)}</span>`:`<button class="fn link2" data-a="openDoc" data-v="${d.id}" data-g="row-${d.id}" title="${esc(d.name)}">${esc(d.name)}</button>`}<span class="mut">${size(d.size)}</span></div></div></td>
    <td><span class="cut">${esc(d.vendor||'—')}</span></td><td>${d.status==='review'||d.status==='approved'?'Purchase':'—'}</td><td>${stat(d)}</td>
    <td class="${ex?'':'r'}">${ex?esc(d.err):sum(d).total>0?inr(sum(d).total):'—'}</td><td>${syn(d)}</td><td>Upload</td><td>You</td>
    <td>${day(d.at)}<br><span class="mut">${d.at.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}</span></td></tr>`).join('')}</tbody></table></div>`
  :`<div class="empty"><img src="assets/document-loader.svg" alt="" width="300"><div class="b">${S.docs.length?'No matching records':'No records yet'}</div><div class="mut">${S.docs.length?'Try another tab.':'Upload a bill to get started.'}</div></div>`}</div></div>`;
}
function uploadHTML(){
  const u=S.upload,f=u.files,n=f?f.filter(x=>x.done).length:0;
  const body=!f?`<button class="drop" data-a="browse" data-g="drop" data-drop aria-label="Choose documents"><span class="dart" aria-hidden="true"><i></i><b>${ic('file-plus-2',28)}</b><em>${ic('upload',22)}</em></span><span class="dt"><b class="dh">Drag your documents here</b><span class="sm mut">or <span style="color:var(--p);font-weight:600">browse files ${ic('arrow-right',12)}</span></span></span>
      <span class="fmt">${['PDF','JPG','PNG'].map(x=>`<i>${x}</i>`).join('')}<span>Up to 50 MB per file · 500 MB total</span></span></button>
    <div class="tips"><button data-a="tips" aria-expanded="${!!u.tips}"><span class="row">${ic('lightbulb')}<b>Tips for a smooth upload</b></span>${ic('chevron-down')}</button>${u.tips?`<div>${['Printed or handwritten documents are welcome.','Keep each document to 12 pages or fewer.','Use a clear, straight photo or scan for best results.','We’ll let you know when your documents are ready to review.'].map(t=>`<span>• ${t}</span>`).join('')}</div>`:''}</div>
    <div class="wa mut"><b>Or send in</b><span class="row">${ic('message-circle')}WhatsApp <span style="color:var(--fg);font-weight:600">+91 63665 75567</span></span></div>`
  :`<div class="upx"><img src="assets/upload-${u.done?'success':'transfer'}.svg" alt="${u.done?'All documents uploaded':'Uploading documents'}" width="340" height="156"><div class="upn"><b>${n}</b><span>/ ${f.length}</span><small>documents uploaded</small>${u.done?'<small style="margin-left:auto;font-weight:400">0 Failed</small>':''}</div><div class="prog thin"><i style="width:${n/f.length*100}%"></i></div></div>
    ${u.done?'':`<div class="ulist">${f.map(x=>`<div>${x.done?`<span class="tick">${ic('check',11)}</span>`:`<span style="color:var(--p)">${spin()}</span>`}<span><span>${esc(x.name)}</span><span class="sm mut">${size(x.size)} · ${x.done?'Uploaded':'Uploading…'}</span></span></div>`).join('')}</div>`}`;
  return`<div class="modal"><div class="dlg up" role="dialog" aria-modal="true" aria-labelledby="upT"><header id="upT">${!f?'Upload documents':u.done?`${n} Upload${n===1?'':'s'} Successful`:'Uploading documents'}<button data-a="upClose" class="close" aria-label="Close">${ic('x',18)}</button></header><div class="c">${body}${u.done?`<div class="dfoot"><button class="btn o" data-a="up">Upload More</button><button class="btn" data-a="upClose" data-g="up-done">Done</button></div>`:''}</div></div></div>`;
}
function a2tHTML(){
  const a=S.a2t,n=a.n,s=n===1?'':'s';
  if(a.state==='done')return`<div class="modal"><div class="dlg a2t" role="dialog" aria-modal="true" aria-label="Pushed to Tally"><div class="res"><span>${ic('circle-check',32)}</span><h2>${n>1?'All ':''}${n} Purchase Voucher${s} Pushed to Tally</h2><p>Done in ${a.sec} ${a.sec===1?'Second':'Seconds'}</p></div><footer><button class="btn" style="width:100%;height:34px" data-a="a2tClose" data-g="a2t-done">Done</button></footer></div></div>`;
  if(a.state==='run'){const off=!S.tally.running||!S.tally.company;return`<div class="modal"><div class="dlg a2t" role="dialog" aria-modal="true" aria-label="Syncing to Tally"><header>Syncing to Tally<span class="pillb ${off?'q':''}"><i></i>${off?'Queued':'Syncing'}</span></header><div class="c"><div class="big"><b>${a.at}</b><span>/ ${n} Purchase Voucher${s}</span></div><div class="prog" style="height:8px"><i style="width:${a.at/n*100}%;${off?'background:#FFA800':''}"></i></div>
    <div class="ulist" style="max-height:200px">${a.list.map((d,i)=>`<div class="${i===a.at?'now2':''}"><span style="color:${i<a.at?'var(--ok)':'var(--p)'}">${i<a.at?ic('circle-check',20):i===a.at?spin(20):ic('circle',20)}</span><b>${esc(d.no)} · ${esc(d.vendor)}</b></div>`).join('')}</div>${off?'<div class="offn">Tally connector went offline. Remaining items have been queued and will sync automatically when the connection is restored.</div>':''}</div></div></div>`;}
  return`<div class="modal"><div class="dlg a2t" role="dialog" aria-modal="true" aria-labelledby="a2tT"><header id="a2tT">Sync to Tally<button data-a="a2tClose" class="close" aria-label="Close">${ic('x',18)}</button></header><div class="c"><p class="mut b" style="font-weight:500">Modules to sync</p><div class="mod"><span class="cb">${ic('check',12)}</span><b>Purchase Vouchers</b><span>${n} unsynced</span></div><p class="nb">Any required master, ledgers, stock items not yet in Tally will be created automatically.</p></div>
    <footer><button class="btn o" style="height:34px" data-a="a2tClose">Cancel</button><button class="btn" style="height:34px" data-a="a2tGo" data-g="a2t-go">Sync to Tally</button></footer></div></div>`;
}
const FW={no:'Supplier Invoice No.',date:'Bill Date',gstin:'GSTIN'};
function field(d,k,label,html,req){const r=d.read[k],warn=r&&r.s==='check'&&!d.edited.has(k);return`<div class="fl ${warn?'warn':''}" data-fl="${k}"><label for="f-${k}">${req?'<em>* </em>':''}${label}</label>${html}${warn?`<small>${esc(r.why||'Hard to read. Please compare it with the bill.')}</small>`:''}</div>`;}
const inp=(d,k,ph,type='text')=>`<input id="f-${k}" data-f="${k}" data-g="f-${k}" type="${type}" value="${esc(d[k]||'')}" placeholder="${ph}" autocomplete="off" ${d.status==='approved'?'disabled':''}>`;
const sel=(id,f,list,v,ph,g='')=>`<select id="${id}" data-f="${f}" ${g?`data-g="${g}"`:''} ${cur().status==='approved'?'disabled':''}>${ph?`<option value="">${ph}</option>`:''}${list.map(o=>`<option ${o===v?'selected':''}>${esc(o)}</option>`).join('')}</select>`;
function billHTML(){
  const d=cur(),i=S.docs.indexOf(d),ok=d.status==='approved',t=sum(d),states=[...new Set(Object.values(STATE))].sort(),r=d.read;
  const bar=`<div class="rbar"><button class="ib" data-a="page" data-v="desk" data-g="bill-back" aria-label="Back to Voucher Desk">${ic('chevron-left')}</button>
    ${ok?`<span class="stat good">Approved</span><span class="row sm mut" style="gap:6px">${syn(d)}${d.sync}</span>`:d.status==='review'?`<span class="mut b">Post as</span><button class="post" data-a="postAs">Purchase ${ic('chevron-down',14)}</button>${d.vendor?`<span class="why">${ic('sparkles',14)}<span>${esc(d.vendor)} is the seller on this document.</span></span>`:''}`:''}
    <span class="rr"><button class="ib" data-a="nav" data-v="-1" ${i<1?'disabled':''} aria-label="Previous document">${ic('chevron-left')}</button><b>Documents ${i+1} of ${S.docs.length}</b><button class="ib" data-a="nav" data-v="1" ${i>=S.docs.length-1?'disabled':''} aria-label="Next document">${ic('chevron-right')}</button>
    ${ok?`<button class="btn s2" data-a="editEntry">Edit entry</button>`:''}<button class="btn o del" data-a="del">Delete</button>${ok?'':`<button class="btn" style="width:150px" data-a="approve" data-g="bill-approve" ${d.status!=='review'?'disabled':''}>Approve &amp; Next</button>`}</span></div>`;
  const doc=d.pages.length?d.pages.map((p,n)=>`<div class="pg" data-pg="${n}"><img src="${p.img}" alt="Page ${n+1} of ${esc(d.name)}" style="aspect-ratio:${p.w}/${p.h}"><i class="hl"></i></div>`).join('')+(d.more?`<p class="mut sm" style="padding:8px 4px">I read the first 12 of ${d.more} pages.</p>`:''):d.pdf?`<embed src="${d.url}" type="application/pdf">`:`<div class="pg"><img src="${d.url}" alt="${esc(d.name)}"></div>`;
  const form=d.status==='extracting'?`<div class="proc"><img src="assets/document-loader.svg" alt="" width="400"><h3>Reading ${esc(d.name)}</h3><p class="mut">Reading the document…</p><span style="color:var(--p)">${spin(20)}</span><p class="mut sm">The review form opens here as soon as it’s ready. You can open other documents in the meantime.</p></div>`
  :`${ok?`<div class="apd">Approved by you on ${day(d.ok,{day:'numeric'})} at ${d.ok.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}. This is the posted record. To change it, use Edit entry.</div>`:''}
    <div class="tabs" style="margin:0 0 4px"><button data-a="mode2">Item Mode</button><button class="on">Accounting Mode</button></div>
    <div class="g2">${field(d,'vtype','Voucher Type','<input value="Purchase" readonly>')}${field(d,'vdate','Voucher Date',inp(d,'vdate','','date'))}${field(d,'date','Bill Date',inp(d,'date','Select Bill Date','date'),1)}${field(d,'no','Supplier Invoice No.',inp(d,'no','Enter Supplier Invoice No.'),1)}</div>
    <h4>Vendor Details</h4>
    <div class="g2"><div class="fl ${r.vendor&&r.vendor.s==='check'&&!known(d)&&!d.edited.has('vendor')?'warn':''}"><label for="f-vendor"><em>* </em>Vendor Name</label>${sel('f-vendor','vendor',S.vendors,d.vendor,'Select Vendor','f-vendor')}${d.vendor&&!known(d)?`<div class="pm2"><b title="${esc(d.vendor)}">${esc(d.vendor)}</b><span>Vendor does not exist in masters<button data-a="addVendor" data-g="bill-vendor">${ic('plus',12)}Add</button></span></div>`:''}</div>
      ${field(d,'gstin','GSTIN',inp(d,'gstin','Enter GSTIN'))}<div class="fl"><label for="f-gt">GST Treatment</label><input id="f-gt" value="${d.gstin?'Regular':'Unregistered'}" readonly></div><div class="fl"><label for="f-pos">Destination of Supply</label>${sel('f-pos','pos',states,d.pos,'Select State')}</div></div>
    <h4>Ledgers</h4><div class="scr"><table class="lt"><thead><tr><th>Description</th><th>Ledger Name</th><th>Amount</th></tr></thead><tbody>${d.lines.map((l,n)=>`<tr><td><input id="l-${n}-d" data-f="l.${n}.d" value="${esc(l.d)}" placeholder="Description" ${ok?'disabled':''}></td><td>${sel(`l-${n}-ledger`,`l.${n}.ledger`,LEDGERS,l.ledger)}${l.hsn?`<small class="mut">HSN/SAC ${esc(l.hsn)}</small>`:''}</td><td class="${l.s==='check'?'warn':''}"><input class="r" id="l-${n}-v" data-f="l.${n}.v" inputmode="decimal" value="${esc(l.v)}" placeholder="0" ${n?'':'data-g="f-amount"'} ${ok?'disabled':''}></td></tr>`).join('')}<tr class="tt"><td></td><td>Total</td><td class="r" data-t="sub">${inr(t.sub)}</td></tr></tbody></table></div>
    ${d.taxes.length?`<h4>Taxes</h4><div class="scr"><table class="lt"><thead><tr><th>Ledger Name</th><th>Amount</th></tr></thead><tbody>${d.taxes.map((x,n)=>`<tr><td><input value="${esc(x.ledger)}" readonly aria-label="Tax ledger"></td><td class="${x.s==='check'?'warn':''}"><input class="r" id="t-${n}-v" data-f="t.${n}.v" inputmode="decimal" value="${esc(x.v)}" ${ok?'disabled':''} aria-label="${esc(x.ledger)}">${x.why?`<small>${esc(x.why)}</small>`:''}</td></tr>`).join('')}</tbody></table></div>`:''}
    <div class="ftr"><div class="fl"><label for="f-narr">Narration (Optional)</label><textarea id="f-narr" data-f="narr" rows="4" placeholder="Enter Narration" ${ok?'disabled':''}>${esc(d.narr||'')}</textarea></div>
      <div class="amt"><p><span>Sub Total</span><b data-t="sub">${inr(t.sub)}</b></p><p><span>GST</span><b data-t="tax">${inr(t.tax)}</b></p><p><span>TDS</span><b>${inr(0)}</b></p>${d.round?`<p><span>Round Off</span><b>${inr(num(d.round))}</b></p>`:''}<p class="gt"><span>Grand Total</span><b data-t="total">${inr(t.total)}</b></p></div></div>`;
  return`<div class="review">${bar}<div class="split ${ok?'ok':''}"><div class="dv body">${doc}</div><div class="fm body">${form}</div></div></div>${S.del?`<div class="modal"><div class="dlg" role="alertdialog" aria-modal="true" style="width:420px"><header>Delete this document?</header><div class="c"><p class="mut">${ok?'The voucher will be deleted and this document removed from Voucher Desk.':'This document will be removed from Voucher Desk.'}</p><div class="dfoot" style="margin-top:18px"><button class="btn o" data-a="delNo">Cancel</button><button class="btn" data-a="delYes">Delete</button></div></div></div></div>`:''}`;
}

/* ---------- actions ---------- */
const picker=document.createElement('input');picker.type='file';picker.multiple=true;picker.accept='.pdf,.jpg,.jpeg,.png';picker.hidden=true;picker.setAttribute('aria-label','Choose documents');document.body.append(picker);
picker.addEventListener('change',()=>{const f=[...picker.files];picker.value='';if(f.length)takeFiles(f);});
async function takeFiles(list){
  const bad=list.length>50?'Choose up to 50 files at a time.':(f=>f&&`${f.name}: choose a non-empty PDF, JPG or PNG up to 50 MB.`)(list.find(f=>!['application/pdf','image/jpeg','image/png'].includes(f.type)||!f.size||f.size>50*1048576));
  if(bad){track('File not accepted');Pal.react('care',2500);return toast(bad);}
  const id=S.run,u=S.upload={files:list.map(f=>({name:f.name,size:f.size,done:false}))},gone=()=>id!==S.run;track(`Chose ${list.length} file${list.length>1?'s':''}`);render();
  for(let i=0;i<list.length;i++){
    const f=list[i],data=await f.arrayBuffer();await wait(350);if(gone())return;
    S.docs.unshift({id:++S.nextDoc,name:f.name,size:f.size,pdf:f.type==='application/pdf',type:f.type,data,url:URL.createObjectURL(f),status:'extracting',at:new Date(),pages:[],read:{},lines:[],taxes:[],vendor:'',gstin:'',edited:new Set(),filled:0,ms:0,sync:'Not Synced'});
    u.files[i].done=true;render();
  }
  if(S.upload===u){u.done=true;render();}
  readAll(id);
}
async function readAll(id){                            // one at a time
  if(S.reading)return;S.reading=true;let d;
  while(id===S.run&&(d=S.docs.slice().reverse().find(x=>x.status==='extracting'))){await readDoc(d);if(id===S.run)render();}
  if(id===S.run)S.reading=false;
}
async function readDoc(d){
  const t=performance.now();let o=null,err='';
  try{if(LIVE)o=await WebBill.read(d.data,d.type);else{const r=await fetch('/api/bill',{method:'POST',headers:{'Content-Type':d.type},body:d.data});o=await r.json();if(!r.ok){err=o.error;o=null;}}}catch(e){err=['locked','damaged'].includes(e.message)?e.message:'reader';}
  d.data=null;d.ms=performance.now()-t;
  if(err==='damaged'||err==='locked'){d.status='failed';d.err=err==='locked'?'This PDF has a password. Remove it and upload again.':'The file is damaged and could not be opened.';track('Bill could not be opened: '+err);tell(err==='locked'?'That PDF has a password, so I can’t open it. Save it without the password and try again.':'I couldn’t open that file. It looks damaged. Try another one.','care');return;}
  d.vdate=new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
  if(o){
    for(const p of o.pages)p.img=URL.createObjectURL(await(await fetch(p.img)).blob());
    const f=d.read=o.fields,v=k=>f[k]?f[k].v:'';d.pages=o.pages;if(o.total_pages>o.pages.length)d.more=o.total_pages;
    const same=S.vendors.find(x=>x.toLowerCase()===v('vendor').toLowerCase());
    Object.assign(d,{vendor:same||v('vendor'),gstin:v('gstin'),no:v('no'),date:v('date'),pos:v('pos'),round:v('roundoff'),usd:o.currency==='USD'});
    d.lines=o.items.map(x=>({d:x.d,hsn:x.hsn,ledger:ledgerFor(x.d),v:plain(x.v),s:x.s,b:x.b}));
    if(!d.lines.length&&f.taxable)d.lines=[{d:d.no?'As per invoice '+d.no:'As per invoice',ledger:ledgerFor(d.vendor),...f.taxable,v:plain(f.taxable.v)}];
    d.taxes=o.taxes.map(x=>({...x,v:plain(x.v),ledger:(/GST|CESS/.test(x.k)?'Input ':'')+x.k+(x.rate?' '+x.rate+'%':'')}));
    d.filled=['vendor','gstin','no','date','pos'].filter(k=>d[k]).length+d.lines.length+d.taxes.length;
  }
  d.empty=!d.filled;if(!d.lines.length)d.lines=[{d:'',ledger:LEDGERS[0],v:''}];
  d.status='review';track(d.empty?(o?'Nothing found on the file':'Reader not available'):`Bill read in ${(d.ms/1000).toFixed(1)}s, ${d.filled} fields`);
  if(d.empty)tell(o?'I couldn’t find bill details in that file. You can fill the form yourself, or delete it and try another bill.':'I can’t read bills right now, so the form is empty. You can fill it in beside your bill.','care');
}
const tell=(t,m)=>{if(!S.mode)return;S.chat.push({t});Pal.react(m,3500);Voice.say(t,false,m);lastSaid=stepKey(nextStep());};
function billActions(){Object.assign(A,{
  page:v=>{if(!['dash','desk','suppliers'].includes(v))return toast('This prototype covers Voucher Desk only');if(S.chatSetup&&!billsOn())return toast('This opens when your books are in');S.page=v;S.doc=null;S.del=false;track('Opened '+(v==='dash'?'Dashboard':'Voucher Desk'));},
  up:()=>{S.page='desk';S.doc=null;S.a2t=null;S.upload={files:null};show('web');},
  upClose:()=>{S.upload=null;},tips:()=>{S.upload.tips=!S.upload.tips;},
  browse:()=>picker.click(),
  sample:async()=>{const id=S.run;if(S.sampling===id)return;S.sampling=id;S.page='desk';S.doc=null;S.upload={files:null};let b;try{b=await(await fetch('assets/sample-bill.pdf')).blob();}finally{setTimeout(()=>{S.sampling=0;},600);}if(id!==S.run)return;track('Used the sample bill');takeFiles([new File([b],'sample-bill.pdf',{type:'application/pdf'})]);},
  tabDesk:v=>{S.tab=v;},
  openDoc:v=>{S.doc=+v;S.page='bill';track('Opened the bill');},
  nav:v=>{const d=S.docs[S.docs.indexOf(cur())+ +v];if(d&&d.status!=='failed')S.doc=d.id;},
  postAs:()=>toast('This prototype covers purchases only'),mode2:()=>toast('This prototype covers Accounting Mode only'),
  addVendor:()=>{const d=cur();S.vendors=[...S.vendors,d.vendor].sort();track('Vendor added: new ledger');toast('Vendor added. It’s created in Tally with the sync.');},
  approve:()=>{const d=cur(),m=missing(d);if(m||!known(d))return toast('Couldn’t approve: Some required details are missing or invalid.');
    d.status='approved';d.ok=new Date();track('Bill approved');toast('Voucher approved');const n=S.docs.find(x=>x.status==='review');if(n)S.doc=n.id;else{S.page='desk';S.doc=null;}},
  editEntry:()=>{const d=cur();if(d.sync==='Synced')return toast('Editing a synced entry isn’t part of this prototype');d.status='review';},
  del:()=>{S.del=true;},delNo:()=>{S.del=false;},
  delYes:()=>{const d=cur();S.docs=S.docs.filter(x=>x!==d);S.del=false;S.page='desk';S.doc=null;track('Document deleted');},
  a2t:()=>{const l=S.docs.filter(d=>d.status==='approved'&&d.sync!=='Synced');if(!l.length)return toast('Nothing to sync. Approve a document first.');if(!S.a2t)S.a2t={state:'ask',n:l.length,list:l,at:0};},
  a2tClose:()=>{if(S.a2t&&S.a2t.state==='run')return;S.a2t=null;},
  a2tGo:()=>a2tLoop()
});}
async function a2tLoop(){
  const a=S.a2t,id=S.run,t=Date.now();if(!a||a.state!=='ask')return;a.state='run';a.list.forEach(d=>d.sync='Sync In Progress');track('Sending to Tally started');render();
  while(a.at<a.n){await wait(1500);if(id!==S.run)return;if(!S.tally.running||!S.tally.company){render();continue;}a.list[a.at].sync='Synced';a.at++;render();}
  await wait(400);if(id!==S.run)return;a.sec=Math.max(1,Math.round((Date.now()-t)/1000));a.state='done';track('First bill in Tally (value reached)');render();
}

/* ---------- typing in the form: change numbers in place, so a click on Approve is never lost ---------- */
function setField(f,v){
  const d=cur(),[a,n,k]=f.split('.');if(!d)return;
  if(n!==undefined){const x=(a==='l'?d.lines:d.taxes)[+n];x[k]=v;x.s='ok';d.edited.add(a+n+(k==='v'?'':k));}
  else{if(REQ.some(r=>r[0]===f)&&!d[f]&&v)S.typing=f;d[f]=f==='gstin'?v.toUpperCase().replace(/\s/g,''):v;d.edited.add(f);}
}
function liveTotals(){
  const w=$('#w-web'),d=cur();if(!w||!d)return;const t=sum(d);w.querySelectorAll('[data-t]').forEach(e=>e.textContent=inr(t[e.dataset.t]));w._h=webHTML();drawAI();
}
document.addEventListener('input',e=>{const f=e.target.dataset&&e.target.dataset.f;if(!f||e.target.tagName==='SELECT')return;if(f.startsWith('l.0.v')&&!num(cur().lines[0].v))S.typing='amount';setField(f,e.target.value);
  e.target.closest('.warn')?.classList.remove('warn');e.target.parentElement.querySelector('small:not(.mut)')?.remove();liveTotals();});
document.addEventListener('change',e=>{const f=e.target.dataset&&e.target.dataset.f;if(f&&e.target.tagName==='SELECT'){setField(f,e.target.value);S.typing='';render();}});
document.addEventListener('focusout',e=>{if(e.target.dataset&&e.target.dataset.f&&S.typing){S.typing='';drawAI();}});
/* show where a value was read */
document.addEventListener('focusin',e=>{
  const f=e.target.dataset&&e.target.dataset.f,d=cur();document.querySelectorAll('.hl').forEach(h=>h.style.display='none');if(!f||!d)return;
  const[a,n]=f.split('.'),b=n!==undefined?((a==='l'?d.lines:d.taxes)[+n]||{}).b:(d.read[f]||{}).b,pg=b&&$(`.pg[data-pg="${b[0]}"]`);if(!pg)return;
  const h=pg.querySelector('.hl');Object.assign(h.style,{display:'block',left:b[1]*100-.6+'%',top:b[2]*100-.4+'%',width:b[3]*100+1.2+'%',height:b[4]*100+.8+'%'});
  const v=pg.closest('.dv'),y=pg.offsetTop+b[2]*pg.offsetHeight;if(y<v.scrollTop+30||y>v.scrollTop+v.clientHeight-40)v.scrollTo({top:y-v.clientHeight/3,behavior:'smooth'});
});
/* drag and drop from the computer. A file dropped beside the box must not replace the page. */
['dragover','dragleave','drop'].forEach(n=>addEventListener(n,e=>{
  if(!e.dataTransfer||![...e.dataTransfer.types].includes('Files'))return;e.preventDefault();
  const z=e.target.closest&&e.target.closest('[data-drop]'),all=document.querySelector('[data-drop]');if(!all)return;
  const over=!!z&&n==='dragover';all.classList.toggle('drag',over);all.querySelector('.dh').textContent=over?'Release to add your documents':'Drag your documents here';
  if(n==='drop'&&z&&e.dataTransfer.files.length)takeFiles([...e.dataTransfer.files]);
}));

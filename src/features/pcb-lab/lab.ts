// @ts-nocheck
// PCB Lab screen logic. Plain DOM code, mounted by src/pages/PcbLab.tsx.
// Every value from the AI or a file is escaped with esc() before it reaches innerHTML.
import type { LabAI } from "./api";
import { layoutBoard, boardSvg, boardKicad, boardSize } from "./board";

export function mountLab(root: HTMLElement, ai: LabAI) {
const life = new AbortController();
const on = (type, fn) => root.addEventListener(type, fn, { signal: life.signal });

const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr=v=>Array.isArray(v)?v:[];
const sets={a:[],g:[]};
let ctl=null,scan=null,design=null,pending=false;
const view={a:'board',g:'wiring'};

/* result screen: title, draft label, summary numbers, then one panel at a time */
function frame(k,title,banner,stats,tabs,after=''){
  const cur=tabs.some(t=>t[0]===view[k])?view[k]:tabs[0][0];
  return `<div class="head"><h2>${esc(title)}</h2><span class="draft">AI draft, check before building</span></div>${banner}
  <div class="stats">${stats.map(([v,l,c])=>`<div class="box"><b class="${c||''}">${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>
  <div class="tabs">${tabs.map(([id,l])=>`<button data-view="${k}:${id}" aria-pressed="${id===cur}">${l}</button>`).join('')}</div>
  ${tabs.map(([id,,h])=>`<div data-panel="${id}"${id===cur?'':' hidden'}>${h}</div>`).join('')}${after}`;
}
on('click',e=>{const v=e.target.dataset?.view;if(!v)return;const[k,id]=v.split(':');view[k]=id;const o=$('out'+k.toUpperCase());
  o.querySelectorAll('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==id);o.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===v));});
on('click',e=>{const b=e.target.dataset?.w;if(b===undefined)return;const show=e.target.getAttribute('aria-pressed')!=='true';
  root.querySelectorAll('[data-w]').forEach(x=>x.setAttribute('aria-pressed',show&&x===e.target));
  root.querySelectorAll('[data-wire]').forEach(g=>g.setAttribute('opacity',!show||g.dataset.wire===b?'1':'0.15'));});
const checklist=items=>`<ul class="steps">${items.map(t=>`<li><label><input type="checkbox">${esc(t)}</label></li>`).join('')}</ul>`;

/* photos: several at once, added to what is already there */
function addPhotos(k,files){
  for(const f of files){if(/^image\/(jpeg|png|webp)$/.test(f.type)&&f.size<=20e6&&sets[k].length<10)sets[k].push({f,url:URL.createObjectURL(f)});}
  drawThumbs(k,files.length);
}
function drawThumbs(k,asked){
  const K=k.toUpperCase();
  $('thumbs'+K).innerHTML=sets[k].map((p,i)=>`<figure><img src="${p.url}" alt="Photo ${i+1}"><button data-rm="${k}:${i}" aria-label="Remove photo ${i+1}">✕</button><figcaption>Photo ${i+1}</figcaption></figure>`).join('');
  if(asked!==undefined)$('stat'+K).textContent=`${sets[k].length} photo${sets[k].length==1?'':'s'} ready (up to 10, JPG, PNG or WebP).`;
  $('run').disabled=!sets.a.length;
}
for(const k of ['a','g']){
  const input=$('file'+k.toUpperCase());
  input.onchange=()=>{addPhotos(k,[...input.files]);input.value='';};
  const d=document.querySelector(`[data-set="${k}"]`);
  d.ondragover=e=>{e.preventDefault();d.classList.add('over')};d.ondragleave=()=>d.classList.remove('over');
  d.ondrop=e=>{e.preventDefault();d.classList.remove('over');addPhotos(k,[...e.dataTransfer.files]);};
}
on('click',e=>{const r=e.target.dataset?.rm;if(!r)return;const[k,i]=r.split(':');sets[k].splice(+i,1);drawThumbs(k,0);if(k==='a'){scan=null;$('outA').innerHTML='';}});
function tab(g){$('A').hidden=g;$('G').hidden=!g;$('tabA').setAttribute('aria-selected',!g);$('tabG').setAttribute('aria-selected',g);}
$('tabA').onclick=()=>tab(false);$('tabG').onclick=()=>tab(true);

const why=e=>e?.name==='AbortError'?'Stopped.':e?.message||'Something went wrong. Your photos and inputs are kept; try again.';

/* four overlapping crops let small chip markings survive downsizing */
async function crops(file){
  const b=await createImageBitmap(file),out=[];
  for(const[x,y]of[[0,0],[.45,0],[0,.45],[.45,.45]]){
    const c=document.createElement('canvas');c.width=Math.round(b.width*.55);c.height=Math.round(b.height*.55);
    c.getContext('2d').drawImage(b,b.width*x,b.height*y,c.width,c.height,0,0,c.width,c.height);
    out.push(await new Promise(r=>c.toBlob(r,'image/jpeg',.92)));
  }
  return out;
}

/* ---------- analyzer ---------- */
$('run').onclick=async()=>{
  
  ctl=new AbortController();$('run').disabled=true;$('stopA').hidden=false;$('outA').innerHTML='';
  const result={photos:[],parts:[],issues:[],failed:[]};
  const list=sets.a.slice();
  for(let i=0;i<list.length;i++){
    $('statA').textContent=`Analyzing photo ${i+1} of ${list.length}. This can take a minute.`;
    try{
      let images=[list[i].f];
      if($('detail').checked)images=images.concat(await crops(list[i].f));
      const d=await ai.analyze(images,ctl.signal);
      if(d.board===false){result.failed.push(`Photo ${i+1}: ${d.purpose||'no readable board'}`);continue;}
      const n=result.photos.push({url:list[i].url,no:i+1,purpose:d.purpose})-1;
      arr(d.parts).forEach(p=>result.parts.push({...p,photo:n}));
      arr(d.issues).forEach(x=>result.issues.push({...x,photo:i+1}));
    }catch(e){result.failed.push(`Photo ${i+1}: ${why(e)}`);if(ctl.signal.aborted||e.fatal)break;}
  }
  $('run').disabled=false;$('stopA').hidden=true;$('statA').textContent=result.failed.join(' ');
  if(result.photos.length){scan=result;drawScan();}
};
$('stopA').onclick=$('stopG').onclick=()=>ctl?.abort();

const score=issues=>Math.max(0,100-issues.reduce((s,x)=>s+({critical:40,warning:15,info:5}[x.severity]||5),0));
function boxes(n){
  return scan.parts.map((p,i)=>{const b=arr(p.box).map(v=>Math.min(1,Math.max(0,+v||0)));if(p.photo!==n||b.length<4||b[2]<=b[0])return'';
    const col=p.confidence>=.75?'#00FF66':p.confidence>=.45?'#FFC940':'#FF5A5F';
    return `<div data-box="${i}" style="position:absolute;left:${b[0]*100}%;top:${b[1]*100}%;width:${(b[2]-b[0])*100}%;height:${(b[3]-b[1])*100}%;border:2px solid ${col};pointer-events:none"><button class="tag" data-pick="${i}" style="background:${col}" aria-label="Show part ${i+1} in the table">${i+1}</button></div>`}).join('');
}
function compare(){
  const want=[...new Set($('expect').value.toUpperCase().split(/[\s,;]+/).filter(Boolean))];
  if(!want.length)return'';
  const have=new Set(scan.parts.map(p=>String(p.ref||'').toUpperCase()).filter(Boolean));
  const miss=want.filter(r=>!have.has(r)),extra=[...have].filter(r=>!want.includes(r));
  return `<div class="box"><h3>Expected parts: ${want.length-miss.length} of ${want.length} found</h3><p class="${miss.length?'fail':'pass'}">${miss.length?'Not seen: '+esc(miss.join(', ')):'Every expected reference was seen.'}</p>${extra.length?`<p class="warn">Seen but not on your list: ${esc(extra.join(', '))}</p>`:''}<p class="mute">"Not seen" can also mean the reference was hidden or unreadable.</p></div>`;
}
const unsure=p=>!p.edited&&(+p.confidence||0)<.6;
function drawScan(){
  const s=score(scan.issues),faults=scan.issues.filter(x=>x.severity!=='info').length,check=scan.parts.filter(unsure).length;
  const board=`<div class="split ${scan.photos.length>1?'two':''}" style="margin-top:16px">${scan.photos.map((p,n)=>`<div><h3>Photo ${p.no}</h3><p class="mute">${esc(p.purpose)}</p><div class="photo"><img src="${p.url}" alt="Board photo ${p.no}">${boxes(n)}</div></div>`).join('')}</div>
  <div class="box"><h3>Parts (${scan.parts.length})</h3><p class="mute">Correct anything that is wrong; exports use your edits. Box positions are approximate.</p><p><label><input type="checkbox" id="only" style="min-height:0"> Show only parts that need checking (${scan.parts.filter(unsure).length})</label></p><div class="scroll"><table><thead><tr><th>#</th><th>Photo</th><th>Ref</th><th>Type</th><th>Marking</th><th>Value</th><th>Package</th><th>Sure</th><th></th></tr></thead><tbody>
  ${scan.parts.map((p,i)=>`<tr data-row="${i}" data-unsure="${unsure(p)}"><td>${i+1}</td><td>${scan.photos[p.photo]?.no??''}</td>${['ref','type','marking','value','package'].map(k=>`<td><input aria-label="${k} of part ${i+1}" data-i="${i}" data-k="${k}" value="${esc(p[k])}"></td>`).join('')}<td>${p.edited?'edited':Math.round((+p.confidence||0)*100)+'%'}</td><td><button data-del="${i}" aria-label="Delete part ${i+1}">✕</button></td></tr>`).join('')}
  </tbody></table></div>
  <div class="row" style="margin-top:10px"><button data-act="addpart">Add a part</button><button data-act="csvA">Save parts CSV</button><button data-act="jsonA">Save report JSON</button><button data-act="use">Design with these parts</button></div>
  <p class="mute" style="margin-top:8px">The same part photographed twice can appear twice; delete duplicates. Check values with a meter or datasheet.</p></div>`;
  const issues=scan.issues.length?scan.issues.map(x=>`<div class="box"><b class="${x.severity==='critical'?'fail':x.severity==='warning'?'warn':'mute'}">${x.severity==='critical'?'Fix':x.severity==='warning'?'Check':'Note'}</b> Photo ${x.photo}: ${esc(x.text)}. <span class="mute">${esc(x.fix)}</span></div>`).join(''):'<div class="box">No faults visible. Hidden faults are still possible.</div>';
  const test=checklist(['Look for burns, bulges and lifted pads','With power off, check the supply rail to ground for a short','Power on and measure each voltage rail','Compare unreadable parts with a datasheet',...scan.issues.map(x=>x.fix).filter(Boolean)]);
  $('outA').innerHTML=frame('a',scan.photos[0].purpose||'Your board','',
    [[s,'visual health score of 100',s>79?'pass':s>49?'warn':'fail'],[faults,'visible faults',faults?'fail':'pass'],[check,'parts to check',check?'warn':'pass']],
    [['board','Board',board],['checks','Checks',issues+compare()+'<p class="mute">Visual inspection only, not an electrical test.</p>'],['test','Test plan',test]]);
}
on('change',e=>{const{i,k}=e.target.dataset||{};if(k&&scan){scan.parts[i][k]=e.target.value;scan.parts[i].edited=true;if(k==='ref'&&$('expect').value.trim())drawScan();}
  if(e.target.id==='only')document.querySelectorAll('[data-row]').forEach(r=>r.hidden=e.target.checked&&r.dataset.unsure!=='true');
  if(e.target.id==='expect'&&scan)drawScan();});

function pick(i){document.querySelectorAll('[data-row]').forEach(r=>r.classList.toggle('sel',r.dataset.row==i));document.querySelectorAll('[data-box]').forEach(b=>b.style.boxShadow=b.dataset.box==i?'0 0 0 4px #fff':'');}
on('focusin',e=>{const i=e.target.dataset?.i;if(i!==undefined)pick(i);});
on('click',e=>{const i=e.target.dataset?.pick;if(i===undefined)return;const only=$('only');if(only?.checked)only.click();pick(i);document.querySelector(`[data-row="${i}"]`)?.scrollIntoView({block:'center'});});

/* ---------- generator ---------- */
let history=[];
$('gen').onclick=()=>build('');
async function build(change){
  const idea=$('idea').value.trim();
  if(!idea){$('statG').textContent='Describe what the circuit should do first.';return;}
  
  if(change&&!design)return;
  const answers=[...document.querySelectorAll('[data-q]')].filter(x=>x.value.trim()).map(x=>`${x.dataset.q} ${x.value}`).join('; ');
  const images=sets.g.slice(0,5).map(p=>p.f);
  const skipped=sets.g.length-images.length;
  ctl=new AbortController();$('gen').disabled=true;$('stopG').hidden=false;
  $('statG').textContent=`Designing. This can take a minute or two.${skipped?` Only the first ${images.length} photos can be sent.`:''}`;
  try{
    const d=await ai.design({idea,board:$('mcu').value,power:$('power').selectedOptions[0].text,variant:$('variant').value,language:$('lang').value,answers,change,previous:change?design:undefined},images,ctl.signal);
    if(d.refused){$('statG').textContent=d.refused;}
    else if(d.questions){const qs=arr(d.questions).slice(0,3);$('asks').innerHTML='<div class="box">'+qs.map((q,i)=>`<p data-step="${i}"${i?' hidden':''}><label>Question ${i+1} of ${qs.length}: ${esc(q)}<br><input style="width:100%" data-q="${esc(q)}"></label></p>`).join('')+(qs.length>1?'<button data-act="nextq">Next question</button>':'')+'</div>';$('statG').textContent='Answer, then press Generate circuit.';}
    else{if(change)history.push(design);else history=[];pending=!!change;design=d;try{const s=JSON.parse(localStorage.getItem('searchall.maker')||'{}');localStorage.setItem('searchall.maker',JSON.stringify({...s,designed:true}));}catch{/* private browsing */}$('asks').innerHTML='';$('statG').textContent='';drawDesign();}
  }catch(e){$('statG').textContent=why(e);}
  $('gen').disabled=false;$('stopG').hidden=true;
}

/* checks are calculated here, not taken from the AI */
const ref=end=>String(end).split('.')[0],pin=end=>String(end).split('.').slice(1).join('.');
function checks(d){
  const out=[],parts=arr(d.parts),nets=arr(d.nets),add=(level,text)=>out.push({level,text});
  const known=new Set(parts.map(p=>p.ref));
  nets.forEach(n=>[n.from,n.to].forEach(x=>{if(!known.has(ref(x)))add('fail',`Wire uses ${x}, which is not in the parts list.`)}));
  const use={};
  nets.forEach(n=>[[n.from,n.to],[n.to,n.from]].forEach(([a,b])=>{if(ref(a)==='U1'&&!/power|ground/.test(n.signal)&&!/SDA|SCL|MOSI|MISO|SCK/i.test(pin(a)+pin(b)))(use[pin(a)]||=new Set).add(b)}));
  const dup=Object.entries(use).filter(([,v])=>v.size>1);
  dup.forEach(([p,v])=>add('fail',`Pin ${p} is assigned ${v.size} times (${[...v].join(', ')}).`));
  if(!dup.length)add('pass','No microcontroller pin is assigned twice.');
  arr(d.leds).forEach(l=>{const need=(l.supply_v-l.vf)/(l.if_ma/1000);
    if(!(need>0)||!(l.resistor_ohms>0))return add('warn',`${l.ref}: LED values are incomplete; check its resistor yourself.`);
    add(l.resistor_ohms>=need*.9?'pass':'fail',`${l.ref}: (${l.supply_v} V − ${l.vf} V) ÷ ${l.if_ma} mA = ${Math.round(need)} Ω needed, ${l.resistor_ohms} Ω chosen.`)});
  const total=parts.reduce((s,p)=>s+(+p.current_ma||0)*(+p.qty||1),0),cap=+$('power').value;
  add(total>cap?'fail':total>cap*.8?'warn':'pass',`Power budget: about ${Math.round(total)} mA of an assumed ${cap} mA supply.`);
  const bus=nets.filter(n=>/SDA|SCL/i.test(n.from+n.to));
  if(bus.length){const ok=parts.some(p=>p.has_pullups)||parts.some(p=>/pull.?up/i.test(p.name));add(ok?'pass':'warn',ok?'I2C pull-ups are present.':'No I2C pull-ups listed: add 4.7 kΩ from SDA and SCL to logic voltage.')}
  parts.forEach(p=>{if(p.ref!=='U1'&&p.logic_v&&d.logic_v&&+p.logic_v>+d.logic_v&&p.role==='input')add('warn',`${p.ref} uses ${p.logic_v} V signals on a ${d.logic_v} V board: use a level shifter or divider.`);
    if(!nets.some(n=>ref(n.from)===p.ref||ref(n.to)===p.ref))add('warn',`${p.ref} (${p.name}) has no wires.`)});
  return out;
}

/* wiring diagram: board centre-left, inputs left, everything else right, right-angle wires, hops at crossings */
function diagram(d){
  const COL={power:'#D62828',ground:'#111111',digital:'#B8860B',data:'#0057D9',pwm:'#078A45'};
  const parts=arr(d.parts),nets=arr(d.nets).filter(n=>parts.some(p=>p.ref===ref(n.from))&&parts.some(p=>p.ref===ref(n.to)));
  const colOf=r=>r==='U1'?1:parts.find(p=>p.ref===r)?.role==='input'?0:2;
  const pads={},need=(r,side,name)=>{const k=r+side;(pads[k]||=[]);if(!pads[k].includes(name))pads[k].push(name)};
  const chan=[0,0];
  const plan=nets.map(n=>{let a=n.from,b=n.to;if(colOf(ref(a))>colOf(ref(b)))[a,b]=[b,a];
    const ca=colOf(ref(a)),cb=colOf(ref(b));
    const sa=ca===0?'R':ca===2?'L':cb===0?'L':'R', sb=cb===0?'R':cb===2?'L':ca===0?'L':'R';
    need(ref(a),sa,pin(a));need(ref(b),sb,pin(b));
    const g=(ca===2||(ca===1&&sa==='R'))?1:0;
    return{n,a,b,sa,sb,ca,cb,c:chan[g]++,g,c2:ca===0&&cb===2?chan[1]++:null}});
  const W=150,g0=50+chan[0]*11,g1=50+chan[1]*11,X=[20,20+W+g0,20+2*W+g0+g1];
  const pos={},ys=[20,20,20];
  parts.forEach(p=>{const c=colOf(p.ref),h=36+18*Math.max(1,(pads[p.ref+'L']||[]).length,(pads[p.ref+'R']||[]).length);pos[p.ref]={x:X[c],y:ys[c],h,p};ys[c]+=h+22});
  const at=(end,s)=>{const q=pos[ref(end)],i=pads[ref(end)+s].indexOf(pin(end));return[q.x+(s==='R'?W:0),q.y+40+18*i]};
  let bottom=Math.max(...ys);
  const wires=plan.map(w=>{const A=at(w.a,w.sa),B=at(w.b,w.sb),cx=(w.g?X[1]+W:X[0]+W)+25+w.c*11;
    let pts;
    if(w.c2!==null){const cx2=X[1]+W+25+w.c2*11,y=bottom;bottom+=10;pts=[A,[cx,A[1]],[cx,y],[cx2,y],[cx2,B[1]],B]}
    else pts=[A,[cx,A[1]],[cx,B[1]],B];
    return{pts,color:COL[w.n.signal]||'#555',end:[A,B]}});
  const vert=[];wires.forEach((w,i)=>w.pts.slice(1).forEach((p,j)=>{const q=w.pts[j];if(p[0]===q[0])vert.push({x:p[0],a:Math.min(p[1],q[1]),b:Math.max(p[1],q[1]),i})}));
  const paths=wires.map((w,i)=>{let s=`M${w.pts[0]}`;w.pts.slice(1).forEach((p,j)=>{const q=w.pts[j];
    if(p[1]===q[1]){const dir=p[0]>q[0]?1:-1;vert.filter(v=>v.i!==i&&v.a+1<p[1]&&v.b-1>p[1]&&(v.x-q[0])*dir>5&&(p[0]-v.x)*dir>5).map(v=>v.x).sort((a,b)=>(a-b)*dir).forEach(x=>s+=`L${x-5*dir},${p[1]}A5,5 0 0 ${dir>0?1:0} ${x+5*dir},${p[1]}`)}
    s+=`L${p}`});return`<g data-wire="${i}"><path d="${s}" fill="none" stroke="${w.color}" stroke-width="2"/>`+w.end.map(e=>`<circle cx="${e[0]}" cy="${e[1]}" r="3" fill="${w.color}"/>`).join('')+'</g>'}).join('');
  const blocks=Object.values(pos).map(q=>`<rect x="${q.x}" y="${q.y}" width="${W}" height="${q.h}" rx="6" fill="#fff" stroke="#14532D" stroke-width="1.5"/><text x="${q.x+W/2}" y="${q.y+17}" text-anchor="middle" font-weight="600">${esc(q.p.ref)} ${esc(String(q.p.name).slice(0,18))}</text>`+
    ['L','R'].map(s=>(pads[q.p.ref+s]||[]).map((n,i)=>`<text x="${q.x+(s==='L'?7:W-7)}" y="${q.y+44+18*i}" text-anchor="${s==='L'?'start':'end'}" fill="#444">${esc(n)}</text>`).join('')).join('')).join('');
  const w=X[2]+W+20,h=Math.max(bottom,...ys)+40;
  const key=Object.entries(COL).map(([k,c],i)=>`<rect x="${20+i*90}" y="${h-22}" width="14" height="4" fill="${c}"/><text x="${38+i*90}" y="${h-16}">${k}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.max(w,480)} ${h}" width="${Math.max(w,480)}" height="${h}" font-family="sans-serif" font-size="11" fill="#111"><rect width="100%" height="100%" fill="#F4F7F5"/>${paths}${blocks}${key}</svg>`;
}
function steps(d){
  const order={ground:0,power:1},name=e=>{const p=arr(d.parts).find(p=>p.ref===ref(e));return `${p?p.name:ref(e)} pin ${pin(e)}`};
  return [...arr(d.nets)].sort((a,b)=>(order[a.signal]??2)-(order[b.signal]??2)).map(n=>`Connect ${name(n.from)} to ${name(n.to)} (${n.signal}).`).concat('Check every wire against the diagram, then connect power and upload the code.');
}
function drawDesign(){
  const d=design,c=checks(d),fails=c.filter(x=>x.level==='fail').length,passed=c.filter(x=>x.level==='pass').length;
  const total=arr(d.parts).reduce((s,p)=>s+(+p.current_ma||0)*(+p.qty||1),0);
  const drawn=arr(d.nets).filter(n=>arr(d.parts).some(p=>p.ref===ref(n.from))&&arr(d.parts).some(p=>p.ref===ref(n.to)));
  const COL={power:'#ff6b5e',ground:'#7d8a94',digital:'#e8b93f',data:'#5aa9ff',pwm:'#2dbe6c'};
  const wiring=`<div class="sheet" id="sheet">${diagram(d)}</div><p class="mute">Select a connection to trace it on the diagram.</p>
    <div class="wires">${drawn.map((n,i)=>`<button data-w="${i}" aria-pressed="false" style="--c:${COL[n.signal]||'#888'}">${esc(n.from)} to ${esc(n.to)} (${esc(n.signal)})</button>`).join('')}</div>`;
  const pcb=layoutBoard(d),size=boardSize(pcb);
  const board=(pcb.failed.length?`<div class="box"><b class="fail">${pcb.failed.length} connection${pcb.failed.length>1?'s':''} could not be routed:</b> ${esc(pcb.failed.join(', '))}. Route these yourself before using the board.</div>`:'')+
    `<div class="pcb">${boardSvg(pcb)}</div><p class="mute">About ${Math.round(size.width)} × ${Math.round(size.height)} mm, two layers. Orange is the top layer, blue is the bottom.</p>
    <div class="row"><button data-act="kicad">Save KiCad board</button><button data-act="pcbsvg">Save layout picture</button></div>
    <p class="box notice"><b>This PCB layout might not be correct for your use.</b> It is generated automatically. Modules appear as rows of pins: check the pin order and spacing against your real parts, open the file in KiCad and run the design rule check before ordering.</p>`;
  const list=c.map(x=>`<div class="box"><b class="${x.level}">${x.level==='pass'?'Pass':x.level==='fail'?'Fix':'Check'}</b> ${esc(x.text)}</div>`).join('')+(fails?'<p><button data-act="fix">Fix the failed checks</button></p>':'');
  const parts=`<div class="box"><div class="scroll"><table><tr><th>Ref</th><th>Part</th><th>Qty</th></tr>${arr(d.parts).map(p=>`<tr><td>${esc(p.ref)}</td><td>${esc(p.name)}</td><td>${esc(p.qty)}</td></tr>`).join('')}</table></div></div><div class="row"><button data-act="csvG">Save parts CSV</button><button data-act="svg">Save diagram</button><button data-act="jsonG">Save netlist JSON</button></div>`;
  const code=`<div class="box"><h3>${esc(d.code?.filename||'Code')}</h3><pre>${esc(d.code?.source)}</pre><div class="row"><button data-act="copy">Copy code</button><button data-act="code">Save code</button></div></div>`;
  const test=checklist(steps(d))+(arr(d.notes).length?`<div class="box"><ul>${arr(d.notes).map(n=>`<li>${esc(n)}</li>`).join('')}</ul></div>`:'');
  const banner=pending?'<div class="box pending"><span><b>Change applied as a draft.</b> Review it, then keep or discard it.</span><button data-act="undo">Discard</button><button class="go" data-act="keep">Keep change</button></div>':'';
  $('outG').innerHTML=frame('g',d.name,`<p>${esc(d.summary)}</p>`+(fails?`<p class="fail">${fails} problem${fails>1?'s':''} to fix before powering this.</p>`:'')+banner,
    [[`${passed} of ${c.length}`,'checks passed',fails?'fail':'pass'],[`${Math.round(total)} mA`,`estimated, of ${$('power').value} mA`],[arr(d.parts).length,`parts, ${arr(d.nets).length} connections`]],
    [['wiring','Wiring',wiring],['pcb','PCB',board],['checks','Checks',list],['parts','Parts',parts],['code','Code',code],['test','Test plan',test]],
    `<div class="box"><h3>Change this design</h3><p><input id="change" style="width:100%" aria-label="What should change" placeholder="Add a buzzer when the tank is empty"></p><div class="row"><button data-act="change">Suggest change</button>${history.length&&!pending?'<button data-act="undo">Undo last change</button>':''}</div></div>
    <p class="mute">Everything here is an AI draft, including the PCB layout. Review it before building or ordering.</p>`);
}

/* ---------- actions and export ---------- */
const cell=v=>{let t=String(v??'');if(/^\s*[=+\-@]/.test(t))t="'"+t;return`"${t.replace(/"/g,'""')}"`};
const csv=rows=>rows.map(r=>r.map(cell).join(',')).join('\r\n');
function save(filename,data,stat){
  const url=URL.createObjectURL(new Blob([data])),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);$(stat).textContent='Saved '+filename;
}
on('click',async e=>{
  const{act,del}=e.target.dataset||{};
  if(del!==undefined){scan.parts.splice(+del,1);drawScan();return;}
  if(!act)return;
  if(act==='change'){const t=$('change').value.trim();if(t)build(t);else $('statG').textContent='Type what should change first.';return;}
  if(act==='fix'){build('Fix these problems: '+checks(design).filter(x=>x.level==='fail').map(x=>x.text).join(' '));return;}
  if(act==='undo'){design=history.pop();pending=false;drawDesign();return;}
  if(act==='keep'){pending=false;drawDesign();return;}
  if(act==='nextq'){const s=[...root.querySelectorAll('[data-step]')],i=s.findIndex(x=>!x.hidden);s[i].hidden=true;s[i+1].hidden=false;if(i+2>=s.length)e.target.hidden=true;return;}
  if(act==='addpart'){scan.parts.push({ref:'',type:'',marking:'',value:'',package:'',confidence:1,photo:0,edited:true});drawScan();}
  if(act==='csvA')save('board-parts.csv',csv([['Photo','Ref','Type','Marking','Value','Package','Role'],...scan.parts.map(p=>[scan.photos[p.photo]?.no,p.ref,p.type,p.marking,p.value,p.package,p.role])]),'statA');
  if(act==='jsonA')save('board-report.json',JSON.stringify({score:score(scan.issues),issues:scan.issues,parts:scan.parts},null,2),'statA');
  if(act==='use'){$('idea').value='Build something useful with these parts: '+scan.parts.map(p=>[p.type,p.value].filter(Boolean).join(' ')).join(', ').slice(0,1500);tab(true);$('idea').focus();}
  if(act==='copy'){try{await navigator.clipboard.writeText(design.code?.source||'');$('statG').textContent='Code copied.';}catch{$('statG').textContent='Select the code and copy it by hand.';}}
  if(act==='code')save(String(design.code?.filename||'main.txt').replace(/[^\w.-]/g,'_')+'.txt',design.code?.source||'','statG');
  if(act==='csvG')save('parts.csv',csv([['Ref','Part','Qty'],...arr(design.parts).map(p=>[p.ref,p.name,p.qty])]),'statG');
  if(act==='kicad')save('board-draft.kicad_pcb',boardKicad(layoutBoard(design)),'statG');
  if(act==='pcbsvg')save('board-layout.svg',boardSvg(layoutBoard(design)),'statG');
  if(act==='svg')save('wiring.svg',$('sheet').innerHTML,'statG');
  if(act==='jsonG')save('netlist.json',JSON.stringify(design,null,2),'statG');
});


return () => { life.abort(); ctl?.abort(); [...sets.a, ...sets.g].forEach(p => URL.revokeObjectURL(p.url)); };
}

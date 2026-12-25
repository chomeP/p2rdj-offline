(function(){
var tabs=document.querySelectorAll('.subj-tabs button'),secs=document.querySelectorAll('.subj-sec');
var q=document.getElementById('subj-q'),en=document.getElementById('subj-en'),pill=document.getElementById('en-pill');
var fkey='all',fcls='',farch='all',skey='all',ekey='all',esub='all',ekind='all',bkey='all',ctypes=[];
var clvMin=null,clvMax=null,clvNone=false;
var flvMin=null,flvMax=null,ftraits=[],sranks=[],straits=[];
var elvMin=null,elvMax=null,epMin=null,epMax=null,epUnit='gp';
var frar=[],srar=[],erar=[],sdeities=[];
var wcats=[],wtypes=[],whands=[],wgrps=[],acats=[],wdmgs=[];
var gsub='all';
var srcF={};
function setCat(cat){
// A stale hash can name a tab that no longer exists (the skills
// tab was folded into the skill-actions tab in 2026-12-20-c, C):
// fall back to the first tab instead of showing nothing.
var ok=false;tabs.forEach(function(x){if(x.dataset.cat===cat)ok=true;});
if(!ok){if(!tabs.length)return;cat=tabs[0].dataset.cat;}
tabs.forEach(function(x){x.classList.toggle('on',x.dataset.cat===cat);});
secs.forEach(function(s){s.classList.toggle('on',s.dataset.sec===cat);});}
tabs.forEach(function(b){b.addEventListener('click',function(){setCat(b.dataset.cat);saveHash();});});
var fbtns=document.querySelectorAll('.feat-tabs button');
function markFeat(){
fbtns.forEach(function(x){
var on=fcls?(x.dataset.fcls===fcls):(x.dataset.fcls===undefined&&(x.dataset.ftab||'all')===fkey);
x.classList.toggle('on',!!on);});}
function setFeat(key,cls){fkey=key||'all';fcls=cls||'';markFeat();markFarch();apply();}
fbtns.forEach(function(b){b.addEventListener('click',function(){
if(b.dataset.fcls){setFeat('all',b.dataset.fcls);}
else{setFeat(b.dataset.ftab||'all','');}
saveHash();});});
// Archetype facet (design review 2026-12-21-c, 課題3): the
// second-tier archetype tabs are the .combo component's
// single-select variant — one button reading the current
// choice, a panel listing every archetype with its count, and
// a filter input narrowing the panel by name.  The state is
// the same farch value the tabs carried (the hash parameter
// is unchanged), and markFarch keeps its old contract: setFeat
// and restoreHash call it, and it also shows or hides the row,
// which appears only under the アーキタイプ type tab.
var archCombo=document.querySelector('.arch-combo');
var archBtn=archCombo?archCombo.querySelector('.combo-btn'):null;
var archPanel=archCombo?archCombo.querySelector('.combo-panel'):null;
var archOpts=archCombo?Array.prototype.slice.call(
archCombo.querySelectorAll('.arch-opt')):[];
var archQ=archCombo?archCombo.querySelector('.arch-q'):null;
var archRow=document.querySelector('.feat-archrow');
function markFarch(){
var label='すべて',cnt='';
archOpts.forEach(function(x){
var on=(x.dataset.farch||'all')===farch;
x.classList.toggle('on',on);
if(on){var nm=x.querySelector('.arch-name'),
ct=x.querySelector('.cnt');
if(nm)label=nm.textContent;if(ct)cnt=ct.textContent;}});
if(archBtn)archBtn.textContent='アーキタイプ: '+label+
(cnt?'（'+cnt+'）':'')+' ▾';
if(archRow)archRow.style.display=(fkey==='archetype'&&!fcls)?'':'none';}
if(archBtn&&archPanel)archBtn.addEventListener('click',function(){
var open=archPanel.hidden;
document.querySelectorAll('.combo-panel').forEach(function(p){
p.hidden=true;});
document.querySelectorAll('.combo-btn').forEach(function(b){
b.setAttribute('aria-expanded','false');});
if(open){if(archQ)archQ.value='';
archOpts.forEach(function(x){x.style.display='';});}
archPanel.hidden=!open;
archBtn.setAttribute('aria-expanded',open?'true':'false');});
archOpts.forEach(function(b){b.addEventListener('click',function(){
farch=b.dataset.farch||'all';markFarch();apply();saveHash();
if(archPanel)archPanel.hidden=true;
if(archBtn)archBtn.setAttribute('aria-expanded','false');});});
if(archQ){
archQ.addEventListener('input',function(){
var v=archQ.value.trim();
archOpts.forEach(function(x){
if(x.dataset.farch==='all'){x.style.display='';return;}
var nm=x.querySelector('.arch-name');
x.style.display=(!v||(nm&&nm.textContent.indexOf(v)>=0))?'':'none';});});
archQ.addEventListener('keydown',function(e){
if(e.key==='Enter')e.preventDefault();});}
var sbtns=document.querySelectorAll('.spell-tabs button');
function markSpell(){
sbtns.forEach(function(x){x.classList.toggle('on',(x.dataset.stab||'all')===skey);});}
sbtns.forEach(function(b){b.addEventListener('click',function(){
skey=b.dataset.stab||'all';markSpell();apply();saveHash();});});
var ebtns=document.querySelectorAll('.equip-tabs button');
// The sub-tab buttons keep their own variable (batch #10): this
// used to share the name esbtns with the sort-toggle buttons
// further down, so markEquip — run on every equipment tab click
// — toggled the 'on' class on BOTH sort buttons (neither carries
// data-esub, so both matched the default 'all') and every tab
// click lit the whole sort row.  The sort toggles are gone now
// (header sorting), and the names stay distinct.
var esubBtns=document.querySelectorAll('.equip-subtabs button');
var esubRow=document.querySelector('.equip-subtabs');
function markEquip(){
var esec=document.querySelector('.subj-sec[data-sec="equipment"]');
if(esec)esec.dataset.etabNow=ekey;
ebtns.forEach(function(x){x.classList.toggle('on',(x.dataset.etab||'all')===ekey);});
esubBtns.forEach(function(x){x.classList.toggle('on',(x.dataset.esub||'all')===esub);});
if(esubRow)esubRow.style.display=ekey==='magic'?'':'none';
markKind();markGsub();}
ebtns.forEach(function(b){b.addEventListener('click',function(){
ekey=b.dataset.etab||'all';markEquip();apply();saveHash();});});
esubBtns.forEach(function(b){b.addEventListener('click',function(){
esub=b.dataset.esub||'all';markEquip();apply();saveHash();});});
var ekbtns=document.querySelectorAll('.equip-kindtabs button');
var ekindRow=document.querySelector('.equip-kindtabs');
function markKind(){
ekbtns.forEach(function(x){x.classList.toggle('on',(x.dataset.ekind||'all')===ekind);});
if(!ekindRow)return;
ekindRow.style.display=(ekey==='weapon'||ekey==='armor')?'':'none';
// The kind row serves both the weapon and the armor tab, so its
// counts are counted off the rows of the active top tab.  Every
// weapon/armor row carries one of normal / magic / other
// (undecided rows are その他 since batch #10), so the three
// counts sum to the tab's total.
var n={all:0,normal:0,magic:0,other:0};
document.querySelectorAll('.subj-sec[data-sec="equipment"] tbody tr').forEach(function(tr){
if(tr.dataset.etabs!==ekey)return;
n.all++;
if(tr.dataset.ekind==='normal')n.normal++;
else if(tr.dataset.ekind==='magic')n.magic++;
else if(tr.dataset.ekind==='other')n.other++;});
ekindRow.querySelectorAll('[data-ekind-n]').forEach(function(s){
s.textContent=n[s.dataset.ekindN]||0;});}
ekbtns.forEach(function(b){b.addEventListener('click',function(){
ekind=b.dataset.ekind||'all';markKind();apply();saveHash();});});
var gsbtns=document.querySelectorAll('.equip-gsubtabs button');
var gsubRow=document.querySelector('.equip-gsubtabs');
function markGsub(){
gsbtns.forEach(function(x){x.classList.toggle('on',(x.dataset.gsub||'all')===gsub);});
if(!gsubRow)return;
// Batch #10: the row belongs to the alchemy tab only.  Under
// 冒険用装備 every row is non-alchemical by construction (the
// non-plain rows are promoted to the alchemy tab), so the row
// offered nothing there but a lone 錬金以外 button — and that
// button is gone entirely.  Counts come off the alchemy rows
// (the markKind pattern).
gsubRow.style.display=ekey==='alchemy'?'':'none';
var n={all:0};
document.querySelectorAll('.subj-sec[data-sec="equipment"] tbody tr').forEach(function(tr){
if(tr.dataset.etabs!=='alchemy')return;
n.all++;
var g=tr.dataset.gsub||'plain';
n[g]=(n[g]||0)+1;});
gsubRow.querySelectorAll('[data-gsub-n]').forEach(function(s){
s.textContent=n[s.dataset.gsubN]||0;});}
gsbtns.forEach(function(b){b.addEventListener('click',function(){
gsub=b.dataset.gsub||'all';markGsub();apply();saveHash();});});
var bbtns=document.querySelectorAll('.bg-tabs button');
function markBg(){
bbtns.forEach(function(x){x.classList.toggle('on',(x.dataset.btab||'all')===bkey);});}
bbtns.forEach(function(b){b.addEventListener('click',function(){
bkey=b.dataset.btab||'all';markBg();apply();saveHash();});});
var ctbtns=document.querySelectorAll('[data-ctype]');
function markCfilters(){
ctbtns.forEach(function(x){x.classList.toggle('on',ctypes.indexOf(x.dataset.ctype)>=0);});}
function toggleVal(arr,v){var i=arr.indexOf(v);if(i>=0)arr.splice(i,1);else arr.push(v);}
ctbtns.forEach(function(b){b.addEventListener('click',function(){
toggleVal(ctypes,b.dataset.ctype);markCfilters();apply();saveHash();});});
document.querySelectorAll('[data-call]').forEach(function(b){b.addEventListener('click',function(){
ctypes=[];ctbtns.forEach(function(x){ctypes.push(x.dataset.ctype);});
markCfilters();apply();saveHash();});});
document.querySelectorAll('[data-cclear]').forEach(function(b){b.addEventListener('click',function(){
ctypes=[];markCfilters();apply();saveHash();});});
// Slim chip filters shared by the feat / spell / equipment lists:
// multi-select chips (OR within a group), wired by data attribute
// name; 全 selects every chip of the group, 解 clears it.  The
// trait filters are checkbox comboboxes instead (the trait
// vocabulary is far too large for chips) — see wireCombo below.
// Numeric facets (levels, price) are range combos — see
// wireRange below.
var chipArrs={'srvf':sranks,'frarf':frar,'srarf':srar,'erarf':erar,'wcatf':wcats,'wtypef':wtypes,'whandsf':whands,'acatf':acats,'wdmgf':wdmgs};
var chipMarks={};
function wireChips(attr){
var btns=document.querySelectorAll('[data-'+attr+']');
var mark=function(){btns.forEach(function(x){
x.classList.toggle('on',chipArrs[attr].indexOf(x.dataset[attr])>=0);});};
chipMarks[attr]=mark;
btns.forEach(function(b){b.addEventListener('click',function(){
toggleVal(chipArrs[attr],b.dataset[attr]);mark();apply();saveHash();});});}
['srvf','frarf','srarf','erarf','wcatf','wtypef','whandsf','acatf','wdmgf'].forEach(wireChips);
document.querySelectorAll('[data-allfor]').forEach(function(b){b.addEventListener('click',function(){
var k=b.dataset.allfor;chipArrs[k].length=0;
document.querySelectorAll('[data-'+k+']').forEach(function(x){chipArrs[k].push(x.dataset[k]);});
chipMarks[k]();apply();saveHash();});});
document.querySelectorAll('[data-clearfor]').forEach(function(b){b.addEventListener('click',function(){
var k=b.dataset.clearfor;chipArrs[k].length=0;chipMarks[k]();apply();saveHash();});});
// Checkbox comboboxes (design review 2026-12-20-b, B): the
// facets that used single-value selects — 出典 per section,
// the weapon-group filter, the feat / spell trait filters and
// the spell deity filter — share one component: a compact
// button opening a checkbox panel.  State is an array of
// values per facet (any-of matching), and the button label
// reads the selection back ("value" alone, "first ほかN件"
// for several).  Hash values stay comma-joined under the same
// parameter names the selects used, so a hash saved by the
// select version (one value) still parses.
var comboState={'ftrait':ftraits,'strait':straits,
'sdeity':sdeities,'wgrp':wgrps};
var comboSync={};
document.querySelectorAll('.combo[data-sec]').forEach(function(el){
var sec=el.getAttribute('data-sec');
if(!srcF[sec])srcF[sec]=[];
comboState['src:'+sec]=srcF[sec];});
function comboBoxLabel(el,v){
var boxes=el.querySelectorAll('input[type=checkbox]');
for(var i=0;i<boxes.length;i++){
if(boxes[i].value===v){
var s=boxes[i].parentNode.querySelector('span');
return s?s.textContent:v;}}
return v;}
function srcLabel(sec,v){
var el=document.querySelector('.combo[data-sec="'+sec+'"]');
return el?comboBoxLabel(el,v):v;}
function comboLabelFor(key,v){
var el=document.querySelector('.combo[data-combo="'+key+'"]');
return el?comboBoxLabel(el,v):v;}
function wireCombo(el){
var sec=el.getAttribute('data-sec');
var key=sec?('src:'+sec):el.getAttribute('data-combo');
var arr=comboState[key];if(!arr)return;
var btn=el.querySelector('.combo-btn'),
 panel=el.querySelector('.combo-panel');
if(!btn||!panel)return;
var boxes=Array.prototype.slice.call(
panel.querySelectorAll('input[type=checkbox]'));
function sync(){boxes.forEach(function(b){
b.checked=arr.indexOf(b.value)>=0;});
if(!arr.length)btn.textContent=el.getAttribute('data-empty')||'すべて';
else if(arr.length===1)btn.textContent=comboBoxLabel(el,arr[0]);
else btn.textContent=comboBoxLabel(el,arr[0])+' ほか'+(arr.length-1)+'件';}
comboSync[key]=sync;
btn.addEventListener('click',function(){
var open=panel.hidden;
document.querySelectorAll('.combo-panel').forEach(function(p){
p.hidden=true;});
document.querySelectorAll('.combo-btn').forEach(function(b){
b.setAttribute('aria-expanded','false');});
panel.hidden=!open;
btn.setAttribute('aria-expanded',open?'true':'false');});
panel.querySelectorAll('[data-combo-all]').forEach(function(b){
b.addEventListener('click',function(){arr.length=0;
boxes.forEach(function(bx){arr.push(bx.value);});
sync();apply();saveHash();});});
panel.querySelectorAll('[data-combo-clear]').forEach(function(b){
b.addEventListener('click',function(){arr.length=0;
sync();apply();saveHash();});});
boxes.forEach(function(b){b.addEventListener('change',function(){
var i=arr.indexOf(b.value);
if(b.checked&&i<0)arr.push(b.value);
if(!b.checked&&i>=0)arr.splice(i,1);
sync();apply();saveHash();});});
sync();}
document.querySelectorAll('.combo').forEach(wireCombo);
document.addEventListener('click',function(e){
document.querySelectorAll('.combo').forEach(function(el){
if(!el.contains(e.target)){
var p=el.querySelector('.combo-panel');if(p)p.hidden=true;
var b=el.querySelector('.combo-btn');
if(b)b.setAttribute('aria-expanded','false');}});});
document.addEventListener('keydown',function(e){
if(e.key==='Escape')document.querySelectorAll('.combo-panel').forEach(function(p){p.hidden=true;});});
// Column menu (design review 2026-12-21-b, 課題1): the 列
// combobox in a section's filter bar adds the section's
// non-permanent filter facets as table columns.  The column
// definitions (order, widths, which are flexible / optional)
// are generated by the converter from its one INDEX_COLUMNS
// table and arrive as window.IDXCOLS; the choice itself is a
// reader preference, so it persists in localStorage — the
// theme key's established pattern — and deliberately stays
// out of location.hash, which carries filter state only.
var colState={};
try{var _savedCols=JSON.parse(localStorage.getItem('p2rdj-idx-cols')||'{}');
if(_savedCols&&typeof _savedCols==='object')colState=_savedCols;}catch(e){}
function saveCols(){try{localStorage.setItem('p2rdj-idx-cols',
JSON.stringify(colState));}catch(e){}}
function applyCols(sec){
var defs=(window.IDXCOLS||{})[sec];if(!defs)return;
var secEl=document.querySelector('.subj-sec[data-sec="'+sec+'"]');
if(!secEl)return;
var enabled=colState[sec]||[];
function on(c){return !c[3]||enabled.indexOf(c[0])>=0;}
var w={},need=0;
defs.forEach(function(c){w[c[0]]=c[1];
if(c[3]&&enabled.indexOf(c[0])>=0)need+=c[1];});
function take(list,floor,rem){
if(rem<=0)return 0;
var avail=0;
list.forEach(function(c){avail+=Math.max(0,w[c[0]]-floor);});
if(avail<=0)return rem;
var use=Math.min(rem,avail);
list.forEach(function(c){var room=Math.max(0,w[c[0]]-floor);
if(room>0)w[c[0]]-=use*room/avail;});
return rem-use;}
if(need>0){
var rem=need;
// flexible columns first (特性 / 概要 — they hold the slack),
// then the name column down to its 18% floor, then the other
// permanent columns down to 4%; if even that is not enough,
// scale every visible column proportionally.
rem=take(defs.filter(function(c){return c[2]&&on(c);}),8,rem);
rem=take(defs.filter(function(c){return c[0]==='name';}),18,rem);
rem=take(defs.filter(function(c){return !c[2]&&on(c)&&c[0]!=='name';}),4,rem);
if(rem>0){var tot=0;
defs.forEach(function(c){if(on(c))tot+=w[c[0]];});
defs.forEach(function(c){if(on(c))w[c[0]]*=100/tot;});}
// round to 0.1 and let the widest visible flexible column
// absorb the drift, so the row always sums to 100
var sum=0;
defs.forEach(function(c){if(on(c)){w[c[0]]=Math.round(w[c[0]]*10)/10;sum+=w[c[0]];}});
var drift=Math.round((100-sum)*10)/10;
if(drift){var best=null;
defs.forEach(function(c){if(on(c)&&c[2]&&(!best||w[c[0]]>w[best]))best=c[0];});
if(best)w[best]=Math.round((w[best]+drift)*10)/10;}}
secEl.querySelectorAll('col[data-col]').forEach(function(col){
var k=col.getAttribute('data-col');
var vis=defs.some(function(c){return c[0]===k&&on(c);});
col.classList.toggle('col-off',!vis);
col.style.width=vis?w[k]+'%':'';});
secEl.querySelectorAll('th[data-col],td[data-col]').forEach(function(cell){
var k=cell.getAttribute('data-col');
var vis=defs.some(function(c){return c[0]===k&&on(c);});
cell.classList.toggle('col-off',!vis);});}
function wireColMenu(el){
var sec=el.getAttribute('data-colmenu');
var btn=el.querySelector('.combo-btn'),panel=el.querySelector('.combo-panel');
if(!btn||!panel)return;
var boxes=panel.querySelectorAll('input[type=checkbox]');
function sync(){var en=colState[sec]||[];
boxes.forEach(function(b){b.checked=en.indexOf(b.value)>=0;});}
btn.addEventListener('click',function(){
document.querySelectorAll('.combo-panel').forEach(function(p){
if(p!==panel)p.hidden=true;});
panel.hidden=!panel.hidden;
btn.setAttribute('aria-expanded',panel.hidden?'false':'true');});
boxes.forEach(function(b){b.addEventListener('change',function(){
var en=(colState[sec]||[]).slice();
var i=en.indexOf(b.value);
if(b.checked&&i<0)en.push(b.value);
if(!b.checked&&i>=0)en.splice(i,1);
colState[sec]=en;saveCols();applyCols(sec);});});
var all=panel.querySelector('[data-col-all]'),clr=panel.querySelector('[data-col-clear]');
if(all)all.addEventListener('click',function(){
colState[sec]=Array.prototype.map.call(boxes,function(b){return b.value;});
sync();saveCols();applyCols(sec);});
if(clr)clr.addEventListener('click',function(){
colState[sec]=[];sync();saveCols();applyCols(sec);});
sync();applyCols(sec);}
document.querySelectorAll('[data-colmenu]').forEach(wireColMenu);
// Range combos (design review 2026-12-20, P1): min/max number
// inputs with validation — non-numeric input is dropped, values
// clamp to the inputs' own min/max attributes, a reversed pair
// is swapped, and an empty side means unbounded.  Input is
// debounced so typing does not refilter per keystroke.
function debounce(fn,ms){var t=null;return function(){clearTimeout(t);
t=setTimeout(fn,ms);};}
function readRange(mn,mx){
function rd(el){if(!el)return null;var v=el.value.trim();
if(v==='')return null;var n=parseFloat(v);if(isNaN(n))return null;
var lo=el.getAttribute('min'),hi=el.getAttribute('max');
if(lo!==null&&n<parseFloat(lo))n=parseFloat(lo);
if(hi!==null&&n>parseFloat(hi))n=parseFloat(hi);
return n;}
var a=rd(mn),b=rd(mx);
if(a!==null&&b!==null&&a>b){var t=a;a=b;b=t;}
return [a,b];}
function setRangeInputs(mn,mx,a,b){
if(mn)mn.value=(a===null?'':a);
if(mx)mx.value=(b===null?'':b);}
function wireRange(minId,maxId,applyFn){
var mn=document.getElementById(minId),mx=document.getElementById(maxId);
if(!mn||!mx)return null;
var commit=debounce(function(){var r=readRange(mn,mx);
setRangeInputs(mn,mx,r[0],r[1]);
applyFn(r[0],r[1]);apply();saveHash();});
mn.addEventListener('input',commit);mx.addEventListener('input',commit);
return {set:function(a,b){setRangeInputs(mn,mx,a,b);applyFn(a,b);}};}
var featRange=wireRange('feat-lv-min','feat-lv-max',function(a,b){flvMin=a;flvMax=b;});
var equipRange=wireRange('equip-lv-min','equip-lv-max',function(a,b){elvMin=a;elvMax=b;});
var creatureRange=wireRange('creature-lv-min','creature-lv-max',function(a,b){clvMin=a;clvMax=b;});
function wirePresets(attr,range){
document.querySelectorAll('[data-'+attr+']').forEach(function(b){
b.addEventListener('click',function(){
var p=b.getAttribute('data-'+attr).split(',');
var a=p[0]===''?null:parseFloat(p[0]),bb=p[1]===''?null:parseFloat(p[1]);
if(range)range.set(a,bb);apply();saveHash();});});}
wirePresets('fpreset',featRange);
wirePresets('epreset-lv',equipRange);
wirePresets('cpreset',creatureRange);
var clNoneEl=document.getElementById('creature-lv-none');
if(clNoneEl)clNoneEl.addEventListener('change',function(){
clvNone=clNoneEl.checked;apply();saveHash();});
// Price range: the inputs are in the unit the reader picked
// (gp/pp/sp/cp); the state is always the gp equivalent, and the
// note next to the inputs shows that conversion.
var PR_GP={pp:10,gp:1,sp:0.1,cp:0.01};
var prMinEl=document.getElementById('equip-pr-min'),prMaxEl=document.getElementById('equip-pr-max'),
 prUnitEl=document.getElementById('equip-pr-unit'),prConv=document.getElementById('equip-pr-conv');
function fmtNum(v){return (Math.round(v*100)/100).toString();}
function priceConvText(){
if(!prConv)return;
prConv.textContent=(epMin===null&&epMax===null)?'':
('gp換算 '+(epMin===null?'':fmtNum(epMin))+'～'+(epMax===null?'':fmtNum(epMax)));}
function priceCommit(){
if(!prMinEl)return;
function rd(el){var v=el.value.trim();if(v==='')return null;
var n=parseFloat(v);return isNaN(n)?null:n;}
var a=rd(prMinEl),b=rd(prMaxEl),f=PR_GP[epUnit]||1;
epMin=a===null?null:a*f;epMax=b===null?null:b*f;
if(epMin!==null&&epMax!==null&&epMin>epMax){var t=epMin;epMin=epMax;epMax=t;
prMinEl.value=fmtNum(epMin/f);prMaxEl.value=fmtNum(epMax/f);}
priceConvText();apply();saveHash();}
var priceDeb=debounce(priceCommit,250);
if(prMinEl){prMinEl.addEventListener('input',priceDeb);
prMaxEl.addEventListener('input',priceDeb);}
if(prUnitEl)prUnitEl.addEventListener('change',function(){
epUnit=prUnitEl.value;var f=PR_GP[epUnit]||1;
if(epMin!==null)prMinEl.value=fmtNum(epMin/f);
if(epMax!==null)prMaxEl.value=fmtNum(epMax/f);
priceCommit();});
document.querySelectorAll('[data-epreset-pr]').forEach(function(b){
b.addEventListener('click',function(){
var p=b.getAttribute('data-epreset-pr').split(',');
epMin=p[0]===''?null:parseFloat(p[0]);
epMax=p[1]===''?null:parseFloat(p[1]);
epUnit='gp';if(prUnitEl)prUnitEl.value='gp';
if(prMinEl)prMinEl.value=epMin===null?'':epMin;
if(prMaxEl)prMaxEl.value=epMax===null?'':epMax;
priceConvText();apply();saveHash();});});
function clearPrice(){epMin=epMax=null;
if(prMinEl)prMinEl.value='';if(prMaxEl)prMaxEl.value='';
priceConvText();}
// Collapsible filter panels + the always-visible active-filter
// bar (design review 2026-12-20, P1): the bar shows the result
// count and one removable chip per applied panel filter, so the
// current narrowing is visible without opening the panel.  The
// sections' tabs and sort toggles live outside the panel and are
// not listed here.
document.querySelectorAll('.filters-box').forEach(function(box){
var tog=box.querySelector('.filters-toggle'),panel=box.querySelector('.filters-panel');
if(!tog||!panel)return;
tog.addEventListener('click',function(){
var open=panel.hidden;
panel.hidden=!open;
tog.setAttribute('aria-expanded',open?'true':'false');
tog.textContent=open?'絞り込み（閉じる）':'絞り込み';});});
var RAR_JP={common:'通常',uncommon:'アンコモン',rare:'レア',unique:'ユニーク'};
function chipLabel(attr,val){
var b=document.querySelector('[data-'+attr+'="'+val+'"]');
return b?b.textContent.replace(/（[^）]*）\s*$/,''):val;}
function rangeLabel(name,a,b){
return name+' '+(a===null?'':a)+'～'+(b===null?'':b);}
function activeFor(sec){
var list=[];
function push(label,clear){list.push({label:label,clear:clear});}
if(srcF[sec]&&srcF[sec].length)srcF[sec].slice().forEach(function(v){
push('出典: '+srcLabel(sec,v),function(){
toggleVal(srcF[sec],v);
if(comboSync['src:'+sec])comboSync['src:'+sec]();});});
if(sec==='feat'){
frar.forEach(function(v){push('レアリティ: '+(RAR_JP[v]||v),function(){
toggleVal(frar,v);chipMarks['frarf']();});});
ftraits.forEach(function(v){push('特性: '+v,function(){
toggleVal(ftraits,v);if(comboSync['ftrait'])comboSync['ftrait']();});});
if(flvMin!==null||flvMax!==null)push(rangeLabel('レベル',flvMin,flvMax),function(){
flvMin=flvMax=null;if(featRange)featRange.set(null,null);});}
if(sec==='spell'){
sranks.forEach(function(v){push('ランク: '+chipLabel('srvf',v),function(){
toggleVal(sranks,v);chipMarks['srvf']();});});
srar.forEach(function(v){push('レアリティ: '+(RAR_JP[v]||v),function(){
toggleVal(srar,v);chipMarks['srarf']();});});
straits.forEach(function(v){push('特性: '+v,function(){
toggleVal(straits,v);if(comboSync['strait'])comboSync['strait']();});});
sdeities.forEach(function(v){push('神格: '+v,function(){
toggleVal(sdeities,v);if(comboSync['sdeity'])comboSync['sdeity']();});});}
if(sec==='equipment'){
erar.forEach(function(v){push('レアリティ: '+(RAR_JP[v]||v),function(){
toggleVal(erar,v);chipMarks['erarf']();});});
if(elvMin!==null||elvMax!==null)push(rangeLabel('レベル',elvMin,elvMax),function(){
elvMin=elvMax=null;if(equipRange)equipRange.set(null,null);});
if(epMin!==null||epMax!==null)push('価格 '+(epMin===null?'':fmtNum(epMin))+'～'+(epMax===null?'':fmtNum(epMax))+'gp',clearPrice);
wcats.forEach(function(v){push('武器カテゴリ: '+chipLabel('wcatf',v),function(){
toggleVal(wcats,v);chipMarks['wcatf']();});});
wgrps.forEach(function(v){push('武器グループ: '+comboLabelFor('wgrp',v),function(){
toggleVal(wgrps,v);if(comboSync['wgrp'])comboSync['wgrp']();});});
wtypes.forEach(function(v){push('種別: '+chipLabel('wtypef',v),function(){
toggleVal(wtypes,v);chipMarks['wtypef']();});});
whands.forEach(function(v){push('持ち手: '+chipLabel('whandsf',v),function(){
toggleVal(whands,v);chipMarks['whandsf']();});});
acats.forEach(function(v){push('防具カテゴリ: '+chipLabel('acatf',v),function(){
toggleVal(acats,v);chipMarks['acatf']();});});
wdmgs.forEach(function(v){push('ダメージ: '+v,function(){
toggleVal(wdmgs,v);chipMarks['wdmgf']();});});}
if(sec==='creature'){
ctypes.forEach(function(v){push('種別: '+v,function(){
toggleVal(ctypes,v);markCfilters();});});
if(clvMin!==null||clvMax!==null)push(rangeLabel('レベル',clvMin,clvMax),function(){
clvMin=clvMax=null;if(creatureRange)creatureRange.set(null,null);});
if(clvNone&&(clvMin!==null||clvMax!==null))push('不明を含む',function(){
clvNone=false;if(clNoneEl)clNoneEl.checked=false;});}
return list;}
function refreshBars(){
document.querySelectorAll('.filters-box').forEach(function(box){
var secEl=box.closest?box.closest('.subj-sec'):null;
if(!secEl)return;
var sec=secEl.dataset.sec;
var cnt=box.querySelector('.filters-count');
var n=0;
secEl.querySelectorAll('tbody tr').forEach(function(tr){
if(!tr.classList.contains('grp')&&tr.style.display!=='none')n++;});
if(cnt)cnt.textContent='結果 '+n+'件';
var list=activeFor(sec);
var wrap=box.querySelector('.active-filters');
if(wrap){wrap.innerHTML='';
list.forEach(function(it){
var b=document.createElement('button');b.type='button';
b.className='active-chip';b.textContent=it.label+' ×';
b.setAttribute('aria-label',it.label+' を解除');
b.addEventListener('click',function(){it.clear();apply();saveHash();});
wrap.appendChild(b);});}
var clr=box.querySelector('.filters-clear');
if(clr){clr.hidden=list.length===0;
clr.onclick=function(){
list.forEach(function(it){it.clear();});
apply();saveHash();};}});}
// Header-click sorting (mage 2026-12-23, batch #10): the sort
// toggles are gone — every sortable column header (data-sort)
// sorts its section on click, clicking the same header again
// reverses the direction, and the active header carries an
// ▲/▼ indicator (a span this code appends, so the header text
// itself stays the plain column label) plus aria-sort.  The
// served order is each section's default state, so nothing
// moves until the reader asks.  Ties fall back to name (kana)
// ascending, then the section's numeric key ascending; rows
// without a numeric value stay last in BOTH directions — a
// missing level is not a level of 0 or of infinity either way.
// Batch #11 (same day): the indicator span is absolutely
// positioned over the header's right edge, out of the text
// flow, so an active sort no longer widens the header text
// (the in-flow span wrapped narrow labels to two lines), and
// the 原語 column sorts too — by the row's English name,
// precomputed into data-engkey at wiring time, with nameless
// rows last in both directions like missing numbers.
var SORT_DEF={
feat:{attr:'data-flv',type:'num',num:'data-flv'},
spell:{attr:'data-sord',type:'num',num:'data-sord'},
equipment:{attr:'data-elv',type:'num',num:'data-elv'},
creature:{attr:'data-kana',type:'kana',num:'data-clv'}};
var sortState={};
Object.keys(SORT_DEF).forEach(function(sec){
sortState[sec]={attr:SORT_DEF[sec].attr,type:SORT_DEF[sec].type,dir:1};});
function sortVal(tr,attr,type){
var raw=tr.getAttribute(attr);
if(type==='num'){
if(raw===null||raw==='')return null;
var v=parseFloat(raw);
return isNaN(v)?null:v;}
if(type==='str'){
return (raw===null||raw==='')?null:raw;}
return raw||'';}
function cmpFor(sec){
var st=sortState[sec];
return function(a,b){
var va=sortVal(a,st.attr,st.type),vb=sortVal(b,st.attr,st.type);
if(va===null&&vb!==null)return 1;
if(vb===null&&va!==null)return -1;
if(va!==null&&vb!==null){
var d=(typeof va==='string')?(va<vb?-1:(va>vb?1:0)):(va-vb);
if(d)return d*st.dir;}
var ka=a.dataset.kana||'',kb=b.dataset.kana||'';
if(ka<kb)return -1;
if(ka>kb)return 1;
var na=sortVal(a,SORT_DEF[sec].num,'num'),nb=sortVal(b,SORT_DEF[sec].num,'num');
if(na===null&&nb!==null)return 1;
if(nb===null&&na!==null)return -1;
if(na!==null&&nb!==null)return na-nb;
return 0;};}
function markSortHeads(sec){
var st=sortState[sec];
if(!st)return;
document.querySelectorAll('.subj-sec[data-sec="'+sec+'"] th[data-sort]').forEach(function(th){
var ind=th.querySelector('.sort-ind');
if(!ind){ind=document.createElement('span');
ind.className='sort-ind';
ind.setAttribute('aria-hidden','true');
ind.style.cssText='position:absolute;right:3px;top:50%;'
+'transform:translateY(-50%);font-size:.78em;line-height:1;'
+'pointer-events:none';
th.appendChild(ind);}
var on=th.getAttribute('data-sort')===st.attr;
ind.textContent=on?(st.dir>0?'▲':'▼'):'';
if(on)th.setAttribute('aria-sort',st.dir>0?'ascending':'descending');
else th.removeAttribute('aria-sort');});}
function sortSectionRows(sec){
var tb=document.querySelector('.subj-sec[data-sec="'+sec+'"] tbody');
if(!tb)return;
var rows=Array.prototype.slice.call(tb.querySelectorAll('tr'));
rows.sort(cmpFor(sec));
rows.forEach(function(tr){tb.appendChild(tr);});
markSortHeads(sec);
stripeAll();}
function applySortKey(sec,attr){
var st=sortState[sec];
if(!st)return;
var th=document.querySelector('.subj-sec[data-sec="'+sec+'"] th[data-sort="'+attr+'"]');
if(!th)return;
if(st.attr===attr)st.dir=-st.dir;
else{st.attr=attr;st.type=th.getAttribute('data-sorttype')||'num';st.dir=1;}
sortSectionRows(sec);
saveHash();}
document.querySelectorAll('.subj-sec th[data-sort]').forEach(function(th){
var secEl=th.closest?th.closest('.subj-sec'):null;
if(!secEl)return;
var sec=secEl.dataset.sec;
if(!sortState[sec])return;
th.addEventListener('click',function(){applySortKey(sec,th.getAttribute('data-sort'));});
th.addEventListener('keydown',function(e){
if(e.key==='Enter'||e.key===' '){e.preventDefault();applySortKey(sec,th.getAttribute('data-sort'));}});});
// 原語 sort keys (batch #11): the English name lives in the
// row's .c-eng cell (a link's text when the row links to AoN —
// textContent is the name either way); copy it, lowercased,
// into data-engkey once, so comparisons never re-read the DOM.
document.querySelectorAll('.subj-sec').forEach(function(secEl){
if(!secEl.querySelector('th[data-sort="data-engkey"]'))return;
secEl.querySelectorAll('tbody tr').forEach(function(tr){
var c=tr.querySelector('.c-eng');
tr.dataset.engkey=c?c.textContent.trim().toLowerCase():'';});});
function legacySort(sec,attr){
// Hash values from the toggle era: the non-default choices
// (kana for feat / spell / equipment, level for creature) map
// onto the same header sorts; the defaults need no action.
var st=sortState[sec];
if(!st)return;
var th=document.querySelector('.subj-sec[data-sec="'+sec+'"] th[data-sort="'+attr+'"]');
if(!th)return;
st.attr=attr;
st.type=th.getAttribute('data-sorttype')||'num';
st.dir=1;
sortSectionRows(sec);}
function inRange(v,a,b){
if(a===null&&b===null)return true;
if(v===null||isNaN(v))return false;
if(a!==null&&v<a)return false;
if(b!==null&&v>b)return false;
return true;}
function apply(){
var t=q?q.value.trim().toLowerCase():'',onlyEn=!!(en&&en.checked);
document.querySelectorAll('.subj-sec tbody tr').forEach(function(tr){
if(tr.classList.contains('grp'))return;
var okT=!t||tr.textContent.toLowerCase().indexOf(t)>=0;
var okE=!onlyEn||tr.dataset.en==='1';
var okF=true;
if(tr.dataset.ftabs!==undefined){
if(fcls){okF=(tr.dataset.fcls||'').split(' ').indexOf(fcls)>=0;}
else if(fkey!=='all'){okF=(tr.dataset.ftabs||'').split(' ').indexOf(fkey)>=0;
if(okF&&fkey==='archetype'&&farch!=='all'){
var al=(tr.dataset.farchs||'').split(' ').filter(function(s){return !!s;});
okF=farch==='__other'?al.length===0:al.indexOf(farch)>=0;}}
if(okF&&(flvMin!==null||flvMax!==null)){
var fv=parseInt(tr.dataset.flv,10);
okF=inRange(isNaN(fv)?null:fv,flvMin,flvMax);}
if(okF&&ftraits.length){var tf=(tr.dataset.ftraits||'').split('｜');
okF=ftraits.some(function(v){return tf.indexOf(v)>=0;});}
if(okF&&frar.length)okF=frar.indexOf(tr.dataset.frar)>=0;}
var okS=true;
if(tr.dataset.stabs!==undefined){
okS=skey==='all'||(tr.dataset.stabs||'').split(' ').indexOf(skey)>=0;}
if(okS&&tr.dataset.srank!==undefined){
if(sranks.length)okS=sranks.indexOf(tr.dataset.srank)>=0;
if(okS&&straits.length){var st=(tr.dataset.straits||'').split('｜');
okS=straits.some(function(v){return st.indexOf(v)>=0;});}
if(okS&&srar.length)okS=srar.indexOf(tr.dataset.srar)>=0;
if(okS&&sdeities.length){var sd=(tr.dataset.sdeities||'').split('｜');
okS=sdeities.some(function(v){return sd.indexOf(v)>=0;});}}
var okEq=true;
if(tr.dataset.etabs!==undefined){
if(ekey==='all'){okEq=true;}
else if(ekey==='magic'){okEq=tr.dataset.etabs==='magic'&&(esub==='all'||(tr.dataset.esub||'')===esub);}
else{okEq=tr.dataset.etabs===ekey;}
if(okEq&&(ekey==='weapon'||ekey==='armor')&&ekind!=='all'){
okEq=(tr.dataset.ekind||'')===ekind;}
if(okEq&&ekey==='alchemy'&&gsub!=='all'){
okEq=(tr.dataset.gsub||'plain')===gsub;}
if(okEq&&(elvMin!==null||elvMax!==null)){
var ev=parseInt(tr.dataset.elv,10);
okEq=inRange(isNaN(ev)?null:ev,elvMin,elvMax);}
if(okEq&&(epMin!==null||epMax!==null)){
var epv=parseFloat(tr.dataset.eprice);
okEq=inRange(isNaN(epv)?null:epv,epMin,epMax);}
if(okEq&&erar.length)okEq=erar.indexOf(tr.dataset.erar)>=0;
if(okEq&&(wcats.length||wtypes.length||whands.length||wgrps.length)){
var hasW=tr.dataset.wcat!==undefined||tr.dataset.wgrp!==undefined||tr.dataset.wtype!==undefined||tr.dataset.whands!==undefined;
if(!hasW)okEq=false;
if(okEq&&wcats.length)okEq=tr.dataset.wcat!==undefined&&wcats.indexOf(tr.dataset.wcat)>=0;
if(okEq&&wgrps.length){var wg=(tr.dataset.wgrp||'').split(' ');
okEq=wgrps.some(function(v){return wg.indexOf(v)>=0;});}
if(okEq&&wtypes.length){var wt=(tr.dataset.wtype||'').split(' ');okEq=wt.some(function(v){return wtypes.indexOf(v)>=0;});}
if(okEq&&whands.length)okEq=tr.dataset.whands!==undefined&&whands.indexOf(tr.dataset.whands)>=0;}
if(okEq&&wdmgs.length){
var wd=(tr.dataset.wdmg||'').split(' ').filter(function(s){return !!s;});
okEq=wd.some(function(v){return wdmgs.indexOf(v)>=0;});}
if(okEq&&acats.length)okEq=tr.dataset.acat!==undefined&&acats.indexOf(tr.dataset.acat)>=0;}
var okBg=true;
if(tr.dataset.babs!==undefined){
okBg=bkey==='all'||(tr.dataset.babs||'').split(' ').indexOf(bkey)>=0;}
var okCr=true;
if(tr.dataset.ctypes!==undefined){
if(ctypes.length){
var tl=(tr.dataset.ctypes||'').split(' ').filter(function(s){return !!s;});
okCr=tl.some(function(t){return ctypes.indexOf(t)>=0;});}
if(okCr&&(clvMin!==null||clvMax!==null)){
var cvv=(tr.dataset.clv===undefined||tr.dataset.clv==='')?null:parseInt(tr.dataset.clv,10);
if(cvv===null||isNaN(cvv))okCr=clvNone;
else okCr=inRange(cvv,clvMin,clvMax);}}
var okSrc=true;
var secEl=tr.closest?tr.closest('.subj-sec'):null;
var secK=secEl?secEl.dataset.sec:'';
if(secK&&srcF[secK]&&srcF[secK].length)okSrc=srcF[secK].indexOf(tr.dataset.src||'')>=0;
tr.style.display=(okT&&okE&&okF&&okS&&okEq&&okBg&&okCr&&okSrc)?'':'none';});
document.querySelectorAll('.subj-sec tbody').forEach(function(tb){
var grp=null,any=false;
tb.querySelectorAll('tr').forEach(function(tr){
if(tr.classList.contains('grp')){
if(grp)grp.style.display=any?'':'none';
grp=tr;any=false;}
else if(tr.style.display!=='none'){any=true;}});
if(grp)grp.style.display=any?'':'none';});
if(pill)pill.classList.toggle('off',!onlyEn);
stripeAll();refreshBars();}
// Zebra striping counts visible rows only: nth-child would also
// count rows the filters hid (and group heading rows), leaving two
// same-background rows in a row.  Called at the end of apply(), so
// every tab / filter / sort change re-stripes what is on screen.
function stripeAll(){
document.querySelectorAll('.subj-sec tbody').forEach(function(tb){
var n=0;
tb.querySelectorAll('tr').forEach(function(tr){
if(tr.classList.contains('grp'))return;
if(tr.style.display==='none'){tr.classList.remove('zebra');return;}
n++;tr.classList.toggle('zebra',n%2===0);});});}
// Tab state lives in location.hash so following an entry link and
// coming back with the browser's Back button restores the
// selected tabs and filters.  replaceState keeps the history
// clean; restore runs on load and again on a bfcache pageshow.
// The range facets use new parameter names (flvr/elvr/epr/clvr)
// since the 2026-12-20 design pass replaced the level / price
// chip sets; old chip parameters in a stale hash are ignored.
function saveHash(){
var parts=[];
var on=document.querySelector('.subj-tabs button.on');
if(on)parts.push('cat='+encodeURIComponent(on.dataset.cat));
if(fcls)parts.push('cls='+encodeURIComponent(fcls));
else if(fkey&&fkey!=='all')parts.push('feat='+encodeURIComponent(fkey));
if(fkey==='archetype'&&!fcls&&farch&&farch!=='all')parts.push('farch='+encodeURIComponent(farch));
if(skey&&skey!=='all')parts.push('spell='+encodeURIComponent(skey));
if(ekey&&ekey!=='all')parts.push('equip='+encodeURIComponent(ekey));
if(ekey==='magic'&&esub&&esub!=='all')parts.push('esub='+encodeURIComponent(esub));
if((ekey==='weapon'||ekey==='armor')&&ekind&&ekind!=='all')parts.push('ekind='+encodeURIComponent(ekind));
if(ekey==='alchemy'&&gsub&&gsub!=='all')parts.push('gsub='+encodeURIComponent(gsub));
if(bkey&&bkey!=='all')parts.push('bg='+encodeURIComponent(bkey));
if(ctypes.length)parts.push('ctype='+encodeURIComponent(ctypes.join(',')));
if(clvMin!==null||clvMax!==null)parts.push('clvr='+(clvMin===null?'':clvMin)+','+(clvMax===null?'':clvMax));
if(clvNone)parts.push('clvnone=1');
if(flvMin!==null||flvMax!==null)parts.push('flvr='+(flvMin===null?'':flvMin)+','+(flvMax===null?'':flvMax));
if(ftraits.length)parts.push('ftrait='+encodeURIComponent(ftraits.join(',')));
if(sranks.length)parts.push('srank='+encodeURIComponent(sranks.join(',')));
if(straits.length)parts.push('strait='+encodeURIComponent(straits.join(',')));
if(elvMin!==null||elvMax!==null)parts.push('elvr='+(elvMin===null?'':elvMin)+','+(elvMax===null?'':elvMax));
if(epMin!==null||epMax!==null)parts.push('epr='+(epMin===null?'':fmtNum(epMin))+','+(epMax===null?'':fmtNum(epMax)));
if(frar.length)parts.push('frar='+encodeURIComponent(frar.join(',')));
if(srar.length)parts.push('srar='+encodeURIComponent(srar.join(',')));
if(erar.length)parts.push('erar='+encodeURIComponent(erar.join(',')));
if(wcats.length)parts.push('wcat='+encodeURIComponent(wcats.join(',')));
if(wgrps.length)parts.push('wgrp='+encodeURIComponent(wgrps.join(',')));
if(wtypes.length)parts.push('wtype='+encodeURIComponent(wtypes.join(',')));
if(whands.length)parts.push('whands='+encodeURIComponent(whands.join(',')));
if(wdmgs.length)parts.push('wdmg='+encodeURIComponent(wdmgs.join(',')));
if(acats.length)parts.push('acat='+encodeURIComponent(acats.join(',')));
if(sdeities.length)parts.push('sdeity='+encodeURIComponent(sdeities.join(',')));
Object.keys(srcF).forEach(function(k){if(srcF[k]&&srcF[k].length)parts.push('src_'+k+'='+encodeURIComponent(srcF[k].join(',')));});
Object.keys(sortState).forEach(function(sec){
var st=sortState[sec],df=SORT_DEF[sec];
if(st.attr!==df.attr||st.type!==df.type||st.dir!==1)
parts.push('sort_'+sec+'='+encodeURIComponent(st.attr.replace(/^data-/,'')+':'+(st.dir>0?'asc':'desc')));});
var url=parts.length?('#'+parts.join('&')):(location.pathname+location.search);
try{history.replaceState(null,'',url);}
catch(e){try{location.hash=parts.join('&');}catch(e2){}}}
function restoreHash(){
var h=location.hash.replace(/^#/,'');
if(!h)return;
var kv={};
h.split('&').forEach(function(p){var i=p.indexOf('=');
if(i>0){try{kv[p.slice(0,i)]=decodeURIComponent(p.slice(i+1));}catch(e){}}});
if(kv.cat)setCat(kv.cat);
if(kv.cls)setFeat('all',kv.cls);
else if(kv.feat)setFeat(kv.feat,'');
if(kv.farch){farch=kv.farch;markFarch();}
if(kv.spell){skey=kv.spell;markSpell();}
if(kv.equip){ekey=kv.equip;}
if(kv.esub){esub=kv.esub;}
if(kv.ekind){ekind=kv.ekind;}
if(kv.gsub&&kv.gsub!=='plain'){gsub=kv.gsub;}
if(kv.equip||kv.esub||kv.ekind||kv.gsub)markEquip();
if(kv.bg){bkey=kv.bg;markBg();}
if(kv.ctype)ctypes=kv.ctype.split(',');
if(kv.ctype)markCfilters();
function setArr(arr,v){arr.length=0;v.split(',').forEach(function(x){arr.push(x);});}
function parseRange(v){var p=(v||'').split(',');
function n(s){if(s===undefined||s==='')return null;
var x=parseFloat(s);return isNaN(x)?null:x;}
return [n(p[0]),n(p[1])];}
if(kv.flvr){var r=parseRange(kv.flvr);flvMin=r[0];flvMax=r[1];
if(featRange)featRange.set(r[0],r[1]);}
if(kv.ftrait){setArr(ftraits,kv.ftrait);if(comboSync['ftrait'])comboSync['ftrait']();}
if(kv.srank){setArr(sranks,kv.srank);chipMarks['srvf']();}
if(kv.strait){setArr(straits,kv.strait);if(comboSync['strait'])comboSync['strait']();}
if(kv.elvr){var r2=parseRange(kv.elvr);elvMin=r2[0];elvMax=r2[1];
if(equipRange)equipRange.set(r2[0],r2[1]);}
if(kv.epr){var r3=parseRange(kv.epr);epMin=r3[0];epMax=r3[1];
epUnit='gp';if(prUnitEl)prUnitEl.value='gp';
if(prMinEl)prMinEl.value=epMin===null?'':fmtNum(epMin);
if(prMaxEl)prMaxEl.value=epMax===null?'':fmtNum(epMax);
priceConvText();}
if(kv.clvr){var r4=parseRange(kv.clvr);clvMin=r4[0];clvMax=r4[1];
if(creatureRange)creatureRange.set(r4[0],r4[1]);}
if(kv.clvnone){clvNone=true;if(clNoneEl)clNoneEl.checked=true;}
if(kv.frar){setArr(frar,kv.frar);chipMarks['frarf']();}
if(kv.srar){setArr(srar,kv.srar);chipMarks['srarf']();}
if(kv.erar){setArr(erar,kv.erar);chipMarks['erarf']();}
if(kv.wcat){setArr(wcats,kv.wcat);chipMarks['wcatf']();}
if(kv.wgrp){setArr(wgrps,kv.wgrp);if(comboSync['wgrp'])comboSync['wgrp']();}
if(kv.wtype){setArr(wtypes,kv.wtype);chipMarks['wtypef']();}
if(kv.whands){setArr(whands,kv.whands);chipMarks['whandsf']();}
if(kv.wdmg){setArr(wdmgs,kv.wdmg);chipMarks['wdmgf']();}
if(kv.acat){setArr(acats,kv.acat);chipMarks['acatf']();}
if(kv.sdeity){setArr(sdeities,kv.sdeity);if(comboSync['sdeity'])comboSync['sdeity']();}
Object.keys(kv).forEach(function(k){
if(k.indexOf('src_')===0){var sec=k.slice(4);
if(!srcF[sec])srcF[sec]=[];
setArr(srcF[sec],kv[k]);
if(comboSync['src:'+sec])comboSync['src:'+sec]();}});
Object.keys(kv).forEach(function(k){
if(k.indexOf('sort_')===0){var sec=k.slice(5);
if(sortState[sec]){var p=kv[k].split(':');
var attr='data-'+p[0];
var th=document.querySelector('.subj-sec[data-sec="'+sec+'"] th[data-sort="'+attr+'"]');
if(th){sortState[sec].attr=attr;
sortState[sec].type=th.getAttribute('data-sorttype')||'num';
sortState[sec].dir=p[1]==='desc'?-1:1;
sortSectionRows(sec);}}}});
if(kv.fsort==='kana')legacySort('feat','data-kana');
if(kv.ssort==='kana')legacySort('spell','data-kana');
if(kv.esort==='kana')legacySort('equipment','data-kana');
if(kv.csort==='level')legacySort('creature','data-clv');
apply();}
if(q)q.addEventListener('input',apply);
if(en)en.addEventListener('change',apply);
Object.keys(sortState).forEach(function(sec){markSortHeads(sec);});
restoreHash();
window.addEventListener('pageshow',function(e){if(e.persisted)restoreHash();});
apply();})();

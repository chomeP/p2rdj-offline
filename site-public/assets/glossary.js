(function(){var input=document.getElementById('gq'),out=document.getElementById('gresults'),count=document.getElementById('gcount');
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function core(s){return String(s).toLowerCase().replace(/[\s〈〉《》【】「」]/g,'');}
var cat='all',hits=null,pageSize=100,shown=0;
var tabs=document.querySelectorAll('#gtabs button');
var moreBtn=document.getElementById('gmore'),allBtn=document.getElementById('gall');
function catOk(r){
 if(cat==='all')return true;
 if(cat==='editor')return r[5]===1;
 if(r[5]===1)return false;
 if(cat==='general')return !r[2];
 return r[2].split(',').indexOf(cat)>=0;}
function runNow(){
 var terms=input.value.trim().split(/\s+/).filter(Boolean).map(core);
 hits=(window.P2RDJ_GLOSSARY||[]).filter(function(r){
  if(!catOk(r))return false;
  var en=core(r[0]),jp=core(r[1]);
  return terms.every(function(t){return en.indexOf(t)>=0||jp.indexOf(t)>=0;});});
 shown=pageSize;render();saveState();}
function render(){
 if(!hits){out.innerHTML='';return;}
 shown=Math.min(shown,hits.length);
 count.textContent=hits.length+' 件'+(shown<hits.length?'（'+shown+'件を表示中）':'');
 var rows=hits.slice(0,shown).map(function(r,i){
  var name=r[4]?'<a href="'+esc(r[4])+'">'+esc(r[1])+'</a>':esc(r[1]);
  var badge=r[5]===1?'<span class="editor-badge">編者判断</span>':'';
  return '<tr'+(i%2===1?' class="zebra"':'')+'><td class="c-en">'+esc(r[0])+'</td><td class="c-name">'+name+badge+'</td><td class="c-meta muted">'+esc(r[3])+'</td></tr>';}).join('');
 out.innerHTML='<table class="idx-table gloss-table"><thead><tr><th>英語名</th><th>日本語名</th><th>カテゴリ</th></tr></thead><tbody>'+rows+'</tbody></table>';
 if(moreBtn)moreBtn.disabled=shown>=hits.length;
 if(allBtn)allBtn.disabled=shown>=hits.length;}
var pills=document.querySelectorAll('#gpills button[data-n]');
pills.forEach(function(b){b.addEventListener('click',function(){
 pageSize=parseInt(b.dataset.n,10)||100;
 pills.forEach(function(x){x.classList.toggle('on',x===b);});
 shown=pageSize;render();});});
if(moreBtn)moreBtn.addEventListener('click',function(){shown+=pageSize;render();});
if(allBtn)allBtn.addEventListener('click',function(){shown=hits?hits.length:0;render();});
/* The glossary data (assets/glossary-data.js) is loaded lazily the
   first time the box is focused or a query is typed, like the
   full-text search index, and keystrokes are debounced. */
var dataState=0,dataWaiters=[];
function ensureData(cb){
 if(window.P2RDJ_GLOSSARY){if(cb)cb();return;}
 if(cb)dataWaiters.push(cb);
 if(dataState)return;
 dataState=1;
 var s=document.createElement('script');
 s.src='assets/glossary-data.js';
 s.onload=function(){dataState=2;var w=dataWaiters;dataWaiters=[];
  w.forEach(function(f){f();});};
 s.onerror=function(){dataState=0;dataWaiters=[];
  count.textContent='対訳表データの読み込みに失敗しました';};
 document.head.appendChild(s);}
var runTimer=null;
function run(){
 if(runTimer)clearTimeout(runTimer);
 runTimer=setTimeout(function(){
  if(window.P2RDJ_GLOSSARY){runNow();return;}
  count.textContent='対訳表を読み込み中…';
  ensureData(function(){runNow();});
 },150);}
function saveState(){
 var h='#cat='+encodeURIComponent(cat);
 var q=input.value.trim();
 if(q)h+='&q='+encodeURIComponent(q);
 history.replaceState(null,'',h);}
function restore(){
 var m=/#cat=([^&]+)(?:&q=([^&]+))?/.exec(location.hash||'');
 if(!m)return;
 var c=decodeURIComponent(m[1]);
 tabs.forEach(function(b){
  var on=b.dataset.cat===c;
  b.classList.toggle('on',on);
  if(on)cat=c;});
 if(m[2])input.value=decodeURIComponent(m[2]);}
tabs.forEach(function(b){b.addEventListener('click',function(){
 cat=b.dataset.cat;
 tabs.forEach(function(x){x.classList.toggle('on',x===b);});
 run();});});
input.addEventListener('focus',function(){ensureData(null);});
input.addEventListener('input',run);
window.addEventListener('pageshow',function(e){if(e.persisted){restore();run();}});
restore();run();})();

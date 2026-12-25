(function(){var input=document.getElementById('q'),out=document.getElementById('results'),count=document.getElementById('count');
function esc(s){return s.replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
var CAT_ALIAS={'呪文':'spell','spell':'spell','spells':'spell','特技':'feat','feat':'feat','feats':'feat','技能':'skill','skill':'skill','skills':'skill','アクション':'action','活動':'action','action':'action','actions':'action','クラス':'class','class':'class','アーキタイプ':'archetype','archetype':'archetype','装備':'equipment','アイテム':'equipment','equipment':'equipment','item':'equipment','items':'equipment','状態':'condition','condition':'condition','conditions':'condition','特性':'trait','trait':'trait','traits':'trait','祖先':'ancestry','出自':'ancestry','ancestry':'ancestry','来歴':'background','background':'background','クリーチャー':'creature','モンスター':'creature','creature':'creature','creatures':'creature'};
function parseQuery(raw){
 var section=[],cats=[],terms=[],phrases=[];
 var toks=raw.match(/"[^"]+"|\S+/g)||[];
 toks.forEach(function(tok){
  if(tok.charAt(0)===':'||tok.charAt(0)==='：'){tok.slice(1).split(/[:：]/).forEach(function(s){if(s)section.push(s.toLowerCase());});}
  else if(tok.charAt(0)==='@'||tok.charAt(0)==='＠'){var key=tok.slice(1);var c=CAT_ALIAS[key]||CAT_ALIAS[key.toLowerCase()];if(c)cats.push(c);else terms.push(key.toLowerCase());}
  else if(tok.length>1&&tok.charAt(0)==='"'&&tok.charAt(tok.length-1)==='"'){var ph=tok.slice(1,-1).trim().toLowerCase();if(ph)phrases.push(ph);}
  else terms.push(tok.toLowerCase());
 });
 return {section:section,cats:cats,terms:terms,phrases:phrases};
}
function sectionOk(p,section){
 if(!section.length)return true;
 var segs=p.t.split('/').map(function(s){return s.toLowerCase();});
 for(var i=0;i+section.length<=segs.length;i++){
  var ok=true;
  for(var j=0;j<section.length;j++){if(segs[i+j]!==section[j]){ok=false;break;}}
  if(ok)return true;
 }
 return false;
}
function runNow(){
 var q=parseQuery(input.value.trim());
 if(!q.section.length&&!q.cats.length&&!q.terms.length&&!q.phrases.length){lastHits=null;curQ=null;count.textContent='';render();return;}
 var hits=[];
 (window.P2RDJ_INDEX||[]).forEach(function(p){
  if(!sectionOk(p,q.section))return;
  var matched=null;
  if(q.cats.length){
   matched=(p.en||[]).filter(function(e){return (e.c||[]).some(function(c){return q.cats.indexOf(c)>=0;});});
   var pageCat=(p.pc||[]).some(function(c){return q.cats.indexOf(c)>=0;});
   if(!matched.length&&!pageCat)return;
   if(!matched.length)matched=p.en||[];
  }
  var t=(p.t+' '+(p.e||'')).toLowerCase(),x=p.x.toLowerCase(),score=0,ok=true;
  q.terms.forEach(function(term){if(t.indexOf(term)>=0)score+=10;else if(x.indexOf(term)>=0)score+=1;else ok=false;});
  q.phrases.forEach(function(ph){if(t.indexOf(ph)>=0)score+=10;else if(x.indexOf(ph)>=0)score+=1;else ok=false;});
  if(!ok)return;
  if(q.cats.length)score+=5;
  hits.push([score,p,matched]);
 });
 hits.sort(function(a,b){return b[0]-a[0]||a[1].t.localeCompare(b[1].t,'ja')});
 lastHits=hits;curQ=q;shown=pageSize;render();
}
/* Default result count: 10 on narrow (phone) viewports, 20 on
   desktop (design review 2026-12-20, P0); the pills below can
   still change it. */
var pageSize=(window.innerWidth&&window.innerWidth<=860)?10:20,
 shown=0,lastHits=null,curQ=null;
var moreBtn=document.getElementById('more'),allBtn=document.getElementById('all');
var CAT_JP={feat:'特技',spell:'呪文',skill:'技能',skill_action:'技能アクション',
 background:'来歴',equipment:'装備・アイテム',condition:'状態',
 creature:'クリーチャー',trait:'特性',class:'クラス',
 archetype:'アーキタイプ',ancestry:'祖先・出自'};
function hlEsc(text,q){
 /* Escape text, wrapping query terms/phrases in <mark>. */
 var pats=(q.phrases||[]).concat(q.terms||[]).filter(Boolean)
  .sort(function(a,b){return b.length-a.length;});
 if(!pats.length)return esc(text);
 var low=text.toLowerCase(),outHtml='',i=0;
 while(i<text.length){
  var hit=-1,hitLen=0;
  for(var k=0;k<pats.length;k++){
   var j=low.indexOf(pats[k],i);
   if(j>=0&&(hit<0||j<hit||(j===hit&&pats[k].length>hitLen))){hit=j;hitLen=pats[k].length;}
  }
  if(hit<0){outHtml+=esc(text.slice(i));break;}
  outHtml+=esc(text.slice(i,hit))+'<mark>'+esc(text.slice(hit,hit+hitLen))+'</mark>';
  i=hit+hitLen;
 }
 return outHtml;
}
function render(){
 if(!lastHits){out.innerHTML='';return;}
 shown=Math.min(shown,lastHits.length);
 count.textContent=lastHits.length+' 件'+(shown<lastHits.length?'（'+shown+'件を表示中）':'');
 out.innerHTML=lastHits.slice(0,shown).map(function(h){var p=h[1],matched=h[2],q=curQ;
  /* Fixed card format (design review 2026-12-20, P0): title,
     one meta line (category / source book / extra heading hits),
     and a snippet of at most ~2 lines with the query terms
     highlighted.  The old format listed up to a dozen matched
     headings and a 220-character snippet, which made results
     five or six lines tall each. */
  var firstTerm=q.terms[0]||q.phrases[0]||'';
  var pos=firstTerm?p.x.toLowerCase().indexOf(firstTerm):-1;
  var raw=pos<0?p.x.slice(0,95):p.x.slice(Math.max(0,pos-30),pos+65);
  var snip=(pos>30?'…':'')+raw.replace(/\s+/g,' ')+(pos>=0&&pos+65<p.x.length?'…':'');
  var link=p.u,title=p.t,meta=[];
  /* Search-term hand-off (design review round 8, 2026-12-23,
     課題3 alternative): the result link carries the searched
     terms as ?q=, before any fragment, so the landing page can
     highlight the matches in its body (see common.js).  Only
     terms and phrases are handed over — section / category
     operators have nothing to highlight. */
  var hq=(q.terms||[]).concat(q.phrases||[]).join(' ');
  var qs=hq?('?q='+encodeURIComponent(hq)):'';
  link=p.u+qs;
  if(matched&&matched.length){
   title=matched[0].n;
   if(matched[0].a)link=p.u+qs+'#'+matched[0].a;
   if(matched[0].c&&CAT_JP[matched[0].c])meta.push(CAT_JP[matched[0].c]);
   if(matched.length>1)meta.push('他'+(matched.length-1)+'件の見出しに一致');
  }else if(p.pc&&p.pc.length&&CAT_JP[p.pc[0]]){meta.push(CAT_JP[p.pc[0]]);}
  if(p.b)meta.push(p.b);
  return '<div class="result"><a href="'+esc(link)+'">'+esc(title)+'</a>'
   +(meta.length?'<div class="r-meta">'+esc(meta.join('・'))+'</div>':'')
   +'<div class="snippet">'+hlEsc(snip,q)+'</div></div>';
 }).join('');
 if(moreBtn)moreBtn.disabled=shown>=lastHits.length;
 if(allBtn)allBtn.disabled=shown>=lastHits.length;
}
var pills=document.querySelectorAll('#pills button[data-n]');
pills.forEach(function(b){b.classList.toggle('on',
 parseInt(b.dataset.n,10)===pageSize);});
pills.forEach(function(b){b.addEventListener('click',function(){
 pageSize=parseInt(b.dataset.n,10)||20;
 pills.forEach(function(x){x.classList.toggle('on',x===b);});
 shown=pageSize;render();});});
if(moreBtn)moreBtn.addEventListener('click',function(){shown+=pageSize;render();});
if(allBtn)allBtn.addEventListener('click',function(){shown=lastHits?lastHits.length:0;render();});
/* The full-text index (assets/search-index.js) is large, so it is
   no longer loaded with the page: it is fetched lazily the first
   time the box is focused or a query is typed, and keystrokes are
   debounced so a phone CPU does not rescan the index per character.
   Until the index arrives, the count line reports the loading. */
var idxState=0,idxWaiters=[];
function ensureIndex(cb){
 if(window.P2RDJ_INDEX){if(cb)cb();return;}
 if(cb)idxWaiters.push(cb);
 if(idxState)return;
 idxState=1;
 var s=document.createElement('script');
 s.src='assets/search-index.js';
 s.onload=function(){idxState=2;var w=idxWaiters;idxWaiters=[];
  w.forEach(function(f){f();});};
 s.onerror=function(){idxState=0;idxWaiters=[];
  count.textContent='検索索引の読み込みに失敗しました';};
 document.head.appendChild(s);}
var runTimer=null;
function run(){
 if(runTimer)clearTimeout(runTimer);
 runTimer=setTimeout(function(){
  if(!input.value.trim()){runNow();return;}
  if(window.P2RDJ_INDEX){runNow();return;}
  count.textContent='検索索引を読み込み中…';
  ensureIndex(function(){runNow();});
 },150);}
input.addEventListener('focus',function(){ensureIndex(null);});
input.addEventListener('input',run);var q0=new URLSearchParams(location.search).get('q');if(q0){input.value=q0;run();}})();

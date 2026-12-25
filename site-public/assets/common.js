(function(){try{var t=localStorage.getItem('p2rdj-theme');if(t)document.documentElement.dataset.theme=t;}catch(e){}
document.addEventListener('DOMContentLoaded',function(){
var b=document.getElementById('theme');
if(b)b.addEventListener('click',function(){var d=document.documentElement;var next=d.dataset.theme==='dark'?'light':'dark';d.dataset.theme=next;try{localStorage.setItem('p2rdj-theme',next)}catch(e){}});
var tg=document.getElementById('toc-toggle');
if(tg)tg.addEventListener('click',function(){document.body.classList.toggle('toc-open');});
// Right-edge TOC tab: open/close the in-page outline panel.  Closing
// is explicit: the tab again, the panel's close button, or a link.
var tab=document.getElementById('toc-tab'),panel=document.getElementById('outline-panel');
function markNow(){if(!panel)return;
panel.querySelectorAll('ul li').forEach(function(li){
var a=li.querySelector('a');
li.classList.toggle('now',!!(a&&location.hash&&a.getAttribute('href')===location.hash));});}
function setPanel(open){if(!panel)return;
panel.classList.toggle('open',open);
if(tab)tab.setAttribute('aria-expanded',open?'true':'false');
if(open)markNow();}
if(tab&&panel){
tab.addEventListener('click',function(){setPanel(!panel.classList.contains('open'));});
panel.addEventListener('click',function(e){if(e.target.tagName==='A')setPanel(false);});
var closeBtn=document.getElementById('outline-close');
if(closeBtn)closeBtn.addEventListener('click',function(){setPanel(false);});
window.addEventListener('hashchange',markNow);}
// Sidebar heading search: the heading index is loaded lazily on first
// focus, then candidates drop down (bold heading word over its grey
// breadcrumb path), as in the PRD Web edition's sidebar.
var sq=document.getElementById('side-q');
if(sq){
var sList=document.getElementById('side-q-list'),sForm=document.getElementById('side-search-form');
var sHeadings=null,sLoading=false,sItems=[],sSel=-1;
function sLoad(){if(sHeadings||sLoading)return;sLoading=true;
var s=document.createElement('script');
s.src=(window.P2RDJ_BASE||'')+'assets/headings.js';
s.onload=function(){sHeadings=window.P2RDJ_HEADINGS||[];sUpdate();};
s.onerror=function(){sHeadings=[];};
document.head.appendChild(s);}
function sUpdate(){
var q=sq.value.trim().toLowerCase();sItems=[];
if(!q||!sHeadings){sList.classList.remove('open');sList.innerHTML='';sSel=-1;return;}
for(var i=0;i<sHeadings.length&&sItems.length<12;i++){
if(sHeadings[i][0].toLowerCase().indexOf(q)>=0)sItems.push(sHeadings[i]);}
sSel=sItems.length?0:-1;sRender();}
function sRender(){
sList.innerHTML='';
sItems.forEach(function(h,i){
var a=document.createElement('a');
a.href=(window.P2RDJ_BASE||'')+h[1];
if(i===sSel)a.className='sel';
var lab=document.createElement('span');lab.className='q-label';lab.textContent=h[0];
var pth=document.createElement('span');pth.className='q-path';
pth.textContent=h[2].split('/').join(' ▶ ');
a.appendChild(lab);a.appendChild(pth);sList.appendChild(a);});
sList.classList.toggle('open',sItems.length>0);}
sq.addEventListener('focus',sLoad);
sq.addEventListener('input',function(){sLoad();sUpdate();});
sq.addEventListener('keydown',function(e){
if(e.key==='ArrowDown'||e.key==='ArrowUp'){
e.preventDefault();
if(!sItems.length)return;
sSel=(sSel+(e.key==='ArrowDown'?1:-1)+sItems.length)%sItems.length;sRender();}
else if(e.key==='Escape'){sList.classList.remove('open');}});
sList.addEventListener('mousedown',function(e){e.preventDefault();});
document.addEventListener('click',function(e){
if(!sForm.contains(e.target))sList.classList.remove('open');});
if(sForm)sForm.addEventListener('submit',function(e){
e.preventDefault();
if(sSel>=0&&sItems[sSel])location.href=(window.P2RDJ_BASE||'')+sItems[sSel][1];});}
// Search-term hand-off (design review round 8, 2026-12-23,
// 課題3 alternative to the single-file edition mage asked for):
// result links on the search page carry the searched terms as
// ?q=<terms>.  On arrival, matches in the page body are wrapped
// in <mark> and — only when the URL has no fragment of its own —
// the first match is scrolled into view.  A fragment always
// wins: when one is present the browser's own jump is left
// completely alone (the marks are still applied).  The query is
// untrusted input: it is only ever compared against text nodes
// and copied into created text nodes, never parsed as HTML.
// The search page itself (it has the #q box) is not a landing
// page and is skipped, as is any page without a <main>.
var hqParam=null;
try{hqParam=new URLSearchParams(location.search).get('q');}catch(e){}
if(hqParam&&!document.getElementById('q')){
var hMain=document.querySelector('main');
var hWords=hqParam.split(/\s+/).filter(Boolean)
 .filter(function(w,i,a){return a.indexOf(w)===i;})
 .sort(function(a,b){return b.length-a.length;});
if(hMain&&hWords.length){
var hLow=hWords.map(function(w){return w.toLowerCase();});
var hWalker=document.createTreeWalker(hMain,NodeFilter.SHOW_TEXT,{
 acceptNode:function(n){
  if(!n.nodeValue||!n.nodeValue.trim())return NodeFilter.FILTER_REJECT;
  var p=n.parentElement;
  if(!p||p.closest('a,script,style,textarea,input,button,mark,nav'))
   return NodeFilter.FILTER_REJECT;
  return NodeFilter.FILTER_ACCEPT;}});
var hNodes=[];
while(hWalker.nextNode())hNodes.push(hWalker.currentNode);
var hMarks=0,hFirst=null,hCap=1000;
hNodes.forEach(function(n){
 if(hMarks>=hCap)return;
 var text=n.nodeValue,low=text.toLowerCase(),frag=null,pos=0;
 while(pos<text.length){
  var hit=-1,hitLen=0;
  for(var k=0;k<hLow.length;k++){
   var j=low.indexOf(hLow[k],pos);
   if(j>=0&&(hit<0||j<hit||(j===hit&&hLow[k].length>hitLen))){
    hit=j;hitLen=hLow[k].length;}}
  if(hit<0)break;
  if(!frag)frag=document.createDocumentFragment();
  if(hit>pos)frag.appendChild(document.createTextNode(text.slice(pos,hit)));
  var mk=document.createElement('mark');
  mk.textContent=text.slice(hit,hit+hitLen);
  frag.appendChild(mk);
  if(!hFirst)hFirst=mk;
  hMarks++;pos=hit+hitLen;
  if(hMarks>=hCap)break;}
 if(frag){
  if(pos<text.length)
   frag.appendChild(document.createTextNode(text.slice(pos)));
  n.parentNode.replaceChild(frag,n);}});
if(hFirst&&!location.hash)hFirst.scrollIntoView({block:'center'});}}
// Anchor marks on content headings (the chain-link mark shown beside
// section headings in the PRD edition), injected at runtime so the
// generated body markup is untouched.  At h4/h5 the mark goes only
// on entry headings (class entry-h, stamped by the converter's
// entry rendering): in-prose subheads at those levels (解説 /
// 作成要件 inside an item's text) get none (design review
// 2026-12-21, 課題5).
var LINK_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
document.querySelectorAll('.content h2[id],.content h3[id],.content h4[id].entry-h,.content h5[id].entry-h').forEach(function(h){
if(h.querySelector('.h-anchor'))return;
var a=document.createElement('a');a.className='h-anchor';a.href='#'+h.id;
a.setAttribute('aria-label','この見出しへのリンク');a.innerHTML=LINK_SVG;
h.insertBefore(a,h.firstChild);});
// Arriving at index.html#toc-... : open the target tree section and its
// ancestors so the jumped-to section is actually visible.  The
// __p2rdjTocJump flag tells the full-contents behaviour below that
// the toggle events fired by these programmatic opens are not a
// reader opening a book, so the deep link still lands on its target.
if(location.hash.indexOf('#toc-')===0){
var el=document.getElementById(decodeURIComponent(location.hash.slice(1)));
if(el){window.__p2rdjTocJump=true;
var n=el;while(n){if(n.tagName==='DETAILS')n.open=true;n=n.parentElement;}
el.scrollIntoView();
setTimeout(function(){window.__p2rdjTocJump=false;},0);}
}
// Index page, full table of contents: the same behaviour as the
// sidebar tree (and the PRD edition's contents) — opening a book
// closes the other books, the opened book moves to the head of the
// contents, and the view scrolls back to the contents heading.
var ft=document.querySelector('.full-toc');
if(ft){
ft.querySelectorAll('details.book-node').forEach(function(d){
d.addEventListener('toggle',function(){
if(!d.open||window.__p2rdjTocJump)return;
ft.querySelectorAll('details.book-node').forEach(function(o){
if(o!==d)o.open=false;});
var first=ft.querySelector('details.book-node');
if(first&&first!==d)ft.insertBefore(d,first);
var head=ft.previousElementSibling;
if(head)head.scrollIntoView({block:'start'});});});}
// Hover preview tooltips: trait-chip links and condition links carry
// data-tip="page_id#anchor"; the summaries live in the single shared
// assets/tooltips.js, loaded lazily on first use.  The popover is
// pointer-events:none and only activates on devices with a real
// hover, so taps and navigation are never disturbed.
var tipPop=null,tipData=null,tipLoading=false,tipTarget=null;
function tipShow(el){
var d=tipData&&tipData[el.getAttribute('data-tip')];
if(!d)return;
/* Tooltip data is {t: excerpt, e: English name}; the English name
   leads as a small muted line (the heading convention), and the
   line is omitted entirely when the target has none (design
   review 2026-12-21, 課題6).  Plain strings are still accepted
   so an older cached tooltips.js cannot break the popover. */
var text=(typeof d==='string')?d:(d.t||'');
var en=(typeof d==='string')?'':(d.e||'');
if(!text&&!en)return;
if(!tipPop){tipPop=document.createElement('div');tipPop.id='tip-pop';
document.body.appendChild(tipPop);}
tipPop.textContent='';
if(en){var es=document.createElement('span');es.className='tip-en';
es.lang='en';es.textContent=en;tipPop.appendChild(es);}
tipPop.appendChild(document.createTextNode(text));
tipPop.classList.add('open');
var r=el.getBoundingClientRect();
var w=tipPop.offsetWidth,h=tipPop.offsetHeight;
var x=Math.min(Math.max(8,r.left),Math.max(8,window.innerWidth-w-8));
var y=r.bottom+8;
if(y+h>window.innerHeight-8)y=Math.max(8,r.top-h-8);
tipPop.style.left=x+'px';tipPop.style.top=y+'px';}
function tipHide(){tipTarget=null;
if(tipPop)tipPop.classList.remove('open');}
function tipEnsure(el){
if(tipData){tipShow(el);return;}
if(tipLoading)return;
tipLoading=true;
var s=document.createElement('script');
s.src=(window.P2RDJ_BASE||'')+'assets/tooltips.js';
s.onload=function(){tipData=window.P2RDJ_TIPS||{};
if(tipTarget)tipShow(tipTarget);};
s.onerror=function(){tipData={};};
document.head.appendChild(s);}
if(window.matchMedia&&matchMedia('(hover: hover)').matches){
document.addEventListener('mouseover',function(e){
var el=e.target.closest?e.target.closest('[data-tip]'):null;
if(el===tipTarget)return;
tipTarget=el;
if(!el){tipHide();return;}
tipEnsure(el);});
document.addEventListener('focusin',function(e){
var el=e.target.closest?e.target.closest('[data-tip]'):null;
if(!el)return;
tipTarget=el;tipEnsure(el);});
document.addEventListener('focusout',tipHide);
window.addEventListener('scroll',tipHide,{passive:true});
document.addEventListener('keydown',function(e){
if(e.key==='Escape')tipHide();});}
else if(window.matchMedia&&matchMedia('(hover: none)').matches){
/* Touch devices: the first tap on a preview link shows its summary
   instead of navigating; a second tap on the same link follows it.
   Tapping anywhere else, or scrolling, dismisses the preview, so
   navigation is never blocked beyond the one preview tap. */
var tipArmed=null;
document.addEventListener('click',function(e){
var el=e.target.closest?e.target.closest('[data-tip]'):null;
if(el&&el.tagName==='A'&&el!==tipArmed){
e.preventDefault();
tipArmed=el;tipTarget=el;tipEnsure(el);
if(tipData)tipShow(el);
return;}
if(el!==tipArmed){tipArmed=null;tipHide();}},true);
window.addEventListener('scroll',function(){tipArmed=null;tipHide();},
{passive:true});}
});})();

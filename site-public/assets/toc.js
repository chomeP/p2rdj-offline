(function(){
function ready(f){if(document.readyState!=='loading')f();else document.addEventListener('DOMContentLoaded',f);}
function init(host,tree){
var base=window.P2RDJ_BASE||'';
var here=decodeURIComponent(location.pathname);
function isCurrent(rel){return here.endsWith('/'+rel);}
// Book order is a pure function of state (mage 2026-12-21):
// the open book — the one being browsed — sits at the head, and
// every other book always keeps its load-time (release) order,
// so closing a book returns it to its own slot instead of
// leaving the order permuted by browsing history.  The reorder
// changes node order only: it never touches a class, attribute
// or style, and no toc rule is order-dependent, so gaps and the
// colour bars cannot drift as the order changes.
function restoreOrder(){
 var ul=host.querySelector(':scope > ul');
 if(!ul)return;
 var kids=Array.prototype.slice.call(ul.children);
 kids.sort(function(a,b){
 var ao=a.classList.contains('toc-open')?0:1;
 var bo=b.classList.contains('toc-open')?0:1;
 if(ao!==bo)return ao-bo;
 return (a._ord||0)-(b._ord||0);});
 kids.forEach(function(li){ul.appendChild(li);});}
function setOpen(li,open){
 if(open)ensureKids(li);
 li.classList.toggle('toc-open',open);
 var chip=li.querySelector(':scope > .toc-row .toc-chip');
 if(chip){chip.setAttribute('aria-expanded',open?'true':'false');
 chip.textContent=open?'：':'…';}
 // Book level is an exclusive accordion (the PRD edition's table
 // of contents behaves this way): opening one book closes the
 // others, so the sidebar never grows into several open books.
 // The opened book sits at the head of the tree and the sidebar
 // scrolls back to the top (the PRD edition's accordion does the
 // same), so the book being browsed is always the first one;
 // restoreOrder() puts every other book back in release order,
 // and closing the open book restores the full release order.
 if(open&&li.classList.contains('toc-top')){
 host.querySelectorAll('.toc-top.toc-open').forEach(function(other){
 if(other!==li)setOpen(other,false);});
 var side=host.closest?host.closest('.sidebar'):null;
 if(side)side.scrollTop=0;}
 if(li.classList.contains('toc-top'))restoreOrder();
 // Section-level exclusivity (design review 2026-12-20, P1):
 // within one book, opening a section closes the other open
 // sections, so a long book (Monster Core above all) never turns
 // into one endless list.
 if(open&&li.classList.contains('lvl1')){
 var sib=li.parentNode?li.parentNode.children:[];
 for(var i=0;i<sib.length;i++){var s=sib[i];
 if(s!==li&&s.classList&&s.classList.contains('toc-branch'))
 setOpen(s,false);}}
}
function ensureKids(li){
 if(li._kidsBuilt||!li._kidsData)return;
 li._kidsBuilt=true;
 var ul=build(li._kidsData,li._kidsLevel);
 li.appendChild(ul);
}
function build(node,level){
 var ul=document.createElement('ul');
 if(level>0)ul.className='toc-kids';
 var seq=node.o;
 if(!seq){seq=(node.d||[]).map(function(_,i){return['d',i];})
  .concat((node.p||[]).map(function(_,i){return['p',i];}));}
 seq.forEach(function(ent){
  if(ent[0]==='d'){
  var d=node.d[ent[1]];
  var li=document.createElement('li');
  li.className='toc-branch lvl'+level+(level===0?' toc-top':'');
  li._node=d[1];
  if(d[1].c)li.style.setProperty('--book-color',d[1].c);
  var row=document.createElement('div');row.className='toc-row';
  var name;
  if(d[1].u){
   name=document.createElement('a');name.className='toc-name';
   name.href=base+d[1].u;
   if(isCurrent(d[1].u)){name.classList.add('current');
   name.setAttribute('aria-current','page');
   li.classList.add('toc-current');}
  }else{
   name=document.createElement('span');name.className='toc-name';}
  name.textContent=d[0];
  name.title=d[0];
  row.appendChild(name);
  // Every branch carries the … chip and starts closed, at every
  // level and whatever its child count (design review 2026-12-21,
  // 課題3-R3): the initial state is one rule — only the path to
  // the current page opens (see findPath below).  The earlier
  // exception (lists of three or fewer children shown in full
  // with no toggle, "toc-fixed") read as a bug — sections the
  // reader never opened standing open — and was the root of the
  // Treasure Vault stuck-open failures, so it is gone entirely.
  // Lazy rendering (design review 2026-12-20, P1): a closed
  // branch's children are not built at all until the branch is
  // first opened; the tree's job is to show where the reader
  // is, and movement belongs to heading search and the indexes.
  li._kidsData=d[1];li._kidsLevel=level+1;li._kidsBuilt=false;
  var chip=document.createElement('button');chip.type='button';
  chip.className='toc-chip';chip.textContent='…';
  chip.setAttribute('aria-expanded','false');
  chip.setAttribute('aria-label',d[0]+'の子項目を開閉');
  row.appendChild(chip);
  li.appendChild(row);
  ul.appendChild(li);}
  else{
  var pg=node.p[ent[1]];
  var li=document.createElement('li');li.className='toc-leaf lvl'+level;
  var a=document.createElement('a');a.href=base+pg[1];a.textContent=pg[0];
  a.title=pg[0];
  if(isCurrent(pg[1])){a.className='current';a.setAttribute('aria-current','page');
  li.classList.add('toc-current');}
  li.appendChild(a);ul.appendChild(li);}});
 return ul;}
host.appendChild(build(tree,0));
// Record the load-time (release) order of the books;
// restoreOrder() keeps every non-open book in this order.
Array.prototype.forEach.call(
 host.querySelector(':scope > ul').children,
 function(li,i){li._ord=i;});
// Book-level guarantee, independent of how the tree data is shaped:
// every book row carries a working chip.  build() already arranges
// this, but the invariant is what the accordion and the click
// handler rely on, so it is enforced here over the finished tree
// rather than trusted to one branch condition while the tree is
// being built.
host.querySelectorAll('.toc-top').forEach(function(li){
 var row=li.querySelector(':scope > .toc-row');
 if(row&&!row.querySelector('.toc-chip')){
 var chip=document.createElement('button');chip.type='button';
 chip.className='toc-chip';chip.textContent='…';
 chip.setAttribute('aria-expanded',
 li.classList.contains('toc-open')?'true':'false');
 var nm=row.querySelector('.toc-name');
 chip.setAttribute('aria-label',
 (nm?nm.textContent:'')+'の子項目を開閉');
 row.appendChild(chip);}});
host.addEventListener('click',function(e){
 var t=e.target;
 if(t.tagName==='A')return;
 if(!t.classList||!(t.classList.contains('toc-chip')||t.classList.contains('toc-name')))return;
 var li=t.closest('.toc-branch');
 if(li)setOpen(li,!li.classList.contains('toc-open'));});
// Open only the path to the current page.  Under lazy rendering
// the current leaf may not exist in the DOM yet, so the path is
// found in the tree data first and each branch on it is opened
// (which builds its children) in turn.
function findPath(node,trail){
 var seq=node.o;
 if(!seq){seq=(node.d||[]).map(function(_,i){return['d',i];})
  .concat((node.p||[]).map(function(_,i){return['p',i];}));}
 for(var i=0;i<seq.length;i++){var ent=seq[i];
 if(ent[0]==='p'){if(isCurrent(node.p[ent[1]][1]))return trail;}
 else{var d=node.d[ent[1]];
 if(d[1].u&&isCurrent(d[1].u))return trail.concat([d[1]]);
 var r=findPath(d[1],trail.concat([d[1]]));
 if(r)return r;}}
 return null;}
var path=findPath(tree,[]);
if(path){var ul=host.querySelector('ul');
 path.forEach(function(nodeData){
 if(!ul)return;
 var target=null;
 for(var i=0;i<ul.children.length;i++){var li=ul.children[i];
 if(li._node===nodeData){target=li;break;}}
 if(!target){ul=null;return;}
 setOpen(target,true);
 ul=target.querySelector(':scope > ul.toc-kids');});
 var cur=host.querySelector('a.current');
 if(cur&&cur.scrollIntoView)cur.scrollIntoView({block:'nearest'});}
}
ready(function(){
var host=document.getElementById('toc-tree');
if(!host)return;
if(window.P2RDJ_TOC_TREE){init(host,window.P2RDJ_TOC_TREE);return;}
var s=document.createElement('script');
s.src=(window.P2RDJ_BASE||'')+'assets/toc-data.js';
s.onload=function(){if(window.P2RDJ_TOC_TREE)init(host,window.P2RDJ_TOC_TREE);};
s.onerror=function(){};
document.head.appendChild(s);
});})();

// The board owns pointer capture, transient DOM and undo history for one React mount.
export function mountBoard(root, source, submit, update, initial, persist) {
const lifecycle = new AbortController()
function listen(target,type,handler,options){
 target.addEventListener(type,handler,{signal:lifecycle.signal,...(options===true?{capture:true}:options)})
}
const hues=['Blue','Purple','Orange','Green','Rose','Teal','Ochre','Indigo']
const colors=['#2464cf','#8645c4','#d45517','#398142','#c9336b','#00837c','#ab7507','#494ba6']
const forms=['square','triangle','diamond','circle','cross','hexagon','star','semicircle']
function ensureIcons(){
 const used=new Set(d.g.map(g=>g.icon))
 for(const g of d.g){
  if(Number.isInteger(g.icon))continue
  let k=0,id
  do{const shape=k%8;id=shape+8*((shape+Math.floor(k/8))%8);k++}while(used.has(id)&&k<64)
  g.icon=k===64&&used.has(id)?d.g.indexOf(g)%64:id
  used.add(g.icon)
 }
}
const iconName=id=>hues[id>>3]+' '+forms[id%8]
function mark(id){
 return '<i class="mark f'+id%8+'" style="--tone:'+colors[id>>3]+'" role="img" aria-label="'+iconName(id)+'"></i>'
}
function identity(j){
 const g=d.g[j]
 return '<span class="identity">'+mark(g.icon)+(g.name?'<span>'+esc(g.name)+'</span>':'')+'</span>'
}
function chipText(j){return identity(j)+'<span class="total">'+d.g[j].a.length+'</span>'}
function preview(j){
 return identity(j)+'<span class="examples">'+d.g[j].a.slice(0,3).map(i=>'<img alt="" src="'+images[i]+'">').join('')+'</span>'
}
function badgeIcons(g){
 return g.slice(0,3).map(v=>mark(v.icon)).join('')+(g.length>3?'+'+(g.length-3):'')
}
function customize(j,id=d.g[j].icon){
 const row=(list,fn)=>list.map((v,k)=>{
  const item=fn(k)
  return '<button aria-label="'+v+'" title="'+v+'" aria-pressed="'+(item===id)+'" data-action="icon '+j+' '+item+'">'+mark(item)+'</button>'
 }).join('')
 const taken=d.g.some((g,k)=>k!==j&&g.icon===id)
 show('<h2>Group icon</h2><p>Shape</p><div class="swatches">'+row(forms,k=>id-id%8+k)+'</div><p>Color</p><div class="swatches">'+row(hues,k=>k*8+id%8)+'</div><p>'+iconName(id)+(taken?' · Already in use':'')+'</p>'+btn('Save icon','saveIcon '+j+' '+id,'on'))
}
const $=id=>root.querySelector('#'+id), board=$('board'),rail=$('rail'),dlg=$('dlg'),filter=$('filter'),images=[]
let d,m,n,sel=[],hist=[],future=[],timer,drag,carry
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),btn=(s,a,c='')=>'<button class="'+c+'" data-action="'+a+'">'+s+'</button>',groups=i=>d.g.filter(g=>g.a.includes(i)),done=i=>d.s.includes(i)||groups(i).length,title=i=>d.t[i]?.[0]||source[i].title||'Study '+(i+1),label=j=>d.g[j].name||iconName(d.g[j].icon),all=()=>Array.from({length:n},(_,i)=>i)
function msg(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2300)}

const historyInset=74
function shared(){
 const cols=Math.max(1,Math.floor(board.clientWidth/182))
 return {g:[],s:[],t:{},z:1,gridZoom:1,x:32,y:historyInset,p:all().map(i=>[i%cols*180,Math.floor(i/cols)*222]),scroll:0,active:-1}
}
function openMode(mode,count){

 m=mode===0?0:1
 if(n!==+count){
  n=+count;sel=[];hist=[];future=[];filter.selectedIndex=0
  d=shared(n,mode)
 }
 render();board.scrollTop=m?d.scroll:0
}
function before(){future=[];hist.push(JSON.stringify(d));if(hist.length>40)hist.shift()}
function change(fn){before();fn();sel=[];dlg.close();render()}
function restore(from,to){
 if(!from.length)return
 to.push(JSON.stringify(d))
 d=JSON.parse(from.pop())
 dlg.close()
 sel=[]
 render()
}
function undo(){restore(hist,future)}
function redo(){restore(future,hist)}
function add(j,ids=sel){if(!ids.length)return;change(()=>{if(j===d.g.length){d.g.push({uid:crypto.randomUUID(),name:'',a:[]});d.active=j}d.g[j].a=[...new Set([...d.g[j].a,...ids])];d.s=d.s.filter(i=>!ids.includes(i))});msg('Added to '+label(j))}
function markReviewed(){
 if(!sel.length||filter.selectedIndex!==1)return
 change(()=>{d.s=[...new Set([...d.s,...sel.filter(i=>!done(i))])]})
}
function pick(i){sel=sel.includes(i)?sel.filter(v=>v!==i):[...sel,i];board.querySelectorAll('[data-pin]').forEach(el=>el.classList.toggle('sel',sel.includes(+el.dataset.pin)));controls()}
function snapshot(){
 const {x,y,z,gridZoom,scroll}=d
 return {
  mode:m,filter:filter.selectedIndex,x,y,z,gridZoom,scroll,
  active:d.g[d.active]?.uid ?? null,
  reviewed:d.s.map(i=>source[i].id),
  positions:source.map(({id},i)=>({id,x:d.p[i][0],y:d.p[i][1],edit:d.t[i]}))
 }
}
function memberships(){
 return d.g.map(g=>({uid:g.uid,name:g.name,icon:g.icon,ids:g.a.map(i=>source[i].id)}))
}
let initialized=false, pending
function save(){
 clearTimeout(pending)
 pending=undefined
 if(initialized && persist)persist(memberships(),snapshot())
}
function saveView(){
 if(persist){
  clearTimeout(pending)
  pending=setTimeout(save,120)
 }
}
function controls(){
 save()
 update({
  mode:m, selected:sel.length, reviewed:all().filter(done).length,
  count:d.g.length, canUndo:!!hist.length, canRedo:!!future.length, unreviewed:filter.selectedIndex===1,
  undo, redo, markReviewed,
  group:()=>add(d.g.length), advance
 })
}
function sourceLink(i,content){
 const url=source[i].url
 return url?'<a href="'+esc(url)+'" target="_blank" rel="noreferrer" draggable="false" title="Open source in a new tab" aria-label="Open source for '+esc(title(i))+'">'+content+'</a>':''
}
function stripPin(i,j){
 const name=esc(title(i)), groupName=esc(label(j))
 const thumbnail='<img draggable=true data-id='+i+' data-src='+j+' src="'+images[i]+'" alt="'+esc(title(i))+'">'
 return '<div class="stripPin">'+(sourceLink(i,thumbnail)||thumbnail)+
 '<div class="stripActions"><button aria-label="Add '+name+' to another group" title="Add to another group" data-action="share '+i+'">+</button>'+
 '<button aria-label="Remove '+name+' from '+groupName+'" title="Remove from this group" data-action="remove '+i+' '+j+'">−</button></div></div>'
}
function stripPicker(i){
 const choices=d.g.map((g,j)=>g.a.includes(i)?'':'<p>'+btn(preview(j),'add '+j+' '+i)+'</p>').join('')
 show('<h2>Add to another group</h2><p>'+esc(title(i))+' will stay in its current groups.</p>'+choices+btn('+ New group','new '+i,'on'))
}
function stripRemove(i,j){
 const name=label(j)
 removePin(j,i)
 msg('Removed from '+name+' · Undo available')
}
const tip=document.createElement('div')
tip.id='membershipTip'
tip.setAttribute('role','group')
tip.hidden=true
root.append(tip)
let activeBadge, hideTimer
function hideGroups(){
 clearTimeout(hideTimer)
 activeBadge?.removeAttribute('aria-controls')
 activeBadge=null
 tip.hidden=true
}
function leaveGroups(){clearTimeout(hideTimer);hideTimer=setTimeout(hideGroups,230)}
function showGroups(badge){
 if(drag||carry||dlg.open)return
 hideGroups()
 const i=Number(badge.closest('[data-pin]').dataset.pin)
 if(!groups(i).length)return
 activeBadge=badge
 badge.setAttribute('aria-controls',tip.id)
 tip.setAttribute('aria-label','Groups for '+title(i))
 const members=groups(i)
 tip.replaceChildren(...members.map(g=>{
  const j=d.g.indexOf(g)
  const row=document.createElement('div'),name=document.createElement('span'),button=document.createElement('button')
  name.innerHTML=identity(j)
  button.textContent='−'
  button.setAttribute('aria-label','Remove from '+label(j))
  button.className='minus'
  button.onclick=()=>{
   before()
   g.a=g.a.filter(id=>id!==i)
   render()

   const next=board.querySelector('[data-pin="'+i+'"] .membership')
   if(next)showGroups(next)
  }
  row.append(name,button)
  return row
 }))
 const more=document.createElement('div'),plus=document.createElement('button')
 const caption=document.createElement('span')
 caption.textContent='Add to group'
 plus.textContent='+'
 plus.setAttribute('aria-label','Add to group')
 plus.className='plus'
 plus.onclick=()=>stripPicker(i)
 more.append(caption,plus)
 tip.append(more)
 const rect=badge.getBoundingClientRect()
 const above=rect.top-16,below=innerHeight-rect.bottom-16
 tip.style.maxHeight=Math.max(above,below)+'px'
 tip.hidden=false
 tip.scrollTop=0
 tip.style.left=Math.max(8,Math.min(rect.left,innerWidth-tip.offsetWidth-8))+'px'
 tip.style.top=(above>=tip.offsetHeight||above>=below?rect.top-tip.offsetHeight-5:rect.bottom+5)+'px'
}
tip.onfocusin=()=>clearTimeout(hideTimer)
tip.onfocusout=e=>{if(!tip.contains(e.relatedTarget))leaveGroups()}
tip.onpointerenter=()=>clearTimeout(hideTimer)
tip.onpointerleave=leaveGroups
listen(board,'pointerover',e=>{
 if(e.target.matches('.membership')&&e.pointerType!=='touch'&&!e.buttons)showGroups(e.target)
})
listen(board,'pointerout',e=>{if(e.target===activeBadge)leaveGroups()})
listen(board,'focusin',e=>{
 if(e.target.matches('.pin:focus-visible')){
  const badge=e.target.querySelector('.membership')
  if(badge)showGroups(badge)
 }
})
listen(board,'focusout',e=>{if(!tip.contains(e.relatedTarget))hideGroups()})
for(const event of ['pointerdown','wheel','scroll','dragstart'])listen(board,event,hideGroups,{capture:true,passive:true})
listen(window,'resize',hideGroups)
listen(window,'blur',hideGroups)
function render(keepTip=false){
if(picker.matches(':popover-open'))picker.hidePopover()
ensureIcons()
board.style.setProperty('--active',d.g[d.active]?colors[d.g[d.active].icon>>3]:'#477b65')
if(keepTip!==true)hideGroups()


board.className=m?'grid':'free';board.classList.toggle('group-open',!!d.g[d.active]);board.style.setProperty('--w',Math.round(164*d.gridZoom)+'px')
board.innerHTML=all().filter(i=>[true,!done(i),groups(i).length>1][filter.selectedIndex]).map(i=>{
let [x,y]=d.p[i],g=groups(i),tag=badgeIcons(g)
return '<div tabindex=0 role=button aria-label="'+esc(title(i))+'" title="'+esc(title(i))+'" draggable="false" data-pin="'+i+'" class="pin '+(!m&&d.z<.55?'tiny ':'')+(d.g[d.active]?.a.includes(i)?'member ':'')+(sel.includes(i)?'sel':'')+'" style="'+(m?'':'left:'+(d.x+x*d.z)+'px;top:'+(d.y+y*d.z)+'px;width:'+160*d.z+'px')+'"><img draggable=false src="'+images[i]+'">'+(tag?'<b class=membership title="">'+tag+'</b>':'')+sourceLink(i,'↗')+'</div>'}).join('')||'<p style="padding:24px">No pins in this view. Choose All pins to return.</p>'
drawRail()
controls()
}
function show(html){hideGroups();dlg.innerHTML='<div style="float:right">'+btn('Close','close')+'</div>'+html;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function group(j){
 const toggle=!dlg.open&&d.active===j
 dlg.close()
 d.active=toggle?-1:j
 render()
 rail.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function renameGroup(input){
 const j=d.active, value=input.value.trim()
 if(!d.g[j]||value===d.g[j].name)return
 before();d.g[j].name=value
 rail.querySelector('[aria-pressed=true]').innerHTML=chipText(j)
 input.placeholder='Name group'
 controls()
}
function drawRail(){
 if(actions.matches(":popover-open"))actions.hidePopover()
 const j=d.active,g=d.g[j],old=rail.querySelector('.lane')
 const offset=old&&+old.dataset.j===j?old.scrollLeft:0
 const scroll=rail.querySelector('.chips')?.scrollLeft||0
 rail.innerHTML=(g?'<div class="tray"><div class="tools"><div class="groupTitle"><button class="iconEdit" aria-label="Change group icon" title="Change group icon" data-action="icon '+j+'">'+mark(g.icon)+'</button><input id="rename" aria-label="Group name" placeholder="Name group" value="'+esc(g.name)+'"></div><div>'+btn('Select pins','members')+'</div></div><div class="lane" data-j="'+j+'">'+g.a.map(i=>stripPin(i,j)).join('')+'<span class="target">Drop pins here</span></div>'+btn('×','group '+j,'closeStrip')+'</div>':'')+
 (d.g.length?'<div class="chips">'+d.g.map((v,k)=>'<div class="groupPair"><button class="chip" data-j="'+k+'" aria-pressed="'+(j===k)+'" data-action="group '+k+'">'+chipText(k)+'</button><button class="more" aria-label="Actions for '+esc(label(k))+'" title="Group actions" popovertarget="groupActions" data-action="actions '+k+'">•••</button></div>').join('')+'</div>':'')
 if(g){
  rail.querySelector('.lane').scrollLeft=offset
  rail.querySelector('.closeStrip').setAttribute('aria-label','Collapse filmstrip')
  $('rename').onchange=e=>renameGroup(e.target)
  $('rename').onkeydown=e=>{
   if(e.key==='Escape')e.target.value=g.name
   if(['Escape','Enter'].includes(e.key))e.target.blur()
  }
 }
 if(d.g.length)rail.querySelector('.chips').scrollLeft=scroll
}
function selectMembers(){sel=d.g[d.active].a.slice();filter.selectedIndex=0;render()}
const actions=document.createElement('div')
actions.id='groupActions'
actions.setAttribute('popover','auto')
root.append(actions)
function prepareActions(trigger,j){
 const r=trigger.getBoundingClientRect()
 actions.style.left=Math.max(6,Math.min(innerWidth-196,r.right-190))+'px'
 actions.style.bottom=(innerHeight-r.top+6)+'px'
 actions.innerHTML=''
 for(const [name,run] of [
  ['Rename',()=>{if(d.active!==j)group(j);$('rename').select()}],
  ['Change icon',()=>customize(j)],
  ['Remove group…',()=>confirmRemoval(j)]
 ]){
  const b=document.createElement('button')
  b.textContent=name
  b.onclick=()=>{actions.hidePopover();run()}
  actions.append(b)
 }
}
function confirmRemoval(j){
 const target=d.g[j], box=document.createElement('dialog')
 box.className='removal'
 box.setAttribute('aria-labelledby','removeHeading')
 box.innerHTML='<h2 id="removeHeading">Remove group?</h2>'+mark(target.icon)+' '+esc(label(j))+' · '+target.a.length+' pin'+(target.a.length===1?'':'s')+'<p>All pins will stay on your board and in any other groups they belong to.</p><div><button autofocus>Cancel</button><button class="danger">Remove group</button></div>'
 root.append(box)
 box.onclose=()=>box.remove()
 box.querySelector('button').onclick=()=>box.close()
 box.querySelector('.danger').onclick=()=>{
  box.close()
  if(d.g[j]===target)removeGroup(j)
 }
 box.showModal()
}
function removeGroup(j){
 change(()=>{
  d.g.splice(j,1)
  if(d.active===j)d.active=-1
  else if(d.active>j)d.active--
 })
}
function removePin(j,i){change(()=>{d.g[j].a=d.g[j].a.filter(v=>v!==i)})}
function dropTarget(e){return document.elementFromPoint(e.clientX,e.clientY)?.closest('#rail [data-j]')}
function clearDrops(){rail.querySelectorAll('.over').forEach(el=>el.classList.remove('over'))}
const picker=document.createElement('div')
picker.id='groupPicker'
picker.popover='auto'
picker.setAttribute('role','group')
picker.setAttribute('aria-label','Choose a group')
root.append(picker)
function choose(trigger){
 const rect=trigger.getBoundingClientRect()
 picker.style.left=Math.max(8,Math.min(rect.left,innerWidth-228))+'px'
 picker.style.bottom=(innerHeight-rect.top+8)+'px'
 picker.style.maxHeight=Math.max(0,rect.top-16)+'px'
 picker.replaceChildren(...d.g.map((g,j)=>{
  const row=document.createElement('button')
  row.disabled=sel.every(i=>g.a.includes(i))
  row.setAttribute('aria-label',(row.disabled?'Already in ':'Add to ')+label(j))
  row.innerHTML=identity(j)+'<span class="symbol">'+(row.disabled?'✓':'+')+'</span>'
  row.onclick=()=>add(j)
  return row
 }))
 picker.scrollTop=0
}
function help(){show('<h2>Friday Studies</h2><p>Canvas and Contact sheet share groups and review progress. '+(persist?'Progress saves in this browser.':'This simulation resets on reload.')+'</p><p>Click pins to select them. In Contact sheet, select related pins anywhere in the grid. Press G to group the selection. Each group gets a color and shape. Click its icon in the filmstrip to customize it. Only groups chosen for narrowing need names. Add to group shares pins between groups. Use ↗ to open a pin’s source in a new tab. Press Escape to clear the selection.</p><p>Moving a pin is exploratory. Grouping a pin counts it once. To finish without grouping a pin, select it in Unreviewed and choose Mark reviewed. Open a group to rename, reorder or remove members.</p><p>On Canvas, pinch to zoom around your pointer or fingertips. Drag across pins to select and Shift-drag to add. Drag a selected pin to move the selection. Pan with two-finger scrolling, middle-drag or Space + drag. Click a group below to toggle its filmstrip. Drag pins into it or use Add to group. Drag thumbnails to reorder. Click the name to edit it.</p>')}
function zoom(mult){if(m){d.gridZoom=mult?Math.max(.55,Math.min(2,d.gridZoom*mult)):1;render();return}let old=d.z,w=board.clientWidth,h=board.clientHeight
if(!mult&&!m){let xs=d.p.map(p=>p[0]),ys=d.p.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys);d.z=Math.min((w-40)/(Math.max(...xs)-x+160),(h-historyInset-20)/(Math.max(...ys)-y+200));d.x=20-x*d.z;d.y=historyInset-y*d.z}
else{d.z=mult?Math.max(m?.55:.05,Math.min(m?2:4,d.z*mult)):1;d.x=w/2+(d.x-w/2)*d.z/old;d.y=h/2+(d.y-h/2)*d.z/old}render()}
filter.onchange=()=>{sel=[];render()}
let space=false,frame=0
function panTo(x,y){
 d.x=x; d.y=y; saveView()
 if(!frame)frame=requestAnimationFrame(()=>{
  frame=0
  if(m)return
  for(const el of board.querySelectorAll('[data-pin]')){
   const [u,v]=d.p[el.dataset.pin]
   el.classList.toggle('tiny',d.z<.55)
   el.style.width=160*d.z+'px'
   el.style.left=(d.x+u*d.z)+'px'
   el.style.top=(d.y+v*d.z)+'px'
  }
 })
}
let safariScale=0
const fingers=new Map()
function zoomAt(factor,x,y,oldX=x,oldY=y){
 if(!Number.isFinite(factor)||factor<=0)return
 const rect=board.getBoundingClientRect(),old=d.z
 d.z=Math.max(.05,Math.min(4,old*factor))
 panTo(x-rect.left-(oldX-rect.left-d.x)*d.z/old,
       y-rect.top-(oldY-rect.top-d.y)*d.z/old)
}
function pair(){
 const [a,b]=fingers.values()
 return [(a.x+b.x)/2,(a.y+b.y)/2,Math.hypot(a.x-b.x,a.y-b.y)]
}
listen(board,'pointerdown',e=>{
 if(m||e.pointerType!=='touch')return
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 if(fingers.size<2)return
 finishGesture(null,true)
 for(const id of fingers.keys())board.setPointerCapture(id)
 e.stopImmediatePropagation()
},true)
listen(window,'pointermove',e=>{
 if(!fingers.has(e.pointerId))return
 const prev=fingers.size===2?pair():null
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 if(m||!prev)return
 const [x,y,len]=pair()
 if(prev[2]>1&&len>1)zoomAt(len/prev[2],x,y,prev[0],prev[1])
},true)
for(const type of ['pointerup','pointercancel'])listen(window,type,e=>fingers.delete(e.pointerId),true)
listen(window,'blur',()=>{fingers.clear();safariScale=0})
// Safari delivers native trackpad gestures with cumulative scale.
for(const type of ['gesturestart','gesturechange','gestureend']){
 listen(board,type,e=>{
  if(m)return
  e.preventDefault()
  if(type==='gestureend'){safariScale=0;return}
  if(fingers.size||drag)return
  if(type==='gesturestart'){safariScale=e.scale||1;return}
  if(!safariScale)return
  const rect=board.getBoundingClientRect()
  const valid=e.clientX>=rect.left&&e.clientX<=rect.right&&e.clientY>=rect.top&&e.clientY<=rect.bottom
  zoomAt(e.scale/safariScale,valid?e.clientX:rect.left+rect.width/2,valid?e.clientY:rect.top+rect.height/2)
  safariScale=e.scale||1
 },{passive:false})
}
listen(board,'wheel',e=>{
 if(m||e.metaKey&&!e.ctrlKey)return
 e.preventDefault()
 if(drag||safariScale||fingers.size>1)return
 const unit=e.deltaMode===1?16:e.deltaMode===2?board.clientHeight:1
 if(e.ctrlKey)return zoomAt(Math.exp(-e.deltaY*unit*.01),e.clientX,e.clientY)
 const sideways=e.shiftKey&&!e.deltaX
 panTo(d.x-unit*(sideways?e.deltaY:e.deltaX),d.y-unit*(sideways?0:e.deltaY))
},{passive:false})
function hand(on){space=on;board.classList.toggle('hand',on)}
listen(window,'keyup',e=>{if(e.code==='Space')hand(false)})
board.onpointerdown=e=>{
 if(drag||e.button>1)return
 if(m&&(e.button||e.pointerType==="touch"||!e.target.closest("[data-pin]")))return
 const pan=!m&&(space||e.button===1)
 if(e.target.closest('a')||(!pan&&e.target.closest('button')))return
 e.preventDefault()
 if(document.activeElement!==document.body)document.activeElement.blur()
 const pin=e.target.closest('[data-pin]'), rect=board.getBoundingClientRect()
 const list=[...board.querySelectorAll('[data-pin]')]
 drag={id:e.pointerId,pan,pin,list,x:e.clientX,y:e.clientY,a:d.x,b:d.y,rect,initial:sel.slice(),add:e.shiftKey}
 if(pan)board.classList.add('panning')
 else if(pin)drag.moving=sel.includes(+pin.dataset.pin)?list.filter(el=>sel.includes(+el.dataset.pin)):[pin]
 else{
  drag.box=document.createElement('div')
  drag.box.className='marquee'
  board.append(drag.box)
  drag.bounds=list.map(el=>el.getBoundingClientRect())
 }
 board.setPointerCapture(e.pointerId)
}
board.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const {x,y,a,b,rect,pan,pin,moving,box,bounds,list}=drag
 const dx=e.clientX-x,dy=e.clientY-y
 if(!drag.go&&Math.hypot(dx,dy)<4)return
 drag.go=true
 if(pan)return panTo(a+dx,b+dy)
 if(pin){
  clearDrops();dropTarget(e)?.classList.add('over')
  if(m||dropTarget(e)){
   if(!drag.ghost){
    drag.ghost=document.createElement('img')
    drag.ghost.src=images[+pin.dataset.pin]
    drag.ghost.className='dragPreview'
    root.append(drag.ghost)
   }
   drag.ghost.style.transform='translate('+(e.clientX+8)+'px,'+(e.clientY-42)+'px)'
   if(m)return
  }else{drag.ghost?.remove();drag.ghost=null}
  for(const el of moving){el.style.transform='translate('+dx+'px,'+dy+'px)';el.style.zIndex=3}
  return
 }
 const l=Math.min(x,e.clientX),t=Math.min(y,e.clientY),r=l+Math.abs(dx),bott=t+Math.abs(dy)
 Object.assign(box.style,{left:l-rect.left+'px',top:t-rect.top+'px',width:r-l+'px',height:bott-t+'px'})
 const found=new Set(drag.add?drag.initial:[])
 bounds.forEach((q,i)=>{if(q.right>l&&q.left<r&&q.bottom>t&&q.top<bott)found.add(+list[i].dataset.pin)})
 sel=[...found]
 list.forEach(el=>el.classList.toggle('sel',found.has(+el.dataset.pin)))
}
function finishGesture(e,cancel=false){
 if(!drag||e&&drag.id!==e.pointerId)return
 if(!cancel)board.onpointermove(e)
 const {id,pin,pan,initial,moving,go,x,y,add:extend,box}=drag
 drag.ghost?.remove();drag=null;box?.remove();board.classList.remove('panning')
 if(board.hasPointerCapture(id))board.releasePointerCapture(id)
 if(pan){return}
 if(cancel)sel=initial
 else if(pin&&!go)return pick(+pin.dataset.pin)
 else if(pin){
  const target=dropTarget(e)
  if(target)return add(+target.dataset.j,moving.map(el=>+el.dataset.pin))
  if(m){clearDrops();return}
  before()
  for(const el of moving){
   const pos=d.p[el.dataset.pin]
   pos[0]+=(e.clientX-x)/d.z;pos[1]+=(e.clientY-y)/d.z
  }
 }else if(!go&&!extend)sel=[]
 render()
}
board.onpointerup=e=>finishGesture(e)
board.onpointercancel=board.onlostpointercapture=e=>finishGesture(e,true)
listen(window,'blur',()=>{hand(false);finishGesture(null,true)})
board.onclick=e=>{let t=e.target.closest('[data-pin]');if(!e.target.closest("button,a")&&m&&t&&(e.pointerType==="touch"||e.detail===0))pick(+t.dataset.pin)}
root.ondragstart=e=>{let t=e.target.closest('[data-pin],[data-id]');if(!t)return;let i=+(t.dataset.pin??t.dataset.id);carry={ids:t.dataset.pin&&sel.includes(i)?sel:[i],src:+t.dataset.src};e.dataTransfer.setData('text/plain',String(i))}
rail.ondragover=e=>{let t=e.target.closest('[data-j]');if(t&&carry){e.preventDefault();t.classList.add('over')}}
rail.ondragleave=e=>e.target.closest('[data-j]')?.classList.remove('over')
rail.ondrop=e=>{e.preventDefault();let t=e.target.closest('[data-j]');if(!t||!carry)return;let j=+t.dataset.j,{ids,src}=carry;carry=null;clearDrops();if(src===j){const image=e.target.closest('.stripPin')?.querySelector('img')
let dest=image?+image.dataset.id:NaN;
if(image&&e.clientX>image.getBoundingClientRect().left+image.width/2)dest=d.g[j].a[d.g[j].a.indexOf(dest)+1]??NaN;
if(dest!==ids[0])change(()=>{let g=d.g[j];g.a=g.a.filter(i=>!ids.includes(i));g.a.splice(isNaN(dest)?g.a.length:g.a.indexOf(dest),0,...ids)})}else add(j,ids)}
root.ondragend=()=>{carry=null;root.querySelectorAll('.over').forEach(t=>t.classList.remove('over'))}
listen(window,'keydown',e=>{
 if(root.hidden || (e.target!==document.body && !root.contains(e.target)))return
 if(root.querySelector('.removal[open]')||picker.matches(':popover-open')||actions.matches(':popover-open')||e.target.closest('.more')&&e.code==='Space')return
 if(e.target.tagName==="INPUT")return
 if(e.key==='Escape'&&activeBadge){hideGroups();return}
 if(tip.contains(e.target)&&e.key!=='Escape')return
 if(!m&&!dlg.open&&e.code==='Space'&&!e.metaKey&&!e.ctrlKey){e.preventDefault();hand(true);return}
 if(drag){if(e.key==='Escape')finishGesture(null,true);return}
 if(dlg.open||e.target.tagName==='SELECT')return;if(e.key==='Escape'){sel=[];render()}if(e.key==='Enter'&&e.target.dataset.pin)pick(+e.target.dataset.pin);if(e.metaKey||e.ctrlKey){if(e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}return}if(e.key==='g')add(d.g.length)})
board.onscroll=()=>{if(m){d.scroll=board.scrollTop;saveView()}}

function advance(){
 if(!d.g.some(g=>g.a.length))return msg('Group at least one pin to continue.')
 const count=all().filter(i=>!groups(i).length).length
 if(!count)return submitGroups()
 show('<h2>'+count+(count===1?' pin is':' pins are')+' still ungrouped</h2><p>These pins will stay on the board and skip narrowing.</p>'+btn('Keep sorting','close')+' '+btn('Continue anyway','submit','on'))
}
function submitGroups(){
 dlg.close()
 clearTimeout(pending)
 submit(memberships().filter(g=>g.ids.length),snapshot())
}
function fallback(i){
 const lines=(source[i].title.match(/.{1,17}/gu)||[]).slice(0,6)
 const text=lines.map((line,k)=>'<text x="16" y="'+(42+k*23)+'">'+esc(line)+'</text>').join('')
 return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="210"><rect width="100%" height="100%" fill="#e6e5dc"/><g font-family="Arial" fill="#252620">'+text+'</g></svg>')
}
listen(root,'error',e=>{
 const img=e.target
 if(!(img instanceof HTMLImageElement))return
 const i=source.findIndex(p=>p.image===img.getAttribute('src'))
 if(i>=0)img.src=images[i]=fallback(i)
},true)

listen(root,'click',event=>{
 const button=event.target.closest('[data-action]')
 if(!button)return
 const [action,...args]=button.dataset.action.split(' ')
 const [i,j]=args.map(Number)
 switch(action){
  case 'icon': return customize(i,j)
  case 'saveIcon': return change(()=>d.g[i].icon=j)
  case 'share': return stripPicker(i)
  case 'remove': return stripRemove(i,j)
  case 'add': return add(i,j===undefined?sel:[j])
  case 'new': return add(d.g.length,[i])
  case 'close': return dlg.close()
  case 'group': return group(i)
  case 'choose': return choose(button)
  case 'actions': return prepareActions(button,i)
  case 'members': return selectMembers()
  case 'submit': return submitGroups()
 }
})
source.forEach((p,i)=>images.push(p.image?.startsWith('https://')?esc(p.image):fallback(i)))
n=source.length
d=shared()
const index=new Map(source.map((p,i)=>[p.id,i]))
const indices=ids=>ids.filter(id=>index.has(id)).map(id=>index.get(id))
d.g=initial.groups.map(g=>({uid:g.uid,name:g.name,icon:g.icon,a:indices(g.ids)}))
const layout=initial.layout
if(layout){
 const {x,y,z,gridZoom,scroll}=layout
 Object.assign(d,{x,y,z,gridZoom,scroll,s:indices(layout.reviewed),active:d.g.findIndex(g=>g.uid===layout.active)})
 filter.selectedIndex=layout.filter
 const positions=new Map(layout.positions.map(p=>[p.id,p]))
 let bottom=0
 for(const p of positions.values())bottom=Math.max(bottom,p.y+222)
 source.forEach(({id},i)=>{
  const saved=positions.get(id)
  if(saved){
   d.p[i]=[saved.x,saved.y]
   if(saved.edit)d.t[i]=saved.edit
  }else d.p[i][1]+=bottom
 })
}
openMode(layout?.mode ?? 0,n)
initialized=true
listen(window,'pagehide',()=>{if(pending)save()})
return {
 help, zoom, save, mode:index=>openMode(index,n),
 syncNames(names){
  for(const g of d.g)g.name=names.get(g.uid)??g.name
  render()
 },
 destroy(){
  clearTimeout(pending)
  lifecycle.abort()
  clearTimeout(timer)
  clearTimeout(hideTimer)
  cancelAnimationFrame(frame)
  drag?.ghost?.remove()
  tip.remove()
  picker.remove()
  actions.remove()
  root.querySelectorAll('.removal').forEach(el=>el.remove())
  root.ondragstart=root.ondragend=null
  board.onpointerdown=board.onpointermove=board.onpointerup=board.onpointercancel=board.onlostpointercapture=board.onclick=board.onscroll=null
  rail.ondragover=rail.ondragleave=rail.ondrop=filter.onchange=null
 }
}
}

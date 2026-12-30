const album=$('album'),strip=$('strip'),track=$('track'),cardEditor=$('cardEditor');
const chosen=new Set();
// Decode the shared print sheet before the first fold needs to be composited.
const printSheet=new Image();
printSheet.src='典藏室/prints.png';
printSheet.decode().catch(()=>{});
let sentToExhibition=false;
let pages=[],cards=[],page=0,book,key,source,selecting=false,busy=false,editing=-1;
let pw,ph,pitch,origin,offset,swipe,toastTimer,flip=0,sending=false;
function albumMessage(text){
  clearTimeout(toastTimer);
  $('albumToast').hidden=false;
  $('albumToast').textContent=text;
  toastTimer=setTimeout(()=>$('albumToast').hidden=true,2600);
}
function makePages(){
  track.replaceChildren();
  pages=[];
  track.style.setProperty('--shell-color',tones[colorOf(book)]);
  const count=cards.length+1;
  for(let i=0;i<count;i++){
    const c=cards[i],leaf=document.createElement('article');
    leaf.className='fold';
    leaf.dataset.idx=i;
    if(c){
      leaf.innerHTML='<div class="turn"><div class="side front"><button class="face"><span class="picture"></span></button><button class="caption"><strong></strong><time></time></button><span class="seal">藏</span></div><div class="side back"><button class="face"><strong></strong><span class="memo"></span></button><button class="caption"><span></span><time></time></button><span class="seal">藏</span></div></div><button class="pickCard" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg></button>';
      const picture=leaf.querySelector('.picture');
      if(c.record&&!c.record.photos.length&&c.record.print==null){
        leaf.classList.add('written');
        picture.textContent=c.record.text||c.title;
        const day=new Date(c.record.created);
        leaf.querySelector('.front time').textContent=(day.getMonth()+1)+' 月 '+day.getDate()+' 日　星期'+'日一二三四五六'[day.getDay()];
      }else paintCover(picture,c.cover);
      if(i===0||i===cards.length-1){
        const edge=document.createElement('i');
        edge.className='caseEdge'+(i===0?' firstEdge':'')+(i===cards.length-1?' lastEdge':'');
        edge.setAttribute('aria-hidden','true');
        leaf.append(edge);
      }
      const sleeve=document.createElement('div');
      sleeve.className='pocket';
      sleeve.setAttribute('aria-hidden','true');
      leaf.append(sleeve);
      leaf.querySelectorAll('strong').forEach(el=>el.textContent=c.title);
      leaf.querySelectorAll('time').forEach(el=>{if(!el.textContent)el.textContent=c.date});
      leaf.querySelector('.memo').textContent=c.note||'暂无备注';
      leaf.querySelector('.back .caption span').textContent=book.name;
      leaf.querySelectorAll('.face').forEach(el=>el.setAttribute('aria-label',c.title+(parent===window?'，点击翻面':'，取出卡片')));
      leaf.querySelector('.back').inert=true;
      leaf.querySelector('.pickCard').setAttribute('aria-label','选择「'+c.title+'」');
    }else{
      leaf.innerHTML='<button class="face add"><svg viewBox="0 0 24 24"><path d="M12 3v18M3 12h18"/></svg>添加藏品</button>';
    }
    pages.push(leaf);
    track.append(leaf);
  }
  $('albumCount').textContent=cards.length+' 件藏品';
  updateSelection();
}
function updateSelection(){
  album.classList.toggle('selecting',selecting);
  $('multi').hidden=!cards.length;
  $('multi').textContent=selecting?'取消多选':'多选';
  $('send').hidden=!chosen.size && (!sentToExhibition||selecting);
  $('send').textContent=chosen.size?'送展 '+chosen.size+' 件':'前往布展';
  for(const [i,p] of pages.entries()){
    p.classList.toggle('chosen',chosen.has(i));
    p.querySelector('.pickCard')?.setAttribute('aria-pressed',String(chosen.has(i)));
    if(!cards[i])p.firstChild.disabled=selecting;
  }
}
function toggleCard(i){
  if(!cards[i]||sending)return;
  selecting=true;
  if(chosen.has(i))chosen.delete(i);else chosen.add(i);
  updateSelection();
}
$('multi').onclick=()=>{
  if(sending)return;
  selecting=!selecting;
  chosen.clear();
  updateSelection();
};
$('send').onclick=async()=>{
  if(!chosen.size&&sentToExhibition&&!sending){
    if(parent!==window)parent.postMessage({roomExit:'show'},'*');
    else{
      const pick=new URLSearchParams(location.hash.slice(1)).get('pick')??'free';
      location.href='展览动线/折面-手机.html#pick='+encodeURIComponent(pick);
    }
    return;
  }
  if(sending||!chosen.size)return;
  sending=true;
  $('send').disabled=true;
  const selectedCards=cards.flatMap((c,i)=>chosen.has(i)?[{...c,sourceId:key+'/'+i}]:[]);
  try{
    await collectionDB.send(book.name,selectedCards);
    sentToExhibition=true;
    albumMessage('已送展 '+selectedCards.length+' 件');
    chosen.clear();selecting=false;
    updateSelection();
  }catch{albumMessage('送展失败，请检查本地存储空间')}
  finally{sending=false;$('send').disabled=false}
};
// Each folded panel starts at the projected right edge of the previous one.
function foldAt(i,x,f){
  const sign=i%2===0?1:-1;
  const angle=(90-80*f)*sign;
  const tilt=1.85*sign;
  const advance=pw*Math.cos(angle*Math.PI/180);
  const delta=advance*Math.tan(tilt*Math.PI/180);
  return {advance,transform:'translate3d('+x+'px,'+(-delta/2)+'px,0) skewY('+tilt+'deg) rotateY('+angle+'deg)'};
}
function arrange(){
  let x=0;
  pages.forEach((p,i)=>{
    const hinge=foldAt(i,x,1);
    p.style.visibility='';
    p.style.transform=hinge.transform;
    x+=hinge.advance-.45;
  });
}
function positionFor(i){
  // Keep every stop distinct, with the first and last folds against opposite margins.
  const travel=Math.max(0,pages.length*pitch+2*origin-strip.clientWidth);
  return origin-i*travel/Math.max(1,pages.length-1);
}
function locate(x,smooth=false){
  offset=x;
  track.style.transition=smooth&&!reduced.matches?'transform 340ms cubic-bezier(.18,.78,.24,1)':'none';
  track.style.transform='translate3d('+x+'px,0,0)';
}
function goPage(index,smooth=true){
  page=clamp(index,0,pages.length-1);
  const viewport=strip.clientWidth;
  locate(positionFor(page),smooth);
  $('prevPage').disabled=page===0;
  $('nextPage').disabled=page===pages.length-1;
  $('pageNum').value=unit(page+1)+' / '+unit(pages.length);
  pages.forEach((p,i)=>{
    const left=i*pitch+offset;
    const inView=left>=-1 && left+pitch<=viewport+1;
    p.inert=left+pitch<0||left>viewport;
    p.classList.toggle('current',i===page);
    for(const btn of p.querySelectorAll('button'))btn.tabIndex=inView?0:-1;
  });
}
function fitPages(){
  if(!strip.clientWidth||!strip.clientHeight||withdrawn)return;
  pw=Math.round(Math.min(strip.clientWidth*.774,strip.clientHeight*.595,365));
  ph=Math.round(pw*1.51);
  pitch=pw*Math.cos(Math.PI/18)-.45;
  origin=Math.max(strip.clientWidth*.055,(strip.clientWidth-pitch*Math.min(pages.length,Math.max(1,Math.floor(strip.clientWidth*.9/pitch))))/2);
  if(pages.length*pitch>strip.clientWidth*.94&&strip.clientWidth>680)origin=strip.clientWidth*.062;
  track.style.setProperty('--pw',pw+'px');
  track.style.setProperty('--ph',ph+'px');
  arrange();goPage(page,false);
}
new ResizeObserver(()=>{if(album.open&&!busy&&pages.length)fitPages()}).observe(strip);
async function unfold(reverse=false){
  if(reduced.matches){arrange();return}
  const first=Math.max(0,Math.floor(-offset/pitch));
  const last=Math.min(pages.length,Math.ceil((strip.clientWidth-offset)/pitch)+1);
  const duration=360+(last-first-1)*74;
  pages.forEach((p,i)=>p.style.visibility=i<first||i>=last?'hidden':'');
  // Sample the linked hinges once. The compositor can run the transforms without layout.
  const frames=Array.from({length:last-first},()=>[]);
  const steps=Math.ceil(duration/16);
  for(let k=0;k<=steps;k++){
    const t=k/steps;
    let x=first*pitch;
    if(reverse)x+=(origin-offset-x)*t*t*(3-2*t);
    for(let i=first;i<last;i++){
      const u=clamp(((reverse?1-t:t)*duration-(i-first)*74)/360,0,1);
      const f=u===1?1:1-Math.exp(-5.8*u)*Math.cos(6*u);
      const hinge=foldAt(i,x,f);
      frames[i-first].push({transform:hinge.transform});
      x+=Math.max(0,hinge.advance-.45);
    }
  }
  const animations=frames.map((keys,j)=>pages[first+j].animate(keys,{duration,fill:'both'}));
  await Promise.all(animations.map(a=>a.finished));
  if(reverse)track.style.visibility='hidden';
  else arrange();
  for(const a of animations)a.cancel();
}
let shell;
async function fly(reverse){
 const r=source.getBoundingClientRect(),s=strip.getBoundingClientRect();
 if(reduced.matches){source.classList.toggle('from-shelf',!reverse);return}
 const depth=ph*43/161;
 if(!reverse){
   shell=document.createElement('div');
   shell.id='shell';
   shell.innerHTML='<div class="board"></div><div class="binding"></div><div class="lid"></div>';
   shell.style.cssText='--depth:'+depth+'px;--tone:'+tones[colorOf(book)]+';left:'+origin+'px;top:'+(s.top+(s.height-ph)/2)+'px;width:'+pitch+'px;height:'+ph+'px';
   shell.classList.toggle('dark',source.classList.contains('dark'));
   shell.querySelector('.binding').textContent=book.name;
   shell.querySelector('.lid').dataset.name=book.name;
   album.append(shell);
   source.classList.add('from-shelf');
 }
 const scale=r.height/ph,dx=r.left-origin,dy=r.top+r.height/2-s.top-s.height/2;
 const path=[
  {transform:'translate('+dx+'px,'+dy+'px) scale('+scale+') rotateY(90deg)'},
  {transform:'translate('+dx+'px,'+(dy-22)+'px) scale('+scale*1.23+') rotateY(81deg) rotateZ(-3deg)',offset:.32},
  {transform:'translate(0,-4px) scale(1.012) rotateY(-2deg)',offset:.88},
  {transform:'translate(0,0) scale(1) rotateY(0deg)'}
 ];
 const swing=[{transform:'perspective(1400px) translateZ(var(--depth)) rotateY(0deg)'},{transform:'perspective(1400px) translateZ(var(--depth)) rotateY(-169deg)'}];
 const play=(el,frames,duration)=>el.animate(frames,{duration,fill:'both',direction:reverse?'reverse':'normal',easing:'cubic-bezier(.31,.11,.16,1)'}).finished;
 if(!reverse){
   await play(shell,path,470);
   await play(shell.querySelector('.lid'),swing,355);
   shell.style.zIndex='0';
 }else{
   shell.style.zIndex='3';
   await play(shell.querySelector('.lid'),swing,330);
   await play(shell,path,450);
   shell.remove();source.classList.remove('from-shelf');
 }
}
async function openAlbum(id){
  if(album.open||busy)return;
  busy=true;
  source=buttons.get(id);book=books[id];key=book.id;
  chosen.clear();selecting=false;page=0;swipe=null;
  $('albumName').textContent=book.name;
  $('albumToast').hidden=true;
  $('notice').hidden=true;
  track.replaceChildren();
  album.showModal();
  album.getBoundingClientRect();
  album.classList.add('visible');
  $('return').focus({preventScroll:true});
  try{cards=await collectionDB.get(key)||[]}
  catch{busy=false;album.close();notify('无法读取本地编辑记录');return}
  if(cards.length!==book.count){
    book.count=cards.length;
    render();
  }
  makePages();
  track.style.visibility='hidden';
  fitPages();
  await fly(false);
  track.style.visibility='';
  await unfold();
  if(shell)shell.hidden=true;
  busy=false;
  fitPages();
  if(wantsClose)closeAlbum();
}
let wantsClose=false;
async function closeAlbum(){
  if(!album.open||cardEditor.open||sending||withdrawn)return;
  if(busy){wantsClose=true;return}
  busy=true;wantsClose=false;
  clearTimeout(swipe?.timer);swipe=null;
  goPage(page,false);
  if(shell){shell.hidden=false;shell.style.left=origin+'px';shell.style.top=strip.getBoundingClientRect().top+(strip.clientHeight-ph)/2+'px';shell.style.width=pitch+'px';shell.style.height=ph+'px'}
  await unfold(true);
  track.style.visibility='hidden';
  album.classList.remove('visible');
  await fly(true);
  album.close();
  track.replaceChildren();
  busy=wantsClose=false;
}
album.oncancel=e=>{e.preventDefault();closeAlbum()};
$('return').onclick=closeAlbum;
$('prevPage').onclick=()=>{if(!busy)goPage(page-1)};
$('nextPage').onclick=()=>{if(!busy)goPage(page+1)};
album.onkeydown=e=>{
  if(!busy&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
    e.preventDefault();
    goPage(e.key==='Home'?0:e.key==='End'?pages.length-1:page+(e.key==='ArrowLeft'?-1:1));
  }
};
strip.oncontextmenu=e=>e.preventDefault();
strip.onpointerdown=e=>{
  if(busy||swipe||e.button!==0)return;
  const leaf=e.target.closest('.fold');
  const button=e.target.closest('button')||leaf?.querySelector('.front .face');
  const i=leaf?Number(leaf.dataset.idx):-1;
  const currentX=new DOMMatrix(getComputedStyle(track).transform).m41;
  locate(currentX);
  swipe={id:e.pointerId,x:e.clientX,last:e.clientX,time:performance.now(),vx:0,i,button,base:currentX};
  strip.setPointerCapture(e.pointerId);
  if(cards[i])swipe.timer=setTimeout(()=>{
    if(!swipe)return;
    swipe.held=true;
    toggleCard(i);
  },475);
};
strip.onpointermove=e=>{
  if(!swipe||e.pointerId!==swipe.id||swipe.held)return;
  const dx=e.clientX-swipe.x;
  if(!swipe.drag&&Math.abs(dx)<6)return;
  clearTimeout(swipe.timer);swipe.drag=true;
  const now=performance.now();
  swipe.vx=.45*swipe.vx+.55*(e.clientX-swipe.last)/Math.max(8,now-swipe.time);
  swipe.time=now;swipe.last=e.clientX;
  let x=swipe.base+dx;
  const bounded=clamp(x,positionFor(pages.length-1),origin);
  locate(bounded+Math.tanh((x-bounded)/130)*32);
};
// Move the spread into the lower half so the card can fully clear its sleeve.
let withdrawn=null;
async function takeOut(i){
  if(withdrawn||busy||!cards[i])return;
  busy=true;
  const leaf=pages[i],paper=leaf.querySelector('.turn');
  const r=paper.getBoundingClientRect(),base=strip.getBoundingClientRect();
  const cx=r.left+r.width/2,cy=r.top+r.height/2;
  const scale=Math.min(.92,innerHeight*.402/r.height);
  const dx=innerWidth/2-cx,dy=innerHeight/2+scale*r.height*.55-cy;
  strip.style.transformOrigin=(cx-base.left)+'px '+(cy-base.top)+'px';
  const down='translate('+dx+'px,'+dy+'px) scale('+scale+')';
  const out='translateY(-111%) rotate(-1deg)';
  const motions=[];
  withdrawn={i,leaf,motions};
  leaf.classList.add('withdrawing');
  album.inert=true;
  if(!reduced.matches){
    motions.push(strip.animate([{transform:'none'},{transform:down}],
      {duration:470,easing:'cubic-bezier(.24,.76,.28,1)',fill:'both'}));
    motions.push(paper.animate([{transform:'none'},{transform:'translateY(-7%)',offset:.15},
      {transform:'translateY(-103%) rotate(-1.7deg)',offset:.9},{transform:out}],
      {delay:255,duration:670,easing:'cubic-bezier(.35,.12,.23,1)',fill:'both'}));
    await Promise.all(motions.map(m=>m.finished));
  }
  const {left,top,width,height}=paper.getBoundingClientRect();
  parent.postMessage({takeCard:{index:i,bookId:key,card:cards[i],rect:{left,top,width,height}}},'*');
}
window.addEventListener('message',event=>{
  if(event.source!==parent||!withdrawn)return;
  if(event.data?.cardVisible){
    withdrawn.leaf.classList.add('withdrawn');
    return;
  }
  if(!event.data?.returnCard)return;
  const {leaf,i,motions}=withdrawn;
  motions.forEach(m=>m.cancel());
  leaf.classList.remove('withdrawn','withdrawing');
  album.inert=false;
  withdrawn=null;
  if(event.data.updated){
    cards[i]=event.data.updated;
    makePages();
  }
  busy=false;
  fitPages();
  pages[i].querySelector('.face').focus({preventScroll:true});
});
function activate(button,i){
  if(busy||!button||button.disabled)return;
  if(selecting||button.classList.contains('pickCard'))toggleCard(i);
  else if(cards[i]&&parent!==window)takeOut(i);
  else if(button.classList.contains('caption')||!cards[i])editCard(i);
  else{
    const leaf=pages[i],turned=leaf.classList.toggle('turned');
    leaf.querySelector('.front').inert=turned;
    leaf.querySelector('.back').inert=!turned;
    if(document.activeElement===button)leaf.querySelector(turned?'.back .face':'.front .face').focus({preventScroll:true});
  }
}
function endSwipe(e){
  if(!swipe||swipe.id!==e.pointerId)return;
  const a=swipe;swipe=null;clearTimeout(a.timer);
  if(e.type!=='pointerup'||a.held){goPage(page);return}
  if(a.drag){
    const speed=performance.now()-a.time<90?clamp(a.vx*130,-pitch*.55,pitch*.55):0;
    const delta=e.clientX-a.x;
    const stride=Math.max(pitch*.6,origin-positionFor(1));
    let dest=page-Math.round((delta+speed)/stride);
    if(dest===page&&Math.abs(delta)>pitch*.16)dest-=Math.sign(delta);
    goPage(dest);
  }else{goPage(page);activate(a.button,a.i)}
}
strip.onpointerup=strip.onpointercancel=strip.onlostpointercapture=endSwipe;
strip.onclick=e=>{
  if(!e.detail&&e.target.closest('.fold'))activate(e.target.closest('button'),Number(e.target.closest('.fold').dataset.idx));
};
strip.onwheel=e=>{
  e.preventDefault();
  if(busy||swipe||e.ctrlKey||Math.abs(e.deltaX)+Math.abs(e.deltaY)<3)return;
  const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
  if(performance.now()-flip>320){goPage(page+Math.sign(d));flip=performance.now()}
};
let draftCover;
function editCard(i){
  if(cardEditor.open)return;
  editing=i;
  pages[i].classList.add('editing');
  const card=cards[i];
  $('editHeading').textContent=card?'编辑藏品':'添加藏品';
  $('cardTitle').value=card?.title||'';
  $('cardNote').value=card?.note||'';
  $('editError').textContent='';
  $('upload').value='';
  draftCover=card?.cover??book.print;
  paintCover($('cardImage'),draftCover);
  $('cardTitle').setCustomValidity('');
  cardEditor.showModal();
}
cardEditor.onclose=()=>{pages[editing]?.classList.remove('editing');editing=-1};
$('abortEdit').onclick=()=>cardEditor.close();
$('pick').onclick=()=>$('upload').click();
$('cardTitle').oninput=()=>$('cardTitle').setCustomValidity('');
$('upload').onchange=async()=>{
  const file=$('upload').files[0];
  if(!file)return;
  const img=new Image(),src=URL.createObjectURL(file);
  $('editError').textContent='';
  $('saveCard').disabled=true;
  $('pick').disabled=true;
  const item=editing;
  try{
    img.src=src;
    await img.decode();
    if(item!==editing||!cardEditor.open)return;
    const c=document.createElement('canvas');
    const scale=Math.min(1,1600/Math.max(img.width,img.height));
    c.width=Math.max(1,Math.round(img.width*scale));
    c.height=Math.max(1,Math.round(img.height*scale));
    const ctx=c.getContext('2d');
    ctx.fillStyle='#f4f4f4';ctx.fillRect(0,0,c.width,c.height);
    ctx.drawImage(img,0,0,c.width,c.height);
    draftCover=c.toDataURL('image/jpeg',.91);
    paintCover($('cardImage'),draftCover);
  }catch{$('editError').textContent='图片读取失败，请换一张图片'}
  finally{URL.revokeObjectURL(src);$('saveCard').disabled=false;$('pick').disabled=false}
};
$('cardForm').onsubmit=async e=>{
  e.preventDefault();
  const title=$('cardTitle').value.trim();
  if(!title){$('cardTitle').setCustomValidity('请输入标题');return $('cardTitle').reportValidity()}
  const next=cards.slice();
  next[editing]={recordId:crypto.randomUUID(),...cards[editing],title,cover:draftCover,note:$('cardNote').value.trim(),date:cards[editing]?.date||new Date().toLocaleDateString('sv-SE').replaceAll('-',' / ')};
  $('saveCard').disabled=true;
  try{
    await collectionDB.save(key,next);
    cards=next;
    if(book.count!==cards.length){
      book.count=cards.length;
      try{localStorage.setItem(storageKey,JSON.stringify(books))}catch{persistent=false}
      labelSpine(source,book);
      source.setAttribute('aria-label',book.name+'，'+book.count+' 件藏品');
    }
    cardEditor.close();
    makePages();fitPages();
    albumMessage('已保存');
  }catch{$('editError').textContent='保存失败，请检查本地存储空间'}
  finally{$('saveCard').disabled=false}
};

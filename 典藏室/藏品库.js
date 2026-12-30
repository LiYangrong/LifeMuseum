// Shared by the filing shelf and the full room. Slots may change, album IDs never do.
const roomShelves = {
  tones:['#1F2124','#FFFFFF','#C1C3C6','#805844','#002FA7','#FFE68A'],
  key:hall=>'LifeMuseum:demo:room:v2:'+hall,
  read(hall) {
    try {
      const data=JSON.parse(localStorage.getItem(this.key(hall)));
      if(data && typeof data==='object' && !Array.isArray(data))return data;
    } catch {}
    return {};
  },
  list(hall) {
    const books=this.read(hall);
    return Object.keys(books).sort().map(slot=>books[slot]);
  },
  create(name,number,color=1) {
    return {id:crypto.randomUUID(),name,color,number,count:0,print:(number-1)%12};
  }
};
// Keep editable albums in IndexedDB. Sent copies use the existing 折面 card library format.
const collectionDB=(()=>{
  let connection;
  function open(){
    if(!connection)connection=new Promise((resolve,reject)=>{
      const req=indexedDB.open('LifeMuseum.demo.archive.v2',1);
      req.onupgradeneeded=()=>{
        const db=req.result;
        db.createObjectStore('albums');
      };
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
    });
    return connection;
  }
  async function run(name,mode,task){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(name,mode);
      const req=task(tx.objectStore(name));
      tx.oncomplete=()=>resolve(req?.result);
      tx.onabort=()=>reject(tx.error);
    });
  }
  return {
    // Refiling removes the old fold and appends the same card in one transaction.
    async file(id,card,previous){
      const counts={};
      await run('albums','readwrite',store=>{
        for(const album of new Set([id,previous].filter(Boolean))){
          const request=store.get(album);
          request.onsuccess=()=>{
            const cards=request.result||[];
            const index=cards.findIndex(c=>c.recordId===card.recordId);
            if(album===id){
              if(index<0)cards.push(card);
            }else if(index>=0){
              cards.splice(index,1);
            }
            store.put(cards,album);
            counts[album]=cards.length;
          };
        }
      });
      return counts;
    },
    get:id=>run('albums','readonly',s=>s.get(id)),
    save:(id,cards)=>run('albums','readwrite',s=>s.put(cards,id)),
    discard:id=>run('albums','readwrite',s=>s.delete(id)),
    send(name,cards){
      const batch='LifeMuseum:fold:card:sent-'+crypto.randomUUID()+'-';
      const written=[];
      try{
        for(const {title,note,cover,date,sourceId} of cards){
          const record={title,note,date,sourceId,album:name,sentAt:Date.now()};
          if(typeof cover==='number')Object.assign(record,{type:'archive',print:cover});
          else Object.assign(record,{type:'photo',data:cover});
          const key=batch+written.length;
          localStorage.setItem(key,JSON.stringify(record));
          written.push(key);
        }
      }catch(error){
        written.forEach(key=>localStorage.removeItem(key));
        throw error;
      }
    }
  };
})();
function paintCover(el,cover){
  el.style.backgroundImage='';
  el.style.backgroundPosition='';
  el.style.backgroundSize='';
  if(typeof cover==='number'){
    el.style.backgroundImage='url("典藏室/prints.png")';
    el.style.backgroundSize='406% 305%';
    el.style.backgroundPosition=[.3,33.45,66.55,99.7][cover%4]+'% '+[.4,50,99.6][Math.floor(cover/4)]+'%';
  }else if(cover?.startsWith('data:image/')){
    el.style.backgroundImage='url("'+cover+'")';
    el.style.backgroundSize='cover';
    el.style.backgroundPosition='center';
  }
}

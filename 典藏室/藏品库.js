// Shared by the filing shelf and the full room. Slots may change, album IDs never do.
const roomShelves = {
  tones:['#1F2124','#FFFFFF','#C1C3C6','#805844','#002FA7','#FFE68A'],
  key:hall=>'LifeMuseum:demo:room:v2:'+hall,
  read(hall,strict=false) {
    try {
      const data=JSON.parse(localStorage.getItem(this.key(hall)));
      if(data && typeof data==='object' && !Array.isArray(data))return data;
      if(data!==null)throw Error('档案册数据异常');
    } catch(error) {if(strict)throw error}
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
// Older folds only have a caption, cover and memo. Give them stable record IDs
// until their first edit, including cards made by the room's own add dialog.
function recordFromFold(card,hall,book,index){
  if(card.record)return {...card.record,hall,book};
  const id=card.recordId||book+'-'+index;
  const parts=card.date?.match(/\d+/g);
  const created=parts?.length===3?new Date(+parts[0],+parts[1]-1,+parts[2],12).getTime():Date.now();
  const photo=typeof card.cover==='string'&&card.cover.startsWith('data:image/');
  const text=card.title||'';
  const note=card.note===text?'':card.note||'';
  return {id,hall,book,created,theme:9,mood:null,marks:[],voice:null,
    photos:photo?[card.cover]:[],text:photo?'':text,
    back:{text:photo?[text,note].filter(Boolean).join('\n'):note,mood:null,marks:[]},
    print:typeof card.cover==='number'?card.cover:null};
}
// Keep editable albums in IndexedDB. Sent copies use the existing 折面 card library format.
const collectionDB=(()=>{
  let connection;
  function open(){
    if(!connection)connection=new Promise((resolve,reject)=>{
      const req=indexedDB.open('LifeMuseum.demo.archive.v2',2);
      req.onupgradeneeded=()=>{
        const db=req.result;
        if(!db.objectStoreNames.contains('albums'))db.createObjectStore('albums');
        db.createObjectStore('pending',{keyPath:'id'});
      };
      req.onsuccess=()=>{
        req.result.onversionchange=()=>{req.result.close();connection=null};
        resolve(req.result);
      };
      req.onerror=()=>reject(req.error);
    });
    return connection;
  }
  async function run(name,mode,task){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(name,mode);
      const req=Array.isArray(name)?task(...name.map(n=>tx.objectStore(n))):task(tx.objectStore(name));
      tx.oncomplete=()=>resolve(req?.result);
      tx.onabort=()=>reject(tx.error);
    });
  }
  return {
    pending:()=>run('pending','readonly',store=>store.getAll()),
    remember:entry=>run('pending','readwrite',store=>store.put(entry)),
    // Never empty a shelf unless every fold has been written to the journal.
    async releaseBooks(books,hall){
      const records=[];
      await run(['albums','pending'],'readwrite',(albums,pending)=>{
        for(const book of books){
          const request=albums.get(book.id);
          request.onsuccess=()=>{
            const cards=request.result||[];
            if(cards.length<book.count)return albums.transaction.abort();
            cards.forEach((card,index)=>{
              const entry=recordFromFold(card,hall,book.id,index);
              Object.assign(entry,{hall:null,book:null,filed:null});
              pending.put(entry);
              records.push(entry);
            });
            albums.delete(book.id);
          };
        }
      });
      return records;
    },
    async replaceFold(book,index,card){
      await run('albums','readwrite',store=>{
        const request=store.get(book);
        request.onsuccess=()=>{
          const cards=request.result;
          if(!cards?.[index] || recordFromFold(cards[index],null,book,index).id!==card.recordId)
            return store.transaction.abort();
          cards[index]=card;
          store.put(cards,book);
        };
      });
    },
    // Refiling removes the old fold and appends the same card in one transaction.
    async file(id,card,previous){
      const counts={};
      await run(['albums','pending'],'readwrite',(store,pending)=>{
        pending.delete(card.recordId);
        for(const album of new Set([id,previous].filter(Boolean))){
          const request=store.get(album);
          request.onsuccess=()=>{
            const cards=request.result||[];
            const index=cards.findIndex((c,i)=>(c.recordId||album+'-'+i)===card.recordId);
            if(album===id){
              if(index<0)cards.push(card);
            }else if(index>=0){
              // Removing one legacy fold must not renumber the remaining records.
              cards.forEach((c,i)=>c.recordId??=album+'-'+i);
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
    send(name,cards){
      const batch='LifeMuseum:fold:card:sent-'+crypto.randomUUID()+'-';
      const written=[];
      try{
        for(const {title,note,cover,date,sourceId,record:entry} of cards){
          const record={title,note,date,sourceId,album:name,sentAt:Date.now()};
          if(entry&&!entry.photos.length&&entry.print==null){
            Object.assign(record,{type:'text',text:note||title});
          }else if(typeof cover==='number')Object.assign(record,{type:'archive',print:cover});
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

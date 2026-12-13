const paths={logo:'M1 7L12 1L23 7L12 13Z M1 12L12 18L23 12 M1 17L12 23L23 17',adjust:'M3 7H8M12 7H21M3 17H14M18 17H21M8 5H12V9H8ZM14 15H18V19H14Z',grid:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',upload:'M12 16V3M6 9L12 3L18 9M3 15V21H21V15',download:'M12 3V16M6 10L12 16L18 10M3 16V21H21V16',edit:'M4 16L17 3L21 7L8 20L3 21ZM14 6L18 10',minus:'M5 12H19',plus:'M5 12H19M12 5V19',undo:'M9 4L3 10L9 16M3 10H15Q21 10 21 16V19',clock:'M3 10A9 9 0 1 1 5 18M3 4V10H9M12 7V12L16 14',picker:'M4 17L14 7L17 10L7 20H4ZM11 5L19 13M14 7L18 3Q22 1 21 6L17 10',magic:'M4 18L15 7L18 10L7 21ZM12 10L15 13M6 3V9M3 6H9M19 14V20M16 17H22M18 2V6M16 4H20',reset:'M3 10A9 9 0 1 1 5 18M3 4V10H9',copy:'M9 9H21V21H9ZM5 15H3V3H15V5',layers:'M2 7L12 2L22 7L12 12ZM2 12L12 17L22 12M2 17L12 22L22 17',check:'M3 12L9 18L21 6',color:'M12 2Q3 12 5 17A8 8 0 0 0 19 17Q21 12 12 2Z',sun:'M7 12A5 5 0 1 0 17 12A5 5 0 1 0 7 12M12 1V4M12 20V23M1 12H4M20 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4'}
const icon=k=>'<svg viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
document.body.innerHTML=document.body.innerHTML.replace(/@(\w+)/g,(_,k)=>icon(k))
const $=k=>document.getElementById(k), esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),zero=()=>Array(10).fill(0),names='색온도 틴트 노출 밝기 대비 채도 질감 선명도 노이즈감소 구조'.split(' '),ctx=c=>c.getContext('2d',{willReadFrequently:true})
let db,items=[],cur,prior,src,level=1,point=[.5,.5],measured,timer,frame
function toast(t){msg.textContent=t;msg.hidden=false;clearTimeout(timer);timer=setTimeout(()=>msg.hidden=true,3200)}
function request(r){return new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function table(k='records',mode='readonly'){return db.transaction(k,mode).objectStore(k)}
function save(r=cur){let t=table('records','readwrite');t.transaction.onabort=()=>toast('저장 실패 · 브라우저 저장 공간을 확인하세요');t.put(r,r.id)}
const base=(id,name,type,file)=>({id,name,type,file,v:zero(),offset:[0,0,0],memo:'',target:'#bca487',state:'대기',log:[]})
async function start(){
let r=indexedDB.open('sheetEditor',1);r.onupgradeneeded=()=>['records','files'].forEach(k=>r.result.createObjectStore(k));db=await request(r)
items=(await request(table().getAll())).sort((a,b)=>b.id-a.id)
if(!items.length){items=['내추럴 오크','미스트 그레이','월넛 브라운','크림 화이트','차콜 그레이','화이트 오크','샌드 오크','웜 그레이'].map((n,j)=>({...base(8-j,n,[0,2,5,6].includes(j)?'우드 필름':'단색 시트',j+'.jpg'),thumb:j+'.jpg',demo:true}))
let a=items[0];a.log.push(snapshot(a,'우드 보정'));a.v=[23,4,0,0,6,10,-24,8,16,-28];a.state='보정 중';items.forEach(save)}
selectItem(items.find(a=>a.id==localStorage.lastSheet)||items[0])
}
function snapshot(r,label){let {v,offset,state,target}=r;return {crop:r.crop||null,v:[...v],offset:[...offset],state,target,label,time:new Date().toLocaleString('ko-KR')}}
function record(r,label){r.log.unshift(snapshot(r,label));r.state='보정 중'}
function refresh(){product.textContent=cur.name;statusTag.textContent=cur.state;statusTag.className='badge'+(cur.state==='승인 완료'?' ok':'');undoBtn.disabled=!cur.log.length;target.value=cur.target;hex.value=cur.target.toUpperCase();cur.v.forEach((v,j)=>{let el=$('s'+j);el.value=v;el.nextSibling.textContent=(v>0?'+':'')+(j===2?(v/25).toFixed(2):v);let x=j===8?v:50+v/2;if(j>1)el.style.background='linear-gradient(to right,#494c55 '+Math.min(x,j===8?0:50)+'%,var(--a) 0 '+Math.max(x,j===8?0:50)+'%,#494c55 0)'})}
function tiles(list,full=false){return list.map(r=>'<button class="tile '+(cur===r?'chosen':'')+'" onclick="selectItem(items.find(a=>a.id==='+r.id+'))"><img loading=lazy src="'+r.thumb+'">'+esc(r.name)+(full?'<small>'+esc(r.type)+' · '+r.state+(r.demo?' · 예시':'')+'</small>':'')+'</button>').join('')}
function film(){count.textContent=items.length;strip.innerHTML=tiles(items);let t=strip.querySelector('.chosen');if(t)strip.scrollLeft=t.offsetLeft-strip.offsetLeft-6}
let nativeSize,loadSequence=0
async function selectItem(r,shownPhoto=null){
const seq=++loadSequence
if(cur&&cur!==r)prior=cur;cur=r;localStorage.lastSheet=r.id;page(false);film();refresh();point=[.5,.5];level=1;zoom(0);src=null;before.width=after.width=1
const crop=r.crop
const photo=shownPhoto||await createImageBitmap(await originalBlob(r))
if(seq!==loadSequence||cur!==r){if(!shownPhoto)photo.close();return}
const im=region(photo,crop)
nativeSize=[im.width,im.height];$("dimensions").textContent=im.width+" × "+im.height+" px"
const scale=Math.min(1,1200/Math.max(im.width,im.height))
after.width=before.width=Math.max(1,Math.round(im.width*scale))
after.height=before.height=Math.max(1,Math.round(im.height*scale))
im.draw(ctx(before),0,0,before.width,before.height)
if(!shownPhoto)im.close()
const key=JSON.stringify(crop||null)
if(r.thumbCrop!==key&&(r.thumbCrop||crop||shownPhoto)){
 const thumb=document.createElement('canvas')
 const k=240/Math.max(before.width,before.height)
 thumb.width=Math.max(1,Math.round(before.width*k));thumb.height=Math.max(1,Math.round(before.height*k))
 ctx(thumb).drawImage(before,0,0,thumb.width,thumb.height)
 r.thumb=thumb.toDataURL('image/jpeg',.9);r.thumbCrop=key;save(r);film()
}
if(!r.demo&&!r.targetSet){cur.targetSet=true;cur.target='#'+Array.from(ctx(before).getImageData(Math.floor(before.width/2),Math.floor(before.height/2),1,1).data.slice(0,3)).map(x=>x.toString(16).padStart(2,'0')).join('');refresh();save()}src=before;render()
}
function processImage(c,out,v,offset){
let w=c.width,h=c.height,g=ctx(out),raw=ctx(c).getImageData(0,0,w,h),d=raw.data
function blur(radius){
if(!('filter' in g)){
let r=Math.ceil(radius),a=new Uint8ClampedArray(d),b=a.slice()
for(let [width,height,step,stride] of [[w,h,4,4*w],[h,w,4*w,4]]){
for(let i=0;i<height;i++)for(let j=0;j<3;j++){
let start=i*stride+j,sum=0
for(let x=-r;x<=r;x++)sum+=a[start+Math.max(0,Math.min(width-1,x))*step]
for(let x=0;x<width;x++){b[start+x*step]=sum/(2*r+1);sum+=a[start+Math.min(width-1,x+r+1)*step]-a[start+Math.max(0,x-r)*step]}
}
;[a,b]=[b,a]
}
return a
}
g.clearRect(0,0,w,h);g.filter='blur('+radius+'px)';g.drawImage(c,0,0);g.filter='none';return g.getImageData(0,0,w,h).data}
let fine=blur(.85),mid=blur(3),wide=blur(14)
let [t,u,e,b,k,s,f,l,n,m]=v,shift=[t*.63+u*.18,-u*.46,-t*.68+u*.18],gain=2**(e/25)*(1+k/120),lift=b*1.6-128*k/120
for(let p=0;p<d.length;p+=4){
let gray=0
for(let j=p;j<p+3;j++){
let a=d[j],q=fine[j+3-j%4]===255?fine[j]:a,z=mid[p+3]===255?mid[j]:q,y=wide[p+3]===255?wide[j]:z
shift[j-p+3]=(a+(a-q)*(l-n)/100+(q-z)*f/100+(z-y)*m/100+shift[j-p])*gain+lift
gray+=shift[j-p+3]*[.299,.587,.114][j-p]
}
for(let j=0;j<3;j++)d[p+j]=shift[j+3]+(shift[j+3]-gray)*s/100+offset[j]
}
g.putImageData(raw,0,0)
}
function render(){if(!src)return;processImage(src,after,cur.v,cur.offset);sampleColor()}
function sampleColor(){let a=ctx(after).getImageData(Math.max(0,Math.min(after.width-25,Math.round(point[0]*after.width)-12)),Math.max(0,Math.min(after.height-25,Math.round(point[1]*after.height)-12)),Math.min(25,after.width),Math.min(25,after.height)).data;measured=[0,0,0];for(let j=0;j<a.length;j++)if(j%4<3)measured[j%4]+=a[j];measured=measured.map(x=>Math.round(x*4/a.length));sample.style.background=rgb.textContent='#'+measured.map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase()}
for(let c of [after,before])c.onclick=e=>{if(!src)return;let b=c.getBoundingClientRect();point=[(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height];sampleColor();openDetail(c,point)}
function zoom(n){level=Math.min(4,Math.max(.5,level+n*.25));percent.textContent=level*100+'%';for(let c of [before,after]){c.style.transformOrigin=point.map(x=>x*100+'%').join(' ');c.style.transform='scale('+level+')'}}
function finish(){refresh();render();save()}
function matchColor(){if(!src)return;record(cur,'목표 색상 맞춤');cur.offset=measured.map((v,j)=>cur.offset[j]+parseInt(cur.target.slice(1+j*2,3+j*2),16)-v);finish()}
function goal(x){if(/^#?[a-f0-9]{6}$/i.test(x)){record(cur,'목표 색상 변경');cur.target='#'+x.replace('#','');finish()}else{refresh();toast('6자리 HEX 값을 입력하세요')}}
target.onchange=()=>goal(target.value);hex.onchange=()=>goal(hex.value)
function apply(v,label,off=[0,0,0]){record(cur,label);cur.v=[...v];cur.offset=[...off];finish()}
preset.onchange=()=>{let j=preset.selectedIndex;if(!j)return;let v=zero();Object.assign(v,[{0:25,1:3},{0:-25,1:-2},{6:-42,7:-10,8:25,9:-45},{2:10,3:8,8:20},{3:-6,4:-16,7:-8}][j-1]);apply(v,preset.value);preset.selectedIndex=0}
;[['색상','color',0,2],['빛과 채도','sun',2,6],['디테일','layers',6,10]].forEach(([name,k,start,end])=>{
let sec=document.createElement('section');sec.innerHTML='<h3>'+icon(k)+name+'</h3>';controls.append(sec)
for(let j=start;j<end;j++){let lab=document.createElement('label');lab.innerHTML=(j===8?'노이즈 감소':names[j])+'<input id=s'+j+' type=range min='+(j===8?0:-100)+' max=100><output></output>';sec.append(lab);let el=$('s'+j);if(j<2)el.style.background=j?'linear-gradient(90deg,#65cf8c,#aaa1aa,#dc70ce)':'linear-gradient(90deg,#498cfa,#c9cbd2,#ffb548)'
let changing=false;el.oninput=()=>{if(!changing)record(cur,names[j]);changing=true;cur.v[j]=+el.value;refresh();cancelAnimationFrame(frame);frame=requestAnimationFrame(render)};el.onchange=()=>{changing=false;save()}}
})
function modal(title,html){box.innerHTML='<div class=row><h2>'+title+'</h2><i></i><button onclick="box.close()">닫기</button></div>'+html;box.showModal()}
function restore(s){for(let k of ['v','offset','state','target'])cur[k]=structuredClone(s[k]);if(JSON.stringify(cur.crop||null)!==JSON.stringify(s.crop||null)){cur.crop=s.crop||null;save();selectItem(cur)}else finish()}
function undo(){if(cur.log.length)restore(cur.log.shift())}
function historyBox(){modal('보정 이력','<p>변경 직전의 설정과 승인 상태로 복원합니다.</p>'+ (cur.log.map((s,j)=>'<div class=row><div>'+esc(s.label)+'<small>'+s.time+'</small></div><i></i><button onclick="let s=cur.log['+j+'];record(cur,\'이력 복원\');restore(s);box.close()">복원</button></div>').join('')||'아직 변경 내역이 없습니다.'))}
function copyValues(){let r=prior||items[items.indexOf(cur)-1]||items[1];if(!r)return toast('다른 이미지가 없습니다');modal('이전 값 복사','<label>보정값을 가져올 이미지<select id=other>'+items.filter(a=>a!==cur).map(a=>'<option value='+a.id+(a===r?' selected':'')+'>'+esc(a.name)+'</option>').join('')+'</select></label><button class=primary id=take>보정값 적용</button>');take.onclick=()=>{let a=items.find(q=>q.id==other.value);apply(a.v,'복사 · '+a.name,a.offset);box.close()}}
function batch(){let list=items.filter(a=>a!==cur&&a.type===cur.type&&a.demo===cur.demo&&a.state!=='승인 완료');modal('동일 품목 일괄 적용','<p>'+esc(cur.type)+' · 현재 이미지와 승인 완료 이미지를 제외한 '+list.length+'개에 보정값을 적용합니다. 제품별 목표 색상은 유지합니다.</p><button class=primary id=runBatch '+(!list.length?'disabled':'')+'>일괄 적용</button>');runBatch.onclick=()=>{list.forEach(a=>{record(a,'일괄 적용 · '+cur.name);a.v=[...cur.v];a.offset=[...cur.offset];save(a)});box.close();toast(list.length+'개에 적용했습니다')}}
function info(){modal('제품 정보','<p>'+(cur.demo?'예시 이미지 · ':'')+esc(cur.file)+'</p><label>제품명<input id=titleField></label><label>품목<input id=typeField list=types></label><datalist id=types>'+[...new Set(items.map(a=>a.type))].map(t=>'<option value="'+esc(t)+'">').join('')+'</datalist><label>보정 메모<textarea id=memoField rows=4></textarea></label><label>승인 상태<select id=approval>'+state.innerHTML+'</select></label><button class=primary id=commit>저장</button>');approval.options[0].remove();titleField.value=cur.name;typeField.value=cur.type;memoField.value=cur.memo;approval.value=cur.state;commit.onclick=()=>{if(!titleField.value.trim()||!typeField.value.trim())return;cur.name=titleField.value.trim();cur.type=typeField.value.trim();cur.memo=memoField.value;if(cur.state!==approval.value)record(cur,'승인 상태 변경');cur.state=approval.value;save();film();refresh();box.close()}}
function page(on){document.querySelector('main').hidden=on;library.hidden=!on;document.querySelectorAll('nav button').forEach((b,j)=>b.classList.toggle('active',j===+on));if(on){category.innerHTML='<option value="">전체 품목</option>'+[...new Set(items.map(a=>a.type))].map(t=>'<option>'+esc(t)+'</option>').join('');filterList()}}
function filterList(){grid.innerHTML=tiles(items.filter(r=>(!category.value||r.type===category.value)&&(!state.value||r.state===state.value)&&[r.name,r.memo,r.file,r.type].join(' ').toLowerCase().includes(search.value.trim().toLowerCase())),true)||'검색 결과가 없습니다.'}
search.oninput=state.onchange=category.onchange=filterList
files.onchange=()=>{let arr=Array.from(files.files);files.value='';if(!arr.length)return;modal('이미지 업로드','<p>'+arr.length+'개 파일 · 파일명이 제품명으로 등록됩니다. 이 브라우저에만 저장되므로 원본을 따로 보관하세요.</p><label>공통 품목<input id=newType value="인테리어 필름"></label><button class=primary id=addFiles>등록하기</button>');addFiles.onclick=async()=>{let type=newType.value.trim();if(!type)return;addFiles.disabled=true;let added=[];for(let f of arr){try{
let im=await createImageBitmap(f),c=document.createElement('canvas');c.width=180;c.height=140;ctx(c).drawImage(im,0,0,180,140);im.close()
let a={...base(Math.max(Date.now(),items[0].id+1),f.name.replace(/\.[^.]*$/,''),type,f.name),demo:false,thumb:c.toDataURL('image/jpeg',.82)}
let tx=db.transaction(['records','files'],'readwrite');tx.objectStore('records').add(a,a.id);tx.objectStore('files').add(f,a.id);await new Promise((yes,no)=>{tx.oncomplete=yes;tx.onabort=no});items.unshift(a);added.push(a)
}catch{}addFiles.textContent=added.length+'개 저장됨'}
box.close();if(added.length)selectItem(added[0]);toast(added.length===arr.length?'사진을 클릭하고 실제 샘플의 목표 색상을 입력하세요':added.length+'개 저장 · 실패한 사진의 형식과 저장 공간을 확인하세요')}}
function saveFile(blob,name){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
const crcTable=Uint32Array.from({length:256},(_,v)=>{
 for(let j=0;j<8;j++)v=v&1?0xedb88320^(v>>>1):v>>>1
 return v>>>0
})
function uint32(n){return Uint8Array.of(n>>>24,n>>>16,n>>>8,n)}
function pngPart(type,data){
 const label=new TextEncoder().encode(type)
 let crc=0xffffffff
 for(const bytes of [label,data])for(let i=0;i<bytes.length;i++)crc=crcTable[(crc^bytes[i])&255]^(crc>>>8)
 return new Blob([uint32(data.length),label,data,uint32(~crc)])
}
async function pngRows(w,h,bands){
 const parts=[Uint8Array.of(137,80,78,71,13,10,26,10),pngPart('IHDR',Uint8Array.of(...uint32(w),...uint32(h),8,6,0,0,0))]
 const stream=new CompressionStream('deflate'),writer=stream.writable.getWriter()
 const drain=stream.readable.pipeTo(new WritableStream({write(data){parts.push(pngPart('IDAT',data))}}))
 let rows=0
 try{
  for await(const band of bands){
   const stride=w*4,n=band.length/stride
   if(!Number.isInteger(n))throw Error()
   const buf=new Uint8Array((stride+1)*n)
   for(let y=0;y<n;y++){
    const start=y*stride,out=start+y
    buf[out]=1
    for(let i=0;i<stride;i++)buf[out+1+i]=band[start+i]-(i<4?0:band[start+i-4])
   }
   await writer.write(buf);rows+=n
  }
  if(rows!==h)throw Error()
  await writer.close();await drain
 }catch(e){await writer.abort(e).catch(()=>{});await drain.catch(()=>{});throw e}
 parts.push(pngPart('IEND',new Uint8Array()))
 return new Blob(parts,{type:'image/png'})
}
async function* fullBands(im,r,progress){
 const w=im.width,h=im.height,edited=r.v.some(Boolean)||r.offset.some(Boolean)
 const input=document.createElement('canvas'),output=document.createElement('canvas')
 const step=Math.max(16,Math.min(320,Math.floor(1500000/w)))
 // Overlap protects the blur kernels at internal seams.
 for(let y=0;y<h;y+=step){
  const rows=Math.min(h-y,step),band=new Uint8Array(w*rows*4)
  for(let x=0;x<w;x+=2048){
   const cols=Math.min(w-x,2048),left=Math.max(0,x-64),top=Math.max(0,y-64)
   input.width=output.width=Math.min(w,x+cols+64)-left
   input.height=output.height=Math.min(h,y+rows+64)-top
   im.draw(ctx(input),0,0,input.width,input.height,left,top,input.width,input.height)
   if(edited)processImage(input,output,r.v,r.offset)
   const pixels=ctx(edited?output:input).getImageData(x-left,y-top,cols,rows).data
   for(let j=0;j<rows;j++)band.set(pixels.subarray(j*cols*4,(j+1)*cols*4),(w*j+x)*4)
  }
  progress(Math.floor((y+rows)/h*100));yield band
  await new Promise(resolve=>setTimeout(resolve,0))
 }
 input.width=output.width=1
}
function exporting(){
 if(!src)return toast('사진을 불러온 뒤 다시 시도하세요.')
 const r=cur,[W,H]=nativeSize
 modal('카페24용 내보내기',`<p>${esc(r.name)} · 보정본</p>
 <label>이미지 크기<select id=sizeMode><option value="native">${r.crop?'자른 영역':'원본'} 그대로 · ${W} × ${H} px</option><option value=1000>1000 × 1000 px</option><option value=800>800 × 800 px</option><option value=1200>1200 × 1200 px</option><option value=0>직접 입력</option></select></label>
 <div class=row><input type=number id=ew value=${W} aria-label=너비> × <input type=number id=eh value=${H} aria-label=높이> px</div>
 <label id=fitLabel hidden>비율 처리<select id=fit><option>중앙 자르기</option><option>전체 표시 · 흰 여백</option></select></label>
 <label>파일 형식<select id=format><option value=png>PNG · 무손실</option><option value=jpg>JPG · 최고 품질</option><option value=webp>WebP · 최고 품질</option></select></label>
 <p id=qualityHint></p><div class=row><button class=primary id=download>보정본 저장</button><button id=sourceFile>원본 파일 저장</button></div><p id=err role=status></p>`)
 const controls=Array.from(box.querySelectorAll('button,input,select'))
 function update(){
  const same=+ew.value===W&&+eh.value===H
  fitLabel.hidden=same||+ew.value*H===+eh.value*W
  qualityHint.textContent=(same?'픽셀 크기를 유지합니다. ':'선택한 크기로 변경합니다. ')+(format.value==='png'?'무손실 PNG는 파일이 커질 수 있습니다.':'손실 압축으로 미세한 차이가 생길 수 있습니다.')
 }
 sizeMode.onchange=()=>{
  if(sizeMode.value==='native'){ew.value=W;eh.value=H}
  else if(+sizeMode.value)ew.value=eh.value=sizeMode.value
  update()
 }
 ew.oninput=eh.oninput=()=>{sizeMode.value=0;update()}
 format.onchange=update;update()
 sourceFile.onclick=async()=>saveFile(await originalBlob(r),r.file)
 const cancel=e=>e.preventDefault()
 download.onclick=async()=>{
  const w=+ew.value,h=+eh.value,ext=format.value,same=w===W&&h===H
  if(![w,h].every(n=>Number.isSafeInteger(n)&&n>=1)||(!same&&(w>32767||h>32767||w*h>100000000)))return err.textContent='직접 입력한 크기를 확인하세요. 각 변은 1~32767 px, 총 1억 픽셀까지 가능합니다.'
  controls.forEach(el=>el.disabled=true);box.addEventListener('cancel',cancel)
  let im,blob
  try{
   err.textContent='원본 파일을 읽고 있습니다.'
   im=await croppedBitmap(await originalBlob(r),r.crop)
   if(im.width!==W||im.height!==H)throw Error()
   const progress=n=>err.textContent=n===100?'파일을 만드는 중입니다.':'원본 해상도로 처리 중 · '+n+'%'
   blob=await encodePhoto(im,r,w,h,ext,fit.selectedIndex,progress)
   saveFile(blob,r.name+'_'+w+'x'+h+'.'+ext);box.close()
  }catch{err.textContent='이 환경에서 저장하지 못했습니다. 최신 Chrome에서 PNG로 시도해 주세요. 자동으로 축소하지 않았습니다.'}
  finally{im?.close();controls.forEach(el=>el.disabled=false);box.removeEventListener('cancel',cancel)}
 }
}
start().catch(()=>toast('브라우저의 사이트 데이터 저장 권한을 확인하세요'))

// Draw the two lenses separately so they never affect color readings or exports.
const previews=[before,after]
const lenses=previews.map(()=>{
  const lens=document.createElement('canvas')
  lens.hidden=true
  lens.setAttribute('aria-hidden','true')
  lens.style.cssText='position:fixed;pointer-events:none;z-index:4;border-radius:50%;box-shadow:0 0 0 2px white,0 0 0 4px #1118,0 6px 22px #0007;background:#18191d'
  document.body.append(lens)
  return lens
})
function hideLenses(){for(const lens of lenses)lens.hidden=true}
function showLenses(e){
  if(detail.open||!src||e.pointerType==='touch'||(e.type==='click'&&!matchMedia('(hover:hover)').matches)||box.open)return hideLenses()
  const area=e.currentTarget.getBoundingClientRect()
  const x=(e.clientX-area.left)/area.width,y=(e.clientY-area.top)/area.height
  const size=Math.min(174,Math.floor(e.currentTarget.parentElement.clientWidth*.48))
  const pixels=Math.round(size*Math.min(devicePixelRatio,2))
  previews.forEach((image,i)=>{
    const lens=lenses[i],rect=image.getBoundingClientRect()
    const scale=rect.width/image.width
    const u=image.width/2+(x-.5)*rect.width/scale
    const v=image.height/2+(y-.5)*rect.height/scale
    const crop=size/(3*scale)
    if(lens.width!==pixels||lens.height!==pixels)lens.width=lens.height=pixels
    Object.assign(lens.style,{width:size+'px',height:size+'px',left:rect.left+x*rect.width-size/2+'px',top:rect.top+y*rect.height-size/2+'px'})
    const g=lens.getContext('2d')
    g.clearRect(0,0,pixels,pixels)
    g.drawImage(image,u-crop/2,v-crop/2,crop,crop,0,0,pixels,pixels)
    lens.hidden=false
  })
}
for(const image of previews){
  for(const type of ['pointerenter','pointermove'])image.addEventListener(type,showLenses)
  for(const type of ['pointerleave','pointercancel'])image.addEventListener(type,hideLenses)
}
for(const type of ['blur','resize','scroll'])window.addEventListener(type,hideLenses)

const detail=document.createElement('dialog')
detail.id='detail'
detail.innerHTML=`<div class="row"><button id="viewRaw">원본</button><button id="viewEdit">보정본</button><i></i><button id="exitView">닫기 ✕</button></div>
<div id="stage"><canvas id="detailImage"></canvas></div>
<div class="row"><button id="minusView" aria-label="축소">−</button><output id="scaleView"></output><button id="plusView" aria-label="확대">＋</button><button id="fitView">전체 보기</button><i></i><button id="pickView">색상 측정</button></div>
<div id="detailHint"></div>`
document.body.append(detail)
const stageEl=$('stage'),view=$('detailImage'),touches=new Map()
let originalView,editedView,focalX,focalY,mag,refineTimer,viewSession=0,picking
const hint=()=>{$('detailHint').textContent=picking?'측정할 곳을 누르면 작업실에 보정 색상이 표시됩니다.':'휠 또는 두 손가락으로 확대 · 드래그로 이동'}
function viewScale(){return mag*Math.min(stageEl.clientWidth/before.width,stageEl.clientHeight/before.height)}
function localPos(e){const b=stageEl.getBoundingClientRect();return [e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2]}
function sourcePoint([x,y]){const s=viewScale();return [focalX+x/s,focalY+y/s]}
function updateView(){
 if(!detail.open)return
 const w=stageEl.clientWidth,h=stageEl.clientHeight,s=viewScale()
 if(!w||!h)return
 const bound=(v,n,r)=>r>=n/2?n/2:Math.min(n-r,Math.max(r,v))
 focalX=bound(focalX,before.width,w/(2*s));focalY=bound(focalY,before.height,h/(2*s))
 const d=Math.min(devicePixelRatio,2,2600/Math.max(w,h))
 if(view.width!==Math.round(w*d)||view.height!==Math.round(h*d)){view.width=Math.round(w*d);view.height=Math.round(h*d)}
 const g=view.getContext('2d')
 g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h)
 const dx=w/2-focalX*s,dy=h/2-focalY*s
 if(!editedView&&originalView)originalView.draw(g,dx,dy,before.width*s,before.height*s);else g.drawImage(editedView?after:before,dx,dy,before.width*s,before.height*s)
 $('scaleView').textContent=+mag.toFixed(1)+'×'
 $('viewRaw').classList.toggle('primary',!editedView)
 $('viewEdit').classList.toggle('primary',editedView)
 $('minusView').disabled=mag<=1;$('plusView').disabled=mag>=24
 clearTimeout(refineTimer)
 if(!editedView||!originalView)return
 refineTimer=setTimeout(()=>{
   const k=originalView.width/before.width
   const x=Math.max(0,Math.floor(-dx/s*k)-48),y=Math.max(0,Math.floor(-dy/s*k)-48)
   const cw=Math.min(originalView.width-x,Math.ceil(w/s*k)+98),ch=Math.min(originalView.height-y,Math.ceil(h/s*k)+98)
   const ratio=Math.min(1,1850/Math.max(cw,ch))
   const raw=document.createElement('canvas'),result=document.createElement('canvas')
   raw.width=result.width=Math.max(1,Math.round(cw*ratio));raw.height=result.height=Math.max(1,Math.round(ch*ratio))
   originalView.draw(ctx(raw),0,0,raw.width,raw.height,x,y,cw,ch)
   processImage(raw,result,cur.v,cur.offset)
   g.clearRect(0,0,w,h);g.drawImage(result,dx+x*s/k,dy+y*s/k,cw*s/k,ch*s/k)
   raw.width=result.width=1
 },125)
}
function adjustView(factor,from=[0,0],to=from){
 const [x,y]=sourcePoint(from)
 mag=Math.max(1,Math.min(24,mag*factor))
 focalX=x-to[0]/viewScale();focalY=y-to[1]/viewScale();updateView()
}
async function openDetail(c,p){
 hideLenses()
 const session=++viewSession,r=cur
 focalX=p[0]*before.width;focalY=p[1]*before.height;mag=2;editedView=c===after;picking=false
 $('pickView').classList.remove('primary');hint()
 detail.showModal();document.body.style.overflow='hidden';updateView()
 try{
 const blob=r.demo?await (await fetch(r.file)).blob():await request(table('files').get(r.id))
 const bitmap=await croppedBitmap(blob,r.crop)
 if(session!==viewSession){bitmap.close();return}
 originalView=bitmap;updateView()
 }catch{$('detailHint').textContent='원본을 불러오지 못해 미리보기 해상도로 표시합니다.'}
}
detail.onclose=()=>{viewSession++;clearTimeout(refineTimer);originalView?.close();originalView=null;touches.clear();document.body.style.overflow='';view.width=1}
$('exitView').onclick=()=>detail.close()
$('viewRaw').onclick=()=>{editedView=false;updateView()}
$('viewEdit').onclick=()=>{editedView=true;updateView()}
$('plusView').onclick=()=>adjustView(1.5)
$('minusView').onclick=()=>adjustView(1/1.5)
$('fitView').onclick=()=>adjustView(1/mag)
$('pickView').onclick=()=>{picking=!picking;$('pickView').classList.toggle('primary',picking);hint()}
stageEl.onwheel=e=>{e.preventDefault();adjustView(Math.exp(-e.deltaY*.0025),localPos(e))}
function gesture(){
 const [a,b]=touches.values()
 return b?[[ (a[0]+b[0])/2,(a[1]+b[1])/2 ],Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))]:[a,1]
}
stageEl.onpointerdown=e=>{
 const p=localPos(e)
 if(picking){
 const [x,y]=sourcePoint(p)
 if(x>=0&&y>=0&&x<before.width&&y<before.height){point=[x/before.width,y/before.height];sampleColor();zoom(0);detail.close();toast('선택한 영역의 보정 색상 '+rgb.textContent)}
 return
 }
 stageEl.setPointerCapture(e.pointerId);touches.set(e.pointerId,p)
}
stageEl.onpointermove=e=>{
 if(!touches.has(e.pointerId))return
 const [old,len]=gesture();touches.set(e.pointerId,localPos(e));const [now,next]=gesture()
 adjustView(next/len,old,now)
}
stageEl.onlostpointercapture=stageEl.onpointerup=stageEl.onpointercancel=e=>touches.delete(e.pointerId)
window.addEventListener('resize',updateView)
for(const c of previews){
 c.tabIndex=0;c.setAttribute('aria-label',(c===before?'원본':'보정본')+' 크게 보기')
 c.onkeydown=e=>{if(e.key==='Enter')openDetail(c,[.5,.5])}
 const expand=document.createElement('button')
 expand.className='expand';expand.textContent='⛶ 크게 보기';expand.onclick=()=>openDetail(c,[.5,.5]);c.parentElement.append(expand)
}

async function originalBlob(r){
 return r.demo?await (await fetch(r.file)).blob():await request(table('files').get(r.id))
}
// All coordinates refer to the decoded, oriented image shown in the editor.
function region(photo,crop){
 const [x,y,width,height]=crop||[0,0,photo.width,photo.height]
 return {width,height,close:()=>photo.close(),
   draw(g,dx,dy,dw,dh,sx=0,sy=0,sw=width,sh=height){
     g.drawImage(photo,x+sx,y+sy,sw,sh,dx,dy,dw,dh)
   }}
}
async function croppedBitmap(blob,crop){
 return region(await createImageBitmap(blob),crop)
}
const cropDialog=document.createElement('dialog')
cropDialog.id='cropDialog'
cropDialog.innerHTML=`<div class="row"><h2>이미지 자르기</h2><i></i><select id="cropRatio" aria-label="자르기 비율"><option value="0">자유 비율</option><option value="1">1:1 정사각형</option><option value="4/3">4:3</option><option value="3/4">3:4</option><option value="16/9">16:9</option></select></div>
<div id="cropStage"><canvas id="cropSurface"></canvas></div>
<p>모서리를 끌어 크기를 바꾸고, 안쪽을 끌어 위치를 옮기세요.</p>
<div class="row"><output id="cropPixels"></output><button id="cropReset">원본 전체</button><i></i><button id="cropCancel">취소</button><button class="primary" id="cropApply">자르기 적용</button></div>`
document.body.append(cropDialog)
const surface=$('cropSurface'),ratioField=$('cropRatio')
let cropOwner,fullPhoto,selection,dragCrop,ratio=0
const clampCrop=(x,max)=>Math.max(0,Math.min(max,x))
async function openCrop(){
 if(!src||cropDialog.open)return
 const r=cur
 hideLenses()
 try{
 const image=await createImageBitmap(await originalBlob(r))
 if(cur!==r||cropDialog.open){image.close();return}
 cropOwner=r;fullPhoto=image
 selection=r.crop?[...r.crop]:[0,0,image.width,image.height]
 ratio=0;ratioField.value='0'
 cropDialog.showModal();layoutCrop()
 }catch{toast('원본 이미지를 열 수 없습니다.')}
}
function layoutCrop(){
 if(!cropDialog.open||!fullPhoto)return
 const stage=$('cropStage'),{width:w,height:h}=fullPhoto
 const k=Math.min((stage.clientWidth-24)/w,(stage.clientHeight-24)/h)
 surface.width=Math.max(1,Math.round(w*k*2));surface.height=Math.max(1,Math.round(h*k*2))
 surface.style.width=surface.width/2+'px';surface.style.height=surface.height/2+'px'
 paintCrop()
}
function paintCrop(){
 const g=surface.getContext('2d'),W=surface.width,H=surface.height
 const [x,y,w,h]=selection.map((v,j)=>v*(j%2?H/fullPhoto.height:W/fullPhoto.width))
 g.clearRect(0,0,W,H);g.drawImage(fullPhoto,0,0,W,H)
 g.fillStyle='#05070ac0';g.beginPath();g.rect(0,0,W,H);g.rect(x,y,w,h);g.fill('evenodd')
 g.lineWidth=2;g.strokeStyle='#ffffff99';g.beginPath()
 for(let j of [1,2]){
 g.moveTo(x+w*j/3,y);g.lineTo(x+w*j/3,y+h)
 g.moveTo(x,y+h*j/3);g.lineTo(x+w,y+h*j/3)
 }
 g.stroke();g.strokeStyle='#63e4bf';g.lineWidth=5;g.strokeRect(x,y,w,h)
 g.fillStyle='white'
 for(const a of [x,x+w])for(const b of [y,y+h]){
 g.beginPath();g.arc(a,b,15,0,Math.PI*2);g.fill();g.stroke()
 }
 $('cropPixels').textContent=selection[2]+' × '+selection[3]+' px'
}
ratioField.onchange=()=>{
 const [a,b=1]=ratioField.value.split('/').map(Number)
 ratio=a/b
 if(!ratio)return
 const {width:W,height:H}=fullPhoto
 const w=Math.max(1,Math.min(W,Math.round(H*ratio))),h=Math.max(1,Math.min(H,Math.round(W/ratio)))
 selection=[Math.floor((W-w)/2),Math.floor((H-h)/2),w,h];paintCrop()
}
function cropPointer(e){
 const b=surface.getBoundingClientRect()
 return [Math.round((e.clientX-b.left)*fullPhoto.width/b.width),Math.round((e.clientY-b.top)*fullPhoto.height/b.height)]
}
surface.onpointerdown=e=>{
 if(dragCrop)return
 const [u,v]=cropPointer(e),[x,y,w,h]=selection
 const ax=u<x+w/2?x+w:x,ay=v<y+h/2?y+h:y
 const d=24*fullPhoto.width/surface.clientWidth
 const corner=Math.abs(u-(2*x+w-ax))<=d&&Math.abs(v-(2*y+h-ay))<=d
 const inside=u>=x&&u<=x+w&&v>=y&&v<=y+h
 dragCrop={id:e.pointerId,u,v,x,y,w,h,move:inside&&!corner,ax:corner?ax:u,ay:corner?ay:v}
 surface.setPointerCapture(e.pointerId)
}
function resizeCrop(ax,ay,u,v,W,H,r){
 u=clampCrop(u,W);v=clampCrop(v,H)
 const left=u<ax||ax===W,top=v<ay||ay===H
 const maxW=left?ax:W-ax,maxH=top?ay:H-ay
 let w=Math.max(1,Math.abs(ax-u)),h=Math.max(1,Math.abs(ay-v))
 if(r){const span=Math.min(maxW,maxH*r,Math.min(w,h*r));w=Math.max(1,Math.round(span));h=Math.max(1,Math.round(span/r))}
 return [left?ax-w:ax,top?ay-h:ay,w,h]
}
surface.onpointermove=e=>{
 if(dragCrop?.id!==e.pointerId)return
 const [u,v]=cropPointer(e),{width:W,height:H}=fullPhoto,d=dragCrop
 selection=d.move?[clampCrop(d.x+u-d.u,W-d.w),clampCrop(d.y+v-d.v,H-d.h),d.w,d.h]:resizeCrop(d.ax,d.ay,u,v,W,H,ratio)
 paintCrop()
}
surface.onlostpointercapture=surface.onpointercancel=surface.onpointerup=e=>{if(dragCrop?.id===e.pointerId)dragCrop=null}
$('cropReset').onclick=()=>{ratio=0;ratioField.value='0';selection=[0,0,fullPhoto.width,fullPhoto.height];paintCrop()}
$('cropCancel').onclick=()=>cropDialog.close()
$('cropApply').onclick=()=>{
 if(cur!==cropOwner||!fullPhoto){cropDialog.close();return}
 const crop=selection[2]===fullPhoto.width&&selection[3]===fullPhoto.height?null:[...selection]
 cropDialog.close()
 if(JSON.stringify(cur.crop||null)===JSON.stringify(crop))return selectItem(cur,fullPhoto)
 record(cur,crop?'이미지 자르기':'원본 범위 복원')
 cur.crop=crop;save();selectItem(cur,fullPhoto);toast(crop?'자른 영역을 저장했습니다':'원본 범위를 복원했습니다')
}
cropDialog.onclose=()=>{fullPhoto?.close();fullPhoto=null;dragCrop=null}
window.addEventListener('resize',layoutCrop)

async function encodePhoto(im,r,w,h,ext,contain,progress=()=>{}){
   const W=im.width,H=im.height,same=w===W&&h===H
   let blob
   if(same&&ext==='png'&&typeof CompressionStream==='function'){
    blob=await pngRows(w,h,fullBands(im,r,progress))
   }else{
    const o=document.createElement('canvas');o.width=w;o.height=h
    const g=ctx(o)
    if(same){
     let y=0
     for await(const bytes of fullBands(im,r,progress)){
      const data=new ImageData(new Uint8ClampedArray(bytes.buffer),w)
      g.putImageData(data,0,y);y+=data.height
     }
    }else{
     const c=document.createElement('canvas');c.width=w;c.height=h
     const cg=ctx(c),s=(contain?Math.min:Math.max)(w/W,h/H)
     cg.imageSmoothingQuality='high';im.draw(cg,(w-W*s)/2,(h-H*s)/2,W*s,H*s)
     processImage(c,o,r.v,r.offset);c.width=1
    }
    if(ext==='jpg'||!same&&contain){g.globalCompositeOperation='destination-over';g.fillStyle='white';g.fillRect(0,0,w,h)}
    const mime='image/'+(ext==='jpg'?'jpeg':ext)
    blob=await new Promise(ok=>o.toBlob(ok,mime,1));o.width=1
    if(blob?.type!==mime)throw Error()
   }
   return blob
}

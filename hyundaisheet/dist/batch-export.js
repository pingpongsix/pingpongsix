// ZIP32, stored entries. Images are already compressed by the browser.
async function photoZip(records, size, ext, contain, report, signal) {
  const parts = [], directory = []
  let offset = 0
  for (const [index, record] of records.entries()) {
    signal.throwIfAborted()
    report(index, record.name)
    const image = await croppedBitmap(await originalBlob(record), record.crop)
    let photo
    try {
      photo = await encodePhoto(image, record, size, size, ext, contain)
    } finally {
      image.close()
    }
    if (offset + photo.size > 512 * 1024 * 1024) throw new RangeError()
    const bytes = new Uint8Array(await photo.arrayBuffer())
    let crc = 0xffffffff
    for (const byte of bytes) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8)
    const safe = Array.from(record.name.replace(/[\\/:*?"<>|\x00-\x1f]/g, '_')).slice(0, 48).join('')
    const name = new TextEncoder().encode(String(index+1).padStart(3,'0')+'_'+safe+'.'+ext)
    const local = new Uint8Array(30)
    const header = new DataView(local.buffer)
    header.setUint32(0, 0x04034b50, true)
    header.setUint16(4, 20, true)
    header.setUint16(6, 0x800, true) // UTF-8
    header.setUint16(12, 33, true) // 1980-01-01
    header.setUint32(14, ~crc, true)
    header.setUint32(18, photo.size, true)
    header.setUint32(22, photo.size, true)
    header.setUint16(26, name.length, true)
    const central = new Uint8Array(46)
    const entry = new DataView(central.buffer)
    entry.setUint32(0, 0x02014b50, true)
    entry.setUint16(4, 20, true)
    central.set(local.subarray(4), 6)
    entry.setUint32(42, offset, true)
    directory.push(central, name)
    parts.push(local, name, photo)
    offset += local.length + name.length + photo.size
  }
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, records.length, true)
  end.setUint16(10, records.length, true)
  end.setUint32(12, directory.reduce((sum, part) => sum + part.length, 0), true)
  end.setUint32(16, offset, true)
  return new Blob([...parts, ...directory, end], {type:'application/zip'})
}

function zipDialog() {
  const records = items.slice()
  modal('보정본 ZIP 저장', `
    <p>사진마다 적용한 색상과 자르기를 반영합니다.</p>
    <div class=row><button id=zipAll>전체 선택</button><button id=zipMine>업로드만</button><button id=zipNone>해제</button></div>
    <div id=zipList>${records.map(r => `<label><input type=checkbox ${r===cur?'checked':''}><img loading=lazy alt="" src="${esc(r.thumb)}">${esc(r.name)}</label>`).join('')}</div>
    <div id=zipOptions>
      <select id=zipSize aria-label="정사각형 크기">${[800,1000,1200].map(n=>`<option value="${n}">${n} × ${n} px</option>`).join('')}</select>
      <select id=zipExt aria-label="파일 형식"><option>JPG</option><option>PNG</option><option>WebP</option></select>
    </div>
    <select id=zipFit style="width:100%;margin-top:10px" aria-label="비율 처리"><option>전체 표시 · 흰 여백</option><option>중앙 자르기</option></select>
    <p id=zipStatus role=status></p><button class=primary id=zipRun></button>`)
  const checks = [...$('zipList').querySelectorAll('input')]
  const selected = () => records.filter((_,i)=>checks[i].checked)
  const run = $('zipRun'), status = $('zipStatus')
  function update() {
    const count = selected().length
    run.disabled = !count || count > 65535
    run.textContent = count+'장 ZIP 저장'
    status.textContent = count > 65535 ? '사진을 나누어 선택하세요.' : ''
  }
  function choose(test) {
    checks.forEach((check,i)=>check.checked=test(records[i]))
    update()
  }
  $('zipList').onchange = update
  $('zipAll').onclick = () => choose(()=>true)
  $('zipMine').onclick = () => choose(r=>!r.demo)
  $('zipNone').onclick = () => choose(()=>false)
  update()
  run.onclick = async () => {
    const list = selected(), size = +$('zipSize').value
    const controller = new AbortController()
    const controls = box.querySelectorAll('#zipList input, select, button[id]')
    controls.forEach(el=>el.disabled=true)
    const cancel = () => controller.abort()
    box.addEventListener('close', cancel, {once:true})
    try {
      const zip = await photoZip(list, size, $('zipExt').value.toLowerCase(), !$('zipFit').selectedIndex,
        (i,name)=>status.textContent=`${i+1} / ${list.length} · ${name} 처리 중`, controller.signal)
      if (!controller.signal.aborted && box.open && run.isConnected) {
        saveFile(zip, '현대시트_'+size+'px_'+list.length+'장.zip')
        box.close()
      }
    } catch (error) {
      status.textContent = error instanceof RangeError ? '용량이 큽니다. 사진을 나누어 저장하세요.' : '저장 실패 · '+status.textContent+' · 사진을 확인해 주세요.'
    } finally {
      box.removeEventListener('close', cancel)
      controls.forEach(el=>el.disabled=false)
    }
  }
}

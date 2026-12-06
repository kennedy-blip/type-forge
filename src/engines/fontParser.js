const dec = new TextDecoder('ascii')
const readTag = (view, offset) => dec.decode(new Uint8Array(view.buffer, view.byteOffset + offset, 4))
const fixed = (view, offset) => view.getInt32(offset) / 65536
const ensure = (view, offset, size) => { if (offset < 0 || size < 0 || offset + size > view.byteLength) throw new Error('Font file is truncated or malformed.') }
export function parseFont(buffer) {
  const view = buffer instanceof DataView ? buffer : new DataView(buffer)
  ensure(view, 0, 12)
  const scaler = view.getUint32(0), numTables = view.getUint16(4), tables = {}
  ensure(view, 12, numTables * 16)
  for (let i=0;i<numTables;i++) { const p=12+i*16, tag=readTag(view,p), offset=view.getUint32(p+8), length=view.getUint32(p+12); ensure(view,offset,length); tables[tag]={offset,length} }
  const tableView = (tag) => { const t=tables[tag]; return t ? new DataView(view.buffer,view.byteOffset+t.offset,t.length) : null }
  const fvar=tableView('fvar'), axes=[], instances=[]
  if (fvar && fvar.byteLength>=16) {
    const axisOffset=fvar.getUint16(4), axisCount=fvar.getUint16(8), axisSize=fvar.getUint16(10), instanceCount=fvar.getUint16(12), instanceSize=fvar.getUint16(14)
    for(let i=0;i<axisCount;i++) { const p=axisOffset+i*axisSize; if(p+axisSize>fvar.byteLength) break
      axes.push({tag:readTag(fvar,p),min:fixed(fvar,p+4),default:fixed(fvar,p+8),max:fixed(fvar,p+12),nameId:fvar.getUint16(p+18)}) }
    const start=axisOffset+axisCount*axisSize
    for(let i=0;i<instanceCount;i++){const p=start+i*instanceSize;if(p+instanceSize>fvar.byteLength)break
      instances.push({nameId:fvar.getUint16(p),coordinates:axes.map((axis,j)=>({tag:axis.tag,value:fixed(fvar,p+4+j*4)}))})}
  }
  const head=tableView('head'), hhea=tableView('hhea'), maxp=tableView('maxp'), os2=tableView('OS/2'), post=tableView('post'), name=tableView('name')
  const names=[]
  if(name&&name.byteLength>=6){const count=name.getUint16(2),base=name.getUint16(4);for(let i=0;i<count;i++){const p=6+i*12;if(p+12>name.byteLength)break;const platform=name.getUint16(p),nameId=name.getUint16(p+6),len=name.getUint16(p+8),off=base+name.getUint16(p+10);if(off+len<=name.byteLength&&[1,2,4,6].includes(nameId)){const bytes=new Uint8Array(name.buffer,name.byteOffset+off,len);let value='';try{value=platform===0||platform===3?new TextDecoder('utf-16be').decode(bytes):dec.decode(bytes)}catch{};names.push({nameId,value})}}}
  const hmtx=tableView('hmtx'), metrics=[]
  if(hmtx&&hhea&&maxp){const count=maxp.getUint16(4), longCount=Math.min(hhea.getUint16(34),count);let advance=0;for(let i=0;i<count;i++){if(i<longCount){const p=i*4;if(p+4>hmtx.byteLength)break;advance=hmtx.getUint16(p);metrics.push({advanceWidth:advance,leftSideBearing:hmtx.getInt16(p+2)})}else{const p=longCount*4+(i-longCount)*2;if(p+2>hmtx.byteLength)break;metrics.push({advanceWidth:advance,leftSideBearing:hmtx.getInt16(p)})}}}
  const os2Info=os2&&os2.byteLength>=74?{weightClass:os2.getUint16(4),widthClass:os2.getUint16(6),xHeight:os2.byteLength>=88?os2.getInt16(86):null,capHeight:os2.byteLength>=90?os2.getInt16(88):null}:null
  const headInfo=head&&head.byteLength>=54?{unitsPerEm:head.getUint16(18),indexToLocFormat:head.getInt16(50)}:null
  return {scaler,numTables,tables:Object.keys(tables),axes,instances,names,metrics,os2:os2Info,head:headInfo,hhea:hhea?{ascender:hhea.getInt16(4),descender:hhea.getInt16(6),lineGap:hhea.getInt16(8),numberOfHMetrics:hhea.getUint16(34)}:null,maxp:maxp?{glyphCount:maxp.getUint16(4)}:null,post:post&&post.byteLength>=16?{italicAngle:post.getInt32(4)/65536,underlinePosition:post.getInt16(8),underlineThickness:post.getInt16(10)}:null}
}
async function inflateTable(bytes){
  if(typeof DecompressionStream==='undefined')throw new Error('This browser cannot decompress WOFF tables. Try importing TTF or OTF for full metadata parsing.')
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}
async function decodeWoff(buffer){
  const view=new DataView(buffer);ensure(view,0,44)
  if(readTag(view,0)!=='wOFF')throw new Error('Not a WOFF file.')
  const flavor=view.getUint32(4),count=view.getUint16(12);ensure(view,44,count*20)
  const records=[]
  for(let i=0;i<count;i++){const p=44+i*20,tag=readTag(view,p),offset=view.getUint32(p+4),compressed=view.getUint32(p+8),original=view.getUint32(p+12);ensure(view,offset,compressed);let data=new Uint8Array(buffer,offset,compressed);if(compressed<original)data=await inflateTable(data);if(data.length!==original)throw new Error(`WOFF table ${tag} has an invalid decompressed size.`);records.push({tag,data})}
  const power=2**Math.floor(Math.log2(count)),headerSize=12+count*16;let cursor=headerSize
  const layout=records.map(record=>{cursor=(cursor+3)&~3;const item={...record,offset:cursor};cursor+=record.data.length;return item})
  const sfnt=new Uint8Array(cursor),out=new DataView(sfnt.buffer);out.setUint32(0,flavor);out.setUint16(4,count);out.setUint16(6,power*16);out.setUint16(8,Math.log2(power));out.setUint16(10,count*16-power*16)
  layout.forEach((record,i)=>{const p=12+i*16;for(let j=0;j<4;j++)sfnt[p+j]=record.tag.charCodeAt(j);out.setUint32(p+4,0);out.setUint32(p+8,record.offset);out.setUint32(p+12,record.data.length);sfnt.set(record.data,record.offset)})
  return sfnt.buffer
}
export async function parseFontFile(file) {
  const buffer=await file.arrayBuffer(),view=new DataView(buffer)
  if(view.byteLength>=4&&readTag(view,0)==='wOFF')return parseFont(await decodeWoff(buffer))
  if(view.byteLength>=4&&readTag(view,0)==='wOF2')throw new Error('WOFF2 is ready for browser rendering, but this lightweight parser needs a TTF/OTF or WOFF file to inspect its tables.')
  return parseFont(buffer)
}

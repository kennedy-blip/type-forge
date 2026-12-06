import { zipSync } from 'fflate'
const encoder=new TextEncoder()
export function buildTokens({family='Inter',base=16,ratio=1.25,weights=[400,500,650,750],lineHeights=[1.15,1.35,1.5],axes={}}={}){
  const typeScale=Array.from({length:8},(_,index)=>({step:index-2,px:Number((base*ratio**(index-2)).toFixed(2)),rem:Number((ratio**(index-2)).toFixed(4))}))
  return {fontFamily:family,baseSizePx:base,modularRatio:ratio,typeScale,lineHeights,weights,axes}
}
export function createFontKit({css,fontBytes,specimen,tokens,metadata={},filename='typeforge-font.woff2',selection={css:true,specimen:true,tokens:true}}={}){
  if(!(fontBytes instanceof Uint8Array))throw new TypeError('Font source must be a Uint8Array.')
  const entries={[filename]:fontBytes}
  if(selection.css)entries['typeforge.css']=encoder.encode(css)
  if(selection.tokens)entries['tokens.json']=encoder.encode(JSON.stringify(tokens,null,2))
  if(selection.specimen)entries['specimen.html']=encoder.encode(specimen)
  entries['font-metadata.json']=encoder.encode(JSON.stringify(metadata,null,2))
  return zipSync(entries,{level:6})
}
export function kitCss({family='Inter',filename='typeforge-font.woff2',format='woff2',weightRange='100 900',axes={}}={}){
  const settings=Object.entries(axes).map(([tag,value])=>`"${tag}" ${value}`).join(', ')
  return `@font-face {\n  font-family: '${family}';\n  src: url('./${filename}') format('${format}');\n  font-weight: ${weightRange};\n  font-display: swap;\n}\n\n.specimen {\n  font-family: '${family}', sans-serif;${settings?`\n  font-variation-settings: ${settings};`:''}\n}`
}

export function scorePairing(a={},b={}){
  const parts={},notes=[]
  if(Number.isFinite(a.xHeightRatio)&&Number.isFinite(b.xHeightRatio)){
    const ratioMatch=Math.max(0,1-Math.abs(a.xHeightRatio-b.xHeightRatio)/0.3)
    parts.xHeight=ratioMatch*40
    notes.push(Math.abs(a.xHeightRatio-b.xHeightRatio)<0.04?'Parsed x-height ratios are closely aligned.':'Parsed x-height ratios create a more distinct hierarchy.')
  }
  if(Number.isFinite(a.widthClass)&&Number.isFinite(b.widthClass)){
    const widthMatch=Math.max(0,1-Math.abs(a.widthClass-b.widthClass)/6)
    parts.width=widthMatch*30
    notes.push(Math.abs(a.widthClass-b.widthClass)<1?'OS/2 width classes are aligned.':'OS/2 width classes differ; check line breaks at the intended measure.')
  }
  if(Array.isArray(a.axes)&&Array.isArray(b.axes)){
    const overlap=a.axes.length&&b.axes.length?a.axes.filter(tag=>b.axes.includes(tag)).length/Math.max(a.axes.length,b.axes.length):0
    parts.axes=overlap*30
    notes.push(overlap?'The fonts share variable-axis tags.':'There are no matching variable-axis tags.')
  }
  const available=Object.values(parts),score=available.length?Math.round(available.reduce((sum,value)=>sum+value,0)/available.length*Object.keys(parts).length):0
  return {score,parts,explanation:notes.length?`${notes.join(' ')} Contrast and personality need glyph-level inspection and are not scored here.`:'Insufficient parsed font metadata to produce a pairing score.'}
}

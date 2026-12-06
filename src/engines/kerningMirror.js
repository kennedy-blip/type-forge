export function contourDistance(a, b) {
  let best={distance:Infinity,from:null,to:null}
  for(const p of a||[]) for(const q of b||[]){const distance=Math.hypot(q.x-p.x,q.y-p.y);if(distance<best.distance)best={distance,from:p,to:q}}
  return best
}
export function autoKernPair(left, right, {targetDistance=80, upm=1000, clamp=[-0.15*upm,0.02*upm]}={}) {
  if(!left?.length||!right?.length)return {kern:0,distance:null,reason:'Outlines are required to measure this pair.'}
  const gap=contourDistance(left,right).distance
  const kern=Math.max(clamp[0],Math.min(clamp[1],targetDistance-gap))
  return {kern,distance:gap,targetDistance,reason:`Nearest contour gap ${gap.toFixed(1)} UPM; target ${targetDistance} UPM.`}
}
export function spacingScore(values){
  const valid=values.filter(Number.isFinite);if(!valid.length)return {score:0,mean:0,stdDev:0,outliers:[]}
  const mean=valid.reduce((a,b)=>a+b,0)/valid.length, variance=valid.reduce((a,b)=>a+(b-mean)**2,0)/valid.length, stdDev=Math.sqrt(variance)
  return {score:Math.max(0,100*(1-(stdDev/(Math.abs(mean)||1)))),mean,stdDev,outliers:valid.map((v,index)=>({index,value:v,z:stdDev?(v-mean)/stdDev:0})).filter(v=>Math.abs(v.z)>1.8)}
}
export function kernMatrix(chars='ABCDEFGHIJKLMNOPQRSTUVWXYZ') { const pairs=[];for(const left of chars)for(const right of chars)pairs.push(`${left}${right}`);return pairs }

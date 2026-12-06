const GL12 = [
  [-0.9815606342467192, 0.04717533638651183], [-0.9041172563704749, 0.1069393259953184],
  [-0.7699026741943047, 0.1600783285433462], [-0.5873179542866175, 0.2031674267230659],
  [-0.3678314989981802, 0.2334925365383548], [-0.1252334085114692, 0.2491470458134028],
  [0.1252334085114692, 0.2491470458134028], [0.3678314989981802, 0.2334925365383548],
  [0.5873179542866175, 0.2031674267230659], [0.7699026741943047, 0.1600783285433462],
  [0.9041172563704749, 0.1069393259953184], [0.9815606342467192, 0.04717533638651183],
]
const mix = (a, b, t) => a + (b - a) * t
export const point = (x, y) => ({ x, y })
export function cubicAt(p0, p1, p2, p3, t) {
  const u = 1 - t
  return { x: u ** 3 * p0.x + 3 * u ** 2 * t * p1.x + 3 * u * t ** 2 * p2.x + t ** 3 * p3.x,
    y: u ** 3 * p0.y + 3 * u ** 2 * t * p1.y + 3 * u * t ** 2 * p2.y + t ** 3 * p3.y }
}
export function cubicDerivative(p0, p1, p2, p3, t) {
  const u = 1 - t
  return { x: 3 * u ** 2 * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t ** 2 * (p3.x - p2.x),
    y: 3 * u ** 2 * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t ** 2 * (p3.y - p2.y) }
}
export function splitCubic(curve, t = 0.5) {
  const [p0, p1, p2, p3] = curve
  const a = point(mix(p0.x,p1.x,t), mix(p0.y,p1.y,t)), b = point(mix(p1.x,p2.x,t), mix(p1.y,p2.y,t)), c = point(mix(p2.x,p3.x,t), mix(p2.y,p3.y,t))
  const d = point(mix(a.x,b.x,t),mix(a.y,b.y,t)), e = point(mix(b.x,c.x,t),mix(b.y,c.y,t)), f = point(mix(d.x,e.x,t),mix(d.y,e.y,t))
  return [[p0,a,d,f],[f,e,c,p3]]
}
export function cubicLength(p0, p1, p2, p3) {
  let length = 0
  for (const [node, weight] of GL12) {
    const d = cubicDerivative(p0,p1,p2,p3,(node + 1) / 2)
    length += weight * Math.hypot(d.x,d.y) / 2
  }
  return length
}
export function flattenCubic(curve, tolerance = 0.1, maxDepth = 16) {
  const result = [curve[0]]
  const flat = (p) => {
    const [a,b,c,d] = p, dx = d.x-a.x, dy=d.y-a.y, den=Math.hypot(dx,dy) || 1
    return Math.max(Math.abs(dy*b.x-dx*b.y+d.x*a.y-d.y*a.x), Math.abs(dy*c.x-dx*c.y+d.x*a.y-d.y*a.x)) / den
  }
  const visit = (c, depth) => {
    if (depth >= maxDepth || flat(c) <= tolerance) { result.push(c[3]); return }
    const [left,right] = splitCubic(c)
    visit(left, depth+1); visit(right, depth+1)
  }
  visit(curve,0)
  return result
}
export function signedArea(contour) {
  if (!contour || contour.length < 3) return 0
  let sum = 0
  for (let i=0; i<contour.length; i++) { const a=contour[i], b=contour[(i+1)%contour.length]; sum += a.x*b.y-b.x*a.y }
  return sum/2
}
export function outlineArea(contours) { return contours.reduce((sum, contour) => sum + signedArea(contour), 0) }
export function windingNumber(p, contour) {
  let winding = 0
  for (let i=0;i<contour.length;i++) { const a=contour[i], b=contour[(i+1)%contour.length]
    if (a.y <= p.y) { if (b.y > p.y && (b.x-a.x)*(p.y-a.y)-(p.x-a.x)*(b.y-a.y) > 0) winding++ }
    else if (b.y <= p.y && (b.x-a.x)*(p.y-a.y)-(p.x-a.x)*(b.y-a.y) < 0) winding--
  }
  return winding
}
export function pointInOutline(p, contours) { return contours.reduce((n,c)=>n+windingNumber(p,c),0) !== 0 }
export function curveExtrema(p0,p1,p2,p3) {
  const roots = (a,b,c) => {
    if (Math.abs(a)<1e-12) return Math.abs(b)<1e-12 ? [] : [-c/b]
    const disc=b*b-4*a*c
    if (disc<0) return []
    const s=Math.sqrt(disc); return [(-b+s)/(2*a),(-b-s)/(2*a)]
  }
  const axis=(v0,v1,v2,v3) => roots(-v0+3*v1-3*v2+v3, 2*(v0-2*v1+v2), v1-v0).filter(t=>t>0&&t<1)
  return { x: axis(p0.x,p1.x,p2.x,p3.x), y: axis(p0.y,p1.y,p2.y,p3.y) }
}
export function contourAreaFromCubics(curves, samplesPerCurve = 32) {
  const points=[]
  for (const c of curves) for(let i=0;i<samplesPerCurve;i++) points.push(cubicAt(...c,i/samplesPerCurve))
  return signedArea(points)
}
export function curveLength(curve) { return cubicLength(...curve) }
export const goldenVectors = Object.freeze({
  curveLength: { curve: [{x:0,y:0},{x:0,y:100},{x:100,y:100},{x:100,y:0}], expected: 200 },
  outlineArea: { outline: [[{x:0,y:0},{x:100,y:0},{x:100,y:100},{x:0,y:100}]], expected: 10000 },
})

import opentype from 'opentype.js'
import { cubicAt } from './bezierMetrics.js'
export function parseOutlineFont(buffer){return opentype.parse(buffer)}
export function sampleGlyphContours(glyph,segments=20){
  const contours=[];let contour=[],current={x:0,y:0},start={x:0,y:0}
  const finish=()=>{if(contour.length>2)contours.push(contour);contour=[]}
  for(const command of glyph.path.commands){
    if(command.type==='M'){finish();current={x:command.x,y:command.y};start={...current};contour.push({...current})}
    else if(command.type==='L'){current={x:command.x,y:command.y};contour.push({...current})}
    else if(command.type==='C'){const p0=current,p1={x:command.x1,y:command.y1},p2={x:command.x2,y:command.y2},p3={x:command.x,y:command.y};for(let i=1;i<=segments;i++)contour.push(cubicAt(p0,p1,p2,p3,i/segments));current=p3}
    else if(command.type==='Q'){const p0=current,p1={x:command.x1,y:command.y1},p2={x:command.x,y:command.y};for(let i=1;i<=segments;i++){const t=i/segments,u=1-t;contour.push({x:u*u*p0.x+2*u*t*p1.x+t*t*p2.x,y:u*u*p0.y+2*u*t*p1.y+t*t*p2.y})}current=p2}
    else if(command.type==='Z'){current={...start};finish()}
  }
  finish();return contours
}
export function glyphPointCloud(glyph,segments=20){return sampleGlyphContours(glyph,segments).flat()}

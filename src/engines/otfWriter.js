import opentype from 'opentype.js'

function toFontPoint({x,y}){return {x:Math.round(x*2.5),y:Math.round((195-y)*2.5)}}
export function buildInstallableFont(nodes,{familyName='Type Forge Study',advanceWidth=1000}={}){
  if(!Array.isArray(nodes)||nodes.length<3)throw new Error('A closed contour needs at least three anchor points.')
  const path=new opentype.Path()
  const first=toFontPoint(nodes[0]);path.moveTo(first.x,first.y)
  for(let i=1;i<nodes.length;i++){
    const prev=nodes[i-1],next=nodes[i],start=toFontPoint(prev),end=toFontPoint(next)
    const c1=toFontPoint({x:prev.x+(next.x-prev.x)*.28,y:prev.y+(next.y-prev.y)*.08-16})
    const c2=toFontPoint({x:prev.x+(next.x-prev.x)*.72,y:next.y+(prev.y-next.y)*.08-16})
    path.curveTo(c1.x,c1.y,c2.x,c2.y,end.x,end.y)
  }
  const last=nodes.at(-1),start=toFontPoint(last),end=first
  path.curveTo(start.x-18,start.y-30,end.x+18,end.y-30,end.x,end.y);path.close()
  const empty=new opentype.Path();empty.moveTo(120,0);empty.lineTo(120,700);empty.lineTo(620,700);empty.lineTo(620,0);empty.close();empty.moveTo(190,70);empty.lineTo(550,70);empty.lineTo(550,630);empty.lineTo(190,630);empty.close()
  const notdef=new opentype.Glyph({name:'.notdef',unicode:0,path:empty,advanceWidth:700,leftSideBearing:80})
  const glyph=new opentype.Glyph({name:'A',unicode:65,path,advanceWidth,leftSideBearing:40})
  const space=new opentype.Glyph({name:'space',unicode:32,path:new opentype.Path(),advanceWidth:320,leftSideBearing:0})
  const font=new opentype.Font({familyName,styleName:'Regular',unitsPerEm:1000,ascender:800,descender:-200,glyphs:[notdef,space,glyph]})
  return font
}
export function exportOtf(nodes,options){return buildInstallableFont(nodes,options).toArrayBuffer()}

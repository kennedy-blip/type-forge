import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import opentype from 'opentype.js'
import { unzipSync } from 'fflate'
import { cubicLength, outlineArea, pointInOutline, splitCubic } from '../src/engines/bezierMetrics.js'
import { parseFont } from '../src/engines/fontParser.js'
import { autoKernPair, spacingScore } from '../src/engines/kerningMirror.js'
import { glyphPointCloud, parseOutlineFont } from '../src/engines/glyphOutline.js'
import { scorePairing } from '../src/engines/pairingMirror.js'
import { exportOtf } from '../src/engines/otfWriter.js'
import { buildTokens, createFontKit } from '../src/engines/kitMirror.js'
import { decodeShareCode, encodeShareCode } from '../src/engines/shareCodes.js'
import { createBootstrapPackage } from '../src/engines/apkStreamGenerator.js'

const square=[[{x:0,y:0},{x:100,y:0},{x:100,y:100},{x:0,y:100}]]
test('cubic arc length uses Gauss-Legendre quadrature',()=>{
  const length=cubicLength({x:0,y:0},{x:0,y:100},{x:100,y:100},{x:100,y:0})
  assert.ok(Math.abs(length-200)<0.01)
})
test('outline area and point winding are stable',()=>{
  assert.equal(outlineArea(square),10000)
  assert.equal(pointInOutline({x:50,y:50},square),true)
  assert.equal(pointInOutline({x:150,y:50},square),false)
})
test('de Casteljau subdivision joins at a shared midpoint',()=>{
  const curve=[{x:0,y:0},{x:0,y:100},{x:100,y:100},{x:100,y:0}],parts=splitCubic(curve)
  assert.deepEqual(parts[0][3],parts[1][0])
})
test('bundled Inter fvar table parses from the actual TTF',async()=>{
  const bytes=await readFile(new URL('../public/fonts/inter-variable.ttf',import.meta.url))
  const font=parseFont(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
  assert.equal(font.axes.find(axis=>axis.tag==='wght')?.min,100)
  assert.equal(font.axes.find(axis=>axis.tag==='wght')?.default,400)
  assert.equal(font.axes.find(axis=>axis.tag==='wght')?.max,900)
  assert.ok(font.tables.includes('fvar'))
})
test('actual Inter contours propose negative AV and near-zero HH kern',async()=>{
  const bytes=await readFile(new URL('../public/fonts/inter-variable.ttf',import.meta.url))
  const font=parseOutlineFont(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
  const measure=pair=>{const leftGlyph=font.charToGlyph(pair[0]),rightGlyph=font.charToGlyph(pair[1]);const left=glyphPointCloud(leftGlyph),right=glyphPointCloud(rightGlyph).map(point=>({x:point.x+leftGlyph.advanceWidth,y:point.y}));const target=Math.max(0,leftGlyph.advanceWidth-leftGlyph.xMax+(rightGlyph.leftSideBearing||0));return autoKernPair(left,right,{targetDistance:target,upm:font.unitsPerEm}).kern}
  assert.ok(measure('AV')<0)
  assert.ok(Math.abs(measure('HH'))<0.01)
})
test('OTF export re-parses and contains an editable A glyph',()=>{
  const bytes=exportOtf([{x:70,y:195},{x:140,y:50},{x:265,y:62},{x:323,y:195}])
  const font=opentype.parse(bytes)
  assert.equal(font.charToGlyph('A').name,'A')
  assert.ok(font.glyphs.length>=3)
})
test('share codes round-trip and reject tampering',()=>{
  const code=encodeShareCode('SPECIMEN',{text:'A quiet specimen',theme:'Obsidian'})
  assert.equal(decodeShareCode(code).payload.text,'A quiet specimen')
  assert.throws(()=>decodeShareCode(code.slice(0,-2)+'aa'),/checksum|payload/i)
})
test('font kit is a valid ZIP and contains source plus selected artifacts',()=>{
  const zip=createFontKit({css:'@font-face{}',fontBytes:new Uint8Array([1,2,3]),specimen:'<h1>Hi</h1>',tokens:buildTokens({family:'Inter'}),selection:{css:true,specimen:true,tokens:false}})
  const files=unzipSync(zip)
  assert.deepEqual([...files['typeforge-font.woff2']],[1,2,3])
  assert.ok(files['typeforge.css'])
  assert.ok(files['specimen.html'])
  assert.equal(files['tokens.json'],undefined)
})
test('bootstrap APK fallback is a checksummed ZIP that says it is not installable',async()=>{
  const zip=await createBootstrapPackage({appUrl:'https://example.test'}),files=unzipSync(zip)
  const readme=new TextDecoder().decode(files['README-INSTALL.txt'])
  assert.match(readme,/not an installable Android APK/i)
  assert.ok(files['shortcut.json'])
  assert.ok(files['checksum-manifest.sha256'])
})
test('pairing and spacing mirrors return bounded metrics',()=>{
  const pairing=scorePairing({xHeightRatio:.7,widthClass:5,axes:['wght']},{xHeightRatio:.69,widthClass:5,axes:['wght']})
  assert.ok(pairing.score>=0&&pairing.score<=100)
  const spacing=spacingScore([1,1,1,1,1])
  assert.equal(spacing.score,100)
  assert.ok(autoKernPair([{x:0,y:0}],[{x:10,y:0}],{targetDistance:20}).kern>0)
})

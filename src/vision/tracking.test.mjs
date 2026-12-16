import assert from 'node:assert/strict'
import test from 'node:test'
import { Players, Verdict } from './players.ts'

test('separate face tracks survive detection order changes and expire',()=>{
  const players=new Players()
  const face=x=>({face:{nose:{x,y:.5},forehead:{x,y:.3},chin:{x,y:.7}},expression:{}})
  const order=(xs,t)=>players.update(xs.map(face),t).map(p=>p.id)
  assert.deepEqual(order([.2,.5,.8],0),[1,2,3])
  assert.deepEqual(order([.8,.19,.51],90),[3,1,2])
  assert.deepEqual(order([.49,.8],150),[2,3])
  assert.deepEqual(order([.21],200),[1])
  order([],300)
  assert.deepEqual(order([.21],600),[4])
})

test('verdict requires a deliberate brow raise and does not repeat while held',()=>{
  const game=new Verdict()
  game.update(.8,0)
  game.update(.8,200)
  assert.equal(game.label,'')
  game.update(.1,250)
  game.update(.8,300)
  game.update(.8,460)
  assert.equal(game.until,4960)
  game.update(.9,5000)
  game.update(.9,5300)
  assert.equal(game.until,4960)
  game.play(5400,.4)
  assert.equal(game.label,'IMPISH')
  game.play(5500,.8)
  assert.equal(game.label,'ADMIRABLE')
})

test('slow consecutive frames retain verdict ownership',()=>{
  const players=new Players()
  const person=()=>({face:{nose:{x:.5,y:.5},forehead:{x:.5,y:.3},chin:{x:.5,y:.7}},expression:{}})
  const [first]=players.update([person()],0)
  const [second]=players.update([person()],800)
  assert.equal(second.id,first.id)
})

import { PoseFilter } from './stabilize.ts'
test('costumes smooth small movements, follow a wave and retain brief joint losses',()=>{
  const filter=new PoseFilter()
  const face={forehead:{x:100,y:80},chin:{x:100,y:260},nose:{x:100,y:180}}
  const base={left:{x:.1,y:.4},right:{x:.35,y:.4},nose:{x:.23,y:.32},leftArm:{elbow:{x:.1,y:.6},wrist:{x:.14,y:.8}}}
  filter.update(1,face,base,0)
  const jitter=filter.update(1,face,{...base,left:{x:.104,y:.4}},33)
  assert.ok(jitter.left.x>.1&&jitter.left.x<.102)
  const wave=filter.update(1,face,{...base,leftArm:{...base.leftArm,wrist:{x:.14,y:.25}}},66)
  assert.ok(wave.leftArm.wrist.y<.3)
  assert.ok(filter.update(1,face,undefined,130).leftArm)
  assert.equal(filter.update(2,face,undefined,131),undefined)
  assert.equal(filter.update(1,face,undefined,501),undefined)
})

import {Garment} from './garment.ts'
test('jacket eases through lost joints and keeps sleeve caps on the shoulder line',()=>{
  const garment=new Garment()
  const face={forehead:{x:640,y:55},chin:{x:640,y:205}}
  const pose={left:{x:.38,y:.35},right:{x:.62,y:.36},leftArm:{elbow:{x:.32,y:.50},wrist:{x:.30,y:.25}}}
  const a=garment.sample(1,face,pose,0)
  const b=garment.sample(1,face,undefined,16)
  assert.ok(b.left.wrist.y>a.left.wrist.y && b.left.wrist.y-a.left.wrist.y<60)
  const c=garment.sample(1,face,pose,32)
  assert.ok(c.left.wrist.y<b.left.wrist.y)
  assert.ok(Math.abs(Math.hypot(c.left.shoulder.x-c.x,c.left.shoulder.y-c.y)-c.w*.29)<.01)
  const d=garment.sample(2,face,pose,32,1.2,.1)
  assert.ok(d.w>a.w&&d.y<a.y)
  assert.deepEqual(garment.sample(3,face,{...pose,left:pose.right,right:pose.left},32),garment.sample(4,face,undefined,32))
})

import {measure} from './expression.ts'

function sample(scores={},gap=0,angle=0){
  const p=[]
  for(const [i,x,y] of [[33,-70,0],[133,-30,0],[362,30,0],[263,70,0],
    [159,-50,scores.eyeBlinkRight?0:-6],[145,-50,scores.eyeBlinkRight?0:6],[386,50,-6],[374,50,6],[468,-56,0],[473,54,0],
    [13,0,95],[14,0,95+gap],[61,-39,95],[291,39,95]]){
    p[i]={x:.5+(x*Math.cos(angle)-y*Math.sin(angle))/1280,
      y:.5+(y*Math.cos(angle)+x*Math.sin(angle))/720}
  }
  return measure(p,scores,1280,720)
}

test('wink excludes closed eye from gaze at different head rolls',()=>{
  for(const angle of [0,.6,-.4]){
    const e=sample({eyeBlinkRight:1,browOuterUpLeft:.83,mouthSmileRight:.7},0,angle)
    assert.equal(e.blinkL,1)
    assert.equal(e.blinkR,0)
    assert.ok(Math.abs(e.gazeX-.5)<1e-6)
    assert.equal(e.browR,.83)
    assert.equal(e.smileL,.7)
  }
})

test('speech uses lip separation, including closed and pursed lips',()=>{
  assert.equal(sample({jawOpen:.5}).jaw,0)
  assert.ok(sample({jawOpen:.7},35,.45).jaw>.98)
  assert.ok(sample({mouthPucker:.9}).lipWidth<.8)
})

test('gaze stays steady through a blink and resets after a gap',()=>{
  const players=new Players()
  const frame=(now,value,blink)=>players.update([{face:{nose:{x:.4,y:.4},forehead:{x:.4,y:.2},chin:{x:.4,y:.6}},
    expression:{blinkL:blink,blinkR:blink,gazeX:value}}],now)[0].expression
  frame(0,1,0)
  const closed=frame(32,-1,1)
  assert.ok(closed.blinkL>.95)
  assert.equal(closed.gazeX,1)
  assert.ok(Math.abs(frame(64,-1,0).gazeX)<.2)
  assert.equal(frame(310,1,0).gazeX,1)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh, step, act, intent, blocked, spots} from '../dist/reglas.mjs'

function move(s,x,z,limit=2000){
  while(limit-->0 && ['walk','carry'].includes(s.phase)){
    const dx=x-s.p.x, dz=z-s.p.z, n=Math.hypot(dx,dz)
    if(n<.02)return
    step(s,dx/n,dz/n,1/60)
  }
}
function pick(i=0){
  const s=fresh(i)
  move(s,6.1,2.7)
  move(s,6.1,-2.45)
  assert.equal(intent(s),'pick')
  act(s)
  assert.equal(s.phase,'carry')
  return s
}
test('piso, mesa, parrilla y bordes',()=>{
  const s=fresh()
  move(s,0,2.7); move(s,0,-4)
  assert.ok(s.p.z>=1.55 && s.p.z<1.8)
  move(s,9,2.7); assert.ok(s.p.x<8.6)
  assert.equal(blocked(6,-4),true)
  assert.equal(blocked(-5.1,0),false)
})
test('si Lois corta el atajo se puede volver a jugar',()=>{
  const s=pick()
  move(s,5.5,2.5)
  move(s,-2,2.5)
  assert.equal(s.phase,'lost')
  assert.equal(s.reason,'lois')
  act(s)
  assert.equal(s.phase,'walk')
  assert.equal(s.p.x,spots.start.x)
})
test('pelota, atajo y servicio',()=>{
  const s=pick()
  move(s,4.65,-2.45)
  assert.equal(intent(s),'kick')
  act(s)
  move(s,5.1,2.35)
  move(s,-2,2.35)
  assert.ok(s.ball.x<0)
  assert.equal(intent(s),'serve')
  act(s)
  assert.equal(s.phase,'won')
  assert.equal(s.route,'atajo')
  act(s);assert.equal(s.phase,'walk')
})
test('vuelta de la tele y festejo de Kichi',()=>{
  const s=pick()
  move(s,-3.15,-2.6)
  for(let i=0;i<200;i++)step(s,0,0,1/60)
  assert.ok(s.kichiTriggered)
  move(s,-5.2,-2.6); move(s,-5.2,2.2); move(s,-2,2.2)
  assert.equal(intent(s),'serve')
  act(s)
  assert.equal(s.route,'tele')
  assert.equal(s.phase,'won')
})
test('cruzar frente a Kichi justo durante el festejo cuesta la tabla',()=>{
  const s=pick()
  move(s,-5.3,-2.6)
  move(s,-5.3,1.7)
  assert.equal(s.reason,'kichi')
})
test('la pelota lleva a Lois hasta el paso de la tele',()=>{
  const s=pick()
  move(s,4.65,-2.45); act(s); move(s,-5.3,-2.6)
  assert.equal(s.reason,'lois')
})

test('Lois cede el paso al salir sin la tabla',()=>{
  const s=fresh()
  let min=Infinity
  for(let i=0;i<355;i++){
    step(s,.951,-.309,1/60)
    min=Math.min(min,Math.hypot(s.dog.x-s.p.x,s.dog.z-s.p.z))
  }
  assert.ok(min>.76,'separación mínima '+min)
})
test('tras ganar, Lois cambia de lado y el atajo funciona sin patear',()=>{
  const s=pick(1)
  move(s,5.1,2.35);move(s,-2,2.35)
  assert.equal(intent(s),'serve')
  act(s); assert.equal(s.phase,'won')
})
test('en la revancha patear hacia el atajo lo vuelve peligroso',()=>{
  const s=pick(1);move(s,4.65,-2.45);act(s)
  move(s,5.1,2.35);move(s,-2,2.35)
  assert.equal(s.reason,'lois')
})


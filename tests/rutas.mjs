import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh, step, act, intent, blocked, spots, KICK_HIT, SPEEDS} from '../dist/reglas.mjs'
import {tenir} from '../dist/cpu.mjs'

function move(s,x,z,limit=2000){
  while(limit-->0 && ['walk','carry'].includes(s.phase)){
    const dx=x-s.p.x, dz=z-s.p.z, n=Math.hypot(dx,dz)
    if(n<.02)return
    // Limitar el último paso para no saltar de un lado al otro del destino.
    step(s,dx/n,dz/n,Math.min(1/60,n/SPEEDS.walk))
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
  assert.ok(s.elapsed<18,'el recorrido directo entra en el primer umbral de tiempo')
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
  assert.ok(s.elapsed<30,'la espera del festejo deja margen para servir')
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

test('la patada tiene anticipación: el pie llega antes de que salga la pelota',()=>{
  const s=pick();move(s,4.65,-2.45);act(s)
  step(s,0,0,KICK_HIT*.9)
  assert.equal(s.ball.x,spots.ball.x)
  step(s,0,0,.1)
  assert.ok(s.ball.x<spots.ball.x)
  for(let i=0;i<90;i++)step(s,0,0,1/60)
  assert.ok(Math.abs(s.ball.x-spots.west.x)<1e-9)
})
test('patear con Lois encima cuenta como esquive y corta la persecución',()=>{
  const s=pick();move(s,5.1,-.7)
  for(let i=0;i<60&&!s.following;i++)step(s,0,0,1/60)
  assert.equal(s.following,true);assert.equal(s.esquives,0)
  move(s,5.1,-1.1)
  assert.equal(intent(s),'kick');act(s)
  assert.deepEqual([s.phase,s.following,s.esquives,s.esquive],['carry',false,1,'lois'])
})
test('rozar el festejo de Kichi sin chocar cuenta un solo esquive',()=>{
  const s=pick();move(s,-3.3,-2.6);move(s,-4.0,-2.5)
  for(let i=0;i<240;i++)step(s,0,0,1/60)
  assert.equal(s.phase,'carry')
  assert.deepEqual([s.esquives,s.esquive],[1,'kichi'])
})
test('pasar lejos no regala esquives y perder deja marcada la hora',()=>{
  const lejos=pick();move(lejos,-2.9,-2.6)
  for(let i=0;i<240;i++)step(lejos,0,0,1/60)
  assert.equal(lejos.esquives,0)
  const s=pick();move(s,5.5,2.5);move(s,-2,2.5)
  assert.equal(s.phase,'lost');assert.ok(s.loseTime>0&&s.loseTime<=s.time)
  act(s);assert.deepEqual([s.phase,s.loseTime,s.esquives],['walk',0,0])
})
test('paleta de la saga: Lois canela con pecho blanco, Kichi de pelo oscuro',()=>{
  const lum=c=>c[0]*.3+c[1]*.6+c[2]*.1
  const lomo=tenir('lois','Body',.92,.66,.29)
  assert.ok(lomo&&lomo[0]>lomo[1]*1.8&&lum(lomo)<.35)
  assert.equal(tenir('lois','Body',.9,.84,.63),null)
  assert.ok(lum(tenir('kichi','Head',.5,.52,.6))<.1)
  assert.equal(tenir('kichi','Head',.96,.46,.19),null)
  assert.equal(tenir('jugador','Head',.5,.52,.6),null)
})

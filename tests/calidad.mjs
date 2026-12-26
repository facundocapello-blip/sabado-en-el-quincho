import test from 'node:test'
import assert from 'node:assert/strict'
import {niveles,vigia} from '../dist/calidad.mjs'

// Juega en un equipo cuyo ritmo depende del nivel y devuelve los niveles por los que pasó.
function correr(ritmo,cantidad=4,cuadros=2000){
  let nivel=0
  const pasos=[],mirar=vigia(cantidad,n=>{nivel=n;pasos.push(n)})
  for(let i=0;i<cuadros;i++)mirar(ritmo(nivel))
  return pasos
}

test('cada pantalla tiene solo niveles que cambian algo, sin pasarse de su resolución',()=>{
  const escalas=dpr=>niveles(dpr).map(n=>n.escala)
  assert.deepEqual(escalas(3),[2.5,1.7,1,1])
  assert.deepEqual(escalas(2),[2,1.7,1,1])
  assert.deepEqual(escalas(1.25),[1.25,1,1])
  assert.deepEqual(escalas(1),[1,1])
  assert.deepEqual(niveles(1).map(n=>n.sombra),[1024,512])
})
test('si anda a 60, no toca nada',()=>assert.deepEqual(correr(()=>1/60),[]))
test('si la placa no llega, baja hasta que alcanza',()=>{
  assert.deepEqual(correr(n=>[.025,.016,.012,.011][n]),[1])
  assert.deepEqual(correr(n=>[.06,.04,.019,.018][n]),[1,2])
})
test('si el navegador está topeado a 30, prueba una vez y vuelve a la mejor calidad',()=>{
  assert.deepEqual(correr(()=>1/30),[1,0])
})
test('en un equipo muy lento se queda en lo más liviano',()=>assert.deepEqual(correr(()=>.08),[1,2,3]))
test('un tirón suelto o una pestaña dormida no bajan la calidad',()=>{
  let i=0
  assert.deepEqual(correr(()=>++i%10?1/60:.09),[])
  assert.deepEqual(correr(()=>5),[])
})

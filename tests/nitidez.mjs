import test from 'node:test'
import assert from 'node:assert/strict'
import {NIVELES,medidas,vigia} from '../dist/nitidez.mjs'

// Juega `cuadros` cuadros en un equipo cuyo ritmo depende del nivel y devuelve los niveles por los que pasó.
function correr(ritmo,cuadros=2000){
  let nivel=0
  const pasos=[],mirar=vigia(n=>{nivel=n;pasos.push(n)})
  for(let i=0;i<cuadros;i++)mirar(ritmo(nivel))
  return pasos
}

test('la escena nunca supera a la pantalla y cada nivel pide menos que el anterior',()=>{
  for(const dpr of [1,1.25,1.5,2,3,3.5]){
    let antes=Infinity
    for(let n=0;n<NIVELES.length;n++){
      const {escena,salida}=medidas(n,dpr)
      assert.ok(salida<=dpr&&escena<=salida,`dpr ${dpr} nivel ${n}`)
      assert.ok(escena<antes,`dpr ${dpr} nivel ${n}`)
      antes=escena
    }
  }
})
test('si anda a 60, no toca nada',()=>assert.deepEqual(correr(()=>1/60),[]))
test('si la placa no llega, baja hasta que alcanza',()=>{
  assert.deepEqual(correr(n=>[.03,.016,.012][n]),[1])
  assert.deepEqual(correr(n=>[.06,.04,.019][n]),[1,2])
})
test('si el navegador está topeado a 30, prueba una vez y vuelve a la mejor calidad',()=>{
  assert.deepEqual(correr(()=>1/30),[1,0])
})
test('en un equipo muy lento se queda en lo más liviano',()=>assert.deepEqual(correr(()=>.08),[1,2]))
test('un tirón suelto o una pestaña dormida no bajan la calidad',()=>{
  let i=0
  assert.deepEqual(correr(()=>++i%10?1/60:.09),[])
  assert.deepEqual(correr(()=>5),[])
})

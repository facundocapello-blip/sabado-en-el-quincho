// Calidad adaptativa del Cap. 5: arranca con la mejor imagen y baja solo si el equipo no llega.

// Píxeles por punto de pantalla. 2,5 en un celular son los mismos píxeles que un monitor Full HD.
const TOPES=[2.5,1.7,1]
// Niveles útiles para una pantalla: se saltea los que no cambiarían nada; el último achica la sombra.
export function niveles(dpr){
  const escalas=[...new Set(TOPES.map(t=>Math.min(t,dpr)))]
  return [...escalas.map(escala=>({escala,sombra:1024})),{escala:escalas.at(-1),sombra:512}]
}

// Mira el cuadro típico (la mediana) de cada tanda y pide bajar si no llega a unos 50 por segundo.
// Si bajar no ayudó, el freno no es la placa sino un tope del navegador (30 Hz por ahorro de energía):
// vuelve al nivel anterior y no insiste.
export function vigia(cantidad,cambiar,{tanda=120,lento=.0205,grave=.037}={}){
  let nivel=0,antes=0,listo=false,saltear=0
  const tiempos=[]
  return dt=>{
    if(listo||dt>.25)return
    if(saltear>0){saltear--;return}
    tiempos.push(dt)
    if(tiempos.length<tanda)return
    const m=tiempos.sort((a,b)=>a-b)[tanda>>1]
    tiempos.length=0
    if(antes&&m>antes*.9&&antes<=grave){listo=true;cambiar(--nivel);return}
    if(m<=lento){antes=0;return}
    if(nivel===cantidad-1){listo=true;return}
    antes=m;saltear=10;cambiar(++nivel)
  }
}

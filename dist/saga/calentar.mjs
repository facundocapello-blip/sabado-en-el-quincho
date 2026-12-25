/**
 * La placa de video arma cada dibujo la primera vez que lo muestra, y eso traba la imagen.
 * Mientras se lee la tarjeta se pinta, casi transparente, lo que el nivel tiene escondido:
 * así al tocar «empezar» ya está listo. Solo cambia el estilo; el nivel no se entera.
 */
// Lo de adentro de la tarjeta no se toca: se verían los botones del final.
const CSS = `
.calienta.calienta.calienta [hidden]:not([class*=overlay] *){display:block!important;opacity:.01!important;pointer-events:none!important}
`
const ESPERA = 350 // que primero aparezca la tarjeta
const DURA = 900

export function calentar(caja) {
  const doc = caja?.ownerDocument
  if (!doc?.head || !caja.classList) return () => {}
  if (!doc.getElementById('calentar-css')) {
    const style = doc.createElement('style')
    style.id = 'calentar-css'
    style.textContent = CSS
    doc.head.append(style)
  }
  let reloj = setTimeout(() => {
    caja.classList.add('calienta')
    reloj = setTimeout(parar, DURA)
  }, ESPERA)
  function parar() {
    clearTimeout(reloj)
    caja.classList.remove('calienta')
    caja.removeEventListener('click', parar, true)
    caja.removeEventListener('keydown', parar, true)
  }
  caja.addEventListener('click', parar, true)
  caja.addEventListener('keydown', parar, true)
  return parar
}

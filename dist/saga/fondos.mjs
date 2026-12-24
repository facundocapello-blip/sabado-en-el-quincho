/**
 * Catálogo completo de los 8 fondos AAA prerenderizados en estilo Pixar 3D (.webp 1280×720).
 * Cero dependencias externas; cada capítulo pide getBackdrop(id) para obtener
 * su escenario cinematográfico sin acoplamiento con otros módulos.
 */

export const FONDOS = Object.freeze({
  mapa: Object.freeze({ id: 'mapa', ready: true, path: 'saga/fondos/mapa-overworld.webp' }),
  cap1: Object.freeze({ id: 'cap1', ready: true, path: 'saga/fondos/cap1-almacen.webp' }),
  cap2: Object.freeze({ id: 'cap2', ready: true, path: 'saga/fondos/cap2-parrilla.webp' }),
  cap3: Object.freeze({ id: 'cap3', ready: true, path: 'saga/fondos/cap3-mesa.webp' }),
  cap4: Object.freeze({ id: 'cap4', ready: true, path: 'saga/fondos/cap4-sillitas.webp' }),
  cap6: Object.freeze({ id: 'cap6', ready: true, path: 'saga/fondos/cap6-bacha.webp' }),
  cap7: Object.freeze({ id: 'cap7', ready: true, path: 'saga/fondos/cap7-atril.webp' }),
  postal: Object.freeze({ id: 'postal', ready: true, path: 'saga/fondos/postal-atardecer.webp' }),
})

export function getBackdrop(id, baseUrl = '') {
  const entry = FONDOS[id]
  if (!entry || !entry.ready) return null
  const prefix = baseUrl ? baseUrl.replace(/\/+$/, '') + '/' : ''
  return `${prefix}${entry.path}`
}

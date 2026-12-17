# Salto de Calidad Cap. 5 («¡A la mesa!») — Plan de Trabajo en Paralelo (3 IAs)

> **For agentic workers:** Seguir `C:\Users\fcapello\work\PROTOCOLO-IA.md` y `AGENTS.md`. Cada IA trabaja en su propia rama/worktree con archivos exclusivos para lograr integración con cero conflictos. Usar las skills obligatorias asignadas a cada pista antes de tocar código. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dar un salto real en jugabilidad, animaciones 3D, gráficos y diversión en el Cap. 5 (*¡A la mesa!*) de *Sábado en el quincho*, corrigiendo la lentitud actual (punto justo entre `1,38 m/s` actual y `6,6 m/s` de Margoush), articulando a los 3 personajes en Blender 5.2 y sumando cámara legible en iPhone, shaders y VFX en PlayCanvas, manteniendo `?rig=a` como respaldo A/B.

**Architecture:** Tres pistas independientes que salen del commit base `594296c` (`cap5/rig-piloto`) con contratos de interfaz congelados y archivos disjuntos: **Antigravity** produce los 3 modelos GLB articulados (`jugador-rig.glb` v2, `lois-rig.glb`, `kichi-rig.glb`) y `dist/rig-elenco.mjs`; **Astra 6.3 (Codex)** calibra velocidades, aceleración, input buffering táctil, IA telegraphed y ritmo en `dist/reglas.mjs` y `dist/juego.mjs`; **Opus 5.5 (Claude Code)** crea los módulos aislados `dist/vfx-quincho.mjs` (rim-light/brasas/VFX) y `dist/camara-quincho.mjs` (cámara dinámica legible en iPhone). Una fase corta de integración cablea los tres módulos en `dist/escena.mjs` y publica en `/rig-piloto/` para validación en iPhone físico.

**Tech Stack:** PlayCanvas 2.24.4 (ESM sin bundler), Blender 5.2.2 LTS (`C:\Program Files\Blender Foundation\Blender 5.2\blender.exe`), Node `node:test`, Playwright + Chrome real con GPU (`1280×720` y `844×390`).

**Base verificada:** Rama `cap5/rig-piloto` commit `594296c` (worktree `C:\Users\fcapello\work\proyectos\Sabado-rig-piloto`), `AGENTS.md`, `ESTADO.md` y feedback real de Facundo en iPhone físico (2026-12-17).

---

## Global Constraints

- **Rollback intocable:** No modificar `main` ni el tag `entrega-1` (`cd93606`). No publicar directo en la URL principal (`saga/w1-mapa-y-cap5`) hasta validación de Facundo en iPhone físico sobre `/rig-piloto/`.
- **Respaldo A/B y CPU fallback:** Conservar intactos `dist/modelos/jugador.glb`, `dist/modelos/lois.glb`, `dist/modelos/kichi.glb` y `dist/cpu.mjs`. El parámetro `?rig=a` debe seguir funcionando sin errores.
- **Presupuesto gráfico móvil (iPhone Safari horizontal `844×390`):** Mantener una sola luz direccional con sombra (`sun`), cero luces dinámicas adicionales por cuadro, cero asignaciones por frame en loops de partículas, y frame time `p95 <= 20 ms` en Chrome GPU.
- **COLOR_0 UINT16 en GLB de Blender:** Nunca correr `bake()` de `dist/escena.mjs` sobre GLBs skinned exportados de Blender (`*-rig.glb`); la paleta de saga y el AO van horneados en Blender.
- **Zona segura HUD:** Respetar margen inferior derecho reservado (`165×56 px`), targets táctiles `>= 44 px` y cero solapes en `1280×720` y `844×390`.
- **Higiene Git:** Prohibido `git add -A`. Nunca commitear `Capellos Game/`, `.claude/`, `local/` ni fotos reales.

---

## Review Focus

1. **Patinaje de pies tras subir la velocidad:** Si `reglas.mjs` sube Facu a `3,45 / 2,35 m/s` y `rig-elenco.mjs` mantiene la zancada vieja (`1,53 / 1,04`), Facu corre estilo "Benny Hill" o patina; fijar contrato compartido `SPEEDS` + test de relación velocidad/clip.
2. **Desbalance de dificultad en las 2 rutas (`atajo` y `tele`):** Subir velocidad del jugador sin recalibrar a Lois y Kichi puede romper los tests de ruta o hacer trivial el atajo sin patear; pinnear ambas rutas (ganar y perder por Lois/Kichi) en `tests/rutas.mjs`.
3. **Toque perdido en iPhone al acercarse a parrilla/pelota/mesa:** En móvil rápido, tocar `#action` 100 ms antes de entrar en rango se siente "sordo"; cubrir `inputBuffer` (`160 ms`) con test unitario en `tests/jugabilidad.mjs`.
4. **Cámara demasiado cerca que oculta a Lois o Kichi:** Acercar la cámara para lucir las animaciones en `844×390` no puede tapar el aviso de peligro antes de reaccionar; testear visibilidad de avisos y bounds en `tests/visual-cap5.cjs`.
5. **Shaders incompatibles o negros en WebGL2 / Safari:** Los `override-shader-chunks` de PlayCanvas 2.24.4 deben compilar con `0` errores/warnings de shader en Chrome GPU y degradar limpio bajo `prefers-reduced-motion: reduce`; verificar consola limpia en `tests/visual-cap5.cjs`.

---

## Matriz de Propiedad de Archivos (Cero Conflictos)

| IA | Rama y Worktree | Archivos exclusivos (puede crear/editar) | Prohibido tocar |
|---|---|---|---|
| **Antigravity (Gemini)** | `cap5/rig-piloto` (`Sabado-rig-piloto`) | `arte/rig_jugador.py`, `arte/rig_lois.py`, `arte/rig_kichi.py`, `arte/*.blend`, `dist/modelos/*-rig.glb`, `dist/rig-elenco.mjs`, `dist/rig-jugador.mjs`, `tests/rig-ab.cjs` | `dist/reglas.mjs`, `dist/juego.mjs`, `dist/vfx-quincho.mjs`, `dist/camara-quincho.mjs`, `dist/estilo.css` |
| **Astra 6.3 (Codex)** | `cap5/jugabilidad-ritmo` (`Sabado-jugabilidad`, desde `594296c`) | `dist/reglas.mjs`, `dist/juego.mjs`, `tests/rutas.mjs`, `tests/jugabilidad.mjs` | `arte/*`, `dist/modelos/*`, `dist/rig-*.mjs`, `dist/escena.mjs`, `dist/vfx-quincho.mjs`, `dist/camara-quincho.mjs` |
| **Opus 5.5 (Claude Code)** | `cap5/graficos-vfx-camara` (`Sabado-graficos`, desde `594296c`) | `dist/vfx-quincho.mjs`, `dist/camara-quincho.mjs`, `dist/estilo.css`, `tests/visual-cap5.cjs` | `arte/*`, `dist/modelos/*`, `dist/reglas.mjs`, `dist/juego.mjs`, `dist/rig-*.mjs`, `dist/escena.mjs` |
| **Integración (Fase 4)** | `cap5/rig-piloto` (merge de las 3 ramas) | Cableado mínimo en `dist/escena.mjs` + actualización de `ESTADO.md` | — |

---

## Contratos de Interfaz Congelados (entre pistas)

1. **De Astra (`dist/reglas.mjs`) → consumido por Antigravity y Opus:**
   - `export const SPEEDS = Object.freeze({ walk: 3.45, carry: 2.35, dogChase: 3.35, dogPatrol: 5.4, dogYield: 3.4 })`
   - En el estado `s`:
     - `s.dogStalk: number` (`0..1`, progreso de anticipación/agachada de Lois antes de iniciar persecución, duración `0.28 s`)
     - `s.p.dashBoost: number` (`>= 0`, breve impulso de adrenalina tras esquive justo)
     - `s.kichiPhase: 'sit' | 'tense' | 'goal' | 'return'` (estado semántico limpio de Kichi para el rig y VFX)
2. **De Antigravity (`dist/rig-elenco.mjs`) → consumido en Integración (`dist/escena.mjs`):**
   - `export { useRigPilot, setupRigPlayer } from './rig-jugador.mjs'`
   - `export function setupRigLois(pc, root, containerResource)` → `{ entity, model, update(ctx), reset(), inspect() }`
     - `ctx = { phase, speed, yawDeg, stalk, following, dogX, dogZ, lt, wt, reason, dropX, dropZ, rollDeg, reduced }`
   - `export function setupRigKichi(pc, root, containerResource)` → `{ entity, model, update(ctx), reset(), inspect() }`
     - `ctx = { phase, kichiPhase, kX, kZ, raise, ct, wt, nearTv, reduced }`
3. **De Opus (`dist/vfx-quincho.mjs` y `dist/camara-quincho.mjs`) → consumido en Integración (`dist/escena.mjs`):**
   - `export function attachQuinchoVfx(pc, app, ctx)` → `{ applyStylizedRim(model, colorHex, strength), update(state, dt, hooks), onEvent(type, payload), destroy() }`
   - `export function createQuinchoCamera(pc, camera, arm, camRight, camUp)` → `{ resize(w, h, reduced), update(state, dt, rdt, ctx), pulse(amount), shake(trauma), reset() }`

---

## Pista A — Antigravity (Gemini): Personajes 3D Vivos y Expresivos (Blender 5.2 + PlayCanvas)

**Skills obligatorias:** `blender-character-rigging`, `blender-animation`, `blender-pbr-materials`, `blender-game-optimization`, `configure-animation`, `disney-animation-rule-skill`, `verification-before-completion`.

### Task A1: Facu Rig v2 más expresivo y calibrado a la nueva velocidad

**Files:**
- Modify: `arte/rig_jugador.py`
- Regenerate: `arte/jugador-rig.blend`, `dist/modelos/jugador-rig.glb`
- Modify: `dist/rig-jugador.mjs`
- Test: `tests/rig-ab.cjs`

**Interfaces:**
- Consumes: velocidades objetivo (`walk = 3.45 m/s`, `carry = 2.35 m/s`)
- Produces: `dist/modelos/jugador-rig.glb` (9 clips más amplios y legibles en `844×390`, `WALK_CLIP_SPEED = 2.15`, `CARRY_CLIP_SPEED = 1.50`), `setupRigPlayer(...)`

- [ ] **Step 1: Agregar aserción de rango de amplitud de pose en `tests/rig-ab.cjs`**
  Verificar que en `caminar` la separación en Z de `FootL`/`FootR` supere `0.38 m` (zancada amplia legible en celu) y en `patear` `FootR` avance `> 0.35 m` sobre `Pelvis`.
- [ ] **Step 2: Ejecutar `node tests/rig-ab.cjs` para confirmar línea base**
  Expected: muestra amplitudes actuales antes de ampliar poses.
- [ ] **Step 3: Actualizar `arte/rig_jugador.py` y `dist/rig-jugador.mjs`**
  Aumentar zancada de `caminar` (`0.64 m` a `0.60 s`) y `llevar` (`0.52 m` a `0.70 s`), acentuar braceo, inclinación del torso, anticipación de `patear` (impacto clavado en `0.09 s`), rebote de `festejo` y caída cómica de `tropiezo`; mejorar contraste PBR/AO en remera, jeans, piel y zapatillas. Exportar con Blender 5.2 y validar con `scratch/check-rig.py` (`minY >= -0.001`).
- [ ] **Step 4: Re-ejecutar `node tests/rig-ab.cjs` e inspeccionar PNGs en `local/`**
  Expected: `ALL A/B RIG CHECKS PASSED` + verificación visual de silueta clara en `844×390`.
- [ ] **Step 5: Commit en `cap5/rig-piloto`**
  `git add arte/rig_jugador.py arte/jugador-rig.blend dist/modelos/jugador-rig.glb dist/rig-jugador.mjs tests/rig-ab.cjs`
  `git commit -m "feat(cap5): Facu rig v2 mas expresivo y calibrado a velocidad agil"`

### Task A2: Rig cuadrúpedo de Lois en Blender 5.2 (`lois-rig.glb`)

**Files:**
- Create: `arte/rig_lois.py`, `arte/lois-rig.blend`, `dist/modelos/lois-rig.glb`
- Create: `dist/rig-elenco.mjs`
- Modify: `tests/rig-ab.cjs`

**Interfaces:**
- Consumes: proporciones y paleta de saga de Lois (`arte/elenco.py`, canela `#8b461f`, pecho crema `#e7d4a8`, pañuelo rojo `#cc2a24`, hocico/orejas oscuras).
- Produces: `dist/modelos/lois-rig.glb` (1 skin, <= 22 huesos: `Pelvis`, `Spine`, `Chest`, `Neck`, `Head`, `EarL`, `EarR`, `Tail1`, `Tail2`, 4 patas con 3 huesos + IK analítico; 6 clips a 30 fps: `idle`, `acechar`, `trotar`, `galopar`, `saltar_comer`, `festejo`) y `setupRigLois(pc, root, containerResource)` en `dist/rig-elenco.mjs`.

- [ ] **Step 1: Definir verificación de geometría y clips de Lois en `tests/rig-ab.cjs`**
  Comprobar que `window.__rigDebug().lois` reporte `rig: 'b'` y desplazamiento real de `PawFL`, `Head` y `Tail2` en `idle`, `acechar`, `galopar` y `saltar_comer`.
- [ ] **Step 2: Crear `arte/rig_lois.py` y generar `dist/modelos/lois-rig.glb` con Blender 5.2**
  Hornear colores de saga + AO en vértices, aplicar IK en las 4 patas con `minY = 0.000`, pose de `acechar` bien agachada (pecho abajo, cola tensa, orejas alerta) y `galopar` asimétrico de 4 tiempos.
- [ ] **Step 3: Implementar `setupRigLois` en `dist/rig-elenco.mjs`**
  `AnimComponent` + `AnimStateGraph` con los 6 clips, velocidad sincronizada a `speed` y fail-loudly si falta un clip.
- [ ] **Step 4: Validar GLB en Blender (`minY`, triángulos `<= 6,500`, 1 skin) y commit**
  `git add arte/rig_lois.py arte/lois-rig.blend dist/modelos/lois-rig.glb dist/rig-elenco.mjs`
  `git commit -m "feat(cap5): rig cuadrupedo de Lois con 6 clips GLB"`

### Task A3: Rig humanoide de Kichi en Blender 5.2 (`kichi-rig.glb`)

**Files:**
- Create: `arte/rig_kichi.py`, `arte/kichi-rig.blend`, `dist/modelos/kichi-rig.glb`
- Modify: `dist/rig-elenco.mjs`, `tests/rig-ab.cjs`

**Interfaces:**
- Consumes: proporciones y paleta de saga de Kichi (pelo oscuro, camiseta celeste y blanca a bastones, pantalón oscuro).
- Produces: `dist/modelos/kichi-rig.glb` (1 skin, <= 20 huesos; 5 clips a 30 fps: `sentado`, `tension`, `pararse_gol`, `volver_sillon`, `festejo`) y `setupRigKichi(pc, root, containerResource)` en `dist/rig-elenco.mjs`.

- [ ] **Step 1: Crear `arte/rig_kichi.py` y exportar `dist/modelos/kichi-rig.glb` en Blender 5.2**
  Hornear bastones celeste/blanco + pelo oscuro + AO en vértices. `sentado` relajado viendo la tele, `tension` inclinado hacia adelante agarrando rodillas cuando Facu se acerca a la tele, `pararse_gol` salto explosivo con puños al aire, `volver_sillon` regreso limpio, `festejo` celebración final.
- [ ] **Step 2: Implementar `setupRigKichi` en `dist/rig-elenco.mjs` y ampliar `tests/rig-ab.cjs`**
  Agregar chequeo de `window.__rigDebug().kichi` (`HandL`, `Head`, `FootL`).
- [ ] **Step 3: Validar GLB y commit en `cap5/rig-piloto`**
  `git add arte/rig_kichi.py arte/kichi-rig.blend dist/modelos/kichi-rig.glb dist/rig-elenco.mjs tests/rig-ab.cjs`
  `git commit -m "feat(cap5): rig humanoide de Kichi con 5 clips GLB"`

---

## Pista B — Astra 6.3 (Codex): Jugabilidad, Velocidad «Punto Justo», Input Táctil e IA

**Skills obligatorias:** `input-systems`, `physics-tuning`, `game-ai`, `level-design`, `design-game-encounters`, `game-feel`, `verification-before-completion`.

**Setup de rama (antes de editar):**
```powershell
git -C "C:\Users\fcapello\work\proyectos\Sabado en el quincho" fetch origin
git -C "C:\Users\fcapello\work\proyectos\Sabado en el quincho" worktree add "C:\Users\fcapello\work\proyectos\Sabado-jugabilidad" -b cap5/jugabilidad-ritmo origin/cap5/rig-piloto
```

### Task B1: Calibrar física de movimiento, velocidades y telegraph de Lois/Kichi en `dist/reglas.mjs`

**Files:**
- Modify: `dist/reglas.mjs`
- Modify: `tests/rutas.mjs`
- Create: `tests/jugabilidad.mjs`

**Interfaces:**
- Produces: `SPEEDS`, `s.dogStalk`, `s.p.dashBoost`, `s.kichiPhase` (contratos congelados arriba).

- [ ] **Step 1: Escribir tests fallidos en `tests/jugabilidad.mjs`**
  Testear:
  1. `SPEEDS.walk` en `[3.2, 3.7]` y `SPEEDS.carry` en `[2.2, 2.6]` (ni lento como `1.38` ni loco como `6.6`).
  2. Aceleración/desaceleración suave: desde reposo alcanza >90% de velocidad en `<= 0.16 s` y frena sin deslizarse `> 0.12 m`.
  3. Telegraph de Lois (`dogStalk`): al entrar en zona de peligro, `s.dogStalk` sube de `0` a `1` durante `~0.28 s` antes de alcanzar velocidad plena de persecución (`SPEEDS.dogChase`).
  4. Esquive justo otorga breve impulso positivo (`dashBoost > 0` por `0.55 s`, `+18%` velocidad) recompensando jugadas arriesgadas.
  5. `s.kichiPhase` transiciona `'sit' -> 'tense' -> 'goal' -> 'return'`.
- [ ] **Step 2: Correr `node --test tests/jugabilidad.mjs` y confirmar que falla**
- [ ] **Step 3: Implementar los ajustes en `dist/reglas.mjs`**
  - Exportar `SPEEDS`.
  - Mantener colisiones y radios (`blocked()`), agregar rampa de velocidad suave en `advance` (`vx/vz` suavizados con respuesta rápida, cero lag al doblar).
  - Implementar `dogStalk` (`0.28 s` de acecho visible antes de embestir) y `kichiPhase`.
  - Reequilibrar ventanas de Kichi y persecución de Lois para que tanto el atajo como la vuelta por la tele tengan riesgo real y recompensa distinta.
- [ ] **Step 4: Correr `node --test tests/*.mjs` (incluyendo `tests/rutas.mjs` y `tests/jugabilidad.mjs`)**
  Expected: `100%` en verde (`0` fallos). Si algún test de timing en `tests/rutas.mjs` asume el número exacto de frames de la velocidad vieja, actualizar solo el límite de pasos manteniendo intacta la regla de negocio.
- [ ] **Step 5: Commit en `cap5/jugabilidad-ritmo`**
  `git add dist/reglas.mjs tests/rutas.mjs tests/jugabilidad.mjs`
  `git commit -m "feat(cap5): velocidad punto justo, aceleracion suave y telegraph de Lois/Kichi"`

### Task B2: Controles táctiles responsivos, input buffering y ritmo de revancha en `dist/juego.mjs`

**Files:**
- Modify: `dist/juego.mjs`
- Modify: `tests/jugabilidad.mjs`

**Interfaces:**
- Consumes: `intent(s)`, `act(s)`, `SPEEDS` de `dist/reglas.mjs`.
- Produces: función pura exportable `shapeStickInput(rawX, rawY)` (deadzone radial `0.14` + curva suave cuadrática-lineal `0.65*t + 0.35*t*t`) y buffer de acción `ACTION_BUFFER_SEC = 0.16`.

- [ ] **Step 1: Agregar tests unitarios de `shapeStickInput` en `tests/jugabilidad.mjs`**
  Verificar que magnitud `< 0.14` devuelve `{x:0, y:0}`, magnitud `0.55` permite caminar controlado (`~0.35–0.50`), y magnitud `>= 1` clampa exacto a norma `1.0`.
- [ ] **Step 2: Implementar `shapeStickInput` y `actionBuffer` (`160 ms`) en `dist/juego.mjs`**
  - Si el jugador aprieta `#action` o `E` hasta `0.16 s` antes de entrar en rango de `pick`, `kick` o `serve`, ejecutar la acción automáticamente en el primer frame en que `intent(state)` se vuelve válido.
  - Feedback de racha/esquive y micro-mensaje sugerente de revancha al completar una ruta si falta la otra.
- [ ] **Step 3: Correr `node --test tests/*.mjs` y `node tests/partida.cjs escritorio` + `movil`**
  Expected: todos en verde, `0` errores de consola.
- [ ] **Step 4: Commit y push de `cap5/jugabilidad-ritmo`**
  `git add dist/juego.mjs tests/jugabilidad.mjs`
  `git commit -m "feat(cap5): joystick tactil con curva suave e input buffering de 160ms"`
  `git push -u origin cap5/jugabilidad-ritmo`

---

## Pista C — Opus 5.5 (Claude Code): Gráficos, Shaders, VFX Vivos y Cámara Legible en iPhone

**Skills obligatorias:** `camera-systems`, `add-effects`, `override-shader-chunks`, `light-scene`, `create-game-vfx`, `game-ui-ux`, `verification-before-completion`.

**Setup de rama (antes de editar):**
```powershell
git -C "C:\Users\fcapello\work\proyectos\Sabado en el quincho" fetch origin
git -C "C:\Users\fcapello\work\proyectos\Sabado en el quincho" worktree add "C:\Users\fcapello\work\proyectos\Sabado-graficos" -b cap5/graficos-vfx-camara origin/cap5/rig-piloto
```

### Task C1: Módulo de cámara dinámica legible en iPhone (`dist/camara-quincho.mjs`)

**Files:**
- Create: `dist/camara-quincho.mjs`
- Create: `tests/visual-cap5.cjs`

**Interfaces:**
- Produces: `createQuinchoCamera(pc, camera, arm, camRight, camUp)` con `{ resize(w, h, reduced), update(state, dt, rdt, ctx), pulse(amount), shake(trauma), reset() }`.

- [ ] **Step 1: Implementar `dist/camara-quincho.mjs`**
  - En móvil horizontal (`844×390`, `tall < 0.6`): ajustar `playOrtho` de `5.35` a **`4.65`** (acerca un ~15% a los personajes para que se vean rodillas, codos, tabla y expresiones de Lois/Kichi sin perder la vista de la mesa ni los peligros).
  - *Look-ahead* suavizado exponencialmente con deadzone direccional y sesgo leve hacia la amenaza activa cuando `state.following || state.dogStalk > 0 || state.kichiTriggered`.
  - Soft-clamping a los límites del quincho para nunca mostrar vacío verde excesivo; micro-punch al patear, levantar y servir; respeto estricto a `prefers-reduced-motion: reduce`.
- [ ] **Step 2: Commit en `cap5/graficos-vfx-camara`**
  `git add dist/camara-quincho.mjs`
  `git commit -m "feat(cap5): modulo de camara dinamica con look-ahead y encuadre movil legible"`

### Task C2: Módulo de shaders estilizados y VFX vivos (`dist/vfx-quincho.mjs`) + polish HUD (`dist/estilo.css`)

**Files:**
- Create: `dist/vfx-quincho.mjs`
- Modify: `dist/estilo.css` (solo reglas scoped a `.cap5-root`)
- Modify: `tests/visual-cap5.cjs`

**Interfaces:**
- Produces: `attachQuinchoVfx(pc, app, ctx)` con `{ applyStylizedRim(model, colorHex, strength), update(state, dt, hooks), onEvent(type, payload), destroy() }`.

- [ ] **Step 1: Implementar `dist/vfx-quincho.mjs`**
  - **Rim-light estilizado de atardecer (`override-shader-chunks`):** shader chunk liviano sobre `StandardMaterial` (compatible con skinning WebGL2 y PlayCanvas 2.24.4!) que agrega borde cálido dorado/ámbar a Facu, Lois, Kichi y la tabla para que resalten nítidos sobre el patio en iPhone. Incluir fallback seguro si un material no soporta el chunk.
  - **Atmósfera y VFX con pool fijo (`add-effects` + `create-game-vfx`, cero allocs/frame):**
    - Puffs direccionales de polvo al arrancar/frenar fuerte o girar rápido.
    - Estela tibia de aroma/vapor que sigue la tabla al moverse.
    - Anillo/destello de anticipación naranja-dorado en el piso cuando Lois está en `dogStalk > 0` (avisa antes de embestir!).
    - Refuerzo de brasas vivas en la parrilla y destello celeste/blanco cuando Kichi grita el gol.
- [ ] **Step 2: Polish fino de HUD móvil en `dist/estilo.css`**
  - Pulso visual claro en `#action` cuando hay acción disponible (`aria-disabled="false"`), sin invadir la zona reservada inferior derecha (`165×56 px`).
- [ ] **Step 3: Crear `tests/visual-cap5.cjs`**
  - Smoke en Node (import limpio de `camara-quincho.mjs` y `vfx-quincho.mjs`, firmas de contrato verificadas) + prueba Playwright en Chrome GPU (`1280×720` y `844×390`) midiendo `0` errores WebGL/shader, `0` solapes HUD y `p95 <= 20 ms`.
- [ ] **Step 4: Commit y push de `cap5/graficos-vfx-camara`**
  `git add dist/vfx-quincho.mjs dist/estilo.css tests/visual-cap5.cjs`
  `git commit -m "feat(cap5): shaders rim-light de atardecer, VFX vivos y polish HUD movil"`
  `git push -u origin cap5/graficos-vfx-camara`

---

## Fase 4 — Integración Unificada, QA Visual y Publicación en `/rig-piloto/`

**Responsable:** Antigravity (en `C:\Users\fcapello\work\proyectos\Sabado-rig-piloto`, rama `cap5/rig-piloto`).

- [ ] **Step 1: Merge secuencial limpio**
  `git merge --no-ff cap5/jugabilidad-ritmo` y luego `git merge --no-ff cap5/graficos-vfx-camara` (0 conflictos esperados por matriz disjunta).
- [ ] **Step 2: Cablear en `dist/escena.mjs`**
  - Cargar `lois-rig.glb` y `kichi-rig.glb` en modo `rigMode` (manteniendo `?rig=a` con `jugador.glb`, `lois.glb`, `kichi.glb` intactos).
  - Conectar `setupRigLois`, `setupRigKichi`, `attachQuinchoVfx` (rim-light + eventos) y `createQuinchoCamera`.
  - Exponer `window.__rigDebug()` con el estado y joints en vivo de `{ facu, lois, kichi }`.
- [ ] **Step 3: Correr batería completa de verificación**
  1. `node --test tests/*.mjs` → `100%` en verde.
  2. `node tests/partida.cjs escritorio`, `movil`, `reducido`, `cpu` → los 4 OK.
  3. `node tests/rig-ab.cjs` → joints no-raíz de Facu, Lois y Kichi verificados + frame time `p95 <= 20 ms`.
  4. `node tests/visual-cap5.cjs` → `0` errores WebGL/shader + revisión visual humana/agente de capturas `1280×720` y `844×390`.
- [ ] **Step 4: Actualizar `ESTADO.md`, commit y push a `origin cap5/rig-piloto`**
  Esperar workflow de GitHub Pages (`pages.yml`), verificar HTTP 200 y `0` errores en:
  - `https://facundocapello-blip.github.io/sabado-en-el-quincho/rig-piloto/` (Versión nueva completa)
  - `https://facundocapello-blip.github.io/sabado-en-el-quincho/rig-piloto/?rig=a` (Versión anterior para comparar)
- [ ] **Step 5: Prueba de Facundo en iPhone físico (Safari)**
  Validar sensación de velocidad, legibilidad de animaciones de los 3 personajes, gráficos y diversión antes de decidir:
  - Promover a la URL principal (`saga/w1-mapa-y-cap5`), y
  - Pasar a **Fase 5** (extender mejoras a Cap. 1–4 y Cap. 6 + cinemáticas con Google Flow estilo Margoush).

---

## Prompts Listos para Copiar y Pegar

### Para Astra 6.3 (Codex)
> Seguí `C:\Users\fcapello\work\PROTOCOLO-IA.md` y leé `docs/superpowers/plans/2026-12-17-salto-calidad-cap5-3ias.md` (en el worktree `Sabado-rig-piloto`, rama `cap5/rig-piloto`). Ejecutá exclusivamente la **Pista B (Tasks B1 y B2)** en el worktree nuevo `C:\Users\fcapello\work\proyectos\Sabado-jugabilidad` (rama `cap5/jugabilidad-ritmo` desde `594296c`). Antes de tocar código, leé y aplicá las skills `input-systems`, `physics-tuning`, `game-ai`, `level-design`, `design-game-encounters` y `game-feel`. Respetá estrictamente la Matriz de Propiedad de Archivos y los Contratos de Interfaz congelados (`SPEEDS`, `dogStalk`, `dashBoost`, `kichiPhase`, `shapeStickInput`, `ACTION_BUFFER_SEC`). Al terminar, corré `node --test tests/*.mjs` y `node tests/partida.cjs escritorio` + `movil`, commiteá por archivo y pusheá `cap5/jugabilidad-ritmo`.

### Para Opus 5.5 (Claude Code)
> Seguí `C:\Users\fcapello\work\PROTOCOLO-IA.md` y leé `docs/superpowers/plans/2026-12-17-salto-calidad-cap5-3ias.md` (en el worktree `Sabado-rig-piloto`, rama `cap5/rig-piloto`). Ejecutá exclusivamente la **Pista C (Tasks C1 y C2)** en el worktree nuevo `C:\Users\fcapello\work\proyectos\Sabado-graficos` (rama `cap5/graficos-vfx-camara` desde `594296c`). Antes de tocar código, leé y aplicá las skills `camera-systems`, `add-effects`, `override-shader-chunks`, `light-scene`, `create-game-vfx` y `game-ui-ux`. Respetá estrictamente la Matriz de Propiedad de Archivos (no tocar `reglas.mjs`, `juego.mjs`, `escena.mjs` ni `arte/`), los Contratos de Interfaz congelados (`createQuinchoCamera`, `attachQuinchoVfx`) y el presupuesto móvil (1 sola luz, cero allocs por cuadro, compatible con PlayCanvas 2.24.4 y skinning WebGL2). Al terminar, corré `tests/visual-cap5.cjs`, commiteá por archivo y pusheá `cap5/graficos-vfx-camara`.

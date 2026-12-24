# Porte directo de dist/reglas.mjs (versión piloto): mismas medidas, velocidades y zonas.
extends RefCounted
const START := Vector2(-4.85, 2.7)
const PICK := Vector2(6.28, -3.36)
const SERVE := Vector2(-2, 1.16)
const BALL := Vector2(4.76, -2.55)
const SEAT := Vector2(-6.7, -1.38)
const EAST := Vector2(5.05, 1.65)
const WEST := Vector2(-1.9, -2.65)
const MUEBLES := [[0, 0, 4.08, 1.22], [5.62, -4.22, 1.3, .65], [-6.35, -4.36, 1.36, .42], [-6.7, -1.38, .69, .61],
	[-7.83, 3.95, .68, .62], [7.73, 3.9, .66, .75], [-8, -3.94, .52, .62], [7.76, -4, .59, .67]]
var fase := "walk"
var p := START
var yaw := 0.0
var vel := 0.0
var perro := EAST
var perro_yaw := 0.0
var perro_vel := 0.0
var oeste := false
var sigue := false
var acecho := 0.0
var pelota := BALL
var pelota_y := .29
var patada := -1.0
var tiempo := 0.0
var fin := 0.0

static func tapado(q: Vector2, r: float) -> bool:
	if absf(q.x) > 8.6 - r or absf(q.y) > 4.92 - r: return true
	for m in MUEBLES:
		var dx := maxf(0, absf(m[0] - q.x) - m[2])
		var dz := maxf(0, absf(m[1] - q.y) - m[3])
		if dx * dx + dz * dz < r * r: return true
	return false

func mover(q: Vector2, d: Vector2, v: float, dt: float, r: float) -> Vector2:
	var o := q
	if not tapado(Vector2(q.x + d.x * v * dt, q.y), r): q.x += d.x * v * dt
	if not tapado(Vector2(q.x, q.y + d.y * v * dt), r): q.y += d.y * v * dt
	return q if q != o else o

func accion() -> void:
	if fase == "walk" and p.distance_to(PICK) < 1.67: fase = "carry"
	elif fase == "carry":
		if p.distance_to(SERVE) < 1.72 and p.y > 1.2: fase = "won"; fin = tiempo
		elif patada < 0 and p.distance_to(BALL) < 1.88: patada = 0.0; oeste = not oeste; sigue = false

func paso(e: Vector2, dt: float) -> void:
	tiempo += dt
	if fase == "won" or fase == "lost": return
	var o := p
	var lleva := fase == "carry"
	var obj := (2.35 if lleva else 3.45) * minf(1, e.length())
	vel = lerpf(vel, obj, 1 - exp(-dt / (.055 if obj > vel else .03)))
	if e.length() > .01: p = mover(p, e.normalized(), vel, dt, .39)
	var d := p - o
	if d.length() > .0005: yaw = lerp_angle(yaw, atan2(d.x, d.y), minf(1, dt * 15))
	if not lleva: return
	if patada >= 0:
		patada += dt
		var f := clampf((patada - .09) / 1.33, 0, 1)
		pelota = BALL.lerp(WEST if oeste else EAST, f)
		pelota_y = .29 + absf(sin(f * PI * 3)) * (1 - f) * .87
	if patada < 0 or patada > 1.42:
		var entra := (p.y < -1.35 and p.x < 1.25) if oeste else (p.y > -.78 and p.x > 3.65)
		var sale := (p.y > -.1 or p.x > 3.3) if oeste else (p.y < -1.65 or p.x < 1.95)
		if sale: sigue = false; acecho = 0
		elif not sigue and (entra or acecho > 0):
			acecho += dt / .28
			if acecho < 1: perro_vel = 0; return
			acecho = 0; sigue = true
	var t := p if sigue else (WEST if oeste else EAST)
	var od := perro
	var v := 3.35 if sigue else 5.4
	if perro.distance_to(t) > .02: perro = mover(perro, (t - perro).normalized(), minf(v, perro.distance_to(t) / dt), dt, .29)
	var dd := perro - od
	perro_vel = dd.length() / dt
	if dd.length() > .0005: perro_yaw = lerp_angle(perro_yaw, atan2(dd.x, dd.y), minf(1, dt * 15))
	if sigue and p.distance_to(perro) < .88: fase = "lost"; fin = tiempo

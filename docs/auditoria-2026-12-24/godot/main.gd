extends Node3D
var R := preload("res://reglas.gd")
var s: RefCounted
var cam: Camera3D
var facu: Node3D
var lois: Node3D
var kichi: Node3D
var pelota: Node3D
var tabla: Node3D
var anim := {}
var foco := Vector3.ZERO
var brazo := Vector3(sin(deg_to_rad(18)) * 20, 18.68, cos(deg_to_rad(18)) * 20).normalized() * 22
var chispas: CPUParticles3D
var auto := true
var t0 := 0.0

func poner(n: String, x := 0.0, z := 0.0) -> Node3D:
	var e: Node3D = (load("res://modelos/%s.glb" % n) as PackedScene).instantiate()
	e.position = Vector3(x, 0, z)
	add_child(e)
	var a: AnimationPlayer = e.find_child("AnimationPlayer", true, false)
	if a:
		for k in a.get_animation_list():
			if not k in ["levantar", "patear", "apoyar", "tropiezo", "volver_sillon"]: a.get_animation(k).loop_mode = Animation.LOOP_LINEAR
		anim[e] = a
	return e

func clip(e: Node3D, n: String, v := 1.0) -> void:
	var a: AnimationPlayer = anim.get(e)
	if a and a.has_animation(n):
		if a.current_animation != n: a.play(n, .12)
		a.speed_scale = v

func _ready() -> void:
	s = R.new()
	var amb := Environment.new()
	amb.background_mode = Environment.BG_COLOR
	amb.background_color = Color(.16, .2, .1)
	amb.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	amb.ambient_light_color = Color(.72, .72, .85)
	amb.ambient_light_energy = .75
	amb.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	var we := WorldEnvironment.new(); we.environment = amb; add_child(we)
	var sol := DirectionalLight3D.new()
	add_child(sol)
	sol.look_at_from_position(Vector3.ZERO, Vector3(.74, -.8, -.5))
	sol.light_color = Color(1, .86, .66); sol.light_energy = 1.5; sol.shadow_enabled = true
	sol.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sol.directional_shadow_max_distance = 46
	poner("patio"); poner("jardin"); poner("parrilla", 5.62, -4.22)
	facu = poner("jugador-rig"); lois = poner("lois-rig"); kichi = poner("kichi-rig", -6.7, -1.38)
	pelota = poner("pelota"); tabla = poner("tabla")
	clip(kichi, "sentado")
	cam = Camera3D.new(); add_child(cam)
	cam.set_orthogonal(9.3, 4, 46); cam.look_at_from_position(brazo, Vector3(0, .62, 0)); cam.current = true
	chispas = CPUParticles3D.new(); chispas.position = Vector3(5.62, 1.1, -4.22); chispas.amount = 24; chispas.lifetime = 1.4
	var qm := QuadMesh.new(); qm.size = Vector2(.06, .06)
	var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = Color(1, .6, .2); m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	qm.material = m; chispas.mesh = qm; chispas.direction = Vector3.UP; chispas.gravity = Vector3(0, .8, 0); chispas.initial_velocity_max = 1.2; chispas.initial_velocity_min = .4
	add_child(chispas)

func piloto() -> Vector2:
	# Recorrido fijo para medir: parrilla, patada y vuelta por el atajo; al terminar, de nuevo.
	var ruta: Array = [Vector2(-4.85, 3.2), Vector2(5.2, 2.4), Vector2(5.6, -2.2)] if s.fase == "walk" else [Vector2(5.2, 0), Vector2(4.9, 2.2), Vector2(-1.6, 1.9)]
	if s.fase != t_fase: t_fase = s.fase; idx = 0
	if idx < ruta.size() and s.p.distance_to(ruta[idx]) < .35: idx += 1
	if s.fase == "walk" or s.patada < 0 or s.p.distance_to(R.SERVE) < 1.2: s.accion()
	return Vector2.ZERO if idx >= ruta.size() else (ruta[idx] - s.p).normalized()
var idx := 0
var t_fase := ""

func _process(dt: float) -> void:
	dt = minf(dt, .05)
	var e := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
	if e != Vector2.ZERO: auto = false
	if Input.is_action_just_pressed("ui_accept"): auto = false; s.accion()
	s.paso(piloto() if auto else e, dt)
	if s.fase in ["won", "lost"] and s.tiempo - s.fin > 2.2: s = R.new()
	facu.position = Vector3(s.p.x, 0, s.p.y); facu.rotation.y = s.yaw
	lois.position = Vector3(s.perro.x, 0, s.perro.y); lois.rotation.y = s.perro_yaw
	pelota.position = Vector3(s.pelota.x, s.pelota_y, s.pelota.y)
	var lleva: bool = s.fase == "carry"
	if s.fase == "won": clip(facu, "festejo")
	elif s.fase == "lost": clip(facu, "tropiezo")
	elif s.patada >= 0 and s.patada < .4: clip(facu, "patear")
	elif s.vel > .3: clip(facu, "llevar" if lleva else "caminar", s.vel / (1.45 if lleva else 1.98))
	else: clip(facu, "llevar_idle" if lleva else "idle")
	clip(lois, "saltar_comer" if s.fase == "lost" else "acechar" if s.acecho > 0 else "galopar" if s.sigue else "trotar" if s.perro_vel > .3 else "idle")
	tabla.position = facu.position + Vector3(sin(s.yaw) * .55, 1.05, cos(s.yaw) * .55) if lleva else Vector3(5.62, 1.0, -4.0) if s.fase == "walk" else Vector3(-2, 1.0, .78)
	tabla.rotation.y = s.yaw if lleva else 0.0
	foco = foco.lerp(Vector3(s.p.x * .4, 0, s.p.y * .42), 1 - exp(-3.2 * dt))
	cam.position = foco + brazo + Vector3(0, .62, 0)
	if OS.has_feature("web"):
		JavaScriptBridge.eval("window.__godot={f:%d,t:%.2f,fase:'%s'}" % [Engine.get_frames_drawn(), s.tiempo, s.fase])

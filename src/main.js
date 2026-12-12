import { createClient } from '@aws-amplifygen3/backend-client-js'
import { RUTAS, TOTAL_LECCIONES } from './content.js'
import './style.css'

let client
function backend() {
  if (!client) {
    client = createClient(
      import.meta.env.AMPLIFY_BACKEND_URL,
      import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
      { auth: { locale: 'es' } },
    )
  }
  return client
}

const app = document.getElementById('app')
let usuario = null
let avance = new Map() // leccion_id -> fila
let vista = { tipo: 'inicio' }
let mensaje = ''

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const xpTotal = () => [...avance.values()].reduce((n, f) => n + (f.completada ? f.xp : 0), 0)

function errorBonito(error) {
  if (!error) return ''
  const codigos = {
    INVALID_EMAIL_OR_PASSWORD: 'Correo o contraseña incorrectos. Revisa e intenta de nuevo.',
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'Ese correo ya tiene cuenta. Inicia sesión.',
    PASSWORD_TOO_SHORT: 'La contraseña es muy corta: usa al menos 8 caracteres.',
  }
  if (error.status === 0) return 'No pude conectar con el servidor. Revisa tu conexión e intenta de nuevo.'
  return codigos[error.code] || 'Algo salió mal. Intenta de nuevo en un momento.'
}

async function cargarAvance() {
  const { data, error } = await backend().from('progreso').select('leccion_id, xp, completada')
  if (!error && data) avance = new Map(data.map((f) => [f.leccion_id, f]))
}

async function completar(leccion) {
  const { error } = await backend().from('progreso').upsert(
    { owner_id: usuario.id, leccion_id: leccion.id, xp: 10, completada: true, updated_at: new Date().toISOString() },
    { onConflict: 'owner_id,leccion_id' },
  )
  if (error) { mensaje = 'No pude guardar tu avance. Revisa tu conexión.'; return false }
  avance.set(leccion.id, { leccion_id: leccion.id, xp: 10, completada: true })
  return true
}

function barra(hechas, total) {
  const pct = total ? Math.round((hechas / total) * 100) : 0
  return `<div class="barra"><div class="relleno" style="width:${pct}%"></div></div><span class="pct">${hechas}/${total} · ${pct}%</span>`
}

function renderPortada() {
  app.innerHTML = `
  <header class="hero">
    <div class="hero-inner">
      <p class="kicker">☁️ AWS Amplify · 🔥 Firebase</p>
      <h1>Aprende Amplify y Firebase desde cero</h1>
      <p class="sub">Publica páginas, dale login a tu app y guarda datos en la nube, con ejemplos paso a paso y ejercicios. Esta misma página es el ejemplo completo: login y avance guardados con Amplify.</p>
      <div class="hero-datos">
        <span>📚 3 rutas</span><span>🎓 ${TOTAL_LECCIONES} lecciones</span><span>⭐ 10 XP por lección</span>
      </div>
    </div>
  </header>
  <main class="contenedor">
    ${mensaje ? `<p class="aviso">${esc(mensaje)}</p>` : ''}
    <section class="tarjetas-auth">
      <form id="form-login" class="tarjeta">
        <h2>Ya tengo cuenta</h2>
        <label>Correo<input type="email" name="email" required autocomplete="email" placeholder="tu@correo.com"></label>
        <label>Contraseña<input type="password" name="password" required autocomplete="current-password" placeholder="Tu contraseña"></label>
        <button class="btn principal" type="submit">Iniciar sesión</button>
      </form>
      <form id="form-registro" class="tarjeta">
        <h2>Crear mi cuenta</h2>
        <label>Tu nombre<input type="text" name="name" required autocomplete="name" placeholder="¿Cómo te llamas?"></label>
        <label>Correo<input type="email" name="email" required autocomplete="email" placeholder="tu@correo.com"></label>
        <label>Contraseña<input type="password" name="password" required minlength="8" autocomplete="new-password" placeholder="Mínimo 8 caracteres"></label>
        <button class="btn naranja" type="submit">Registrarme y empezar</button>
      </form>
    </section>
    <section class="rutas-preview">
      ${RUTAS.map((r) => `<article class="ruta-mini"><h3>${r.icono} ${esc(r.titulo)}</h3><p>${esc(r.descripcion)}</p><p class="mini">${r.lecciones.length} lecciones</p></article>`).join('')}
    </section>
    <p class="nota">El contenido se abre al iniciar sesión. Tu avance se guarda en la nube y solo tú lo ves.</p>
  </main>`

  document.getElementById('form-login').addEventListener('submit', async (e) => {
    e.preventDefault(); mensaje = ''
    const f = new FormData(e.target)
    const { data, error } = await backend().auth.signIn.email({ email: f.get('email'), password: f.get('password') })
    if (error) { mensaje = errorBonito(error); renderPortada(); return }
    usuario = data.session?.user || data.user
    await cargarAvance(); vista = { tipo: 'inicio' }; render()
  })
  document.getElementById('form-registro').addEventListener('submit', async (e) => {
    e.preventDefault(); mensaje = ''
    const f = new FormData(e.target)
    const { data, error } = await backend().auth.signUp.email({ email: f.get('email'), password: f.get('password'), name: f.get('name') })
    if (error) { mensaje = errorBonito(error); renderPortada(); return }
    if (!data.session) {
      mensaje = 'Tu cuenta se creó. Revisa tu correo para confirmarla y luego inicia sesión.'
      renderPortada(); return
    }
    usuario = data.session.user
    await cargarAvance(); vista = { tipo: 'inicio' }; render()
  })
}

function renderInicio() {
  const hechas = [...avance.values()].filter((f) => f.completada).length
  app.innerHTML = `
  <header class="barra-top">
    <span class="logo">☁️🔥 Aprende Amplify y Firebase</span>
    <span class="usuario">Hola, <strong>${esc(usuario.name || usuario.email || '')}</strong> · ⭐ ${xpTotal()} XP
      <button id="btn-salir" class="btn chico">Cerrar sesión</button></span>
  </header>
  <main class="contenedor">
    ${mensaje ? `<p class="aviso">${esc(mensaje)}</p>` : ''}
    <section class="tarjeta avance-total">
      <h2>Tu avance total</h2>
      ${barra(hechas, TOTAL_LECCIONES)}
      <p class="mini">⭐ ${xpTotal()} XP de ${TOTAL_LECCIONES * 10} posibles</p>
    </section>
    ${RUTAS.map((r) => {
      const h = r.lecciones.filter((l) => avance.get(l.id)?.completada).length
      return `<section class="tarjeta ruta">
        <h2>${r.icono} ${esc(r.titulo)}</h2>
        <p>${esc(r.descripcion)}</p>
        ${barra(h, r.lecciones.length)}
        <ol class="lecciones">
          ${r.lecciones.map((l, i) => `<li>
            <button class="leccion-btn" data-ruta="${r.id}" data-leccion="${l.id}">
              <span class="num">${avance.get(l.id)?.completada ? '✅' : i + 1}</span>
              <span>${esc(l.titulo)}</span>
              <span class="xp">${avance.get(l.id)?.completada ? '10 XP' : ''}</span>
            </button></li>`).join('')}
        </ol>
      </section>`
    }).join('')}
  </main>`
  document.getElementById('btn-salir').addEventListener('click', async () => {
    await backend().auth.signOut()
    usuario = null; avance = new Map(); mensaje = ''; renderPortada()
  })
  app.querySelectorAll('.leccion-btn').forEach((b) => b.addEventListener('click', () => {
    vista = { tipo: 'leccion', rutaId: b.dataset.ruta, leccionId: b.dataset.leccion }
    mensaje = ''; render()
    window.scrollTo(0, 0)
  }))
}

function renderLeccion() {
  const ruta = RUTAS.find((r) => r.id === vista.rutaId)
  const leccion = ruta.lecciones.find((l) => l.id === vista.leccionId)
  const idx = ruta.lecciones.indexOf(leccion)
  const yaHecha = avance.get(leccion.id)?.completada
  app.innerHTML = `
  <header class="barra-top">
    <button id="btn-volver" class="btn chico">← Volver a las rutas</button>
    <span class="usuario">⭐ ${xpTotal()} XP</span>
  </header>
  <main class="contenedor">
    <p class="kicker oscuro">${ruta.icono} ${esc(ruta.titulo)} · Lección ${idx + 1} de ${ruta.lecciones.length}</p>
    <h1 class="titulo-leccion">${esc(leccion.titulo)}</h1>
    <p class="resumen">${esc(leccion.resumen)}</p>
    <h3>Paso a paso</h3>
    <ol class="pasos">${leccion.pasos.map((p) => `<li>${esc(p)}</li>`).join('')}</ol>
    <h3>Ejemplo</h3>
    <div class="codigo-caja">
      <button id="btn-copiar" class="btn chico copiar">Copiar</button>
      <pre><code>${esc(leccion.codigo)}</code></pre>
    </div>
    <section class="tarjeta ejercicio">
      <h3>✏️ Ejercicio</h3>
      <p>${esc(leccion.pregunta.texto)}</p>
      <div class="opciones">
        ${leccion.pregunta.opciones.map((o, i) => `<button class="opcion" data-i="${i}">${esc(o)}</button>`).join('')}
      </div>
      <p id="retro" class="retro" aria-live="polite"></p>
      ${yaHecha ? '<p class="hecha">✅ Ya completaste esta lección (+10 XP guardados).</p>' : ''}
    </section>
    <nav class="nav-leccion">
      ${idx > 0 ? `<button id="btn-anterior" class="btn">← Anterior</button>` : '<span></span>'}
      ${idx < ruta.lecciones.length - 1 ? `<button id="btn-siguiente" class="btn principal">Siguiente →</button>` : '<span></span>'}
    </nav>
  </main>`

  document.getElementById('btn-volver').addEventListener('click', () => { vista = { tipo: 'inicio' }; render() })
  document.getElementById('btn-copiar').addEventListener('click', async (e) => {
    try { await navigator.clipboard.writeText(leccion.codigo); e.target.textContent = '¡Copiado!' }
    catch { e.target.textContent = 'Copia manual' }
    setTimeout(() => { e.target.textContent = 'Copiar' }, 2000)
  })
  const irA = (i) => { vista = { tipo: 'leccion', rutaId: ruta.id, leccionId: ruta.lecciones[i].id }; render(); window.scrollTo(0, 0) }
  document.getElementById('btn-anterior')?.addEventListener('click', () => irA(idx - 1))
  document.getElementById('btn-siguiente')?.addEventListener('click', () => irA(idx + 1))

  app.querySelectorAll('.opcion').forEach((b) => b.addEventListener('click', async () => {
    const i = Number(b.dataset.i)
    const retro = document.getElementById('retro')
    app.querySelectorAll('.opcion').forEach((o) => o.classList.remove('bien', 'mal'))
    if (i === leccion.pregunta.correcta) {
      b.classList.add('bien')
      if (yaHecha) {
        retro.textContent = `✅ ¡Correcto! ${leccion.pregunta.explicacion}`
      } else {
        retro.textContent = `✅ ¡Correcto! ${leccion.pregunta.explicacion} Guardando tus +10 XP…`
        const ok = await completar(leccion)
        retro.textContent = ok
          ? `✅ ¡Correcto! ${leccion.pregunta.explicacion} +10 XP guardados en la nube.`
          : `✅ ¡Correcto! ${leccion.pregunta.explicacion} (No pude guardar el avance, revisa tu conexión.)`
        if (ok) setTimeout(render, 600)
      }
    } else {
      b.classList.add('mal')
      retro.textContent = '❌ Esa no es. Piensa en lo que viste en la lección e intenta otra vez.'
    }
  }))
}

function render() {
  if (!usuario) return renderPortada()
  if (vista.tipo === 'leccion') return renderLeccion()
  renderInicio()
}

async function iniciar() {
  app.innerHTML = '<main class="contenedor"><p class="cargando">Cargando… revisando tu sesión</p></main>'
  try {
    const { data } = await backend().auth.getSession()
    usuario = data?.session?.user || null
  } catch { usuario = null }
  if (usuario) await cargarAvance()
  render()
}

iniciar()

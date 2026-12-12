import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js'

const password = process.env.CHECK_LOGIN_PASSWORD // contraseña desechable de prueba, nunca se guarda
async function user(tag) {
  const backend = createClientFromEnv() // en Node cada cliente es su propia sesión
  const email = `check-${tag}-${Date.now()}@example.com`
  console.log('test user:', email) // borrar cada uno al terminar
  for (const r of [await backend.auth.signUp.email({ email, password, name: tag }), await backend.auth.signIn.email({ email, password })])
    if (r.error) throw new Error(r.error.message)
  const { data } = await backend.auth.getSession()
  return { backend, id: data.session.user.id }
}
const a = await user('a'), b = await user('b')
const ins = await a.backend.from('progreso').upsert(
  { owner_id: a.id, leccion_id: 'amp-1', xp: 10, completada: true, updated_at: new Date().toISOString() },
  { onConflict: 'owner_id,leccion_id' },
).select()
if (ins.error) throw new Error(`${ins.error.code} ${ins.error.message}`)
try {
  const own = (await a.backend.from('progreso').select('leccion_id, xp, completada')).data
  const other = (await b.backend.from('progreso').select('leccion_id')).data?.length
  const anon = (await createClientFromEnv().from('progreso').select('leccion_id')).data?.length ?? 0
  const ok = own?.length === 1 && own[0].leccion_id === 'amp-1' && own[0].xp === 10 && other === 0 && anon === 0
  console.log({ own: own?.length, other, anon, xp: own?.[0]?.xp }, ok ? 'OK' : 'FAIL')
  process.exitCode = ok ? 0 : 1
} finally {
  if (ins.data?.[0]) await a.backend.from('progreso').delete().eq('id', ins.data[0].id) // la fila de prueba se borra sí o sí
}

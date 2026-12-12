// Borra usuarios de prueba del backend preview usando la API admin (SigV4).
// Uso: AMPLIFY_BACKEND_URL=... AWS_PROFILE=gerardo AWS_REGION=us-east-2 \
//   node scripts/delete-test-users.mjs correo1 correo2
import { createServerAdmin } from '@aws-amplifygen3/auth-js/server'

const admin = createServerAdmin({ baseUrl: `${process.env.AMPLIFY_BACKEND_URL}/auth` })
for (const email of process.argv.slice(2)) {
  const { data, error } = await admin.listUsers({ search: { field: 'email', value: email } })
  if (error) { console.log(email, 'ERROR list', error.code, error.message); process.exitCode = 1; continue }
  const user = data.users.find((u) => u.email === email)
  if (!user) { console.log(email, 'no existe (ya borrado)'); continue }
  const del = await admin.deleteUser({ userId: user.id })
  if (del.error) { console.log(email, 'ERROR delete', del.error.code, del.error.message); process.exitCode = 1 }
  else console.log(email, 'borrado')
}

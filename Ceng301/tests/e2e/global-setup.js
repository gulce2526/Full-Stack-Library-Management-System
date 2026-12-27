import { ADMIN, api, compose } from './support.js'

/** README'deki yönetici oluşturma adımlarını birebir uygular: kayıt ol -> promote_to_admin.py */
export default async function globalSetup() {
  await api('POST', '/auth/register', { body: ADMIN }) // ikinci çalıştırmada 400 (zaten kayıtlı) olması sorun değil
  compose('exec', '-T', 'e2e-backend', 'python3', 'promote_to_admin.py', '-e', ADMIN.email)
  const me = await api('GET', '/users/me', { token: await login(ADMIN) })
  if (me.body.role?.name !== 'admin') throw new Error('promote_to_admin.py kullanıcıyı yönetici yapmadı')
}

const login = async ({ email, password }) => (await api('POST', '/auth/login', { body: { email, password } })).body.access_token

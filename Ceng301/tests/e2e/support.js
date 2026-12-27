import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { test as base, expect } from '@playwright/test'

export { expect }

export const API = 'http://127.0.0.1:18000'
export const ADMIN = { email: 'e2e-admin@example.com', password: 'Parola123!', name: 'E2E Yönetici' }
const COMPOSE_FILE = fileURLToPath(new URL('../docker-compose.test.yml', import.meta.url))
const SHOTS = fileURLToPath(new URL('../results/ekran-goruntuleri', import.meta.url))

export const compose = (...args) =>
  execFileSync('docker', ['compose', '-f', COMPOSE_FILE, ...args], { encoding: 'utf8', stdio: 'pipe' })

/** Test verisini hazırlamak ve sonucu arayüzden bağımsız doğrulamak için doğrudan API çağrısı. */
export async function api(method, path, { body, token, form } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body && { 'Content-Type': 'application/json' }) },
    body: form ?? (body && JSON.stringify(body)),
  })
  const text = await res.text()
  let parsed = text
  try { parsed = JSON.parse(text) } catch { /* düz metin yanıt */ }
  return { status: res.status, body: parsed }
}

let n = 0
export async function newMember() {
  const member = { email: `uye-${Date.now()}-${++n}@example.com`, password: 'Parola123!', name: `Üye ${n}`, address: 'Eski adres' }
  await api('POST', '/auth/register', { body: member })
  return { ...member, token: await tokenOf(member) }
}
export const tokenOf = async ({ email, password }) =>
  (await api('POST', '/auth/login', { body: { email, password } })).body.access_token

// 1x1 gerçek PNG
export const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')

export async function newBook({ stock = 3, name = `Test Kitabı ${Date.now()}-${++n}` } = {}) {
  const form = new FormData()
  const fields = { name, author_id: 6, categorie_id: 2, stock, available_count: stock, page_num: 100, release_date: 2020 }
  Object.entries(fields).forEach(([k, v]) => form.append(k, String(v)))
  form.append('image', new Blob([PNG], { type: 'image/png' }), 'kapak.png')
  return (await api('POST', '/books/', { form, token: await tokenOf(ADMIN) })).body
}

export const test = base.extend({
  context: async ({ context }, use) => {
    // Arayüzde API adresi 127.0.0.1:8000 olarak sabit. Geliştirme ortamınızla çakışmamak için
    // test API'si 18000'de; istekler tarayıcıda oraya yönlendiriliyor.
    await context.route('http://127.0.0.1:8000/**', (route) =>
      route.continue({ url: route.request().url().replace(':8000', ':18000') }))
    // Dış kapak resimleri testleri internete bağımlı yapmasın
    await context.route(/covers\.openlibrary\.org|placehold/, (route) =>
      route.fulfill({ contentType: 'image/png', body: PNG }))
    await use(context)
  },
})

export async function signIn(page, { email, password, name }) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await page.locator('input[type=email]').fill(email)
  await page.locator('input[type=password]').fill(password)
  await page.getByRole('button', { name: 'SIGN IN', exact: true }).last().click()
  await expect(page.getByRole('button', { name, exact: true })).toBeVisible()
}

/** Bilinen hata: doğru davranışı bekler; hata dururken "beklenen başarısızlık" sayılır. */
export function knownBug(id, title, fn) {
  test(`${title} [${id}]`, async ({ page, context }) => {
    test.fail(!process.env.SHOW_BUGS, id)
    await fn({ page, context, shot: () => page.screenshot({ path: `${SHOTS}/${id}.png` }) })
  })
}

// SİSTEM TESTLERİ — nginx + React + FastAPI + PostgreSQL birlikte, gerçek tarayıcıda.
import { ADMIN, api, compose, expect, knownBug, newBook, newMember, PNG, signIn, test, tokenOf } from '../support.js'

const button = (page, name) => page.getByRole('button', { name, exact: true })

test('ST01 katalog: ekrandaki kitap sayısı veritabanıyla aynı, Top 10 görünüyor', async ({ page }) => {
  const { body } = await api('GET', '/books/')
  await page.goto('/')
  await expect(page.locator('.all-books-section .book-card')).toHaveCount(body.length)
  await expect(page.getByRole('heading', { name: /Top 10 Books/ })).toBeVisible()
})

test('ST02 uçtan uca: kayıt ol, giriş yap, kirala, iade et', async ({ page }) => {
  const book = await newBook({ stock: 2 })
  const email = `yeni-${Date.now()}@example.com`

  await page.goto('/')
  await button(page, 'Sign Up').click()
  await page.getByPlaceholder('Gandalf').fill('Yeni Üye')
  await page.getByPlaceholder('abc@def.com').fill(email)
  await page.getByPlaceholder('Create password').fill('Parola123!')
  await button(page, 'CREATE ACCOUNT').click()
  await expect(page.getByText('Registration Successful!')).toBeVisible()

  await signIn(page, { email, password: 'Parola123!', name: 'Yeni Üye' })
  await page.goto(`/book/${book.id}`)
  await expect(button(page, 'Yeni Üye')).toBeVisible()
  await button(page, 'RENT NOW').click()
  await expect(page.getByText(/Book rented successfully/)).toBeVisible()
  await expect(page.getByText('Stock: 1 / 2')).toBeVisible()
  expect((await api('GET', `/books/${book.id}`)).body.available_count).toBe(1)

  await button(page, 'Yeni Üye').click()
  await expect(page.getByRole('heading', { name: book.name })).toBeVisible()
  await button(page, 'Return Book').click()
  await expect(page.getByText('✅ Returned')).toBeVisible()
  expect((await api('GET', `/books/${book.id}`)).body.available_count).toBe(2)
})

test('ST03 iki kullanıcı: son kopyayı alan kazanır, sayfası eski kalan uyarı görür', async ({ page }) => {
  const [first, second, book] = [await newMember(), await newMember(), await newBook({ stock: 1 })]
  await signIn(page, second)
  await page.goto(`/book/${book.id}`)
  await expect(button(page, second.name)).toBeVisible()
  await expect(button(page, 'RENT NOW')).toBeEnabled()
  expect((await api('POST', '/rentals/', { body: { book_id: book.id }, token: first.token })).status).toBe(201)
  await button(page, 'RENT NOW').click()
  await expect(page.getByText('Book is out of stock')).toBeVisible()
  expect((await api('GET', `/books/${book.id}`)).body.available_count).toBe(0)
})

test('ST04 yönetici kitap ekler, kapak resmi sunucudan yüklenir, kitabı siler', async ({ page }) => {
  const name = `Panelden Eklenen ${Date.now()}`
  await signIn(page, ADMIN)
  await button(page, 'Admin Panel').click()
  await button(page, 'Grimoires (Books)').click()
  await button(page, '+ Add New Book').click()
  await page.getByPlaceholder('Book name').fill(name)
  await page.getByRole('combobox').nth(0).selectOption({ label: 'George Orwell' })
  await page.getByRole('combobox').nth(1).selectOption({ label: 'Dystopia' })
  await page.getByPlaceholder('0', { exact: true }).fill('4')
  await page.getByPlaceholder('1', { exact: true }).fill('150')
  await page.getByPlaceholder('2024').fill('2021')
  await page.locator('input[type=file]').setInputFiles({ name: 'kapak.png', mimeType: 'image/png', buffer: PNG })
  await button(page, 'Add Book').click()
  await expect(page.getByText('Book added successfully!')).toBeVisible()

  const row = page.getByRole('row', { name })
  await expect(row).toContainText('George Orwell')
  const id = await row.getByRole('cell').first().innerText()
  await page.goto(`/book/${id}`)
  await expect.poll(() => page.getByAltText(name).evaluate((img) => img.naturalWidth)).toBeGreaterThan(0)

  await button(page, 'Admin Panel').click()
  await button(page, 'Grimoires (Books)').click()
  page.once('dialog', (d) => d.accept())
  await row.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('Book deleted successfully!')).toBeVisible()
  await expect(row).toHaveCount(0)
  expect((await api('GET', `/books/${id}`)).status).toBe(404)
})

test('ST05 yönetici olmayan kullanıcı /admin sayfasına giremez', async ({ page }) => {
  await signIn(page, await newMember())
  await expect(button(page, 'Admin Panel')).toHaveCount(0)
  await page.goto('/admin')
  await expect(page).toHaveURL('/')
})

knownBug('BUG-19', 'ST06 yönetici /admin sayfasını yenileyince panelde kalmalı', async ({ page, shot }) => {
  await signIn(page, ADMIN)
  await button(page, 'Admin Panel').click()
  await expect(page.getByRole('heading', { name: /Grand Wizard's Console/ })).toBeVisible()
  await page.reload()
  await expect(button(page, 'Admin Panel')).toBeVisible()
  await shot()
  expect(new URL(page.url()).pathname).toBe('/admin')
})

knownBug('BUG-16', 'ST07 "a@b" e-postasıyla kayıtta sayfa beyaz ekrana düşmemeli', async ({ page, shot }) => {
  await page.goto('/')
  await button(page, 'Sign Up').click()
  await page.getByPlaceholder('Gandalf').fill('Ali')
  await page.getByPlaceholder('abc@def.com').fill('a@b')
  await page.getByPlaceholder('Create password').fill('Parola123!')
  const response = page.waitForResponse('**/auth/register')
  await button(page, 'CREATE ACCOUNT').click()
  expect((await response).status()).toBe(422)
  await page.waitForTimeout(500)
  await shot()
  expect(await page.locator('#root').innerHTML()).not.toBe('')
})

knownBug('BUG-21', 'ST08 frontend imajının HEALTHCHECK komutu başarılı olmalı', async () => {
  const run = () => compose('exec', '-T', 'e2e-frontend', 'wget', '--quiet', '--tries=1', '--spider', 'http://localhost/')
  expect(run).not.toThrow()
})

test('ST09 API dokümantasyonu açılıyor ve tüm uç noktaları listeliyor', async ({ page }) => {
  const { body } = await api('GET', '/openapi.json')
  expect(Object.keys(body.paths)).toEqual(expect.arrayContaining(
    ['/auth/register', '/auth/login', '/books/', '/rentals/', '/rentals/{rental_id}/return', '/users/me', '/authors', '/categories']))
  expect((await page.request.get('http://127.0.0.1:18000/docs')).status()).toBe(200)
})

test('ST10 oturum sayfa yenilenince korunur, çıkış yapınca kapanır', async ({ page }) => {
  const member = await newMember()
  await signIn(page, member)
  await page.reload()
  await button(page, 'Logout').click()
  await expect(button(page, 'Sign In')).toBeVisible()
  await page.reload()
  await expect(button(page, 'Sign In')).toBeVisible()
  expect(await tokenOf(member)).toBeTruthy()
})

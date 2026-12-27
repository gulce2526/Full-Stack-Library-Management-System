// KABUL TESTLERİ — proje raporundaki kullanıcı/yönetici özellikleri.
// Biçim: Diyelim ki (Given) / Eğer (When) / O zaman (Then)
import { ADMIN, api, expect, knownBug, newBook, newMember, signIn, test, tokenOf } from '../support.js'

const button = (page, name) => page.getByRole('button', { name, exact: true })
const cards = (page) => page.locator('.all-books-section .book-card')
const search = async (page, text) => {
  // Başlık, sonuçlar gelmeden önce de değişiyor; eski kitapları saymamak için yanıtı bekle
  const response = page.waitForResponse(/\/books\/\?search=/)
  await page.getByPlaceholder(/Search books/).fill(text)
  await page.keyboard.press('Enter')
  await response
  await expect(page.locator('.loading-msg')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: `Results for: ${text}` })).toBeVisible()
}

test.describe('Ziyaretçi', () => {
  test('KT01 kataloğu arayabilir ve kategoriye/yazara göre süzebilir', async ({ page }) => {
    await test.step('Diyelim ki ana sayfadayım', () => page.goto('/'))
    await test.step('Eğer "hobbit" ararsam, O zaman yalnızca The Hobbit gelir', async () => {
      await search(page, 'hobbit')
      await expect(cards(page)).toHaveCount(1)
      await expect(cards(page)).toContainText('The Hobbit')
    })
    await test.step('Eğer Poetry kategorisini seçersem, O zaman 2 şiir kitabı gelir', async () => {
      await page.locator('.cat-name', { hasText: 'Poetry' }).dispatchEvent('click')
      await expect(page.getByRole('heading', { name: 'Poetry Collection' })).toBeVisible()
      await expect(cards(page)).toHaveCount(2)
    })
    await test.step('Eğer Stephen King yazarını seçersem, O zaman It ve The Shining gelir', async () => {
      await page.getByText('AUTHORS').dispatchEvent('click')
      await page.locator('.author-name', { hasText: 'Stephen King' }).dispatchEvent('click')
      await expect(page.getByRole('heading', { name: 'Grimoires by Stephen King' })).toBeVisible()
      await expect(cards(page).locator('.book-title')).toHaveText(['It', 'The Shining'], { ignoreCase: false })
    })
  })

  knownBug('BUG-12', 'KT02 arama kutusuna yazar adı yazınca kitaplarını bulmalı', async ({ page, shot }) => {
    await page.goto('/')
    await search(page, 'Orwell')
    await shot()
    expect(await cards(page).count()).toBeGreaterThan(0)
  })

  test('KT03 giriş yapmadan kitap kiralayamaz', async ({ page }) => {
    await page.goto('/book/1')
    await button(page, 'RENT NOW').click()
    await expect(page.getByText('You must be logged in to rent a book!')).toBeVisible()
  })
})

test.describe('Üye', () => {
  test('KT04 kitap kiralar; profilinde 14 gün sonraki iade tarihini görür', async ({ page }) => {
    const [member, book] = [await newMember(), await newBook()]
    await test.step('Diyelim ki üyeyim ve bir kitabın sayfasındayım', async () => {
      await signIn(page, member)
      await page.goto(`/book/${book.id}`)
      await expect(button(page, member.name)).toBeVisible()
    })
    await test.step('Eğer RENT NOW düğmesine basarsam', async () => {
      await button(page, 'RENT NOW').click()
      await expect(page.getByText(/Book rented successfully/)).toBeVisible()
    })
    await test.step('O zaman profilimde kitap ve doğru iade tarihi görünür', async () => {
      await button(page, member.name).click()
      const [rental] = (await api('GET', '/rentals/active', { token: member.token })).body
      const due = await page.evaluate((d) => new Date(d).toLocaleDateString(), rental.due_date)
      await expect(page.locator('.book-card', { hasText: book.name })).toContainText(`Due: ${due}`)
      const days = (new Date(rental.due_date) - new Date(rental.rent_start)) / 86400000
      expect(days).toBeCloseTo(14, 2)
    })
  })

  test('KT05 adresini günceller ve değişiklik kalıcı olur', async ({ page }) => {
    await signIn(page, await newMember())
    await page.goto('/profile')
    await button(page, 'Edit Profile').click()
    await page.getByPlaceholder('Full address...').fill('Yeni adres')
    await button(page, 'Save').click()
    await expect(page.getByText('Profile updated successfully!')).toBeVisible()
    await page.reload()
    await expect(page.getByText('Yeni adres')).toBeVisible()
  })

  knownBug('BUG-15', 'KT06 katalog kartı, tüm kopyaları kirada olan kitabı "kiralanabilir" göstermemeli', async ({ page, shot }) => {
    const [member, book] = [await newMember(), await newBook({ stock: 1 })]
    await api('POST', '/rentals/', { body: { book_id: book.id }, token: member.token })
    await page.goto('/')
    await search(page, book.name)
    await expect(cards(page)).toHaveCount(1)
    await shot()
    expect(await cards(page).getByRole('button', { name: 'RENT NOW' }).count()).toBe(0)
  })

  knownBug('BUG-01', 'KT07 hesabını silebilmeli', async () => {
    const { token } = await newMember()
    expect((await api('DELETE', '/users/me', { token })).status).toBe(204)
  })
})

test.describe('Yönetici', () => {
  test('KT08 panelde güncel istatistikleri, kiralamaları ve üyeleri görür', async ({ page }) => {
    const [member, book, token] = [await newMember(), await newBook(), await tokenOf(ADMIN)]
    await api('POST', '/rentals/', { body: { book_id: book.id }, token: member.token })
    const [books, users, rentals] = await Promise.all(
      [api('GET', '/books/'), api('GET', '/users/', { token }), api('GET', '/rentals/all', { token })])

    await signIn(page, ADMIN)
    await button(page, 'Admin Panel').click()
    const stat = (title) => page.locator('.stat-card', { hasText: title }).locator('.stat-number')
    await expect(stat('Total Books')).toHaveText(String(books.body.length))
    await expect(stat('Total Users')).toHaveText(String(users.body.length))
    await expect(stat('Active Rentals')).toHaveText(String(rentals.body.filter((r) => !r.is_returned).length))

    await button(page, 'Rentals').click()
    await expect(page.getByRole('row', { name: member.email })).toContainText(book.name)
    await button(page, 'Apprentices (Users)').click()
    await expect(page.getByRole('row', { name: member.email })).toContainText('user')
  })

  knownBug('BUG-11', 'KT09 var olan bir kitabı düzenleyebilmeli', async ({ page, shot }) => {
    await signIn(page, ADMIN)
    await button(page, 'Admin Panel').click()
    await button(page, 'Grimoires (Books)').click()
    const row = page.getByRole('row', { name: 'Dune' })
    await expect(row).toBeVisible()
    await shot()
    expect(await row.getByRole('button', { name: /edit/i }).count()).toBeGreaterThan(0)
  })
})

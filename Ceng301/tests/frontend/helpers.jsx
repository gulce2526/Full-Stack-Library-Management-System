import axios from 'axios'
import { Component } from 'react'
import { it, vi } from 'vitest'

export const API = 'http://127.0.0.1:8000'

export const USER = {
  id: 2, name: 'Ayşe', email: 'ayse@example.com', address: 'Eski adres', phone_num: '555',
  role_id: 2, role: { id: 2, name: 'user' },
}
export const ADMIN = { ...USER, id: 1, name: 'Yönetici', role_id: 1, role: { id: 1, name: 'admin' } }

export const makeBook = (overrides = {}) => ({
  id: 1, name: 'Dune', stock: 3, available_count: 3, page_num: 412, release_date: 1965,
  description: 'Arrakis', image_url: 'http://x/dune.jpg',
  author: { id: 1, name: 'Frank Herbert' }, category: { id: 1, name: 'Science Fiction' }, ...overrides,
})

/** axios.get ve fetch çağrılarını yola göre yanıtlar. Tanımsız yol = test hatası. */
export function mockApi(routes = {}) {
  const table = {
    '/categories': [{ id: 1, name: 'Science Fiction' }],
    '/authors': [{ id: 1, name: 'Frank Herbert' }],
    '/books/': [makeBook()],
    '/books/top-10': [makeBook()],
    '/rentals/my-rentals': [],
    ...routes,
  }
  const lookup = (url) => {
    const path = url.replace(API, '').split('?')[0]
    if (!(path in table)) throw new Error(`Mock tanımlanmamış: ${path}`)
    return table[path]
  }
  axios.get.mockImplementation(async (url) => ({ data: lookup(url) }))
  vi.stubGlobal('fetch', vi.fn(async (url) => ({ ok: true, status: 200, json: async () => lookup(url) })))
}

export const apiError = (status, detail) => Object.assign(new Error(`HTTP ${status}`), { response: { status, data: { detail } } })

/**
 * Bilinen hatayı gösteren test. Beklenen (doğru) davranışı yazar; hata dururken "beklenen başarısızlık"
 * sayılır, hata düzelince kırmızıya döner. SHOW_BUGS=1 ile gerçek başarısızlık olarak görünür.
 */
export function knownBug(id, name, fn) {
  if (process.env.SHOW_BUGS) return it(`${name} [${id}]`, fn)
  return it.fails(`${name} [${id}]`, async () => {
    try {
      await fn()
    } catch (e) {
      // Yalnızca doğrulama hataları "bilinen hata" sayılır; bozuk test kurulumu gizlenmez.
      if (['AssertionError', 'TestingLibraryElementError'].includes(e.name)) throw e
    }
  })
}

/** Render sırasında oluşan çökmeyi yakalar (uygulamada ErrorBoundary yok: gerçekte sayfa bembeyaz kalır). */
export class CrashDetector extends Component {
  state = { crashed: null }
  static getDerivedStateFromError(error) { return { crashed: error } }
  render() {
    return this.state.crashed ? <p role="alert">ÇÖKTÜ: {this.state.crashed.message}</p> : this.props.children
  }
}

// SAYFA TESTLERİ (Home, BookDetail, Profile) — API mock'lanır
import BookDetail from '@app/pages/BookDetail'
import Home from '@app/pages/Home'
import Profile from '@app/pages/Profile'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axios from 'axios'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { API, apiError, knownBug, makeBook, mockApi, USER } from '../helpers.jsx'

vi.mock('axios', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }))

describe('Home — KARAR TABLOSU: seçime göre API adresi ve başlık', () => {
  const HOME = { id: null, name: 'Home' }
  it.each([
    ['ana sayfa', { selectedCategory: HOME }, '/books/', 'Featured Books'],
    ['tümü', { selectedCategory: { id: null, name: 'All' } }, '/books/', 'All Library Books'],
    ['kategori', { selectedCategory: { id: 2, name: 'Dystopia' } }, '/books/?categorie_id=2', 'Dystopia Collection'],
    ['yazar', { selectedCategory: { id: null, name: 'Author' }, selectedAuthor: { id: 6, name: 'George Orwell' } },
      '/books/?author_id=6', 'Grimoires by George Orwell'],
    ['arama (özel karakter)', { selectedCategory: { id: null, name: 'Search' }, searchQuery: 'a&b' },
      '/books/?search=a%26b', 'Results for: a&b'],
  ])('FT13 %s', async (_, props, path, title) => {
    mockApi()
    render(<MemoryRouter><Home {...props} /></MemoryRouter>)
    expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument()
    expect(fetch).toHaveBeenLastCalledWith(API + path)
  })

  it('FT14 sunucu hatasında mesaj gösterilir', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) })))
    render(<MemoryRouter><Home selectedCategory={{ id: null, name: 'All' }} /></MemoryRouter>)
    expect(await screen.findByText('Could not retrieve books.')).toBeInTheDocument()
  })
})

describe('BookDetail — KARAR TABLOSU: giriş yapılmış mı? x stok var mı?', () => {
  const open = async (book, currentUser) => {
    mockApi({ '/books/1': book })
    render(
      <MemoryRouter initialEntries={['/book/1']}>
        <Routes><Route path="/book/:id" element={<BookDetail currentUser={currentUser} token="t" />} /></Routes>
      </MemoryRouter>,
    )
    await screen.findByRole('heading', { name: 'Dune' })
  }

  it('FT15 giriş yok + stok var -> uyarı, istek gönderilmez', async () => {
    await open(makeBook(), null)
    await userEvent.click(screen.getByRole('button', { name: 'RENT NOW' }))
    expect(screen.getByText('You must be logged in to rent a book!')).toBeInTheDocument()
    expect(axios.post).not.toHaveBeenCalled()
  })

  it('FT16 giriş var + son kopya -> kiralanır, düğme OUT OF STOCK olur', async () => {
    axios.post.mockResolvedValue({ data: {} })
    await open(makeBook({ available_count: 1 }), USER)
    await userEvent.click(screen.getByRole('button', { name: 'RENT NOW' }))
    expect(await screen.findByText(/Book rented successfully/)).toBeInTheDocument()
    expect(axios.post).toHaveBeenCalledWith(`${API}/rentals/`, { book_id: 1 }, { headers: { Authorization: 'Bearer t' } })
    expect(screen.getByText(/Stock: 0 \/ 3/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'OUT OF STOCK' })).toBeDisabled()
  })

  it('FT17 stok yok -> düğme pasif', async () => {
    await open(makeBook({ available_count: 0 }), USER)
    expect(screen.getByRole('button', { name: 'OUT OF STOCK' })).toBeDisabled()
  })

  it('FT18 sunucu reddederse nedeni gösterilir, stok düşmez', async () => {
    axios.post.mockRejectedValue(apiError(400, 'Book is out of stock'))
    await open(makeBook({ available_count: 1 }), USER)
    await userEvent.click(screen.getByRole('button', { name: 'RENT NOW' }))
    expect(await screen.findByText('Book is out of stock')).toBeInTheDocument()
    expect(screen.getByText(/Stock: 1 \/ 3/)).toBeInTheDocument()
  })
})

describe('Profile', () => {
  const day = 86400000
  const rental = (id, name, o = {}) => ({
    id, book: makeBook({ id, name }), is_returned: false, return_date: null,
    rent_start: new Date().toISOString(), due_date: new Date(Date.now() + day).toISOString(), ...o,
  })
  const open = async (rentals = []) => {
    mockApi({ '/rentals/my-rentals': rentals })
    render(<MemoryRouter><Profile currentUser={USER} token="t" /></MemoryRouter>)
    await screen.findByText(/Hello, Ayşe/)
  }

  it('FT19 aktif ve geçmiş kiralamalar ayrılır, gecikmiş olan kırmızı görünür', async () => {
    await open([
      rental(1, 'Zamanında'),
      rental(2, 'Gecikmiş', { due_date: new Date(Date.now() - day).toISOString() }),
      rental(3, 'Eski', { is_returned: true, return_date: new Date().toISOString() }),
    ])
    const card = (name) => within(screen.getByRole('heading', { name }).closest('.book-card'))
    expect(card('Zamanında').getByText(/Due:/)).not.toHaveClass('text-red')
    expect(card('Gecikmiş').getByText(/Due:/)).toHaveClass('text-red')
    expect(card('Eski').getByText(/✅ Returned/)).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Return Book' })).toHaveLength(2)
  })

  it('FT20 iade edilen kitap geçmişe taşınır', async () => {
    axios.post.mockResolvedValue({ data: {} })
    await open([rental(1, 'Dune')])
    await userEvent.click(screen.getByRole('button', { name: 'Return Book' }))
    expect(await screen.findByText('Book returned successfully!')).toBeInTheDocument()
    expect(screen.getByText('You are not reading any books currently.')).toBeInTheDocument()
    expect(screen.getByText(/✅ Returned/)).toBeInTheDocument()
  })

  it('FT21 profil kaydedilir', async () => {
    axios.put.mockResolvedValue({ data: {} })
    await open()
    await userEvent.click(screen.getByRole('button', { name: 'Edit Profile' }))
    const input = screen.getByPlaceholderText('Full address...')
    await userEvent.clear(input)
    await userEvent.type(input, 'Yeni adres')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(axios.put).toHaveBeenCalledWith(`${API}/users/me`, { address: 'Yeni adres', phone_num: '555' }, expect.anything())
    expect(await screen.findByText('Profile updated successfully!')).toBeInTheDocument()
  })

  knownBug('BUG-17', 'FT22 Cancel kaydedilmemiş değişikliği geri almalı', async () => {
    await open()
    await userEvent.click(screen.getByRole('button', { name: 'Edit Profile' }))
    await userEvent.type(screen.getByPlaceholderText('Full address...'), ' DEĞİŞTİ')
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByText(/Eski adres/).textContent).toBe('Eski adres')
  })
})

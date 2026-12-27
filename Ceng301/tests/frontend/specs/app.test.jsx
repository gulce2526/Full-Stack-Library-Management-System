// UYGULAMA AKIŞI — sayfalar arası durum (App.jsx + tüm sayfalar birlikte)
import App from '@app/App'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axios from 'axios'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ADMIN, apiError, knownBug, mockApi, USER } from '../helpers.jsx'

vi.mock('axios', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }))

const start = (path, user) => {
  if (user) localStorage.setItem('token', 't')
  mockApi({ '/users/me': user, '/users/': [ADMIN], '/rentals/all': [] })
  render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
}

describe('App', () => {
  it('FT30 kayıtlı token ile oturum geri yüklenir, Logout temizler', async () => {
    start('/', USER)
    await userEvent.click(await screen.findByRole('button', { name: 'Logout' }))
    expect(localStorage.getItem('token')).toBeNull()
    expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument()
  })

  it('FT31 süresi dolmuş token (401) temizlenir', async () => {
    localStorage.setItem('token', 'eski')
    mockApi()
    const ok = axios.get.getMockImplementation()
    axios.get.mockImplementation((url) => (url.endsWith('/users/me') ? Promise.reject(apiError(401, 'x')) : ok(url)))
    render(<MemoryRouter><App /></MemoryRouter>)
    await waitFor(() => expect(localStorage.getItem('token')).toBeNull())
    expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument()
  })

  knownBug('BUG-18', 'FT32 kaydedilen adres sayfadan çıkıp dönünce de görünmeli', async () => {
    axios.put.mockResolvedValue({ data: {} })
    start('/profile', USER)
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Profile' }))
    const input = screen.getByPlaceholderText('Full address...')
    await userEvent.clear(input)
    await userEvent.type(input, 'Yeni adres')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await screen.findByText('Profile updated successfully!')
    await userEvent.click(screen.getByAltText("Wizard's Shelf Logo"))
    await userEvent.click(await screen.findByRole('button', { name: 'Ayşe' }))
    await screen.findByText(/Hello, Ayşe/)
    expect(screen.queryByText('Eski adres')).toBeNull()
  })

  knownBug('BUG-19', 'FT33 yönetici /admin sayfasını yenileyince panelde kalmalı', async () => {
    start('/admin', ADMIN)
    await screen.findByRole('button', { name: 'Admin Panel' }) // oturum yüklendi
    expect(screen.queryByText(/Grand Wizard's Console/)).not.toBeNull()
  })

  knownBug('BUG-20', 'FT34 logoya tıklayınca Top 10 bölümü görünmeli', async () => {
    start('/', null)
    await screen.findByText(/Top 10 Books/)
    await userEvent.click(screen.getByAltText("Wizard's Shelf Logo"))
    await screen.findByRole('button', { name: 'RENT NOW' })
    expect(screen.queryByText(/Top 10 Books/)).not.toBeNull()
  })
})

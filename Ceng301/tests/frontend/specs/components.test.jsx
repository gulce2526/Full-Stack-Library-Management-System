// BİLEŞEN (BİRİM) TESTLERİ — teknikler: karar tablosu, denklik sınıfları
import BookCard from '@app/components/BookCard'
import Header from '@app/components/Header'
import LoginModal from '@app/components/LoginModal'
import Sidebar from '@app/components/Sidebar'
import SignupModal from '@app/components/SignupModal'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axios from 'axios'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ADMIN, API, apiError, CrashDetector, knownBug, makeBook, USER } from '../helpers.jsx'

vi.mock('axios', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }))

const show = (ui) => render(<CrashDetector><MemoryRouter>{ui}</MemoryRouter></CrashDetector>)
const button = (name) => screen.queryByRole('button', { name })

describe('BookCard', () => {
  it('FT01 stok varsa RENT NOW, stok yoksa Sold Out', () => {
    show(<BookCard book={makeBook()} />)
    expect(button('RENT NOW')).toBeEnabled()
    show(<BookCard book={makeBook({ stock: 0, available_count: 0 })} />)
    expect(button('NOT AVAILABLE')).toBeDisabled()
    expect(screen.getByText('Sold Out')).toBeInTheDocument()
  })

  knownBug('BUG-15', 'FT02 tüm kopyalar kiradayken kart "kiralanabilir" görünmemeli', () => {
    show(<BookCard book={makeBook({ stock: 3, available_count: 0 })} />)
    expect(button('RENT NOW')).toBeNull()
  })

  it.each([
    ['dış bağlantı', 'http://x/a.jpg', 'http://x/a.jpg'],
    ['sunucuya yüklenmiş', '/static/images/a.png', `${API}/static/images/a.png`],
    ['resim yok', null, 'https://via.placeholder.com/150'],
  ])('FT03 kapak adresi: %s', (_, image_url, expected) => {
    show(<BookCard book={makeBook({ image_url })} />)
    expect(screen.getByAltText('Dune')).toHaveAttribute('src', expected)
  })

  it('FT04 eksik veriyle çökmez', () => {
    show(<BookCard book={null} />)
    expect(screen.getByText('No Book Data!')).toBeInTheDocument()
  })
})

describe('Header — KARAR TABLOSU: hangi rol hangi düğmeyi görür?', () => {
  it.each([
    //  rol          token  kullanıcı  SignIn Logout Admin
    ['girişsiz', null, null, true, false, false],
    ['user', 't', USER, false, true, false],
    ['admin', 't', ADMIN, false, true, true],
  ])('FT05 %s', (_, token, currentUser, signIn, logout, admin) => {
    show(<Header token={token} currentUser={currentUser} />)
    expect(!!button('Sign In')).toBe(signIn)
    expect(!!button('Logout')).toBe(logout)
    expect(!!button('Admin Panel')).toBe(admin)
  })

  it('FT06 arama kutusundaki metin gönderilir', async () => {
    const setSearchQuery = vi.fn()
    show(<Header setSearchQuery={setSearchQuery} />)
    await userEvent.type(screen.getByPlaceholderText(/Search books/), 'dune{enter}')
    expect(setSearchQuery).toHaveBeenCalledWith('dune')
  })
})

describe('Sidebar', () => {
  it('FT07 yazar listesi büyük/küçük harf duyarsız süzülür', async () => {
    const authors = [{ id: 1, name: 'George Orwell' }, { id: 2, name: 'Homer' }]
    show(<Sidebar categories={[]} authors={authors} />)
    await userEvent.click(screen.getByText('AUTHORS'))
    const input = screen.getByPlaceholderText('Search author...')
    await userEvent.type(input, 'ORW')
    expect(screen.getByText('George Orwell')).toBeInTheDocument()
    expect(screen.queryByText('Homer')).toBeNull()
    await userEvent.type(input, 'zzz')
    expect(screen.getByText('No authors found')).toBeInTheDocument()
  })
})

describe('LoginModal', () => {
  const submit = async (props) => {
    const { container } = show(<LoginModal isOpen onClose={vi.fn()} setToken={vi.fn()} {...props} />)
    await userEvent.type(container.querySelector('input[type=email]'), 'ayse@example.com')
    await userEvent.type(container.querySelector('input[type=password]'), 'Parola123!')
    await userEvent.click(button('SIGN IN'))
  }

  it('FT08 başarılı girişte token saklanır ve pencere kapanır', async () => {
    axios.post.mockResolvedValue({ data: { access_token: 'abc' } })
    const props = { onClose: vi.fn(), setToken: vi.fn() }
    await submit(props)
    expect(axios.post).toHaveBeenCalledWith(`${API}/auth/login`, { email: 'ayse@example.com', password: 'Parola123!' })
    expect(localStorage.getItem('token')).toBe('abc')
    expect(props.setToken).toHaveBeenCalledWith('abc')
    expect(props.onClose).toHaveBeenCalled()
  })

  it('FT09 hatalı girişte mesaj gösterilir, token saklanmaz', async () => {
    axios.post.mockRejectedValue(apiError(401, 'Incorrect email or password'))
    await submit()
    expect(await screen.findByText(/Login Failed/)).toBeInTheDocument()
    expect(localStorage.getItem('token')).toBeNull()
  })
})

describe('SignupModal', () => {
  const submit = async (email) => {
    show(<SignupModal isOpen onClose={vi.fn()} />)
    await userEvent.type(screen.getByPlaceholderText('Gandalf'), 'Ayşe')
    await userEvent.type(screen.getByPlaceholderText('abc@def.com'), email)
    await userEvent.type(screen.getByPlaceholderText('Create password'), 'Parola123!')
    await userEvent.click(button('CREATE ACCOUNT'))
    await waitFor(() => expect(axios.post).toHaveBeenCalled())
  }

  it('FT10 başarılı kayıt mesajı', async () => {
    axios.post.mockResolvedValue({ data: {} })
    await submit('ayse@example.com')
    expect(await screen.findByText('Registration Successful!')).toBeInTheDocument()
  })

  it('FT11 kayıtlı e-posta hatası kullanıcıya gösterilir', async () => {
    axios.post.mockRejectedValue(apiError(400, 'Email already registered'))
    await submit('ayse@example.com')
    expect(await screen.findByText('Email already registered')).toBeInTheDocument()
  })

  knownBug('BUG-16', 'FT12 "a@b" gibi e-postada (API 422) form ekranda kalmalı, sayfa çökmemeli', async () => {
    // Tarayıcı a@b adresini geçerli sayar, FastAPI ise 422 ve metin yerine DİZİ döndürür.
    axios.post.mockRejectedValue(apiError(422, [{ type: 'value_error', loc: ['body', 'email'], msg: 'not valid', input: 'a@b' }]))
    await submit('a@b')
    await waitFor(() => expect(button('Creating Account...')).toBeNull())
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

// YÖNETİM PANELİ — SINIR DEĞER ANALİZİ (kitap ekleme formu) ve istatistikler
import AdminPanel from '@app/pages/AdminPanel'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axios from 'axios'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ADMIN, API, makeBook, mockApi, USER } from '../helpers.jsx'

vi.mock('axios', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }))

const MB5 = 5 * 1024 * 1024
const YEAR = new Date().getFullYear()

const image = ({ type = 'image/png', size = 100 } = {}) => {
  const file = new File(['x'], 'kapak', { type })
  Object.defineProperty(file, 'size', { value: size })
  return file
}
const open = (currentUser = ADMIN, routes = {}) => {
  mockApi({ '/users/': [ADMIN, USER], '/rentals/all': [], ...routes })
  return render(<MemoryRouter><AdminPanel currentUser={currentUser} token="t" /></MemoryRouter>)
}

describe('Kitap ekleme formu', () => {
  const VALID = { name: 'Yeni', stock: '5', pages: '100', year: '2020', file: image() }

  const submit = async (overrides) => {
    const v = { ...VALID, ...overrides }
    axios.post.mockResolvedValue({ data: {} })
    const { container } = open()
    await userEvent.click(screen.getByText('Grimoires (Books)'))
    await userEvent.click(screen.getByText('+ Add New Book'))
    await screen.findByRole('option', { name: 'Frank Herbert' })
    const [author, category] = screen.getAllByRole('combobox')
    fireEvent.change(author, { target: { value: '1' } })
    fireEvent.change(category, { target: { value: '1' } })
    fireEvent.change(screen.getByPlaceholderText('Book name'), { target: { value: v.name } })
    fireEvent.change(screen.getByPlaceholderText('0'), { target: { value: v.stock } })
    fireEvent.change(screen.getByPlaceholderText('1'), { target: { value: v.pages } })
    fireEvent.change(screen.getByPlaceholderText('2024'), { target: { value: v.year } })
    if (v.file) fireEvent.change(container.querySelector('input[type=file]'), { target: { files: [v.file] } })
    fireEvent.submit(container.querySelector('form')) // tarayıcı denetimini atla, JS kurallarını sına
  }

  it.each([
    ['stok 0 (alt sınır)', { stock: '0' }],
    ['sayfa 1 (alt sınır)', { pages: '1' }],
    ['yıl 0 (alt sınır)', { year: '0' }],
    ['yıl bugün+10 (üst sınır)', { year: String(YEAR + 10) }],
    ['resim tam 5 MB (üst sınır)', { file: image({ size: MB5 }) }],
  ])('FT23 kabul: %s', async (_, overrides) => {
    await submit(overrides)
    expect(await screen.findByText('Book added successfully!')).toBeInTheDocument()
    expect(axios.post).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['ad yalnızca boşluk', { name: '   ' }, 'Book name is required!'],
    ['stok boş', { stock: '' }, 'Stock must be a non-negative number!'],
    ['sayfa 0', { pages: '0' }, 'Pages must be a positive number!'],
    ['yıl boş', { year: '' }, 'Year cannot be negative or empty!'],
    ['yıl bugün+11', { year: String(YEAR + 11) }, `Year cannot be more than ${YEAR + 10}!`],
    ['resim yok', { file: null }, 'Please upload a book cover image.'],
    ['resim değil (pdf)', { file: image({ type: 'application/pdf' }) }, 'Please select a valid image file!'],
    ['resim 5 MB + 1 bayt', { file: image({ size: MB5 + 1 }) }, 'Image size must be less than 5MB!'],
  ])('FT24 ret: %s', async (_, overrides, message) => {
    await submit(overrides)
    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(axios.post).not.toHaveBeenCalled()
  })

  it('FT25 yeni kitapta mevcut adet = stok gönderilir', async () => {
    await submit({ stock: '7' })
    await waitFor(() => expect(axios.post).toHaveBeenCalled())
    const [url, form] = axios.post.mock.calls[0]
    expect(url).toBe(`${API}/books/`)
    expect([form.get('stock'), form.get('available_count')]).toEqual(['7', '7'])
  })

  it('FT26 sayı alanına harf ve eksi yazılamaz', async () => {
    open()
    await userEvent.click(screen.getByText('Grimoires (Books)'))
    await userEvent.click(screen.getByText('+ Add New Book'))
    const stock = screen.getByPlaceholderText('0')
    await userEvent.type(stock, '-a4b')
    expect(stock).toHaveValue('4')
  })
})

describe('Panel', () => {
  it('FT27 yönetici olmayan erişemez', () => {
    open(USER)
    expect(screen.getByText(/Access denied/)).toBeInTheDocument()
  })

  it('FT28 istatistikler doğru hesaplanır (gecikmiş olan aktif sayılır, iade edilen sayılmaz)', async () => {
    const past = new Date(Date.now() - 1e8).toISOString()
    const future = new Date(Date.now() + 1e8).toISOString()
    open(ADMIN, {
      '/books/': [makeBook({ id: 1 }), makeBook({ id: 2 }), makeBook({ id: 3 }), makeBook({ id: 4 })],
      '/rentals/all': [
        { id: 1, is_returned: false, due_date: future }, { id: 2, is_returned: false, due_date: future },
        { id: 3, is_returned: false, due_date: past }, { id: 4, is_returned: true, due_date: past },
      ],
    })
    const stat = (title) => screen.getByText(title).nextSibling
    await waitFor(() => expect(stat('Total Books')).toHaveTextContent('4'))
    expect(stat('Total Users')).toHaveTextContent('2')
    expect(stat('Active Rentals')).toHaveTextContent('3')
    expect(stat('Overdue Rentals')).toHaveTextContent('1')
  })

  it.each([[true, 1], [false, 0]])('FT29 silme onayı %s -> %i istek', async (confirmed, calls) => {
    vi.stubGlobal('confirm', () => confirmed)
    axios.delete.mockResolvedValue({})
    open()
    await userEvent.click(screen.getByText('Grimoires (Books)'))
    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }))
    expect(axios.delete).toHaveBeenCalledTimes(calls)
  })
})

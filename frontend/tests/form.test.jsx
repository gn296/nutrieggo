import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import EnquiryForm from '../src/components/public/EnquiryForm.jsx'

const api = vi.hoisted(() => ({ enquiriesConnected: true, sendEnquiry: vi.fn(), wakeServer: vi.fn() }))
vi.mock('../src/services/enquiries.js', () => api)
beforeEach(() => { api.enquiriesConnected = true; api.sendEnquiry.mockReset(); api.wakeServer.mockReset() })

async function open(path = '/contact') {
  const router = createMemoryRouter([{ id: 'layouts/PublicLayout', path: '/', loader: () => ({ settings: { whatsapp: '919579382332' } }), children: [{ path: '*', Component: EnquiryForm }] }], { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  await screen.findByRole('button', { name: /Send enquiry|चौकशी पाठवा/ })
  return userEvent.setup()
}
async function complete(user) {
  await user.type(screen.getByLabelText('Your name'), 'Asha')
  await user.type(screen.getByLabelText('Mobile number'), '98765 43210')
  await user.type(screen.getByLabelText('Your message'), 'Need 10 trays')
  await user.click(screen.getByRole('checkbox'))
}

test('shows what is wrong, moves to the first problem and sends nothing', async () => {
  const user = await open()
  await user.click(screen.getByRole('button', { name: 'Send enquiry' }))
  expect(screen.getByText('Enter a 10-digit mobile number.')).toBeTruthy()
  expect(document.activeElement).toBe(screen.getByLabelText('Your name'))
  expect(api.sendEnquiry).not.toHaveBeenCalled()
})
test('messages are in Marathi on Marathi pages', async () => {
  const user = await open('/mr/contact')
  await user.click(screen.getByRole('button', { name: 'चौकशी पाठवा' }))
  expect(screen.getByText('10 अंकी मोबाईल नंबर लिहा.')).toBeTruthy()
})
test('wakes the server once, sends once and shows the reference', async () => {
  let finish
  api.sendEnquiry.mockReturnValue(new Promise((r) => { finish = r }))
  const user = await open()
  await complete(user)
  await user.dblClick(screen.getByRole('button', { name: 'Send enquiry' }))
  expect(api.sendEnquiry).toHaveBeenCalledTimes(1)
  expect(api.wakeServer).toHaveBeenCalledTimes(1)
  finish('NE-000123')
  expect(await screen.findByText('Your reference is NE-000123.')).toBeTruthy()
})
test('a failure keeps the text and offers WhatsApp with it', async () => {
  api.sendEnquiry.mockRejectedValue(new Error('down'))
  const user = await open()
  await complete(user)
  await user.click(screen.getByRole('button', { name: 'Send enquiry' }))
  const link = await screen.findByRole('link', { name: 'Send on WhatsApp instead' })
  expect(new URL(link.href).searchParams.get('text')).toContain('Need 10 trays')
  expect(screen.getByLabelText('Your message').value).toBe('Need 10 trays')
  expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy()
})
test('the server can mark a field, and says when to wait', async () => {
  api.sendEnquiry.mockRejectedValueOnce(Object.assign(new Error('x'), { fields: { phone: 'phone' } }))
  const user = await open()
  await complete(user)
  await user.click(screen.getByRole('button', { name: 'Send enquiry' }))
  expect(await screen.findByText('Enter a 10-digit mobile number.')).toBeTruthy()
  api.sendEnquiry.mockRejectedValueOnce(Object.assign(new Error('x'), { fields: {}, busy: true }))
  await user.click(screen.getByRole('button', { name: 'Send enquiry' }))
  expect(await screen.findByText(/Please wait an hour/)).toBeTruthy()
})
test('a preview says plainly that nothing was sent', async () => {
  api.enquiriesConnected = false
  const user = await open('/contact?type=training')
  await waitFor(() => expect(screen.getByLabelText('What is it about?').value).toBe('training'))
  await complete(user)
  await user.click(screen.getByRole('button', { name: 'Send enquiry' }))
  expect(await screen.findByText(/checked but not sent/)).toBeTruthy()
  expect(api.sendEnquiry).not.toHaveBeenCalled()
})

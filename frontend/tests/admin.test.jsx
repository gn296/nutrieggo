import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import RichText from '../src/components/shared/RichText.jsx'
import { optionFields, pageSections, productFields, records } from '../src/config/admin.js'
import { changes, suggestSlug, toApi, toForm } from '../src/utils/adminForm.js'

test('only changed values are sent, and opening a form changes nothing', () => {
  const saved = { label: { en: 'Pack of 12', mr: null }, unit: 'pack', unit_quantity: '12.00', price: '200.00', compare_at_price: null, availability: 'in_stock', min_quantity: 1, max_quantity: null, is_active: true }
  const start = toForm(optionFields, saved)
  expect(start.price).toBe('200')
  expect(changes(optionFields, start, start)).toEqual({})
  expect(changes(optionFields, start, { ...start, price: '210 ' })).toEqual({ price: '210' })
  expect(changes(optionFields, start, { ...start, price: '' })).toEqual({ price: null })
  expect(changes(optionFields, start, { ...start, label: { en: 'Pack of 12', mr: ' ' } })).toEqual({})
})
test('Marathi without English is still sent, so the API can ask for English', () => {
  expect(toApi([{ name: 'name', type: 'words' }], { name: { en: '', mr: 'अंडी' } })).toEqual({ name: { en: '', mr: 'अंडी' } })
})
test('web addresses', () => {
  expect(suggestSlug('  Desi Ghee, 1 Litre! ')).toBe('desi-ghee-1-litre')
  expect(suggestSlug('अंडी')).toBe('')
})
test('every form can be opened empty', () => {
  const forms = [productFields, ...Object.values(records).map((r) => r.fields), ...Object.values(pageSections).flatMap((p) => Object.values(p.sections).map(([, f]) => f))]
  for (const fields of forms) expect(() => toApi(fields, toForm(fields, {}))).not.toThrow()
})
test('guide text never becomes HTML, and unsafe links are plain words', () => {
  const { container } = render(<RichText text={'## Eggs\n- **Fresh**\n- [Call](tel:+919999999999)\n\n<img src=x onerror=alert(1)> [bad](javascript:alert(1))'} />)
  expect(container.querySelector('h2').textContent).toBe('Eggs')
  expect(container.querySelectorAll('li')).toHaveLength(2)
  expect(container.querySelector('strong').textContent).toBe('Fresh')
  expect(container.querySelectorAll('a')).toHaveLength(1)
  expect(container.querySelector('img')).toBeNull()
  expect(container.textContent).toContain('<img src=x')
})

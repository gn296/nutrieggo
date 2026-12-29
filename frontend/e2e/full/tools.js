const emulator = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-snf'
const asAdmin = { headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' } }
const call = async (path, body) => (await fetch(`${emulator}${path}`, { method: 'POST', ...asAdmin, body: JSON.stringify(body) })).json()

export const password = 'Local-test-only-1'
/** Gives an account in Firebase's emulator a known password. Makes the account if needed. */
export async function setPassword(email) {
  const { users } = await call('/accounts:lookup', { email: [email] })
  if (users) await call('/accounts:update', { localId: users[0].localId, password })
  else await call('/accounts', { email, password })
}
export const passwordLinks = async () => (await (await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-snf/oobCodes')).json()).oobCodes

export async function logIn(page, email, path = '/admin') {
  await page.goto(path)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Log in' }).click()
}

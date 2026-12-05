/**
 * The rules of `PasswordPolicy` in the backend that the page can check while the person types, to guide them. The
 * server stays the one authority: it also refuses common passwords (a list the page does not have) and says why in
 * its own words.
 */

/** The shortest password the server accepts (`PasswordPolicy.MIN_LENGTH`). */
export const PASSWORD_MIN_LENGTH = 15
/** Fewer different characters than this is "too repetitive". */
export const PASSWORD_MIN_DISTINCT = 5
/** The part of the address before "@" is refused inside the password from this length on. */
const MIN_NAME_LENGTH = 4
const SERVICE_NAME = 'paraphe'

export type PasswordRuleId = 'length' | 'variety' | 'name'

/** Characters as the server counts them (Unicode code points), so an emoji counts as one. */
export function passwordLength(password: string): number {
  return [...password].length
}

/** Which rules the password meets. An empty password meets none, so nothing is ticked before typing. */
export function checkPassword(password: string, email: string): Record<PasswordRuleId, boolean> {
  if (password === '') return { length: false, variety: false, name: false }
  const address = email.trim().toLowerCase()
  const at = address.indexOf('@')
  const name = at === -1 ? address : address.slice(0, at)
  const lowered = password.toLowerCase()
  const containsName =
    lowered === address ||
    (name !== '' && lowered === name) ||
    (name.length >= MIN_NAME_LENGTH && lowered.includes(name)) ||
    lowered.includes(SERVICE_NAME)
  return {
    length: passwordLength(password) >= PASSWORD_MIN_LENGTH,
    variety: new Set(password).size >= PASSWORD_MIN_DISTINCT,
    name: !containsName,
  }
}

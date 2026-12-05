import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  checkPassword,
  PASSWORD_MIN_DISTINCT,
  PASSWORD_MIN_LENGTH,
  passwordLength,
} from '@/features/auth/passwordRules'

describe('password rules', () => {
  it('uses the minimum length of the server', () => {
    const policy = readFileSync(
      resolve(
        process.cwd(),
        '../backend/src/main/java/io/github/abdellahjebar/paraphe/identity/domain/PasswordPolicy.java',
      ),
      'utf8',
    )
    expect(policy).toContain(`MIN_LENGTH = ${PASSWORD_MIN_LENGTH};`)
    expect(policy).toContain(`distinct().count() < ${PASSWORD_MIN_DISTINCT}`)
    expect(policy).toContain('MIN_NAME_LENGTH = 4;')
    expect(policy).toContain('SERVICE_NAME = "paraphe";')
  })

  it('counts characters as the server does, an emoji or an accent as one', () => {
    expect(passwordLength('abc')).toBe(3)
    expect(passwordLength('été')).toBe(3)
    expect(passwordLength('😀😀')).toBe(2)
  })

  it('ticks nothing before anything is typed', () => {
    expect(checkPassword('', 'nadia@exemple.test')).toEqual({ length: false, variety: false, name: false })
  })

  it('checks the variety on distinct characters', () => {
    expect(checkPassword('aaaaaaaaaaaaaaaaaaaa', 'nadia@exemple.test').variety).toBe(false)
    expect(checkPassword('abcdeabcdeabcde', 'nadia@exemple.test').variety).toBe(true)
  })

  it('refuses the service name and the name of the address, whatever the case', () => {
    const email = ' Nadia@Exemple.test '
    expect(checkPassword('Le PARAPHE du chantier', email).name).toBe(false)
    expect(checkPassword('le jardin de nadia en mai', email).name).toBe(false)
    expect(checkPassword('nadia@exemple.test', email).name).toBe(false)
    expect(checkPassword('un long chemin vers la mer', email).name).toBe(true)
  })

  it('accepts a short address name inside the password, as the server does', () => {
    expect(checkPassword('le bon dossier du lot', 'bo@exemple.test').name).toBe(true)
    expect(checkPassword('bo', 'bo@exemple.test').name).toBe(false)
  })
})

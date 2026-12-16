import { readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// Vercel functions have writable scratch space only for the life of an instance.
export const temporaryStorage = process.env.VERCEL === '1'
const directory = temporaryStorage ? join(tmpdir(), 'friday-reflection') : 'data'
export const imageDirectory = join(directory, 'images')
export const databasePath = join(directory, 'reflection.sqlite')

// The image route may run on a different instance from the page.
export function previewFiles() {
  return temporaryStorage ? [] : readdirSync(imageDirectory)
}

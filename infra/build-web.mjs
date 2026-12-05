import { cp, mkdtemp, rename, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const source = fileURLToPath(new URL('../apps/web/src/', import.meta.url))
const output = fileURLToPath(new URL('../dist', import.meta.url))
const temporary = await mkdtemp(fileURLToPath(new URL('../.dist-build-', import.meta.url)))

try {
  await cp(source, temporary, { recursive: true })
  await rm(output, { recursive: true, force: true })
  await rename(temporary, output)
} finally {
  await rm(temporary, { recursive: true, force: true })
}

console.log('Built static studio in dist/')

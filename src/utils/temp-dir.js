import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** Cria uma pasta temporária, executa `fn(dir)` e apaga a pasta no fim, mesmo em caso de erro. */
export async function withTempDir(prefix, fn) {
  const dir = await mkdtemp(join(tmpdir(), `${prefix}-`))
  try {
    return await fn(dir)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

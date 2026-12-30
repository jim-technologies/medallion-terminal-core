import { describe, expect, it } from 'vitest'
import { tokenizeLine } from '../files/codeTokens'

describe('codeTokens regressions', () => {
  it('tokenizes 2,000-character markup identifier lines in linear time without O(N^2) backtracking', () => {
    const line = 'a'.repeat(2000)
    const start = performance.now()
    for (let i = 0; i < 50; i += 1) {
      expect(tokenizeLine(line, 'markup')).toEqual([{ kind: 'plain', text: line }])
    }
    const elapsedMs = performance.now() - start
    expect(elapsedMs).toBeLessThan(150)
  })
})

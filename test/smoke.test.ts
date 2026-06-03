import { describe, it, expect } from 'vitest'

// Smoke test — confirms the Vitest harness runs. Real domain tests land in Tasks 3-6.
describe('smoke', () => {
  it('runs the test runner', () => {
    expect(1 + 1).toBe(2)
  })
})

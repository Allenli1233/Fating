import { describe, expect, it } from 'vitest'

import { APP_NAME } from './app/constants'

describe('frontend foundation', () => {
  it('uses the Fating product name', () => {
    expect(APP_NAME).toBe('Fating')
  })
})

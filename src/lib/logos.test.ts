import { describe, expect, it } from 'vitest'
import { logoFor } from './logos'

describe('logoFor', () => {
  it('ignores brackets and a trailing Canada', () => {
    const plain = logoFor('Deloitte', null)
    expect(plain?.known).toBe(true)
    expect(logoFor('Deloitte Canada (Monitor Deloitte)', null)).toEqual(plain)
  })

  it('keeps Canada when it is part of the name', () => {
    expect(logoFor('Royal Bank of Canada', null)).toEqual(logoFor('RBC', null))
  })

  it('gives divisions the parent logo, without matching lookalike names', () => {
    expect(logoFor('RBC Capital Markets', null)).toEqual(logoFor('RBC', null))
    expect(logoFor('Steel Dynamics', null)).toBeNull()
    expect(logoFor('constructor', null)).toBeNull()
  })

  it('guesses new companies from their own careers site only', () => {
    expect(logoFor('Newco', 'https://careers.newco.com/job/1')).toMatchObject({ known: false, src: expect.stringContaining('https://newco.com&') })
    expect(logoFor('Newco', 'https://jobs.newco.co.uk/1')?.src).toContain('https://newco.co.uk&')
    expect(logoFor('Newco', 'https://newco.wd3.myworkdayjobs.com/x')).toBeNull()
    expect(logoFor('Newco', 'https://jobs.lever.co/newco')).toBeNull()
    expect(logoFor('Newco', 'not a link')).toBeNull()
  })
})

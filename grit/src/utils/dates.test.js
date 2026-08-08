import { describe, it, expect, vi, afterEach } from 'vitest'
import { getLocalDateString, isActiveToday, getPreviousActiveDay } from './dates'

afterEach(() => {
    vi.useRealTimers()
})

describe('getLocalDateString', () => {
    it('formats today as YYYY-MM-DD', () => {
        vi.useFakeTimers()
        vi.setSystemTime(new Date('2026-08-08T12:00:00Z'))
        expect(getLocalDateString()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    })
})

describe('isActiveToday', () => {
    it('returns false for empty or missing activeDays', () => {
        expect(isActiveToday([])).toBe(false)
        expect(isActiveToday(undefined)).toBe(false)
    })

    it('returns true when today is in activeDays', () => {
        vi.useFakeTimers()
        // 2026-08-08 is a Saturday.
        vi.setSystemTime(new Date('2026-08-08T12:00:00Z'))
        expect(isActiveToday(['Sat'])).toBe(true)
        expect(isActiveToday(['Mon', 'Wed'])).toBe(false)
    })
})

describe('getPreviousActiveDay', () => {
    it('returns null when activeDays is empty', () => {
        expect(getPreviousActiveDay([], '2026-08-08')).toBeNull()
    })

    it('walks back to the most recent prior active day (exclusive of fromDate)', () => {
        // 2026-08-08 is Saturday. Most recent prior Wednesday is 2026-08-05.
        expect(getPreviousActiveDay(['Wed'], '2026-08-08')).toBe('2026-08-05')
    })

    it('does not return fromDate itself even if it matches an active day', () => {
        // fromDate is Saturday; asking for Sat should skip to the previous Saturday.
        expect(getPreviousActiveDay(['Sat'], '2026-08-08')).toBe('2026-08-01')
    })
})

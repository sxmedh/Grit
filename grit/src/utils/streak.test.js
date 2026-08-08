import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { runStreakCheck } from './streak'
import * as dates from './dates'

// Freeze "today" so tests are deterministic regardless of when they run.
const TODAY = '2026-08-08'
const YESTERDAY = '2026-08-07'

beforeEach(() => {
    vi.spyOn(dates, 'getLocalDateString').mockReturnValue(TODAY)
})

afterEach(() => {
    vi.restoreAllMocks()
})

/** Build a subtask whose completedDates optionally include the checked day. */
const sub = (done) => ({ completedDates: done ? [YESTERDAY] : [] })

const baseTask = (overrides = {}) => ({
    streakCount: 5,
    lastCheckedDate: YESTERDAY,
    lastActiveDayStatus: 'complete',
    ...overrides,
})

describe('runStreakCheck', () => {
    it('skips (returns null) when already checked today', () => {
        const task = baseTask({ lastCheckedDate: TODAY })
        expect(runStreakCheck(task, [sub(true)])).toBeNull()
    })

    it('increments streak when all subtasks were completed', () => {
        const task = baseTask({ streakCount: 5 })
        const result = runStreakCheck(task, [sub(true), sub(true)])
        expect(result).toMatchObject({
            streakCount: 6,
            lastActiveDayStatus: 'complete',
            lastCheckedDate: TODAY,
            streakBroken: false,
        })
    })

    it('holds streak on a partial day (some done, <=50% incomplete)', () => {
        // 3 subtasks, 2 done => incompleteRatio = 1/3 (not > 0.5), not all done => partial
        const task = baseTask({ streakCount: 4 })
        const result = runStreakCheck(task, [sub(true), sub(true), sub(false)])
        expect(result).toMatchObject({
            streakCount: 4,
            lastActiveDayStatus: 'partial',
            streakBroken: false,
        })
    })

    it('marks incomplete (but does not break) on the first >50%-incomplete day', () => {
        // 3 subtasks, 1 done => incompleteRatio = 2/3 (> 0.5). Previous status was 'complete'.
        const task = baseTask({ streakCount: 7, lastActiveDayStatus: 'complete' })
        const result = runStreakCheck(task, [sub(true), sub(false), sub(false)])
        expect(result).toMatchObject({
            streakCount: 7, // unchanged — first bad day
            lastActiveDayStatus: 'incomplete',
            streakBroken: false,
        })
    })

    it('breaks streak on the second consecutive >50%-incomplete day', () => {
        const task = baseTask({ streakCount: 7, lastActiveDayStatus: 'incomplete' })
        const result = runStreakCheck(task, [sub(false), sub(false), sub(true)])
        expect(result).toMatchObject({
            streakCount: 0,
            lastActiveDayStatus: 'incomplete',
            streakBroken: true,
        })
    })

    it('does not report streakBroken when the streak was already 0', () => {
        const task = baseTask({ streakCount: 0, lastActiveDayStatus: 'incomplete' })
        const result = runStreakCheck(task, [sub(false), sub(false)])
        expect(result.streakCount).toBe(0)
        expect(result.streakBroken).toBe(false)
    })

    it('treats exactly 50% incomplete as NOT a break (ratio must exceed 0.5)', () => {
        // 2 subtasks, 1 done => incompleteRatio = 0.5 (not > 0.5) => partial, no break
        const task = baseTask({ streakCount: 3, lastActiveDayStatus: 'incomplete' })
        const result = runStreakCheck(task, [sub(true), sub(false)])
        expect(result).toMatchObject({
            streakCount: 3,
            lastActiveDayStatus: 'partial',
            streakBroken: false,
        })
    })

    it('edge case: 0 subtasks never increments and stays at streak 0', () => {
        const task = baseTask({ streakCount: 0 })
        const result = runStreakCheck(task, [])
        expect(result).toMatchObject({
            streakCount: 0,
            lastActiveDayStatus: 'incomplete',
            lastCheckedDate: TODAY,
            streakBroken: false,
        })
    })

    it('tolerates subtasks missing a completedDates array', () => {
        const task = baseTask({ streakCount: 2, lastActiveDayStatus: 'complete' })
        const result = runStreakCheck(task, [{}, {}])
        expect(result.lastActiveDayStatus).toBe('incomplete')
        expect(result.streakBroken).toBe(false)
    })
})

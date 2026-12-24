import { describe, expect, it } from 'vitest'
import { copyFloor, migrate, newGame, placeItem, roomCost, tick, zoneRoom } from './game'
import { checkState } from './testing/invariants'
import { configFor } from './testing/runner'
import { MAX_FLOORS, heightCost, newSite } from './sites'

const game = () => {
  const s = newGame({ ...configFor(3, 'all', 'normal', 'open', true), unlimitedMoney: true })
  s.office = newSite('office', 1)
  return s
}

describe('tall buildings', () => {
  it('go up to the limit and no further, and come back whole from a save', () => {
    const s = game()
    expect(zoneRoom(s, 'office', 'work', 3, 3, 12, 10)).toBeNull()
    expect(placeItem(s, 'office', 'lift', 5, 5, 0)).toBeNull()
    for (let f = 1; f < MAX_FLOORS; f++) expect(copyFloor(s, 'office', 0, f), `floor ${f}`).toBeNull()
    expect(s.office.floors).toBe(MAX_FLOORS)
    expect(zoneRoom(s, `office@${MAX_FLOORS}`, 'work', 3, 3, 12, 10)).not.toBeNull()
    tick(s, 3)
    const back = migrate(JSON.parse(JSON.stringify(s)))
    expect(back.office.upper).toHaveLength(MAX_FLOORS - 1)
    expect(checkState(back)).toEqual([])
  })

  it('cost what they did up to six storeys, and less steeply more above', () => {
    expect([1, 2, 6].map(heightCost)).toEqual([1, 1.4, 3])
    expect(heightCost(30)).toBeCloseTo(5.4)
    const s = game()
    const low = roomCost(s.office, 'work', 10)
    s.office.floors = 20
    expect(roomCost(s.office, 'work', 10)).toBeGreaterThan(low)
  })
})

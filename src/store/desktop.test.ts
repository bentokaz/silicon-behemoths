import { beforeEach, describe, expect, it, vi } from 'vitest'

const saveGame = vi.hoisted(() => vi.fn())
vi.mock('./saves', async (real) => ({ ...(await real<typeof import('./saves')>()), saveGame }))

import { leave } from './desktop'
import { useStore } from './game'
import { useSettings } from './settings'

const autosave = (on: boolean) => useSettings.setState((s) => ({ settings: { ...s.settings, autosave: on } }))
const play = (game: unknown) => useStore.setState({ game: game as never })

describe('closing the desktop window', () => {
  beforeEach(() => {
    saveGame.mockReset().mockResolvedValue(undefined)
    autosave(true)
    play({ gameOver: false })
  })

  it('saves a running company to the autosave', async () => {
    expect(await leave()).toBe('saved')
    expect(saveGame).toHaveBeenCalledWith('autosave', { gameOver: false })
  })

  it('has nothing to save on the menu or after the company has ended', async () => {
    play(null)
    expect(await leave()).toBe('idle')
    play({ gameOver: true })
    expect(await leave()).toBe('idle')
    expect(saveGame).not.toHaveBeenCalled()
  })

  it('says so when autosave is off or the save is refused', async () => {
    autosave(false)
    expect(await leave()).toBe('unsaved')
    expect(saveGame).not.toHaveBeenCalled()
    autosave(true)
    saveGame.mockRejectedValue(new Error('full'))
    expect(await leave()).toBe('failed')
  })
})

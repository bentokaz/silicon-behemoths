// The desktop app (see desktop/main.cjs): its window asks here before it closes.
import { useStore } from './game'
import { AUTOSAVE, saveGame } from './saves'
import { useSettings } from './settings'

declare global {
  interface Window {
    /** Present only inside the desktop app. */
    sbDesktop?: { quit(): void }
    sbLeave?: () => Promise<Leave>
  }
}

/** How leaving went: nothing to save, saved, autosave is off, or the save was refused. */
export type Leave = 'idle' | 'saved' | 'unsaved' | 'failed'

/** Save the company as the window closes, under the same rules as quitting to the menu. */
export async function leave(): Promise<Leave> {
  const { game } = useStore.getState()
  if (!game || game.gameOver) return 'idle'
  if (!useSettings.getState().settings.autosave) return 'unsaved'
  return saveGame(AUTOSAVE, game).then(
    () => 'saved',
    () => 'failed',
  )
}

export const desktop = typeof window === 'undefined' ? undefined : window.sbDesktop
if (desktop) window.sbLeave = leave

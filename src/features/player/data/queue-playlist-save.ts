import { createStore } from 'zustand/vanilla'

import { appConfig } from '../../../core/config/app-config.js'
import { ApiError } from '../../../core/network/http-client.js'
import { getQueryClient } from '../../../lib/query/index.js'
import type { Playlist } from '../../../models/playlist.js'
import type { Song } from '../../../models/song.js'
import { useAppSessionStore } from '../../../store/app-session.js'
import { getPlaylistApi } from '../../playlist/api/index.js'

// Keep requests within the limits of older Bundle backends as well.
const batchSize = 500

type SaveScope = () => boolean

interface QueueSaveDraft {
  name: string
  type: Playlist['type']
  requestId: string
  playlist?: Playlist
  ids: number[]
  originalCount: number
  offset: number
  added: number
  isCurrent: SaveScope
}

export const queuePlaylistSaveStore = createStore<{
  draft: QueueSaveDraft | null
  saving: boolean
}>(() => ({ draft: null, saving: false }))

useAppSessionStore.subscribe(() => {
  const draft = queuePlaylistSaveStore.getState().draft
  if (draft && !draft.isCurrent()) queuePlaylistSaveStore.setState({ draft: null })
})

export function captureQueueSaveScope(): SaveScope {
  const session = useAppSessionStore.getState()
  const address = appConfig.resolvedBaseUrl + appConfig.basePath
  return () => !session.pendingAuthTransitions && session === useAppSessionStore.getState()
    && address === appConfig.resolvedBaseUrl + appConfig.basePath
}

export function cancelQueuePlaylistRetry(): void {
  if (!queuePlaylistSaveStore.getState().saving) queuePlaylistSaveStore.setState({ draft: null })
}

type SaveResult =
  | { status: 'saved'; name: string; added: number; skipped: number }
  | { status: 'retry' | 'failed' }

export async function saveQueuePlaylist(request?: {
  name: string
  songs: readonly Song[]
  isCurrent: SaveScope
}): Promise<SaveResult | undefined> {
  const state = queuePlaylistSaveStore.getState()
  if (state.saving) return
  let draft = state.draft
  if (request && draft) return
  const retry = draft !== null
  const isCurrent = draft?.isCurrent ?? request?.isCurrent
  if (!isCurrent?.()) {
    if (draft) queuePlaylistSaveStore.setState({ draft: null })
    return
  }

  const assertCurrent = () => {
    if (!isCurrent()) throw new Error('Queue save session changed')
  }
  queuePlaylistSaveStore.setState({ saving: true })
  try {
    const api = getPlaylistApi()
    if (!draft && request?.songs.length) {
      const { name, songs } = request
      const type = songs[0]!.type === 'radio' ? 'radio' : 'normal'
      const ids = Array.from(new Set(songs.map(song => song.id).filter(id => id > 0)))
      // Some native Lynx realms do not expose the Web Crypto API.
      const requestId = `queue-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`
      draft = { name, type, requestId, ids, originalCount: songs.length, isCurrent, offset: 0, added: 0 }
      queuePlaylistSaveStore.setState({ draft })
    }
    if (!draft) return
    let playlist = draft.playlist
    if (!playlist) {
      const { name, type, requestId } = draft
      playlist = await api.createPlaylist({ name, type, requestId }, { assertCurrent })
      assertCurrent()
      if (playlist.id <= 0) throw new Error('Missing created playlist ID')
      draft = { ...draft, playlist }
      queuePlaylistSaveStore.setState({ draft })
    }
    while (draft.offset < draft.ids.length) {
      const batch = draft.ids.slice(draft.offset, draft.offset + batchSize)
      const { added } = await api.addSongsToPlaylist(playlist.id, batch, { assertCurrent })
      assertCurrent()
      draft = { ...draft, offset: draft.offset + batch.length, added: draft.added + added }
      queuePlaylistSaveStore.setState({ draft })
    }

    let added = draft.added
    if (retry) {
      // A lost response may leave some or all of the failed batch already written.
      const saved = new Set(await api.getPlaylistSongIds(playlist.id, {}, { assertCurrent }))
      added = draft.ids.filter(id => saved.has(id)).length
    }
    assertCurrent()
    queuePlaylistSaveStore.setState({ draft: null })
    return { status: 'saved', name: playlist.name, added, skipped: draft.originalCount - added }
  } catch (error) {
    if (!isCurrent()) return
    if (!draft?.playlist && error instanceof ApiError &&
        error.status >= 400 && error.status < 500 && error.status !== 408 && error.status !== 429) {
      queuePlaylistSaveStore.setState({ draft: null })
      return { status: 'failed' }
    }
    return { status: draft ? 'retry' : 'failed' }
  } finally {
    queuePlaylistSaveStore.setState({ saving: false })
    if (isCurrent()) void getQueryClient().invalidateQueries({ queryKey: ['playlist'] })
  }
}

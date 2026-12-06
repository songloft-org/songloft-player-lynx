import { getBackRouter, songCategoryOrigin, type MetadataRouteState } from '../../../core/navigation/route-back-action.js'
import { ARTIST_ROLE_ARTIST } from '../../../models/artist.js'
import type { Song } from '../../../models/song.js'
import { songRowOverlays } from '../../../shared/ui/song-row-overlays.js'
import { getSongsApi } from '../api/index.js'
import './SongMetadataLink.css'

interface SongMetadataLinkProps {
  song: Song
  field: 'artist' | 'album'
  className: string
  enabled?: boolean
}

export function SongMetadataLink({ song, field, className, enabled = true }: SongMetadataLinkProps) {
  const value = song[field] ?? ''
  const canOpen = enabled && song.id > 0 && song.type !== 'radio' && value.trim() !== ''

  const open = async () => {
    const router = getBackRouter()
    const origin = songCategoryOrigin()
    if (!router || !origin) return
    const location = router.state.location
    const to = '/library/category/$field'
    const navigate = (name: string) => {
      if (router.state.location !== location ||
          (location.pathname === `/library/category/${field}` && location.search.value === name)) return
      const cover = field === 'album' ? song.coverUrl : undefined
      void router.navigate({
        to,
        params: { field },
        search: { value: name, ...(cover ? { cover } : {}) },
        state: (): MetadataRouteState => ({ metadataBackTo: origin }),
      })
    }

    // The server joins multiple credited artists with ' & '. Check the stored
    // credits so names which contain that separator still open as a single artist.
    if (field === 'artist' && value.includes(' & ')) {
      const names = await getSongsApi().getSongArtists(song.id)
        .then(credits => [...new Set(credits
          .filter(credit => credit.role === ARTIST_ROLE_ARTIST)
          .map(credit => credit.artist.name))])
        .catch(() => [])
      if (router.state.location !== location) return
      if (names.length > 1) {
        songRowOverlays.openMenu({ song, row: { isWide: false, artistChoices: { names, onSelect: navigate } } })
        return
      }
      navigate(names[0] ?? value)
      return
    }
    navigate(value)
  }

  return (
    <text
      className={canOpen ? `${className} song-metadata-link` : className}
      text-maxline='1'
      catchtap={canOpen ? open : undefined}
      accessibility-element={canOpen || undefined}
      accessibility-traits={canOpen ? 'button' : undefined}
      accessibility-label={canOpen ? value : undefined}
      data-testid={canOpen ? `song-metadata-${field}` : undefined}
    >
      {value}
    </text>
  )
}

import { useEffect, useState } from '@lynx-js/react'
import { useTranslation } from 'react-i18next'
import { useParams, useSearch } from '@tanstack/react-router'

import { buildCoverUrl } from '../../../core/network/url-helper.js'
import type { Playlist } from '../../../models/playlist.js'
import { Icon, ICON_COLORS } from '../../../shared/ui/Icon.js'
import { toast } from '../../../shared/ui/toast-store.js'
import { AppSwitch } from '../../../shared/ui/AppSwitch.js'
import { PromptDialog } from '../../../shared/ui/PromptDialog.js'
import { performRouteBack } from '../../../core/navigation/route-back-action.js'
import { canUploadCover, uploadPlaylistCover } from '../domain/cover-upload.js'
import { usePlaylistQuery } from '../data/playlist-query.js'
import { useUpdatePlaylistMutation } from '../data/playlist-mutations.js'
import { PlaylistFormFields } from '../widgets/PlaylistFormFields.js'
import { SongCoverPicker } from '../widgets/SongCoverPicker.js'
import { ManageTagsSheet } from '../../library/widgets/ManageTagsSheet.js'
import { getPlaylistApi, type PlaylistTreeNode } from '../api/index.js'
import '../../player/widgets/SheetShell.css'
import './EditPlaylistPage.css'

/**
 * `/playlists/$id/edit` — the edit form for one playlist.
 *
 * Supports `?coverOnly=true` search param for built-in playlists (Favorites)
 * that only allow cover editing — name and description fields are hidden.
 */
export function EditPlaylistPage() {
  const { t } = useTranslation()
  const params = useParams({ strict: false }) as { id?: string }
  const search = useSearch({ strict: false }) as { coverOnly?: boolean }
  const id = Number(params.id ?? 0) || 0
  const coverOnly = search.coverOnly === true

  const detail = usePlaylistQuery(id)
  // The server's later migrations add parent_id / rule_json; the shared zod
  // model intentionally stays conservative so old payloads and test fixtures
  // keep parsing. Read the extra fields only here, where they are used.
  const playlist = detail.data as (Playlist & { parentId?: number; ruleJson?: string }) | undefined

  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [audiobook, setAudiobook] = useState<boolean | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [tagsOpen, setTagsOpen] = useState(false)
  const [parentId, setParentId] = useState<number | null>(null)
  const [parentOpen, setParentOpen] = useState(false)
  const [ruleOpen, setRuleOpen] = useState(false)
  const [ruleText, setRuleText] = useState('')
  const [parentOptions, setParentOptions] = useState<{ id: number; name: string; depth: number }[]>([])

  const toggleParentPicker = async () => {
    if (parentOpen) { setParentOpen(false); return }
    const tree = await getPlaylistApi().getPlaylistTree()
    const options: { id: number; name: string; depth: number }[] = []
    const walk = (nodes: PlaylistTreeNode[], depth: number) => {
      for (const node of nodes) {
        if (node.id === id) continue // never offer this playlist as its own parent
        options.push({ id: node.id, name: node.name, depth })
        walk(node.children, depth + 1)
      }
    }
    walk(tree, 0)
    setParentOptions(options)
    setParentOpen(true)
  }
  useEffect(() => {
    const g = globalThis as Record<string, unknown>
    const prev = g.__E2E_EDIT_PLAYLIST__ as Record<string, unknown> | undefined
    const obj = prev ?? {}
    obj.setPickerOpen = setPickerOpen
    g.__E2E_EDIT_PLAYLIST__ = obj
    return () => { delete obj.setPickerOpen }
  }, [])
  const [selectedCover, setSelectedCover] = useState<{ songId: number; url: string } | null>(null)

  useEffect(() => {
    if (!playlist) return
    setName((prev) => (prev === '' ? playlist.name : prev))
    setDesc((prev) => (prev === '' ? (playlist.description ?? '') : prev))
    setRuleText((prev) => (prev === '' ? (playlist.ruleJson ?? '') : prev))
    setParentId((prev) => prev ?? playlist.parentId ?? null)
  }, [playlist])

  const updateMutation = useUpdatePlaylistMutation(id)

  const onSave = () => {
    if (updateMutation.isPending) return
    // Only send rule_json when it actually changed: an empty string would turn
    // an existing smart playlist back into a normal one on every unrelated edit.
    const rulePatch = ruleText !== (playlist?.ruleJson ?? '') ? { ruleJson: ruleText } : {}
    if (selectedCover) {
      updateMutation.mutate(
        { coverSongId: selectedCover.songId, ...(!coverOnly && { name: name.trim(), description: desc.trim(), audiobook: audiobook ?? playlist?.labels.includes('audiobook'), parentId, ...rulePatch } ) },
        {
          onSuccess: () => {
            toast.success(t('playlist.save'))
            performRouteBack()
          },
          onError: (e) => toast.error(String(e instanceof Error ? e.message : e)),
        },
      )
    } else if (!coverOnly) {
      const trimmed = name.trim()
      if (!trimmed) return
      updateMutation.mutate(
        { name: trimmed, description: desc.trim(), audiobook: audiobook ?? playlist?.labels.includes('audiobook'), parentId, ...rulePatch },
        {
          onSuccess: () => {
            toast.success(t('playlist.save'))
            performRouteBack()
          },
          onError: (e) => toast.error(String(e instanceof Error ? e.message : e)),
        },
      )
    }
  }

  const onPickFromSongs = (songId: number, coverUrl: string) => {
    setSelectedCover({ songId, url: coverUrl })
    setPickerOpen(false)
  }

  const displayCover = selectedCover
    ? buildCoverUrl(selectedCover.url)
    : playlist?.coverUrl
      ? buildCoverUrl(playlist.coverUrl, playlist.updatedAt)
      : ''

  const pageTitle = coverOnly ? t('playlist.editCoverPageTitle') : t('playlist.editPageTitle')

  return (
    <view className='edit-playlist'>
      <view className='edit-playlist__topbar'>
        <view
          className='edit-playlist__back'
          bindtap={() => performRouteBack()}
          accessibility-element={true}
          accessibility-label={t('common.back')}
        >
          <Icon name='chevron-down' size={22} color={ICON_COLORS.content} />
        </view>
        <text className='edit-playlist__title'>{pageTitle}</text>
      </view>

      <scroll-view className='edit-playlist__form' scroll-y>
        {detail.isLoading
          ? <text className='edit-playlist__state'>{t('common.loading')}</text>
          : detail.isError
            ? <text className='edit-playlist__state edit-playlist__state--error'>{t('playlist.playlistsError')}</text>
            : playlist
              ? (
                <view>
                  {!coverOnly && playlist.type === 'normal' && <view className='edit-playlist__cover-row'>
                    <text>{t('playlistAudiobook')}</text>
                    <AppSwitch checked={audiobook ?? playlist.labels.includes('audiobook')} onChange={setAudiobook} />
                  </view>}
                  <text className='playlist-form__label'>{t('playlist.coverLabel')}</text>
                  <view className='edit-playlist__cover-row'>
                    {displayCover
                      ? <image className='edit-playlist__cover' src={displayCover} mode='aspectFill' />
                      : (
                        <view className='edit-playlist__cover edit-playlist__cover--empty'>
                          <Icon name='music' size={32} color={ICON_COLORS.contentMuted} />
                        </view>
                      )}
                    <view className='edit-playlist__cover-actions'>
                      {canUploadCover()
                        ? (
                          <view
                            className='edit-playlist__upload-btn'
                            bindtap={() => {
                              void uploadPlaylistCover(id).then(() => void detail.refetch())
                            }}
                            data-testid='edit-playlist-upload-cover'
                          >
                            <Icon name='plus' size={16} color={ICON_COLORS.content} />
                            <text className='edit-playlist__upload-btn-text'>{t('playlist.uploadCover')}</text>
                          </view>
                        )
                        : null}
                      <view
                        className='edit-playlist__upload-btn'
                        bindtap={() => setPickerOpen(true)}
                        data-testid='edit-playlist-pick-from-songs'
                      >
                        <Icon name='music' size={16} color={ICON_COLORS.content} />
                        <text className='edit-playlist__upload-btn-text'>{t('playlist.pickFromSongs')}</text>
                      </view>
                      {!coverOnly
                        ? (
                          <view
                            className='edit-playlist__upload-btn'
                            bindtap={() => setTagsOpen(true)}
                            data-testid='edit-playlist-manage-tags'
                          >
                            <Icon name='label' size={16} color={ICON_COLORS.content} />
                            <text className='edit-playlist__upload-btn-text'>{t('songTag.manageTags')}</text>
                          </view>
                          )
                        : null}
                    </view>
                  </view>

                  {!coverOnly
                    ? (
                      <view className='edit-playlist__parent'>
                        <view className='edit-playlist__cover-row'>
                          <text>{t('playlist.parentPlaylist')}</text>
                          <view
                            className='edit-playlist__upload-btn'
                            bindtap={() => void toggleParentPicker()}
                            data-testid='edit-playlist-parent'
                          >
                            <text className='edit-playlist__upload-btn-text'>
                              {parentId == null
                                ? t('playlist.rootPlaylist')
                                : parentOptions.find((o) => o.id === parentId)?.name ?? `#${parentId}`}
                            </text>
                          </view>
                        </view>
                        {parentOpen
                          ? (
                            <scroll-view className='edit-playlist__parent-list' scroll-y>
                              <view
                                className='drawer__row'
                                bindtap={() => { setParentId(null); setParentOpen(false) }}
                                data-testid='edit-playlist-parent-root'
                              >
                                <text className='drawer__row-title'>{t('playlist.rootPlaylist')}</text>
                              </view>
                              {parentOptions.map((option) => (
                                <view
                                  key={option.id}
                                  className='drawer__row'
                                  bindtap={() => { setParentId(option.id); setParentOpen(false) }}
                                  data-testid={`edit-playlist-parent-${option.id}`}
                                >
                                  <text className='drawer__row-title'>
                                    {`${'\u00a0'.repeat(option.depth * 2)}${option.name}`}
                                  </text>
                                </view>
                              ))}
                            </scroll-view>
                            )
                          : null}
                      </view>
                      )
                    : null}

                  {!coverOnly
                    ? (
                      <PlaylistFormFields
                        name={name}
                        onNameChange={setName}
                        description={desc}
                        onDescriptionChange={setDesc}
                      />
                    )
                    : null}

                  {!coverOnly
                    ? (
                      <view className='edit-playlist__cover-row'>
                        <text>{t('playlist.smartRule')}</text>
                        <view
                          className='edit-playlist__upload-btn'
                          bindtap={() => setRuleOpen(true)}
                          data-testid='edit-playlist-rule'
                        >
                          <text className='edit-playlist__upload-btn-text'>
                            {ruleText ? t('playlist.ruleSet') : t('playlist.ruleEdit')}
                          </text>
                        </view>
                      </view>
                      )
                    : null}

                  <view className='edit-playlist__btn' bindtap={onSave} data-testid='edit-playlist-save'>
                    <text className='edit-playlist__btn-text'>
                      {updateMutation.isPending ? t('playlist.saving') : t('playlist.save')}
                    </text>
                  </view>
                </view>
              )
              : null}
              <view className='edit-playlist__nav-inset' />
</scroll-view>

      {pickerOpen
        ? (
          <SongCoverPicker
            playlistId={id}
            onSelect={onPickFromSongs}
            onClose={() => setPickerOpen(false)}
          />
        )
        : null}
      {tagsOpen
        ? <ManageTagsSheet playlistIds={[id]} onClose={() => setTagsOpen(false)} />
        : null}
      <PromptDialog
        show={ruleOpen}
        title={t('playlist.ruleEdit')}
        label={t('playlist.ruleHint')}
        confirmLabel={t('common.confirm')}
        initialValue={ruleText}
        validate={(value) => {
          const text = value.trim()
          if (!text) return undefined
          try {
            const parsed = JSON.parse(text) as { conditions?: unknown }
            if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.conditions)) {
              return t('playlist.ruleInvalid')
            }
            return undefined
          } catch {
            return t('playlist.ruleInvalid')
          }
        }}
        onConfirm={(value) => { setRuleText(value.trim()); setRuleOpen(false) }}
        onCancel={() => setRuleOpen(false)}
        testId='edit-playlist-rule-dialog'
      />
    </view>
  )
}

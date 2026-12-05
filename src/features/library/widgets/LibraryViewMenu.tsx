import { useState } from '@lynx-js/react'
import type { ReactNode } from '@lynx-js/react'
import { useTranslation } from 'react-i18next'

import { Icon, ICON_COLORS } from '../../../shared/ui/Icon.js'
import { MenuItem } from '../../../shared/ui/MenuItem.js'
import { PopoverSurface } from '../../../shared/ui/PopoverSurface.js'
import {
  groupLibraryViewKeys,
  LIBRARY_VIEW_GROUP_LABEL_KEY,
  LIBRARY_VIEW_ICON,
  LIBRARY_VIEW_LABEL_KEY,
  type LibraryViewKey,
} from '../domain/library-views.js'
import './LibraryViewMenu.css'

interface LibraryViewMenuProps {
  displayKeys: LibraryViewKey[]
  selected: LibraryViewKey
  onSelect: (key: LibraryViewKey) => void
  wrapTrigger: (trigger: ReactNode) => ReactNode
}

export function LibraryViewMenu({ displayKeys, selected, onSelect, wrapTrigger }: LibraryViewMenuProps) {
  const { t } = useTranslation()
  const [show, setShow] = useState(false)
  const groups = groupLibraryViewKeys(displayKeys)
  const label = t(LIBRARY_VIEW_LABEL_KEY[selected])

  // Align the selected section or its later rows with the top of the scrollport.
  // The heights match the compact section headers and shared 44px menu rows.
  let scrollOffset = 0
  for (const { keys } of groups) {
    const index = keys.indexOf(selected)
    if (index >= 0) {
      if (index > 1) scrollOffset += 28 + index * 44
      break
    }
    scrollOffset += 28 + keys.length * 44
  }

  const trigger = (
    <>
      <text className='library-view-menu__label'>{label}</text>
      <view className={show ? 'library-view-menu__chevron library-view-menu__chevron--open' : 'library-view-menu__chevron'}>
        <Icon name='chevron-down' size={16} color={ICON_COLORS.primary} />
      </view>
    </>
  )

  return (
    <PopoverSurface
      show={show}
      onShowChange={setShow}
      anchorId='library-view-menu-trigger'
      triggerClassName={show ? 'library-view-menu__trigger library-view-menu__trigger--open' : 'library-view-menu__trigger'}
      triggerAccessibilityLabel={`${t('nav.library')}, ${label}`}
      wrapTrigger={wrapTrigger}
      placement='bottom-start'
      panelClassName='popover-menu library-view-menu'
      maxScrollHeight={376}
      initialScroll={{ offset: scrollOffset, contentHeight: 16 + groups.length * 28 + displayKeys.length * 44 }}
      trigger={trigger}
    >
      {groups.map(({ group, keys }) => (
        <view key={group}>
          <text className='library-view-menu__group-label' data-testid={`menu-header-${group}`}
            accessibility-element={true} accessibility-traits='header'>
            {t(LIBRARY_VIEW_GROUP_LABEL_KEY[group])}
          </text>
          {keys.map(key => (
            <MenuItem key={key} accessible item={{
              key,
              label: t(LIBRARY_VIEW_LABEL_KEY[key]),
              icon: LIBRARY_VIEW_ICON[key],
              selected: key === selected,
            }} onTap={() => {
              setShow(false)
              if (key !== selected) onSelect(key)
            }} />
          ))}
        </view>
      ))}
    </PopoverSurface>
  )
}

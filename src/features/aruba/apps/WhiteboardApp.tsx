import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Add48Regular } from '@fluentui/react-icons'

import { useArubaStore } from '../core/aruba.store'
import { emptyBoard, type Board } from '../core/aruba.types'
import { createDocument, useOpened } from '../core/aruba.documents'
import { Frame } from '../desktop/Frame'
import { DocumentHome, DocumentTitle, SaveButton } from './documents'
import { Whiteboard } from './Whiteboard'

export function WhiteboardApp() {
  const { t } = useTranslation('aruba')
  const board = useOpened('whiteboard')
  const id = board?.id
  const change = useCallback((content: Board) => { if (id) useArubaStore.getState().editDocument(id, { content }) }, [id])

  return <Frame app="whiteboard" title={board && <DocumentTitle document={board} />} tools={board && <SaveButton document={board} />}>
    {board ? <Whiteboard key={board.id} board={board.content} name={board.name} onChange={change} />
      : <DocumentHome app="whiteboard" templates={[
        { id: 'new', name: t('board.new'), art: <Add48Regular />, onPick: () => createDocument('whiteboard', t('board.untitled'), emptyBoard) },
      ]} />}
  </Frame>
}

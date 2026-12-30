import { useEffect, useState } from 'react'
import { CheckmarkCircle24Filled, Phone24Regular } from '@fluentui/react-icons'
import { useTranslation } from 'react-i18next'

import { useOOBEStore } from '../../core/oobe.store'
import { OOBEProgressRing } from '../../components/OOBEProgressRing'
import { AccountScreenLayout } from '../account/AccountScreenLayout'
import { DisclosureLink } from './DisclosureLink'
import { phoneLinkCode } from './phone-link-code'

import './services.css'

const LINKING_MS = 2600

/* No phone is ever contacted: the link is simulated. */
export function PhoneLinkScreen() {
  const { t } = useTranslation('oobe')
  const linked = useOOBEStore(state => state.services.phoneLinked)
  const { setServices, next, back } = useOOBEStore.getState()
  const [linking, setLinking] = useState(false)

  useEffect(() => {
    if (!linking) return

    const timer = window.setTimeout(() => {
      setServices({ phoneLinked: true })
      setLinking(false)
    }, LINKING_MS)

    return () => window.clearTimeout(timer)
  }, [linking, setServices])

  return (
    <AccountScreenLayout
      illustration="phoneLink"
      fallback={<Phone24Regular />}
      actions={{
        back: { label: t('actions.back'), onClick: () => { back() } },
        secondary: {
          label: t('services.skip'),
          onClick: () => {
            setServices({ phoneLinked: false })
            next()
          },
        },
        primary: {
          label: t('actions.next'),
          disabled: !linked,
          onClick: () => { next() },
        },
      }}
    >
      <h1>{t('phoneLink.title')}</h1>
      <p>
        {t('phoneLink.description')}{' '}
        <DisclosureLink
          label={t('services.learnMore')}
          notice={t('phoneLink.notice')}
        />
      </p>

      {linked || linking ? (
        <div className="wcos-oobe-phone-status" role="status">
          {linking
            ? <OOBEProgressRing size={48} label={t('phoneLink.linking')} />
            : <CheckmarkCircle24Filled aria-hidden="true" />}
          <span>{t(linking ? 'phoneLink.linking' : 'phoneLink.linked')}</span>
        </div>
      ) : (
        <>
          <h2 className="wcos-oobe-list-heading">{t('phoneLink.scan')}</h2>
          <svg
            className="wcos-oobe-qr"
            role="img"
            aria-label={t('phoneLink.codeLabel')}
            viewBox={`-3 -3 ${phoneLinkCode.size + 6} ${phoneLinkCode.size + 6}`}
            shapeRendering="crispEdges"
          >
            <path d={phoneLinkCode.path} />
          </svg>
          <p className="wcos-oobe-notice">{t('phoneLink.expires')}</p>
          <p>
            <button
              type="button"
              className="wcos-oobe-link"
              onClick={() => setLinking(true)}
            >
              {t('phoneLink.manual')}
            </button>
          </p>
        </>
      )}

      <p className="wcos-oobe-notice">{t('phoneLink.trademark')}</p>
    </AccountScreenLayout>
  )
}

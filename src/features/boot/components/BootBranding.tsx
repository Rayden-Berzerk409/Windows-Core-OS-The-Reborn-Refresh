import type { CSSProperties } from 'react'
import type { OEMProfileId, DellLogoVariant } from '../../../core/boot/boot.types'
import { oemCatalog, oemWidths } from '../../../core/boot/oem.catalog'
import { setupAssets } from '../../../assets/setup.assets'

const logos = import.meta.glob<string>('../../../assets/boot/oem/*.svg', { eager: true, query: '?url', import: 'default' })
export function BootBranding({ oem, dellLogoVariant = 'white' }: { oem: OEMProfileId; dellLogoVariant?: DellLogoVariant }) {
  const name = oem === 'dell' && dellLogoVariant === 'blue' ? 'dell-blue' : oem
  const logo = oem === 'generic-wcos' ? setupAssets.branding.symbolBlue :
    logos[`../../../assets/boot/oem/${name}.svg`] ?? logos[`../../../assets/boot/oem/${oem}.svg`]
  const style = { '--wcos-oem-width': `${oemWidths[oem] / 10.8}vh` } as CSSProperties
  return <div className="wcos-boot-branding" data-oem={oem} style={style}>
    {logo ? <img src={logo} alt={oemCatalog[oem]} /> : <span>{oemCatalog[oem]}</span>}
  </div>
}

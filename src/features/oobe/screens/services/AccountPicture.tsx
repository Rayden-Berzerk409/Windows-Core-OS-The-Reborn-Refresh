import defaultPicture from '../../../../assets/oobe/default-account-picture.svg'
import { oobeAssets } from '../../../../assets/oobe/oobe.assets'
import { useSystemStore } from '../../../../core/state/system.store'
import { OOBEIllustrationHost } from '../../components/OOBEIllustrationHost'

/* The picture chosen in the experience configuration, or a neutral one. */
export function AccountPicture() {
  const picture =
    useSystemStore(state => state.preferences.accountPicture) ??
    defaultPicture

  return (
    <OOBEIllustrationHost
      asset={oobeAssets.illustrations.restoreWelcome}
      picture={picture}
      fallback={
        <div className="wcos-oobe-account-picture">
          <img src={picture} alt="" draggable={false} />
        </div>
      }
    />
  )
}

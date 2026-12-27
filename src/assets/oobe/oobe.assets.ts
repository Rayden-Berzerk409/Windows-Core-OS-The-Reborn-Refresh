
import firstExperienceCinematic from './cinematics/WCOS_First_Experience_Cinematic_V1.mp4'

import type {
  OOBEIllustrationAsset,
} from '../../features/oobe/components/OOBEIllustrationHost'

function privateLottie(
  fileName: string,
): OOBEIllustrationAsset | undefined {
  if (!import.meta.env.DEV) {
    return undefined
  }

  return {
    type: 'lottie',
    src: `/__wcos-reference/oobe/${fileName}`,
    animated: true,
  }
}

export const oobeAssets = {
  firstExperienceCinematic,

  illustrations: {
    region: privateLottie(
      'regionLottie.json',
    ),

    keyboard: privateLottie(
      'keyboardLottie.json',
    ),

    additionalKeyboard: privateLottie(
      'secondaryKeyboardLottie.json',
    ),

    network: privateLottie(
  'wifiLottie.json',
),

updateDiscovery: privateLottie(
  'zdpLottie.json',
),

    deviceName: privateLottie('deviceNamingLottie.json'),

    usageType: privateLottie('chooseSignInLottie.json'),
    account: privateLottie('msaBenefitsLottie.json'),
    featureUpdate: privateLottie('expeditedUpdateLottie.json'),
    workAccount: privateLottie('aadSigninLottie.json'),
    localAccount: privateLottie('localaccountLottie.json'),
    pin: privateLottie('lockandpinLottie.json'),
    privacy: privateLottie('privacysettingsLottie.json'),
    restoreWelcome: privateLottie('cloudBackupRestoreLottie.json'),
    restoreConfirm: privateLottie('cloudRestoreReconfirmationLottie.json'),
    personalization: privateLottie('userIntentLottie.json'),
    phoneLink: privateLottie('phonePairingLottie.json'),
    oneDrive: privateLottie('oneDriveLottie.json'),
    edgeData: privateLottie('edgeSyncConsentLottie.json'),
    microsoft365: privateLottie('microsoft365Lottie.json'),
    gamePass: privateLottie('gamepassLottie.json'),
  },
} as const

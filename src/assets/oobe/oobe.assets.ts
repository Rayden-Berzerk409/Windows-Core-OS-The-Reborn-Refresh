
import type {
  OOBEIllustrationAsset,
} from '../../features/oobe/components/OOBEIllustrationHost'

/* The animations of the setup of Windows 11, property of Microsoft. */
const files = import.meta.glob<string>('./illustrations/*Lottie.json', { eager: true, query: '?url', import: 'default' })

function windowsLottie(fileName: string): OOBEIllustrationAsset {
  return { type: 'lottie', src: files[`./illustrations/${fileName}`], animated: true }
}

export const oobeAssets = {
  illustrations: {
    region: windowsLottie(
      'regionLottie.json',
    ),

    keyboard: windowsLottie(
      'keyboardLottie.json',
    ),

    additionalKeyboard: windowsLottie(
      'secondaryKeyboardLottie.json',
    ),

    network: windowsLottie(
  'wifiLottie.json',
),

updateDiscovery: windowsLottie(
  'zdpLottie.json',
),

    deviceName: windowsLottie('deviceNamingLottie.json'),

    usageType: windowsLottie('chooseSignInLottie.json'),
    account: windowsLottie('msaBenefitsLottie.json'),
    featureUpdate: windowsLottie('expeditedUpdateLottie.json'),
    workAccount: windowsLottie('aadSigninLottie.json'),
    localAccount: windowsLottie('localaccountLottie.json'),
    pin: windowsLottie('lockandpinLottie.json'),
    privacy: windowsLottie('privacysettingsLottie.json'),
    restoreWelcome: windowsLottie('cloudBackupRestoreLottie.json'),
    restoreConfirm: windowsLottie('cloudRestoreReconfirmationLottie.json'),
    personalization: windowsLottie('userIntentLottie.json'),
    phoneLink: windowsLottie('phonePairingLottie.json'),
    oneDrive: windowsLottie('oneDriveLottie.json'),
    edgeData: windowsLottie('edgeSyncConsentLottie.json'),
    microsoft365: windowsLottie('microsoft365Lottie.json'),
    gamePass: windowsLottie('gamepassLottie.json'),
  },
} as const

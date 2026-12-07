
import type {
  SetupShellIdentity,
} from '../../../assets/setup.assets'

interface SetupEdition {
  id: SetupShellIdentity
  name: string
  architecture: string
  description: string
}

export const setupEditions: readonly SetupEdition[] = [
  {
    id: 'windows10x',
    name: 'Windows 10X',
    architecture: 'x64',
    description:
      'Una experiencia moderna y adaptable, diseñada para equipos personales y dispositivos Surface.',
  },
  {
    id: 'aruba',
    name: 'Windows Core OS Aruba',
    architecture: 'x64',
    description:
      'Una experiencia diseñada para la colaboración, la productividad y las pantallas interactivas.',
  },
  {
    id: 'scarlett',
    name: 'Windows Core OS Scarlett',
    architecture: 'x64',
    description:
      'Una experiencia centrada en videojuegos y entretenimiento, inspirada en Xbox.',
  },
  {
    id: 'oasis',
    name: 'Windows Core OS Oasis',
    architecture: 'x64',
    description:
      'Una experiencia espacial diseñada para entornos de realidad mixta.',
  },
  {
    id: 'kiosk',
    name: 'Windows Core OS Kiosk',
    architecture: 'x64',
    description:
      'Una experiencia especializada para dispositivos dedicados y sistemas integrados.',
  },
]

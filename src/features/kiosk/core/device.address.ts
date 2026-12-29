/* Where the device answers. A web page cannot open a port, so the address is
   fictional unless "npm run portal" serves the simulator: that small server
   writes the real address of the computer in the page. */
export interface DeviceAddress {
  readonly ip: string
  readonly port: number
  /* Served by the portal server, with other devices of the network. */
  readonly real: boolean
}

export function readServedAddress(): DeviceAddress | null {
  const content = document.querySelector<HTMLMetaElement>('meta[name="wcos-portal"]')?.content
  const match = content?.match(/^(\d{1,3}(?:\.\d{1,3}){3}):(\d{2,5})$/)
  return match ? { ip: match[1], port: Number(match[2]), real: true } : null
}

export const simulatedAddress: DeviceAddress = { ip: '192.168.0.118', port: 8080, real: false }

export const deviceMac = 'B8-27-EB-4D-0C-7A'
export const deviceIPv6 = 'fe80::ba27:ebff:fe4d:c7a%4'

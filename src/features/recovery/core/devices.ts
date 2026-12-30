import { fingerprintDriver } from './catalog'

export interface DeviceGroup { readonly id: string; readonly icon: string; readonly devices: readonly string[]; readonly hidden?: boolean; /* The environment itself runs on them. */ readonly fixed?: boolean }

const fingerprint = 'Reborn Fingerprint Sensor'
export const media = { hdd: 'Reborn Barracuda HDD', 'sata-ssd': 'Reborn SATA SSD', 'nvme-ssd': 'Reborn NVMe SSD' } as const

/* The hardware of the virtual computer, in the categories of Windows. A
   device without a driver waits in "Other devices", as it does there. */
export function deviceGroups(disks: readonly string[], installed: readonly string[]): readonly DeviceGroup[] {
  return [
    { id: 'display', icon: 'display', devices: ['Microsoft Basic Display Adapter'], fixed: true },
    { id: 'network', icon: 'network', devices: ['Reborn Gigabit Ethernet', 'Reborn Wi-Fi 6E 160MHz'], fixed: true },
    { id: 'connectors', icon: 'usb', devices: ['UCM-UCSI ACPI Device'] },
    { id: 'battery', icon: 'battery', devices: ['Microsoft AC Adapter', 'Microsoft ACPI-Compliant Control Method Battery'] },
    { id: 'bluetooth', icon: 'bluetooth', devices: ['Microsoft Bluetooth Enumerator', 'Reborn Bluetooth 5.3'] },
    { id: 'camera', icon: 'camera', devices: ['Reborn HD Camera', 'Reborn IR Camera'] },
    { id: 'queues', icon: 'printer', devices: ['Microsoft Print to PDF'] },
    { id: 'components', icon: 'software', devices: ['Reborn Platform Component'] },
    { id: 'storage', icon: 'storage', devices: ['Microsoft Storage Spaces Controller', 'Standard NVM Express Controller'], fixed: true },
    { id: 'usb', icon: 'usb', devices: ['USB 3.2 eXtensible Host Controller', 'USB Mass Storage Device', 'USB Root Hub (USB 3.0)'], fixed: true },
    { id: 'hid', icon: 'hid', devices: ['HID-compliant touch screen', 'USB Input Device'] },
    { id: 'sound', icon: 'sound', devices: ['High Definition Audio Device'] },
    { id: 'security', icon: 'security', devices: ['Trusted Platform Module 2.0'], fixed: true },
    ...installed.includes(fingerprintDriver) ? [{ id: 'biometric', icon: 'biometric', devices: [fingerprint] }] : [],
    { id: 'software', icon: 'virtual', devices: ['Microsoft Device Association Root Enumerator'] },
    { id: 'system', icon: 'system', devices: ['ACPI Fixed Feature Button', 'High precision event timer', 'Microsoft UEFI-Compliant System', 'PCI Express Root Complex', 'System CMOS/real time clock'], fixed: true },
    { id: 'endpoints', icon: 'sound', devices: ['Microphone (High Definition Audio Device)', 'Speakers (High Definition Audio Device)'] },
    { id: 'computer', icon: 'computer', devices: ['ACPI x64-based PC'], fixed: true },
    { id: 'firmware', icon: 'firmware', devices: ['System Firmware'], fixed: true },
    { id: 'monitor', icon: 'monitor', devices: ['Generic PnP Monitor'], fixed: true },
    { id: 'mouse', icon: 'mouse', devices: ['HID-compliant mouse'], fixed: true },
    { id: 'neural', icon: 'processor', devices: ['Reborn Neural Processor'] },
    ...installed.includes(fingerprintDriver) ? [] : [{ id: 'other', icon: 'other', devices: [fingerprint] }],
    { id: 'processor', icon: 'processor', devices: Array.from({ length: 8 }, () => 'Reborn Compute x64 @ 3.20 GHz'), fixed: true },
    { id: 'keyboard', icon: 'keyboard', devices: ['HID Keyboard Device'], fixed: true },
    { id: 'disks', icon: 'disk', devices: [...disks, 'USB Recovery'], fixed: true },
    { id: 'volumes', icon: 'disk', devices: ['Volume', 'Volume'], hidden: true, fixed: true },
  ]
}

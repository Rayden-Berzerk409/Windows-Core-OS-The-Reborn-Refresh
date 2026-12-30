/* Milliseconds. Even the shortest one lets the progress bar cross once. */
export const storageTimings = {
  authentic: { refresh: 1300, create: 1500, delete: 1300, format: 3000, extend: 1500, provisioning: 4000 },
  express: { refresh: 1200, create: 1200, delete: 1200, format: 1200, extend: 1200, provisioning: 1300 },
} as const


import type { Variants } from 'motion/react'

/* ==================================================
   WINDOWS CORE OS — THE REBORN: REFRESH
   WCOS Motion Presets v1.0
   ================================================== */

export const motionPresets = {
  /* BASIC FADE */

  fade: {
    hidden: {
      opacity: 0,
    },

    visible: {
      opacity: 1,
    },
  },

  /* WINDOWS SETUP */

  setup: {
    hidden: {
      opacity: 0,
    },

    visible: {
      opacity: 1,
    },
  },

  /* OOBE TRANSITION */

  oobe: {
    hidden: {
      opacity: 0,
      x: 16,
    },

    visible: {
      opacity: 1,
      x: 0,
    },
  },

  /* WINDOW OPENING */

  window: {
    hidden: {
      opacity: 0,
      scale: 0.96,
      y: 12,
    },

    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
    },
  },

  /* SHELL COMPONENTS */

  shell: {
    hidden: {
      opacity: 0,
      scale: 0.98,
      y: 14,
    },

    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
    },
  },

  /* CONTENT DIALOG */

  dialog: {
    hidden: {
      opacity: 0,
      scale: 0.97,
    },

    visible: {
      opacity: 1,
      scale: 1,
    },
  },

  /* CONTEXT MENU AND FLYOUT */

  flyout: {
    hidden: {
      opacity: 0,
      y: -6,
    },

    visible: {
      opacity: 1,
      y: 0,
    },
  },

  /* LIVE TRANSITION */

  liveTransition: {
    hidden: {
      opacity: 0,
    },

    visible: {
      opacity: 1,
    },
  },

} satisfies Record<string, Variants>

export type MotionPresetName =
  keyof typeof motionPresets

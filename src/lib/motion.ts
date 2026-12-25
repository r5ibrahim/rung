/** Everything moves on short ease-out curves. Nothing overshoots. */
const EASE_OUT = [0.2, 0, 0, 1] as const

export const FAST = { duration: 0.12, ease: EASE_OUT } as const
export const SLIDE = { duration: 0.22, ease: EASE_OUT } as const

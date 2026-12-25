import { useState } from 'react'
import { logoFor } from '../lib/logos'

interface CompanyLogoProps {
  company: string
  applyUrl: string | null
  large?: boolean
}

/** The icon service answers unknown sites with a 16px globe, so a guessed site needs a bigger icon to count. */
const PLACEHOLDER_SIZE = 16

export function CompanyLogo({ company, applyUrl, large = false }: CompanyLogoProps) {
  const logo = logoFor(company, applyUrl)
  const [loaded, setLoaded] = useState<{ src: string; width: number } | null>(null)
  const isShown = loaded !== null && loaded.src === logo?.src
  const isTiny = isShown && loaded.width > 0 && loaded.width <= PLACEHOLDER_SIZE
  const initials = company
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')

  return (
    <span
      aria-hidden
      className={`relative grid shrink-0 place-items-center overflow-hidden border font-medium text-ink-2 ${!isShown ? 'border-line-strong bg-raised' : logo?.isWhite ? 'border-line bg-black' : 'border-line bg-white'} ${large ? 'size-10 rounded-lg text-sm' : 'size-8 rounded-md text-[11px]'}`}
    >
      {!isShown && initials}
      {logo && (
        <img
          key={logo.src}
          src={logo.src}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={(event) => {
            const width = event.currentTarget.naturalWidth
            if (logo.known || width > PLACEHOLDER_SIZE) setLoaded({ src: logo.src, width })
          }}
          className={`absolute object-contain ${isShown ? '' : 'opacity-0'} ${isTiny ? 'size-4' : large ? 'size-7' : 'size-[22px]'}`}
        />
      )}
    </span>
  )
}

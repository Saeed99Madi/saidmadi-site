import bouquetPoster from './assets/digital/bouquet-poster.jpg'

/**
 * Every painting on the Digital Painting pages. Adding one means: an entry here, its copy under
 * `digital.paintings.<slug>` in both locale files, a page at digital/<slug>/index.html (copy the
 * bouquet one), and the slug in vite.config.ts (input + sitemap paths). The gallery, the nav and
 * the share links all follow from this list.
 */
export type PaintingSlug = 'bouquet'

export type StartPainting = (host: HTMLElement, opts?: { fixed?: number | null }) => () => void

export interface Painting {
  slug: PaintingSlug
  /** The finished painting as an image: gallery thumbnail, loading state and fallback. */
  poster: string
  /** width / height of the painting. */
  ratio: number
  /** Second of the loop to freeze on for reduced motion. */
  restFrame: number
  /** Loaded on demand so the gallery page does not carry every painting's code. */
  load: () => Promise<StartPainting>
}

export const paintings: Painting[] = [
  {
    slug: 'bouquet',
    poster: bouquetPoster,
    ratio: 9 / 16,
    restFrame: 12.5,
    load: () => import('./bouquet').then((m) => m.startBouquet),
  },
]

export const findPainting = (slug: string | undefined) => paintings.find((p) => p.slug === slug)

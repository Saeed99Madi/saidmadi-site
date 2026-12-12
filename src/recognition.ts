import instructorBadge from './assets/recognition/gsg-instructor-badge-2025.jpg'
import appreciationCertificate from './assets/recognition/gsg-certificate-of-appreciation-2025.jpg'
import type { LifeImage } from './life'

/**
 * Credentials issued to Said by someone else — shown as the documents
 * themselves so a visitor can check them, not retyped as claims.
 *
 * Text lives in the locale files under `recognition.items`, paired
 * positionally with this array, the same convention as `life.ts`.
 */
export const recognitionItems: LifeImage[] = [
  { src: instructorBadge, width: 1280, height: 1280 },
  { src: appreciationCertificate, width: 1080, height: 763 },
]

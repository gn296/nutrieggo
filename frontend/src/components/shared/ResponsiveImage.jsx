const base = import.meta.env.BASE_URL
const cloud = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
const widths = [400, 800, 1200, 1600]

/** Address of a photo at one width. Stand-in photos come with the site, real ones from Cloudinary. */
export function photoUrl(image, width) {
  const local = image.public_id.match(/^stand-in\/(.+)$/)?.[1]
  if (local) return `${base}images/${local}-${width <= 800 && width < image.width ? (width <= 400 ? 400 : 800) : 'full'}.webp`
  return `https://res.cloudinary.com/${cloud}/image/upload/c_limit,w_${width},f_auto,q_auto/${image.public_id}`
}

/** One photo in several sizes. The browser picks the smallest that looks sharp. */
export default function ResponsiveImage({ image, sizes = '100vw', priority = false, className = '', alt }) {
  const local = image.public_id.startsWith('stand-in/')
  const offered = [...(local ? [400, 800] : widths).filter((w) => w < image.width), ...(local || image.width < 1600 ? [image.width] : [])]
  const address = (w) => photoUrl(image, local || widths.includes(w) ? w : widths.find((x) => x >= w) ?? 1600)
  return (
    <img
      src={address(Math.min(800, image.width))} srcSet={offered.map((w) => `${address(w)} ${w}w`).join(', ')} sizes={sizes}
      width={image.width} height={image.height} alt={alt}
      loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} decoding="async"
      className={`photo block h-auto w-full bg-mist ${className}`}
    />
  )
}

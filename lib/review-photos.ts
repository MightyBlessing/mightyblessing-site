import catalog from "./review-photo-assets.json";
import projectCatalog from "./project-photo-assets.json";

type ReviewPhoto = { width: number; height: number; widths: number[] };
const photos: Record<string, ReviewPhoto> = { ...catalog, ...projectCatalog };

export function getReviewPhoto(source: string) {
  const match = source.match(/^\/(?:api\/preview-media|media\/events)\/([prw]\d{3,4})-(\d+)\.webp$/);
  if (!match) return undefined;
  const photo = photos[match[1]];
  return photo?.widths.includes(Number(match[2])) ? { ...photo, id: match[1] } : undefined;
}

export function reviewPhotoSrcSet(source: string) {
  const photo = getReviewPhoto(source);
  if (!photo) return undefined;
  // Legacy filenames record the requested width. Some originals were smaller,
  // so more than one file can have the same intrinsic width.
  const variants = new Map<number, string>();
  for (const width of photo.widths) {
    const pixels = Math.min(width, photo.width);
    variants.set(pixels, `${source.slice(0, source.lastIndexOf("/"))}/${photo.id}-${width}.webp ${pixels}w`);
  }
  return [...variants.values()].join(", ");
}

export function isReviewPhotoFile(file: string) {
  return Boolean(getReviewPhoto(`/api/preview-media/${file}`));
}

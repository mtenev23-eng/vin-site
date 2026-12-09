export const PUBLISHED_MAKES = ["bmw"];

export function isPublishedMake(
  make: string | null | undefined
): boolean {
  if (!make) return false;

  return PUBLISHED_MAKES.includes(
    make.trim().toLowerCase()
  );
}
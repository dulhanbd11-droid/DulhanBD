import { formatImageUrl } from './formatImage';

export interface ProductVariation {
  name: string;
  options: string[];
  optionImages?: Record<string, string>;
}

export interface ParsedVariationOption {
  raw: string;
  label: string;
  priceDiff: number;
}

export function parseVariationOption(optionStr: string): ParsedVariationOption {
  const parts = String(optionStr || '').split('|');
  const label = parts[0] ? parts[0].trim() : '';
  let priceDiff = 0;

  if (parts.length > 1) {
    const parsedDiff = parseFloat(parts[1]);
    if (!isNaN(parsedDiff)) {
      priceDiff = parsedDiff;
    }
  }

  return {
    raw: optionStr,
    label,
    priceDiff,
  };
}

export function calculateAdjustedPrice(
  basePrice: number,
  selectedOptions: string[],
  allVariations: { name: string; options: string[] }[]
): number {
  if (!basePrice) return 0;

  let totalDiff = 0;

  selectedOptions.forEach((selectedRaw) => {
    for (const v of allVariations) {
      if (v.options.includes(selectedRaw)) {
        const parsed = parseVariationOption(selectedRaw);
        totalDiff += parsed.priceDiff;
        break;
      }
    }
  });

  const finalPrice = basePrice + totalDiff;
  return Math.max(0, Math.round(finalPrice));
}

export function getOptionImage(
  variation: ProductVariation | undefined,
  optionStr: string
): string {
  if (!variation?.optionImages || !optionStr) return '';
  const map = variation.optionImages;
  const label = parseVariationOption(optionStr).label;

  const direct = map[label] || map[optionStr];
  if (direct) return formatImageUrl(direct);

  const labelLower = label.toLowerCase();
  const matchedKey = Object.keys(map).find(
    (k) => k.trim().toLowerCase() === labelLower && Boolean(map[k])
  );
  return matchedKey ? formatImageUrl(map[matchedKey]) : '';
}

export function resolveVariationImage(
  variations: ProductVariation[],
  selectedVariations: Record<string, string>,
  fallbackImage = ''
): string {
  if (!Array.isArray(variations) || variations.length === 0) {
    return fallbackImage ? formatImageUrl(fallbackImage) : '';
  }

  // Prefer Color-type variations if multiple variation groups have mapped images
  const sorted = [...variations].sort((a, b) => {
    const aIsColor = /color|colour|কালার|রঙ/i.test(a.name || '') ? 0 : 1;
    const bIsColor = /color|colour|কালার|রঙ/i.test(b.name || '') ? 0 : 1;
    return aIsColor - bIsColor;
  });

  for (const v of sorted) {
    const selectedRaw = selectedVariations[v.name];
    if (selectedRaw) {
      const img = getOptionImage(v, selectedRaw);
      if (img) return img;
    }
  }

  return fallbackImage ? formatImageUrl(fallbackImage) : '';
}

export function findVariationsMatchingImage(
  variations: ProductVariation[],
  targetImageUrl: string
): Record<string, string> {
  const matched: Record<string, string> = {};
  if (!targetImageUrl || !Array.isArray(variations)) return matched;

  const normalizedTarget = formatImageUrl(targetImageUrl).trim();
  if (!normalizedTarget) return matched;

  for (const v of variations) {
    if (!v.optionImages || !Array.isArray(v.options)) continue;
    for (const opt of v.options) {
      const optImg = getOptionImage(v, opt);
      if (optImg && optImg.trim() === normalizedTarget) {
        matched[v.name] = opt;
        break;
      }
    }
  }

  return matched;
}

export function collectProductImages(
  mainImage?: string,
  gallery?: string[],
  variations?: ProductVariation[]
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  const pushUnique = (raw?: string) => {
    if (!raw) return;
    const formatted = formatImageUrl(raw.trim());
    if (formatted && !seen.has(formatted)) {
      seen.add(formatted);
      result.push(formatted);
    }
  };

  pushUnique(mainImage);
  if (Array.isArray(gallery)) {
    gallery.forEach((g) => pushUnique(g));
  }
  if (Array.isArray(variations)) {
    variations.forEach((v) => {
      if (v.optionImages) {
        Object.values(v.optionImages).forEach((img) => pushUnique(img));
      }
    });
  }

  return result;
}

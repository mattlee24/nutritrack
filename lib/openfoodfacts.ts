const BASE = 'https://world.openfoodfacts.org';

export interface OFFProduct {
  product_name?: string;
  brands?: string;
  image_small_url?: string;
  nutriments?: {
    'energy-kcal_100g'?: number;
    proteins_100g?: number;
    carbohydrates_100g?: number;
    fat_100g?: number;
    fiber_100g?: number;
    sugars_100g?: number;
    sodium_100g?: number;
  };
  quantity?: string;
  nutriment_energy_unit?: string;
}

export interface SearchResult {
  id: string;
  name: string;
  brand: string | null;
  imageUrl: string | null;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  servingSizeG: number | null;
  barcode: string | null;
}

function mapProduct(p: OFFProduct, barcode?: string): SearchResult {
  const nut = p.nutriments ?? {};
  return {
    id: barcode ?? p.product_name ?? '',
    name: p.product_name ?? 'Unknown',
    brand: p.brands ?? null,
    imageUrl: p.image_small_url ?? null,
    caloriesPer100g: nut['energy-kcal_100g'] ?? 0,
    proteinPer100g: nut.proteins_100g ?? 0,
    carbsPer100g: nut.carbohydrates_100g ?? 0,
    fatPer100g: nut.fat_100g ?? 0,
    servingSizeG: null,
    barcode: barcode ?? null,
  };
}

export async function searchFoods(query: string): Promise<SearchResult[]> {
  if (!query.trim()) return [];
  const url = `${BASE}/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&json=1&page_size=20`;
  const res = await fetch(url);
  const json = await res.json();
  const products: OFFProduct[] = json.products ?? [];
  return products
    .filter((p) => p.product_name)
    .map((p) => mapProduct(p));
}

export async function getProductByBarcode(barcode: string): Promise<SearchResult | null> {
  const url = `${BASE}/api/v2/product/${barcode}`;
  const res = await fetch(url);
  const json = await res.json();
  if (json.status !== 1 || !json.product) return null;
  return mapProduct(json.product as OFFProduct, barcode);
}

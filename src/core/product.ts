/** Top-level product kinds in the app */
export type ProductKind = 'flashing' | 'tile';

export const PRODUCT_LABELS: Record<ProductKind, string> = {
  flashing: 'Flashing / trim',
  tile: 'Tile / shingle panel',
};

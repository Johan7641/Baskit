import { StoreId, StoreInfo } from '../domain/types';

export const STORES: StoreInfo[] = [
  {
    id: StoreId.Blinkit,
    name: 'Blinkit',
    shortName: 'Blinkit',
    channel: 'Quick-Commerce',
    deliveryNote: '10–15 min delivery',
    accentHex: '#B45309',
    tintHex: '#FEF3C7',
    monogram: 'B',
  },
  {
    id: StoreId.Instamart,
    name: 'Swiggy Instamart',
    shortName: 'Instamart',
    channel: 'Quick-Commerce',
    deliveryNote: '12–20 min delivery',
    accentHex: '#C2410C',
    tintHex: '#FFEDD5',
    monogram: 'SI',
  },
  {
    id: StoreId.Zepto,
    name: 'Zepto',
    shortName: 'Zepto',
    channel: 'Quick-Commerce',
    deliveryNote: '10 min delivery',
    accentHex: '#6D28D9',
    tintHex: '#EDE9FE',
    monogram: 'Z',
  },
  {
    id: StoreId.BigBasket,
    name: 'BigBasket',
    shortName: 'BigBasket',
    channel: 'Quick-Commerce',
    deliveryNote: 'Slot & bbnow',
    accentHex: '#15803D',
    tintHex: '#DCFCE7',
    monogram: 'BB',
  },
  {
    id: StoreId.DMart,
    name: 'DMart',
    shortName: 'DMart',
    channel: 'Supermarket',
    deliveryNote: 'Lowest bulk staples',
    accentHex: '#166534',
    tintHex: '#DCFCE7',
    monogram: 'DM',
  },
  {
    id: StoreId.RelianceSmart,
    name: 'Reliance Smart',
    shortName: 'Smart',
    channel: 'Supermarket',
    deliveryNote: 'Daily store offers',
    accentHex: '#B91C1C',
    tintHex: '#FEE2E2',
    monogram: 'RS',
  },
  {
    id: StoreId.Lulu,
    name: 'Lulu Hypermarket',
    shortName: 'Lulu',
    channel: 'Supermarket',
    deliveryNote: 'Fresh produce & meat',
    accentHex: '#047857',
    tintHex: '#D1FAE5',
    monogram: 'LU',
  },
  {
    id: StoreId.LocalKirana,
    name: 'Local Kirana',
    shortName: 'Kirana',
    channel: 'Supermarket',
    deliveryNote: 'Loose weights, zero fee',
    accentHex: '#1D4ED8',
    tintHex: '#DBEAFE',
    monogram: 'LK',
  },
];

export const STORE_MAP: Record<StoreId, StoreInfo> = STORES.reduce(
  (acc, store) => {
    acc[store.id] = store;
    return acc;
  },
  {} as Record<StoreId, StoreInfo>,
);

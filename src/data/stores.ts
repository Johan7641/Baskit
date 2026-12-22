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
    androidPackage: 'com.grofers.customerapp',
    deepLinkScheme: 'grofers://search?q={query}',
    webSearchUrlTemplate: 'https://blinkit.com/s/?q={query}',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=com.grofers.customerapp',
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
    androidPackage: 'in.swiggy.android',
    deepLinkScheme: 'swiggy://stores/instamart/search?query={query}',
    webSearchUrlTemplate: 'https://www.swiggy.com/instamart/search?query={query}',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=in.swiggy.android',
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
    androidPackage: 'com.zeptoconsumerapp',
    deepLinkScheme: 'zepto://search?query={query}',
    webSearchUrlTemplate: 'https://www.zeptonow.com/search?query={query}',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=com.zeptoconsumerapp',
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
    androidPackage: 'com.bigbasket.mobileapp',
    deepLinkScheme: 'bigbasket://search/?q={query}',
    webSearchUrlTemplate: 'https://www.bigbasket.com/ps/?q={query}',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=com.bigbasket.mobileapp',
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
    androidPackage: 'in.dmart',
    deepLinkScheme: 'dmart://search?q={query}',
    webSearchUrlTemplate: 'https://www.dmart.in/search?searchTerm={query}',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=in.dmart',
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
    androidPackage: 'com.ril.jiomart',
    deepLinkScheme: 'jiomart://search?q={query}',
    webSearchUrlTemplate: 'https://www.jiomart.com/search/{query}',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=com.ril.jiomart',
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
    androidPackage: 'com.lulu.hypermarket',
    webSearchUrlTemplate: 'https://www.luluhypermarket.in/en-in/search/?text={query}',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=com.lulu.hypermarket',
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

export function buildStoreDeepLinkHref(storeId: StoreId, searchQuery: string): string {
  const store = STORE_MAP[storeId];
  const encoded = encodeURIComponent(searchQuery.trim() || 'groceries');
  if (!store.webSearchUrlTemplate) {
    return '#';
  }
  const webUrl = store.webSearchUrlTemplate.replace('{query}', encoded);
  const isAndroidApp =
    typeof navigator !== 'undefined' && navigator.userAgent.includes('BaskitAndroid/');

  if (isAndroidApp && store.androidPackage) {
    const deep = store.deepLinkScheme ? store.deepLinkScheme.replace('{query}', encoded) : webUrl;
    const play = store.playStoreUrl ?? '';
    return `baskit://open-store?pkg=${encodeURIComponent(store.androidPackage)}&deepLink=${encodeURIComponent(deep)}&web=${encodeURIComponent(webUrl)}&play=${encodeURIComponent(play)}`;
  }
  return webUrl;
}

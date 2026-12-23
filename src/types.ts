export type ProductCategory = 'sun_catcher' | 'dream_catcher' | 'custom';

export type ShopCategoryFilter =
  | 'all'
  | 'dream_catcher'
  | 'sun_catcher'
  | 'crystal_gem'
  | 'custom';

export type PolicyModalType = 'shipping' | 'returns' | 'privacy' | 'safety';

export interface Product {
  id: string;
  slug?: string;
  productNumber?: number;
  /** Clean boutique display title (Neon/DB aligned; mirrors name) */
  title?: string;
  name: string;
  category: ProductCategory;
  colours: string;
  colourTags?: string[];
  /** Normalized colour tags (Neon/DB aligned; mirrors colourTags) */
  colorTags?: string[];
  /** Exact dimensions (Neon/DB aligned; mirrors size) */
  dimensions?: string;
  size: string;
  materials: string;
  details: string;
  whatsIncluded?: string;
  care?: string;
  dispatchTime?: string;
  imageUrl: string;
  imageAltText?: string;
  windowLightPhotos?: string[];
  sunlightVideoUrl?: string;
  /** Numeric AUD price (Neon/DB aligned; mirrors price) */
  priceAUD?: number;
  price: string; // Formatted AUD string e.g. "49.00"
  /** Available handmade quantity (default 1, 0 when sold out) */
  stockCount?: number;
  /** True for genuine K9 crystal, amethyst, rose quartz & crystal prism pieces */
  isCrystalGem?: boolean;
  featured: boolean;
  inStock: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type CustomPieceType =
  | 'Sun Catcher'
  | 'Dream Catcher'
  | 'Macrame Wall Hanging';

export interface CustomSpec {
  pieceType: CustomPieceType;
  coloursWanted: string;
  size: 'Small' | 'Medium' | 'Large';
  budgetOrDate: string;
  description: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
}

export interface CartItem {
  cartItemId: string;
  productId?: string;
  name: string;
  category: ProductCategory;
  imageUrl: string;
  colours: string;
  size: string;
  price: string;
  quantity: number;
  isCustom: boolean;
  customSpec?: CustomSpec;
}

export interface StoreSettings {
  tamEmail: string;
  domain: string;
  announcementText: string;
  aboutStory: string;
  aboutPhotoUrl: string;
  logoUrl: string;
  enableRealPrices: boolean;
  currencySymbol: string;
  freeShippingThresholdAUD?: number;
  businessAbn?: string;
  updatedAt?: unknown;
}

export type OrderStatus =
  | 'new'
  | 'contacted'
  | 'in_progress'
  | 'shipped'
  | 'completed'
  | 'cancelled';

export interface OrderItemRecord {
  name: string;
  category: ProductCategory;
  colours: string;
  size: string;
  price: string;
  quantity: number;
  isCustom: boolean;
  customDescription: string;
  budgetOrDate: string;
}

export interface PayPalConfigResponse {
  configured: boolean;
  clientId: string;
  mode: 'sandbox' | 'live';
  currencyCode: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  notes: string;
  hasCustomItems: boolean;
  paymentMode: 'arrange_with_tam' | 'real_checkout' | 'paypal';
  paymentStatus?: 'pending' | 'paid' | 'failed';
  paypalOrderId?: string;
  paypalCaptureId?: string;
  paypalPayerEmail?: string;
  paidAmount?: string;
  paidCurrency?: string;
  paidAt?: string;
  totalDisplay: string;
  items: OrderItemRecord[];
  status: OrderStatus;
  isReadByAdmin: boolean;
  adminNotes: string;
  createdAt?: { seconds: number; nanoseconds: number } | string;
  updatedAt?: { seconds: number; nanoseconds: number } | string;
}

export interface MessageRecord {
  id: string;
  senderName: string;
  senderEmail: string;
  body: string;
  isReadByAdmin: boolean;
  status: 'new' | 'replied' | 'archived';
  createdAt?: { seconds: number; nanoseconds: number } | string;
  updatedAt?: { seconds: number; nanoseconds: number } | string;
}

export interface SubscriberRecord {
  id: string;
  email: string;
  createdAt?: { seconds: number; nanoseconds: number } | string;
}

export type PageView =
  | 'home'
  | 'product'
  | 'collection'
  | 'visualizer'
  | 'meanings'
  | 'hint'
  | 'guides'
  | 'guide_article'
  | 'about'
  | 'custom'
  | 'contact'
  | 'promo_helper';

export type ActiveModal =
  | 'none'
  | 'search'
  | 'wishlist'
  | 'cart'
  | 'checkout'
  | 'thank_you'
  | 'contact_custom'
  | 'quiz'
  | 'admin';

export interface DnsLookupResult {
  domain: string;
  rootDomain: string;
  nameservers: string[];
  usesCloudflareNs: boolean;
  hasRoutingRecord: boolean;
  records: Array<{ type: string; name: string; value: string; ttl: number }>;
  checkedAt: string;
}

export interface DomainProbeResult {
  domain: string;
  reachable: boolean;
  httpsOk: boolean;
  proxiedByCloudflare: boolean;
  statusCode: number | null;
  serverHeader: string | null;
  cfRay: string | null;
  hsts: boolean;
  error?: string;
}

export type AnalyticsProductAction = 'view' | 'cart' | 'paypal';

export interface ProductClickStats {
  productId: string;
  productName: string;
  category: ProductCategory;
  views: number;
  cartClicks: number;
  paypalClicks: number;
  totalClicks: number;
  lastClickedAt: string;
}

export interface DailyTrafficPoint {
  date: string;
  visitors: number;
  pageViews: number;
  productClicks: number;
}

export interface AnalyticsActivityItem {
  id: string;
  type: 'visit' | 'product_click';
  label: string;
  detail: string;
  action?: AnalyticsProductAction | 'visit';
  page?: PageView;
  productId?: string;
  timestamp: string;
}

export interface StoreAnalytics {
  totalVisitors: number;
  totalSessions: number;
  totalPageViews: number;
  totalProductClicks: number;
  pageViews: Partial<Record<PageView, number>>;
  products: Record<string, ProductClickStats>;
  daily: DailyTrafficPoint[];
  recentActivity: AnalyticsActivityItem[];
  updatedAt: string;
}

export interface PublicAnalyticsSummary {
  totalVisitors: number;
  totalPageViews: number;
  totalProductClicks: number;
  productClicks: Record<string, number>;
  topProducts: Array<{
    productId: string;
    productName: string;
    totalClicks: number;
    views: number;
    cartClicks: number;
    paypalClicks: number;
  }>;
  updatedAt: string;
}

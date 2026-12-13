export type ProductCategory = 'sun_catcher' | 'dream_catcher' | 'custom';

export interface Product {
  id: string;
  slug?: string;
  productNumber?: number;
  name: string;
  category: ProductCategory;
  colours: string;
  colourTags?: string[];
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
  price: string; // Empty string => "Price Coming Soon"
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
  price: string; // Blank unless real prices enabled & set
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

export type PageView = 'home' | 'product' | 'about' | 'custom' | 'contact';

export type ActiveModal =
  | 'none'
  | 'search'
  | 'wishlist'
  | 'cart'
  | 'checkout'
  | 'thank_you'
  | 'admin';

// Cloudflare live DNS lookup types (used in Admin -> Domain & Cloudflare tab)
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
  pageViews: Record<PageView, number>;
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


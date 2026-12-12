export type Session = {
  id: string;
  name: string;
  email: string;
  role: "customer" | "merchant";
  dataset: "live" | "demo";
};

export type Coordinates = { lat: number; lng: number };
export const OSTIM: Coordinates = { lat: 39.969, lng: 32.749 };

export type Availability = "verified" | "customer_reported" | "catalog" | "likely" | "stale" | "unavailable";

export const availabilityLabels: Record<Availability, string> = {
  verified: "Güncel olarak doğrulanmış",
  customer_reported: "Müşteri tarafından bildirildi",
  catalog: "Katalogda mevcut",
  likely: "Bulunma ihtimali var",
  stale: "Güncelliğini yitirmiş",
  unavailable: "Mevcut değil",
};

export type SearchResult = {
  id: string;
  businessId: string;
  businessName: string;
  businessImage: string | null;
  address: string;
  category: string;
  phone: string | null;
  hours: string | null;
  lat: number | null;
  lng: number | null;
  distanceKm: number | null;
  isOpen: boolean | null;
  productName: string;
  price: number | null;
  status: Availability;
  verifiedAt: string | null;
  observedAt: string | null;
  reason: string;
  demo: boolean;
};

export type CustomerSearch = {
  searchId: string | null;
  query: string;
  product: {
    name: string; category?: string; brand?: string; model?: string; technical?: string;
    confidence?: number; clarification?: string; alternatives?: string[];
  };
  results: SearchResult[];
  verifiedCount: number;
};

export type Message = {
  id: string;
  senderId: string;
  senderName: string;
  text: string | null;
  image: string | null;
  audio: string | null;
  createdAt: string;
};

export type Conversation = {
  id: string;
  businessName: string;
  customerName: string;
  productName: string;
  messages: Message[];
};

export async function api<T>(action: string, body: Record<string, unknown> = {}): Promise<T> {
  const response = await fetch("/api/vision", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, action }),
  });
  const payload = await response.json() as { data?: T; error?: string };
  if (!response.ok) throw new Error(payload.error || "İşlem tamamlanamadı. Tekrar deneyin.");
  return payload.data as T;
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Bir sorun oluştu. Tekrar deneyin.";
}

export const formatPrice = (value: number) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 2 }).format(value);

export const formatDistance = (km: number) =>
  km < 1 ? `${Math.round(km * 1000)} m` : `${km.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} km`;

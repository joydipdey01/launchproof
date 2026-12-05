export type Role = "buyer" | "founder";
export type Locale = "en" | "bn" | "hi";

export interface Profile {
  id: string; role: Role; full_name: string; company: string; phone: string; address: string;
  locale: Locale; banned: boolean; warnings: number; created_at: string;
}
export interface Product {
  id: string; founder_id: string; name: string; category: string; description: string; ingredients: string | null;
  price: number; demo_price: number | null; qty: number; mode: "review" | "prebook" | "both";
  location_text: string; lat: number | null; lng: number | null; free_km: number; max_km: number; delivery_charge: number;
  images: string[]; ai_status: "pending" | "approved" | "rejected"; ai_reason: string | null;
  status: "active" | "paused" | "removed"; created_at: string;
}
export type OrderStatus = "placed" | "packing" | "processing" | "out_for_delivery" | "delivered" | "received" | "cancelled";
export interface Order {
  id: string; product_id: string; buyer_id: string; founder_id: string; qty: number; unit_price: number;
  delivery_fee: number; amount: number; address: string; phone: string; distance_km: number;
  status: OrderStatus; created_at: string; updated_at: string;
}
export interface Notification { id: string; user_id: string | null; kind: string; message: string; link: string | null; read: boolean; created_at: string; }

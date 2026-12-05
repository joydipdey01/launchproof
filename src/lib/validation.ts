import { z } from "zod";
import { CATEGORIES } from "@/lib/constants";

const phone = z.string().trim().regex(/^[+]?[0-9 -]{10,15}$/, "Enter a valid phone number");

export const listingSchema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.enum(CATEGORIES),
  description: z.string().trim().min(10).max(4000),
  ingredients: z.string().trim().max(2000).optional().default(""),
  price: z.coerce.number().positive().max(1_000_000),
  demo_price: z.coerce.number().positive().max(1_000_000).optional().nullable(),
  qty: z.coerce.number().int().min(1).max(100000),
  mode: z.enum(["review", "prebook", "both"]),
  location_text: z.string().trim().min(2).max(200),
  lat: z.coerce.number().min(-90).max(90).optional().nullable(),
  lng: z.coerce.number().min(-180).max(180).optional().nullable(),
  free_km: z.coerce.number().min(0).max(500).default(0),
  max_km: z.coerce.number().min(0).max(5000).default(0),
  delivery_charge: z.coerce.number().min(0).max(100000).default(0),
  images: z.array(z.string().url().max(500)).max(4).default([]),
});

export const orderSchema = z.object({
  productId: z.string().uuid(),
  qty: z.coerce.number().int().min(1).max(100),
  address: z.string().trim().min(8).max(400),
  phone,
  distanceKm: z.coerce.number().min(0).max(5000).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
});

export const chatSchema = z.object({
  mode: z.enum(["guide", "advisor"]),
  locale: z.enum(["en", "bn", "hi"]).default("en"),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(1500) })).min(1).max(12),
});

export const signupSchema = z.object({
  role: z.enum(["buyer", "founder"]),
  full_name: z.string().trim().min(2).max(100),
  company: z.string().trim().max(100).optional().default(""),
  email: z.string().trim().email().max(200),
  password: z.string().min(8, "Password must be at least 8 characters.").max(100).regex(/[A-Za-z]/, "Password needs at least one letter.").regex(/[0-9]/, "Password needs at least one number."),
  confirm: z.string(),
}).refine((v) => v.password === v.confirm, { message: "Passwords do not match.", path: ["confirm"] })
  .refine((v) => v.role !== "founder" || v.company.length >= 2, { message: "Company name is required for founders", path: ["company"] });

/** Returns an error message, or null when the password is acceptable (8+ chars, a letter and a number). */
export function checkPassword(pw: string): string | null {
  if (pw.length < 8 || pw.length > 100 || !/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return "weak";
  return null;
}

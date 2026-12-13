import { z } from "zod";

export const businessSchema = z.object({
  name: z.string().trim().min(1, "Business name is required").max(160),
  latitude: z
    .number({ error: "Valid GPS latitude is required" })
    .refine((v) => Number.isFinite(v) && v >= -90 && v <= 90, {
      message: "Latitude must be between -90 and 90",
    }),
  longitude: z
    .number({ error: "Valid GPS longitude is required" })
    .refine((v) => Number.isFinite(v) && v >= -180 && v <= 180, {
      message: "Longitude must be between -180 and 180",
    }),
  address: z.string().trim().min(1, "Full address is required").max(300),
  city: z.string().trim().min(1, "City is required").max(120),
  country: z.string().trim().min(1, "Country is required").max(120),
  phone: z.string().trim().max(60).default(""),
  contact_person: z.string().trim().max(120).default(""),
  category: z.string().trim().min(1, "Category is required").max(80),
  description: z.string().trim().max(2000).default(""),
  is_demo: z.boolean().optional(),
});

export const orderSchema = z.object({
  business_id: z.string().min(1, "Business is required"),
  title: z.string().trim().min(1, "Order title is required").max(160),
  product_name: z.string().trim().min(1, "Product name is required").max(160),
  quantity: z
    .number({ error: "Quantity must be a positive integer" })
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1"),
  price: z
    .number()
    .nonnegative("Price cannot be negative")
    .nullable()
    .optional()
    .transform((v) => (v === undefined ? null : v)),
  order_date: z.string().min(1, "Order date is required"),
  delivery_date: z
    .string()
    .nullable()
    .optional()
    .transform((v) => (v && v.trim() ? v : null)),
  description: z.string().trim().max(2000).default(""),
  priority: z.enum(["Low", "Medium", "High", "Urgent"]),
  status: z.enum(["Pending", "In Progress", "Completed", "Cancelled"]),
});

export const noteSchema = z.object({
  business_id: z.string().min(1, "Business is required"),
  title: z.string().trim().min(1, "Note title is required").max(160),
  description: z.string().trim().max(2000).default(""),
  priority: z.enum(["Low", "Medium", "High"]),
  status: z.enum(["Open", "Completed"]),
});

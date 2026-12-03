import { z } from "zod";

export const productSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  description: z.string(),
  price: z.number().int().nonnegative(),
  stock: z.number().int().nonnegative(),
  imageUrl: z.string().url(),
  isActive: z.boolean(),
});
export type Product = z.infer<typeof productSchema>;

export const ORDER_STATUSES = ["pending", "paid", "cancelled"] as const;

export const orderStatusSchema = z.enum(ORDER_STATUSES);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

export const orderItemSchema = z.object({
  productName: z.string(),
  unitPrice: z.number().int().nonnegative(),
  qty: z.number().int().positive(),
  lineTotal: z.number().int().nonnegative(),
});
export type OrderItem = z.infer<typeof orderItemSchema>;

export const paymentInfoSchema = z.object({
  bankName: z.string(),
  accountNumber: z.string(),
  accountHolder: z.string(),
});
export type PaymentInfo = z.infer<typeof paymentInfoSchema>;

/** Order seperti yang dilihat pembeli — tanpa email/telepon. */
export const orderSchema = z.object({
  code: z.string(),
  status: orderStatusSchema,
  customerName: z.string(),
  shippingAddress: z.string(),
  subtotal: z.number().int().nonnegative(),
  shippingFee: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
  items: z.array(orderItemSchema),
  createdAt: z.string(),
  paidAt: z.string().nullable(),
  payment: paymentInfoSchema,
});
export type Order = z.infer<typeof orderSchema>;

/** Order seperti yang dilihat admin — termasuk email/telepon. */
export const adminOrderSchema = orderSchema.extend({
  customerEmail: z.string(),
  customerPhone: z.string(),
});
export type AdminOrder = z.infer<typeof adminOrderSchema>;

export const createOrderSchema = z.object({
  customerName: z.string().min(1).max(120),
  customerEmail: z.string().email().max(160),
  customerPhone: z.string().min(6).max(30),
  shippingAddress: z.string().min(10).max(500),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        qty: z.number().int().min(1).max(99),
      })
    )
    .min(1)
    .max(50),
});
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const adminProductInputSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(2000),
  price: z.number().int().nonnegative(),
  stock: z.number().int().nonnegative(),
  imageUrl: z.string().url().max(500),
  isActive: z.boolean().default(true),
});
export type AdminProductInput = z.infer<typeof adminProductInputSchema>;

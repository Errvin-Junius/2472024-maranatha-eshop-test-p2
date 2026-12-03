import { describe, test, expect } from "bun:test";
import { createOrderSchema } from "shared";

const validOrder = {
  customerName: "Budi",
  customerEmail: "budi@example.com",
  customerPhone: "081234567890",
  shippingAddress: "Jl. Merdeka No. 10",
  items: [{ productId: 1, qty: 1 }],
};

describe("createOrderSchema", () => {
  test("menolak email tidak valid", () => {
    const result = createOrderSchema.safeParse({
      ...validOrder,
      customerEmail: "bukan-email",
    });

    expect(result.success).toBe(false);
  });

  test("menolak quantity di atas 99", () => {
    const result = createOrderSchema.safeParse({
      ...validOrder,
      items: [{ productId: 1, qty: 100 }],
    });

    expect(result.success).toBe(false);
  });

  test("menolak alamat kurang dari 10 karakter", () => {
    const result = createOrderSchema.safeParse({
      ...validOrder,
      shippingAddress: "Pendek",
    });

    expect(result.success).toBe(false);
  });

  test("menghapus field harga yang dikirim client", () => {
    const result = createOrderSchema.safeParse({
      ...validOrder,
      price: 1,
      subtotal: 1,
      items: [{ productId: 1, qty: 1, unitPrice: 1 }],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).not.toHaveProperty("price");
      expect(result.data).not.toHaveProperty("subtotal");
      expect(result.data.items[0]).not.toHaveProperty("unitPrice");
    }
  });
});
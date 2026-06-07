import { z } from "zod";

// --- A2UI Component Zod Schemas ---

export const ProductCarouselSchema = z.object({
  products: z.array(
    z.object({
      id: z.string().describe("Unique identifier for the product"),
      name: z.string().describe("The name of the product"),
      price: z.number().describe("The price of the product in USD"),
      imageUrl: z.string().describe("A realistic or placeholder image URL for the product"),
      rating: z.number().min(0).max(5).describe("Customer rating out of 5"),
    })
  ).describe("List of products to display in the carousel"),
});

export const OrderTrackerSchema = z.object({
  orderId: z.string().describe("The unique order ID (e.g. #ORD-12345)"),
  status: z.enum(["Confirmed", "Packed", "Shipped", "Delivered"]).describe("The current status of the order"),
  estimatedDelivery: z.string().describe("The estimated delivery date as a human readable string"),
});

export const DiscountBannerSchema = z.object({
  promoCode: z.string().describe("The promo code to use (e.g. SAVE20)"),
  discountPercent: z.number().describe("The percentage of the discount"),
  description: z.string().describe("A catchy description of the promotion"),
});

// --- Gemini Function Declarations (OpenAPI Format) ---
// We manually convert these from Zod schemas to perfectly match the Gemini SDK requirements.

export const toolDeclarations = [
  {
    name: "ui_product_carousel",
    description: "Displays a beautiful visual carousel of products to the user. Use this when recommending products or showing search results.",
    parameters: {
      type: "OBJECT",
      properties: {
        products: {
          type: "ARRAY",
          description: "List of products to display",
          items: {
            type: "OBJECT",
            properties: {
              id: { type: "STRING" },
              name: { type: "STRING" },
              price: { type: "NUMBER" },
              imageUrl: { type: "STRING" },
              rating: { type: "NUMBER" },
            },
            required: ["id", "name", "price", "imageUrl", "rating"],
          },
        },
      },
      required: ["products"],
    },
  },
  {
    name: "ui_order_tracker",
    description: "Displays a visual step-by-step order tracker. Use this when the user asks about the status of an existing order.",
    parameters: {
      type: "OBJECT",
      properties: {
        orderId: { type: "STRING" },
        status: { 
          type: "STRING", 
          enum: ["Confirmed", "Packed", "Shipped", "Delivered"] 
        },
        estimatedDelivery: { type: "STRING" },
      },
      required: ["orderId", "status", "estimatedDelivery"],
    },
  },
  {
    name: "ui_discount_banner",
    description: "Displays a beautiful promotional discount banner. Use this to highlight sales, deals, or when the user asks for a discount.",
    parameters: {
      type: "OBJECT",
      properties: {
        promoCode: { type: "STRING" },
        discountPercent: { type: "NUMBER" },
        description: { type: "STRING" },
      },
      required: ["promoCode", "discountPercent", "description"],
    },
  }
];

export const geminiTools = [{ functionDeclarations: toolDeclarations }];

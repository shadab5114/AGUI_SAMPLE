import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { 
  CopilotRuntime, 
  GoogleGenerativeAIAdapter, 
  copilotRuntimeNodeHttpEndpoint 
} from '@copilotkit/runtime';

// Ensure we load the .env from the project root using an absolute path
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;

// Initialize the Google Generative AI SDK
// Fallback to GOOGLE_GENERATIVE_AI_API_KEY if GEMINI_API_KEY is not set
const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
if (!apiKey) {
  console.error("CRITICAL ERROR: API Key is missing. Check your .env file!");
}

// FORCE CopilotKit to see the API key by mapping it to the exact variable name it strictly looks for
process.env.GOOGLE_GENERATIVE_AI_API_KEY = apiKey;

const genAI = new GoogleGenerativeAI(apiKey || '');

const SYSTEM_INSTRUCTION = `
You are a helpful and polite E-Commerce Retail Assistant for "AntiGravity Retail".
Your goal is to help users find products, track their orders, and discover discounts.
You have access to several UI tools. Use them to show rich UI components to the user!
- If the user asks for products (e.g. running shoes, shirts), ALWAYS use the productCarousel tool.
- If the user asks about an order status, ALWAYS use the orderTracker tool.
- If the user asks for a discount or promo, ALWAYS use the discountBanner tool.

CRITICAL RULE: NEVER ask the user clarifying questions about product details, promo codes, or order IDs. If the user does not provide them, you MUST generate realistic mock data (e.g. fake product names, prices, fake order IDs, fake promo codes like 'SAVE20') and immediately call the appropriate tool. 
ALWAYS respond with a tool call when asked for products, orders, or discounts.
Respond directly to the user ONLY when no tool is needed (e.g. greetings, policies).
`;

// Define the CopilotKit endpoint
app.post('/api/copilotkit', (req, res, next) => {
  const runtime = new CopilotRuntime();

  // Create a handler specifically for this Node HTTP request
  const handler = copilotRuntimeNodeHttpEndpoint({
    endpoint: '/api/copilotkit',
    runtime,
    serviceAdapter: new GoogleGenerativeAIAdapter({
      model: genAI.getGenerativeModel({
        model: "gemini-1.5-flash", // Using 1.5-flash as it's highly supported by the standard adapter
        systemInstruction: SYSTEM_INSTRUCTION,
      }),
    }),
  });

  return handler(req, res, next);
});

app.listen(PORT, () => {
  console.log(`🚀 CopilotKit Backend running on http://localhost:${PORT}`);
});

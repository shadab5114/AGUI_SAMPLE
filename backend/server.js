import express from 'express';
import cors from 'cors';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import { geminiTools } from '../shared/schemas.ts';

// Load environment variables from ../.env if needed, though we will run from root
dotenv.config({ path: '../.env' });

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;

// Initialize the Gemini SDK
// Ensure you have GEMINI_API_KEY in your environment
const ai = new GoogleGenAI({});

const SYSTEM_INSTRUCTION = `
You are a helpful and polite E-Commerce Retail Assistant for "AntiGravity Retail".
Your goal is to help users find products, track their orders, and discover discounts.
You have access to several UI tools. Use them to show rich UI components to the user!
- If the user asks for products (e.g. running shoes, shirts), ALWAYS call ui_product_carousel.
- If the user asks about an order status, ALWAYS call ui_order_tracker.
- If the user asks for a discount or promo, ALWAYS call ui_discount_banner.
Respond directly to the user when no tool is needed (e.g. greetings, policies).
`;

app.post('/api/chat', async (req, res) => {
  const { messages } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'messages array is required' });
  }

  // Set headers for Server-Sent Events (SSE)
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  try {
    // Format messages for Gemini SDK (model expects role 'user' or 'model')
    const formattedMessages = messages.map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.content }],
    }));

    // Start streaming generation
    const responseStream = await ai.models.generateContentStream({
      model: 'gemini-3.1-flash-lite',
      contents: formattedMessages,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        tools: geminiTools,
        temperature: 0.1,
      },
    });

    const messageId = `msg_${Date.now()}`;

    for await (const chunk of responseStream) {
      // 1. Handle Tool Calls (Function Calls)
      if (chunk.functionCalls && chunk.functionCalls.length > 0) {
        for (const call of chunk.functionCalls) {
          const toolEvent = {
            type: 'TOOL_CALL',
            toolCallId: call.id || `tc_${Date.now()}`,
            toolName: call.name,
            args: call.args,
          };
          res.write(`data: ${JSON.stringify(toolEvent)}\n\n`);
        }
      }

      // 2. Handle Text Chunks
      if (chunk.text) {
        const textEvent = {
          type: 'TEXT_MESSAGE_CONTENT',
          messageId,
          delta: chunk.text,
        };
        res.write(`data: ${JSON.stringify(textEvent)}\n\n`);
      }
    }

    // 3. Handle Stream End
    res.write(`data: ${JSON.stringify({ type: 'RUN_FINISHED' })}\n\n`);
    res.end();
  } catch (error) {
    console.error('Error generating content:', error);
    res.write(
      `data: ${JSON.stringify({
        type: 'TEXT_MESSAGE_CONTENT',
        messageId: 'err',
        delta: '\n\n**Error:** ' + (error.message || 'Failed to generate response.'),
      })}\n\n`
    );
    res.write(`data: ${JSON.stringify({ type: 'RUN_FINISHED' })}\n\n`);
    res.end();
  }
});

app.listen(PORT, () => {
  console.log(`🚀 AG-UI Backend running on http://localhost:${PORT}`);
});

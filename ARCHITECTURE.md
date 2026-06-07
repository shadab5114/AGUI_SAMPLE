# 🏗️ Architecture: CopilotKit Agentic UI (A2UI) Prototype

This document outlines the architectural flow, component relationships, and technical design decisions for the AntiGravity Retail Assistant, built using the **CopilotKit** Agentic UI framework.

## 1. The Core Ecosystem

The application is structured into three tightly coupled layers that facilitate real-time AI tool-calling and UI rendering:

### A. The Shared Schemas (`shared/schemas.ts`) - The Source of Truth
We use **Zod** as the single source of truth for our UI component structures.
- It guarantees that the React Components receive the exact props they expect (e.g. `ProductCarouselProps`).
- It acts as the final validation gatekeeper against LLM hallucinations.

### B. The Backend Transport (`backend/server.js`)
Instead of manually mapping LLM JSON to Server-Sent Events (SSE), we use CopilotKit's robust backend abstractions.
- **`CopilotRuntime`**: Manages the underlying streaming protocol and synchronizes tool schemas from the frontend to the backend automatically over the `/api/copilotkit` endpoint.
- **`GoogleGenerativeAIAdapter`**: Connects the runtime specifically to the Gemini API (`gemini-1.5-flash`), taking our API keys and mapping Gemini's native function-calling to CopilotKit's standard.

### C. The Frontend A2UI Registry (`frontend/src/components/ECommerceCopilot.tsx`)
The frontend is wrapped in the `<CopilotKit>` provider and uses `<CopilotChat />` for the UI.
- We use the **`useCopilotAction`** hook to dynamically register our React components (like `ProductCarousel` and `DiscountBanner`) as LLM tools.
- **Parameter Strategy:** The LLM is provided with optional parameters (e.g., `productsJson` or `promoCode`). We intentionally make them optional to prevent the LLM's alignment training from stalling and asking clarifying questions.
- **The Render Callback:** When the LLM decides to call a tool, CopilotKit pauses the chat stream and executes the `render` callback. Inside this callback, we:
  1. Catch the LLM payload (`args`).
  2. Inject robust fallback mock data if the LLM omitted details.
  3. Validate the payload against our strict Zod schema using `.safeParse()`.
  4. Return the interactive Material UI component directly into the chat stream!

---

## 2. Real-Time Data Flow (Sequence Diagram)

This diagram illustrates how a user prompt travels from the React frontend, through the CopilotKit backend adapter to Gemini, and eventually streams back as a rendered React component.

```mermaid
%%{init: { 'themeVariables': { 'fontSize': '22px', 'actorFontSize': '22px', 'messageFontSize': '20px', 'fontFamily': 'sans-serif' } } }%%
sequenceDiagram
    autonumber
    
    actor User
    participant Chat as CopilotChat
    participant Hook as useCopilotAction
    participant Server as Backend (CopilotRuntime)
    participant Gemini as Gemini 1.5 Flash

    %% 1. Request Phase
    User->>Chat: "Show me discounts on products"
    Note right of Chat: Sends chat history + registered<br/>tool schemas to backend
    Chat->>Server: POST /api/copilotkit
    Server->>Gemini: Stream Request (with Tool Defs)

    %% 2. Generation Phase
    Gemini-->>Server: Stream Function Call: `discountBanner`
    Server-->>Chat: Forward Tool Call Event
    
    %% 3. Validation & Rendering
    Chat->>Hook: Trigger `render({ args })` callback
    Note over Hook: 1. Inject missing mock data<br/>2. Zod Schema Validation
    
    alt Valid Zod Parse
        Hook-->>Chat: Return <DiscountBanner />
    else Parse Failed
        Hook-->>Chat: Return <ErrorBox />
    end
    
    Chat->>User: Display Component Inline
```

---

## 3. Key Technical Decisions & Learnings

### 1. Moving from Manual AG-UI to CopilotKit
Writing raw SSE streams and parsing chunked JSON manually is highly error-prone and scales poorly. CopilotKit (`CopilotRuntime` and `<CopilotChat>`) handles chunk aggregation, scroll anchoring, state management, and transport protocol standards out-of-the-box, allowing us to focus purely on the A2UI components.

### 2. Aggressive CSS Overrides for Theme Consistency
CopilotKit imposes its own light/dark mode CSS hierarchy. To integrate it seamlessly into our Material UI dark theme, we used CSS specificity (`[data-copilotkit]`) and `!important` tags to aggressively force CopilotKit's internal CSS variables to match our `#1e1e1e` backgrounds.

### 3. Bypassing LLM Stalling (The "Optional" Parameter Hack)
When tool parameters (like `discountPercent`) were strictly typed as `required: true`, the Gemini model refused to hallucinate them. It stalled the tool call and asked the user: *"What percentage discount are you looking for?"*. By making the parameters optional in the CopilotKit configuration and injecting mock data directly inside the `render` function, we forced the LLM to trigger the tool immediately without asking questions.

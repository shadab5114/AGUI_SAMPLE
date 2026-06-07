# AG-UI / A2UI Architecture Flow

This diagram illustrates how the Agentic UI catalog, the backend streaming server, the Gemini LLM, and the frontend rendering engine—now with real-time Zod schema validation—connect together.

```mermaid
sequenceDiagram
    autonumber
    
    actor User as User (Browser)
    participant App as Frontend (React App.tsx)
    participant Registry as AgenticRegistry.tsx
    participant Schema as Shared Zod Schemas
    participant Server as Backend (Express server.js)
    participant Gemini as Gemini AI API

    %% 1. Initialization
    rect rgb(20, 40, 60)
        Note over App, Schema: 1. System Boot & Initialization
        Server->>Schema: Imports Component Tool Declarations (OpenAPI)
        Registry->>Schema: Imports Component Zod Schemas
        Note right of Server: Server initializes with:<br/>1. SystemPrompt<br/>2. Tools Array
    end

    %% 2. User Interaction
    rect rgb(20, 60, 40)
        Note over User, Gemini: 2. Request Phase
        User->>App: Types: "Show me running shoes"
        App->>Server: POST /api/chat (Message History)
        Server->>Gemini: generateContentStream()
    end

    %% 3. AI Generation & Transport (AG-UI)
    rect rgb(60, 40, 20)
        Note over Gemini, App: 3. Streaming Transport (AG-UI Layer)
        Gemini-->>Server: Streams chunk: functionCall (ui_product_carousel)
        Note right of Server: Translates raw response<br/>to AG-UI Protocol
        Server-->>App: SSE Event: { type: "TOOL_CALL", toolName: "...", args: {...} }
    end

    %% 4. Client-side Validation & Rendering (A2UI)
    rect rgb(60, 20, 60)
        Note over App, Registry: 4. Dynamic Rendering & Safety (A2UI Layer)
        App->>App: Intercepts TOOL_CALL event
        App->>Registry: Passes toolName & raw JSON args
        Registry->>Schema: Runs schema.safeParse(args)
        
        alt Valid Payload
            Schema-->>Registry: Success! (Typed Payload)
            Registry-->>App: Returns <ProductCarousel {...args} />
        else AI Hallucination / Bad Data
            Schema-->>Registry: Error! (Zod Validation Error)
            Registry-->>App: Returns <ErrorWarningUI />
        end
        
        App->>User: Mounts resulting Component inline in chat
    end
```

## Core Ecosystem Connections Explained

1. **The Shared Schemas (`shared/schemas.ts`) - The Single Source of Truth:**  
   This file acts as the dictionary connecting the frontend and backend.
   * **Backend Connection:** The backend exports the `toolDeclarations` from this file to teach the LLM exactly what UI tools exist and what properties they require.
   * **Frontend Connection:** The frontend imports the Zod schemas from this same file to strictly validate the data returning from the LLM.

2. **The Server & Prompt (`backend/server.js`):**  
   The server ties the conversational state together. It holds the `SystemPrompt` (acting as the persona), loads the schemas, and sends them to Gemini.

3. **AG-UI Transport Layer (`backend` ↔ `frontend`):**  
   The server standardizes whatever Gemini returns into the **AG-UI Protocol**. This means the frontend React app doesn't need to know anything about Gemini SDKs; it just blindly listens for standard `TEXT_MESSAGE_CONTENT` and `TOOL_CALL` events over an SSE stream.

4. **A2UI Rendering Engine (`AgenticRegistry.tsx`):**  
   When the AG-UI transport emits a `TOOL_CALL`, the frontend `App.tsx` routes it to the Registry. 
   * **The Safety Layer:** The Registry grabs the Zod schema for that specific tool, checks if the AI hallucinated any bad types (like passing a string instead of a number), and if it passes, injects the real Material UI Component into the chat feed. If it fails, it safely catches it and renders a warning UI instead of crashing React.

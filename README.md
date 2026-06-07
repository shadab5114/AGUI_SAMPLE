# AG-UI / A2UI Native Prototype

Welcome to the native implementation of the **AG-UI (Agent-User Interaction)** transport protocol and **A2UI (Agent-to-User Interface)** rendering architecture. 

This repository demonstrates how to build dynamic, component-driven AI chat applications from scratch using React, Express, and the official `@google/genai` SDK—without relying on heavy third-party agentic UI frameworks. By building it natively, you get absolute, fine-grained control over prompt engineering, streaming chunk parsing, and React state management.

---

## 🏗️ Architecture & Data Flow

The project consists of three tightly coupled layers that form the Agentic UI ecosystem:

### 1. The A2UI Schema Boundary (`shared/schemas.ts`)
This file is the **Single Source of Truth** for your UI components. 
- It defines `Zod` schemas for the exact props your React components need (e.g., `ProductCarouselSchema` needs `id`, `name`, `price`, etc.).
- It exports `toolDeclarations` in the OpenAPI JSON format. This teaches the Gemini LLM *what* tools it has available and *how* to use them.

### 2. The AG-UI Transport Protocol (`backend/server.js`)
The Node/Express backend acts as the communication bridge.
- When the user sends a message, the server passes the chat history, the System Prompt, and the tools (from the shared schemas) to Gemini using `generateContentStream()`.
- **The Protocol Translation:** As raw chunks stream back from Gemini, the server instantly standardizes them. It emits predictable Server-Sent Events (SSE) down to the client:
  - Text chunks become `TEXT_MESSAGE_CONTENT` events.
  - Function calls (Gemini deciding to render a component) become `TOOL_CALL` events containing the raw JSON payload.

### 3. The A2UI Rendering Engine (`frontend/src/`)
The React frontend handles the display and runtime safety.
- **The Chat Consumer (`App.tsx`):** Listens to the SSE stream. It seamlessly appends `TEXT_MESSAGE_CONTENT` to the chat bubbles.
- **The Interceptor (`AgenticRegistry.tsx`):** When it detects a `TOOL_CALL` event, it stops rendering text. It grabs the requested tool name and looks it up in a Registry map.
- **The Safety Layer:** Before rendering the component, the Registry takes the AI-generated JSON payload and runs `schema.safeParse()` using the shared Zod schema. 
  - If valid: It dynamically mounts the Material UI component (e.g., `<ProductCarousel />`) directly into the chat feed.
  - If invalid (AI hallucination): It safely catches the error and renders an Error UI box, preventing the React application from crashing.

---

## 🚀 How to Run Locally

### Prerequisites
- [Bun](https://bun.sh/) (used for fast package installation and native TypeScript execution)
- A Gemini API Key

### 1. Environment Setup
Create a `.env` file in the root directory:
```env
GEMINI_API_KEY=your_api_key_here
```

### 2. Install Dependencies
Run the following at the root to ensure Zod is available globally for the shared schemas, then install frontend and backend packages:
```bash
bun install
cd frontend && bun install
cd ../backend && bun install
```

### 3. Start the Backend Server
Open a terminal and start the Express server (runs on `http://localhost:3001`):
```bash
cd backend
bun run server.js
```

### 4. Start the Frontend App
Open a second terminal and start the Vite React app:
```bash
cd frontend
bun dev
```
Navigate to `http://localhost:5173`. Ask the assistant to *"Show me running shoes"*, *"Track order #12345"*, or *"Do you have any discounts?"* to see the dynamic components render inline!

---

## 🛠️ How to Add a New Component

It is incredibly easy to adapt this repository and build your own components. Follow this 4-step workflow:

1. **Create the React Component:** 
   Build your new component in `frontend/src/components/MyNewWidget.tsx`.
2. **Define the Schema:** 
   Open `shared/schemas.ts`, create a `Zod` schema defining the exact props your widget needs, and add the corresponding OpenAPI JSON mapping to the `toolDeclarations` array.
3. **Register the Component:** 
   Open `frontend/src/components/AgenticRegistry.tsx`. Import your new component and its Zod schema, then add them to the `REGISTRY` map (e.g., `ui_my_new_widget: { component: MyNewWidget, schema: MyNewWidgetSchema }`).
4. **Update the System Prompt:** 
   In `backend/server.js`, tweak the `SYSTEM_INSTRUCTION` string to tell Gemini when it should trigger your new widget!

---

*Built with React, Vite, Material UI, Express, Zod, and @google/genai.*

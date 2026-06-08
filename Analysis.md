# What is Zod?

At its core, Zod is a popular tool used by JavaScript and TypeScript developers to validate data. Think of it as a strict bouncer at the door of your application. You give Zod a set of rules (a schema), like: *"I expect an object with a 'name' that is a text string, and an 'age' that is a number."* If the data trying to enter doesn't perfectly match those rules, Zod rejects it.

## Why do we need Zod in A2UI and AG-UI?

When you are building AI-driven interfaces, you aren't just sending text back and forth; the AI is literally deciding which UI components to render on the user's screen (this is Generative UI).

For example, if a user asks for the weather, the AI might decide to render a `WeatherCard` component.

Here is exactly what Zod does in this process:

### 1. It Acts as the Contract Between the AI and the UI

Your frontend React application has specific custom components (like a chart, a table, or a card). Zod is used to write the "blueprint" for what data those components need.

- **Zod Schema for WeatherCard**: Requires `temperature` (a number) and `city` (a string).
- If the AI tries to send `temperature: "hot"`, Zod catches the error before it crashes your frontend.

### 2. It Teaches the AI How to Use Your Components

In the A2UI ecosystem, a component "catalog" is passed to the AI. This catalog includes the Zod schema plus a natural-language description.

Because Zod defines the exact shape of the data, this schema is translated into the AI's system prompt. It essentially tells the AI: *"Here is a list of UI blocks you can use. If you want to use the WeatherCard, you MUST give me a number for the temperature."*

### 3. It Guarantees Type Safety

Because Zod was built for TypeScript, the schema you write automatically generates types for your React code. This means if you change the Zod schema to require a `humidity` value, your React frontend will flag an error until you update the component to accept `humidity`. It keeps the backend AI instructions and the frontend UI perfectly synchronized.

## Summary

In the AG-UI / A2UI world, A2UI is the overarching standard for how we declare UI, and AG-UI is the plumbing that moves it. Zod schemas are the actual, tangible blueprints you write to define your UI components, instruct the AI on how to use them, and safely validate the data the AI generates before it hits the user's screen.

---

# The Automation Pipeline: ts-to-zod

The most robust tool for this specific job is `ts-to-zod`. It parses your TypeScript Abstract Syntax Tree (AST), reads your `.d.ts` files, extracts the JSDoc comments, and compiles them directly into Zod schemas with `.describe()` methods attached.

Here is how you set up the workflow:

## Step 1: The Configuration

You drop a configuration file into your project (e.g., `ts-to-zod.config.js`). You point it at your `@bds/core` declaration files and tell it where to output the generated Zod schemas.

```javascript
// ts-to-zod.config.js
/** @type {import('ts-to-zod').TsToZodConfig} */
module.exports = [
  {
    name: "vds-core-schemas",
    // Point this to your design system's types
    input: "node_modules/@bds/core/dist/index.d.ts",
    // The auto-generated file you will import in your AGUI registry
    output: "src/agent/generated-schemas.ts",
    // Crucial: Tell it to map JSDocs directly to Zod .describe()
    jsDocTags: {
      describe: true,
    },
  },
];
```

## Step 2: The Build Script

You add this generation step to your `package.json` scripts. You can run it as a pre-build step or whenever you bump the version of `@bds/core`.

```json
"scripts": {
  "generate:agent-schemas": "ts-to-zod --config ts-to-zod.config.js",
  "build": "npm run generate:agent-schemas && vite build"
}
```

## Step 3: The Automated Output

If your design system team wrote this in `@bds/core`:

```typescript
/**
 * Render a small UI badge to highlight statuses.
 */
export interface BadgeProps {
  /** The text to display inside the badge. */
  label: string;
  /** The visual style context. */
  variant?: 'neutral' | 'positive' | 'critical';
}
```

Running the script automatically generates this in your agent directory, ready to be digested by the LLM:

```typescript
// src/agent/generated-schemas.ts (AUTO-GENERATED - DO NOT EDIT)
import { z } from "zod";

export const badgePropsSchema = z.object({
  label: z.string().describe("The text to display inside the badge."),
  variant: z.enum(['neutral', 'positive', 'critical']).optional().describe("The visual style context.")
}).describe("Render a small UI badge to highlight statuses.");
```

---

# The Strategic Advantage

Implementing this architecture creates a massive organizational advantage: **Separation of Concerns**.

Your design system maintainers don't need to know anything about A2UI, AGUI, or LLM prompting. They just continue writing standard React, TypeScript, and good JSDoc comments. The build pipeline handles the translation. When they release a new version of `@bds/core` with a new prop, your CI/CD pipeline automatically updates the Zod schemas, which automatically updates the system prompts for the AI.

## Enterprise Architecture: The "Agent-Ready" Design System

Moving the schema generation inside the design system so that it ships out-of-the-box as an "Agent-Ready Design System" is the absolute best approach for enterprise-scale development. It shifts the burden away from the product developers and centralizes the source of truth.

If you implement this, any developer building an AI feature in your company simply imports the schema and the component, registers it, and they are done.

However, doing this at an enterprise level introduces a significant architectural challenge: **Bundle Size and Dependency Management**.

Here is how you architect `@bds/core` to support this natively without degrading the experience for non-AI applications.

### The Architectural "Gotcha": Bundle Bloat

If you simply add `generated-schemas.ts` to your main `index.ts` export, you will force every standard, non-AI React application using `@bds/core` to download `zod` as a dependency. This will bloat their bundle size for features they aren't using.

### The Solution: Subpath Exports

To keep `@bds/core` lightweight, you should use Subpath Exports (also known as Package Entry Points) in your design system's `package.json`.

This creates a completely isolated entry point specifically for AI agents, separating the visual code from the AI validation code.

#### 1. Generate the Schemas in the Build Step
Keep the `ts-to-zod` pipeline, but run it inside the `@bds/core` repository before publishing. Output the file to an isolated folder like `dist/agent/schemas.js`.

#### 2. Update the package.json Exports
Configure your `@bds/core` package so consumers have a specific import path for the AI tools.

```json
{
  "name": "@bds/core",
  "version": "2.4.0",
  "peerDependencies": {
    "react": "^18.0.0",
    "zod": "^3.0.0" 
  },
  "exports": {
    ".": "./dist/index.js",
    "./agent": "./dist/agent/schemas.js"
  }
}
```
*(Note: Make `zod` a `peerDependency` so the consuming application controls the Zod version, preventing duplicate Zod instances in the final build).*

#### 3. The Consumer Experience
Now, when a product team builds an Agentic UI, their developer experience is incredibly clean and highly performant. They import the visual component from the core path, and the AI blueprint from the agent path:

```typescript
// 1. Import the visual React component
import { Carousel } from "@bds/core"; 

// 2. Import the auto-generated Zod schema blueprint
import { CarouselSchema } from "@bds/core/agent"; 

// 3. Register with AGUI
export const AgenticCarousel = createAgentComponent("ui_carousel", CarouselSchema, Carousel);
```

### The Final Hurdle: Developer vs. LLM Instructions

When you centralize this in `@bds/core`, you will discover that a JSDoc comment written for a human IDE is not always the best instruction for an LLM.

- **Human JSDoc**: *"Renders a flex container with gap-4."*
- **LLM Prompt Need**: *"Use this to group related profile information together horizontally."*

To solve this, you can configure `ts-to-zod` to look for a custom JSDoc tag—for example, `@agent` or `@llm`—to populate the `.describe()` method, leaving the standard description intact for human developers.

```typescript
/**
 * Standard description for the human developer's IDE.
 * 
 * @agent Use this component when the user asks to see a list of their recent transactions. 
 * Do not use this for single data points.
 */
export interface TransactionListProps { ... }
```

If you package `@bds/core` this way, creating a perfect catalog of your components, how do you plan to expose these schemas to the AI—are you injecting them entirely into the system prompt at runtime, or are you looking at dynamic retrieval using a Model Context Protocol (MCP) server to keep the context window light?

To understand exactly how MCP (Model Context Protocol) fits alongside A2UI and AGUI, it helps to look at where these protocols live in your stack. They operate at completely different boundaries of your AI application architecture.

## Part 1: Where Does MCP Fit in the A2UI / AGUI Protocol Stack?

The easiest way to differentiate them is by mapping out their boundaries:

- **MCP** lives between the LLM and your Data/Services (Backend-to-LLM). It allows the model to dynamically look up documents, tools, and code schemas while it is thinking.
- **A2UI & AGUI** live between the LLM/Server and the Frontend Client (LLM/Server-to-Frontend). They handle how the generated structural data is streamed, parsed, validated via Zod, and rendered into your `@bds/core` React components.

### The Exact Step-by-Step Flow:

1. **User Request**: The user tells your app, "Show me a carousel of my top three spending categories."
2. **LLM Intent Discovery (MCP Call)**: The LLM realizes it needs to show a carousel but doesn't have the schema in its system prompt. It calls your MCP Server using a tool like `get_component_schema({ componentName: "Carousel" })`.
3. **Context Injection**: The MCP server reads the auto-generated Zod/JSON schema from `@bds/core/agent` and returns it to the LLM.
4. **Generation & Validation**: The LLM uses that schema to build a valid JSON block for the carousel.
5. **Streaming (AGUI / A2UI)**: The application server takes that JSON and streams it to the frontend via the AGUI/A2UI execution protocol.
6. **Render**: The client validates the payload using the Zod schema and mounts the `@bds/core` `<Carousel />`.

## Part 2: Design System Maintainer Optimizations for the MCP Server

Your idea of optimizing the MCP server to better support app teams is highly strategic. Since you control the MCP server as a DS maintainer, you can transform it from a passive documentation reader into an active Component Matchmaker.

Here are three high-impact optimizations you can make to your MCP server:

### 1. Implement Intent-Based Semantic Search

Application LLMs don't always know which component to look for. If an app team asks for a "list of items with images," the LLM might query your MCP server for a List, missing out on your more optimized Tiles or Carousel component.

- **Optimization**: Create an MCP tool called `find_components_by_intent(intent: string)`.
- **How it works**: Vectorize the high-level purposes of your components. If the LLM searches for "displaying a sequential timeline of delivery events," the tool returns your `@bds/core` Stepper or Timeline schema along with a brief usage note.

### 2. Tiered Payload Responses (Token Optimization)

Exposing all 40 massive JSON/Zod schemas at once kills the context window.

- **Optimization**: Build a two-stage lookup pattern:
  - `list_available_components()`: Returns only a lightweight list of names and short descriptions (e.g., `"ui_badge": "Displays status markers"`).
  - `get_component_details(name)`: Only when the LLM selects a specific component does the server return the heavy, fully-detailed Zod validation schema and props list.

### 3. Return Pre-Compiled "Agent Guidelines"

LLMs excel when given explicit constraints. Along with the Zod schema, your MCP server should return highly specialized, structured guardrails that prevent common design system violations.

- **Optimization**: Include an `agentGuidelines` field in your MCP response:

```json
{
  "component": "ui_badge",
  "schema": { ... },
  "agentGuidelines": [
    "CRITICAL: Never generate a variant='critical' unless the user's data indicates an explicit error or failure state.",
    "Keep labels strictly under 15 characters to prevent truncation."
  ]
}
```

## Part 3: The Role of catalog.json

To tie everything together, we need to look at `catalog.json`. If you are using the A2UI protocol, `catalog.json` is the most important file in your entire architecture.

To bring back our furniture analogy one last time:

- **AG-UI**: The delivery truck moving the furniture.
- **Zod**: The quality inspector checking the measurements.
- **MCP**: The librarian handing out instructions on demand.
- **catalog.json**: The Master IKEA Catalog. It is the official, published book that lists every single piece of furniture available, exactly what parts it requires, and how it fits together.

Here is the exact role of `catalog.json` in the A2UI ecosystem and how it connects to the tools we just discussed.

### 1. What is catalog.json?

In the A2UI specification, a catalog is a strictly formatted JSON Schema document. It acts as the universal contract between the AI agent and your frontend.

It lists every component the agent is allowed to use (e.g., `Text`, `Column`, `Button`, `ui_badge`, `ui_carousel`), the properties each component accepts, and the data types for those properties.

### 2. How does it relate to Zod?

You might be wondering: *"If catalog.json defines the rules, why did we spend all that time talking about Zod?"*

**Zod is for developers; catalog.json is for systems.**
Writing pure JSON Schema by hand is miserable and error-prone. In a modern TypeScript environment, you write your rules using Zod because it gives you autocomplete, type safety, and runtime checks in React.

When you build your application, you use a utility (like `zod-to-json-schema`) to automatically compile your Zod rules into the official `catalog.json` file required by the A2UI protocol.

### 3. The "Two-Phase Validation" Superpower

The primary role of `catalog.json` in A2UI is to enforce **Two-Phase Validation**—a critical security and stability feature for Agentic UIs.

Because the `catalog.json` acts as a single source of truth, it is used on both sides of the network:

- **Agent-Side (Pre-Send)**: Before the backend sends the AI's generated UI over the network, the A2UI framework checks the JSON against `catalog.json`. If the AI hallucinated a property (like `variant="neon-green"`), the server catches it immediately, stops the send, and asks the AI to fix it.
- **Client-Side (Pre-Render)**: When the AGUI delivery truck arrives at the frontend, the client library checks the payload against its local copy of `catalog.json` (or your local Zod schemas). This ensures that even if a rogue agent tries to send malicious UI components, your React app rejects it before executing it on the user's device.

### 4. How does it fit with MCP?

When we talked about the MCP Server earlier, we said the LLM asks the server for the blueprint of a component.

What the MCP server is actually doing is reading your `catalog.json` file, extracting the definition for just the `ui_carousel` or `ui_badge`, and handing that specific JSON Schema snippet back to the LLM.

---

## The Grand Summary of the Architecture

If you zoom out and look at the entire lifecycle of an Agentic UI request, here is how all these pieces fit together:

1. **The Source of Truth**: Your Design System team writes React components (`@bds/core`) and defines their rules using Zod.
2. **The Master Catalog**: Those Zod rules are compiled into a standard `catalog.json` file.
3. **The Discovery (MCP)**: The user asks a question. The LLM calls the MCP Server, which reads the `catalog.json` and tells the LLM exactly how to structure the UI data.
4. **The Protocol (A2UI)**: The LLM generates a JSON payload that strictly follows the A2UI standard format, ensuring it perfectly matches the `catalog.json` rules.
5. **The Delivery (AG-UI)**: The server streams that generated UI payload down to the frontend using the AG-UI transport layer.
6. **The Render (React + Zod)**: The frontend receives the payload, validates it one last time using Zod, and renders the perfect `@bds/core` component on the screen.

---

## Executive Summary

As our engineering organization adopts Agentic User Interfaces (A2UI), AI models require a precise structural understanding of our interface layer to generate layouts dynamically. Because `@bds/core` provides the absolute totality of our UI building blocks—from atomic primitives (`Button`, `RadioButton`, `Toggle`) to complex composite components (`Table`, `Carousel`, `PriceLockup`, `TitleLockup`)—fragmented, application-level mapping of these components is a major risk.

The `@bds` team proposes full, centralized ownership of the master `catalog.json` and its associated Zod runtime validation layers. This ensures a single source of truth across all AI-driven application surfaces.

### 1. WHAT: What We Will Provide

The `@bds` team will ship a comprehensive, machine-readable Generative UI Blueprint that covers the entire matrix of our design system primitives and patterns:

- **Atomic Primitives**: Strictly typed JSON/Zod schemas for base inputs (`Button`, `Text`, `RadioButton`, `Toggle`).
- **Composite Components & Layouts**: Rich schemas for complex structures (`Table`, `Carousel`, `Tabs`, `Video`, `TileLet`).
- **Design Token Patterns**: Structural constraints for specialized lockups (`TitleLockup`, `PriceLockup`, `Notifications`), mapping out exact semantic rules so the LLM understands how headings, subtitles, and currencies relate visually.
- **Enriched Semantic Descriptions**: Automatic extraction of JSDoc text via `ts-to-zod` into `.describe()` fields, ensuring the LLM knows exactly when to use a `Toggle` vs. a `RadioButton`, or a `TileLet` vs. a full `Table`.

### 2. WHY: Why It Must Be Centralized in the @bds Team

With a component library as expansive as `@bds/core`, decentralized schema management becomes mathematically unsustainable.

#### A. The Compounding Maintenance Nightmare
If an application team manually maps 30+ `@bds` components into their local AI systems, and our team rolls out an update—such as adding a `badgeCount` prop to `Tabs`, an optional subtitle to `TitleLockup`, or a new currency variant to `PriceLockup`—every single application prompt or schema will break simultaneously. Centralizing the catalog at the library level ensures that schema updates drop instantly alongside the code deployment.

#### B. Prevention of "Interface Visual Layout Hallucination"
LLMs do not inherently know how components look or group. Left to its own devices, an AI might try to pass raw text inside a complex `PriceLockup` or nest a `Carousel` inside a `Toggle`. By owning the `catalog.json`, we bake the visual hierarchy guidelines into the data schemas. We restrict prop combinations at the validation level, forcing the LLM to write compliant code that perfectly preserves our brand's layout integrity.

#### C. Context Window & Token Cost Optimization
An app team shouldn't have to bloat their LLM context window by feeding it structural details for every button and text primitive. Because we own the full library, we can programmatically chunk, compress, and optimize these schemas, minimizing the token footprint required for the model to generate a valid interface.

### 3. HOW: Unified Package & On-Demand Service Delivery

To support both compile-time client safety and runtime LLM discovery, we will distribute the catalog through a dual-delivery architecture:

```text
 [@bds/core] ──(Auto-Build)──► [@bds/agent] (npm package with Zod Schemas)
                                     │
                 ┌───────────────────┴───────────────────┐
                 ▼                                       ▼
   [Option 1: Compile-Time Client]         [Option 2: Runtime LLM Layer]
   App teams import Zod schemas            Served via @bds MCP Server
   into frontend for safe rendering        for on-demand LLM tool discovery
   via CopilotKit / AGUI layer.            (e.g., list_available_components)
```

#### Option A: The @bds/agent npm Companion Package
Every release of `@bds/core` will automatically compile and publish a parallel package: `@bds/agent`.

- **Application Frontend Use**: App teams install `@bds/agent`. They pass our pre-built Zod schemas directly into their runtime rendering engine (like CopilotKit’s `useCopilotAction`).
- **Result**: Zero code duplication. If they use a `@bds` table or carousel, the validation logic is imported with a single line of code.

#### Option B: The Centralized @bds MCP Server
For complex workflows, we will host a Model Context Protocol (MCP) server.

- **Application Backend Use**: Instead of hardcoding all components into an application prompt, the LLM requests schemas dynamically on-demand (e.g., calling `get_component_details("PriceLockup")`).
- **Result**: The LLM gets the absolute latest schema in real-time, completely decoupling feature development from UI component evolution.

### Key Alignment Takeaway for Feature Teams

> "By allowing the @bds team to own and distribute the catalog.json, app development teams get a plug-and-play AI experience. You don't have to write, maintain, or update schemas for a single Button, Table, or PriceLockup. You simply orchestrate the business logic; we guarantee that whatever your agent decides to build will render perfectly, safely, and beautifully according to core brand standards."

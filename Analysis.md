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

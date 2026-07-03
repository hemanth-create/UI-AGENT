<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/benjitaylor/agentation/main/package/logo-dark.svg">
  <img src="https://raw.githubusercontent.com/benjitaylor/agentation/main/package/logo.svg" alt="Agentation" width="200">
</picture>

<br>

[![npm version](https://img.shields.io/npm/v/agentation)](https://www.npmjs.com/package/agentation)
[![downloads](https://img.shields.io/npm/dm/agentation)](https://www.npmjs.com/package/agentation)

**Agentation** is an agent-agnostic visual feedback tool. Click elements on your page, add notes, and copy structured output that helps AI coding agents find the exact code you're referring to.

This fork is configured for local-only transport by default. Browser sync accepts only HTTP loopback endpoints (`localhost`, `127.0.0.1`, or `[::1]`), webhooks are disabled, and annotation data is stored in `sessionStorage` unless you opt into memory or local storage.

## Install

```bash
npm install agentation -D
```

## Usage

```tsx
import { Agentation } from "agentation";

function App() {
  return (
    <>
      <YourApp />
      <Agentation endpoint="http://localhost:4747" />
    </>
  );
}
```

The toolbar appears in the bottom-right corner. Click to activate, then click any element to annotate it.

## Features

- **Click to annotate** - Click any element with automatic selector identification.
- **Optional text selection** - Selected text and nearby page text are disabled by default.
- **Multi-select** - Drag to select multiple elements at once.
- **Area selection** - Drag to annotate any region, even empty space.
- **Animation pause** - Freeze CSS, JS, and video animations to capture specific states.
- **Structured output** - Copy markdown with selectors, positions, and non-content context.
- **Local-only sync** - Sync only to HTTP loopback MCP endpoints.
- **Programmatic access** - Use callbacks for direct in-process integrations.
- **Privacy defaults** - Source-file and React hints stay on; content-bearing fields stay off.

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `onAnnotationAdd` | `(annotation: Annotation) => void` | - | Called when an annotation is created |
| `onAnnotationDelete` | `(annotation: Annotation) => void` | - | Called when an annotation is deleted |
| `onAnnotationUpdate` | `(annotation: Annotation) => void` | - | Called when an annotation is edited |
| `onAnnotationsClear` | `(annotations: Annotation[]) => void` | - | Called when all annotations are cleared |
| `onCopy` | `(markdown: string) => void` | - | Callback with markdown output when copy is clicked |
| `onSubmit` | `(output: string, annotations: Annotation[]) => void` | - | Local in-process callback when submit is clicked |
| `copyToClipboard` | `boolean` | `true` | Set to false to prevent writing to clipboard |
| `endpoint` | `string` | - | HTTP loopback Agent Sync URL only, such as `"http://localhost:4747"` |
| `sessionId` | `string` | - | Pre-existing session ID to join |
| `onSessionCreated` | `(sessionId: string) => void` | - | Called when a new session is created |
| `privacy` | `AgentationProps["privacy"]` | local defaults | Capture and storage controls |
| `webhookUrl` | `string` | - | Deprecated compatibility prop; no-op in this fork |

## Local Privacy Defaults

By default, Agentation keeps capture useful for coding while avoiding page content:

- Captured by default: selectors, element names, bounding boxes, CSS classes, source-file hints, and React component hints.
- Not captured by default: selected text, nearby text, nearby element text, computed styles, accessibility text, and full source paths.
- Always redacted for sensitive elements: content-like fields on `input`, `textarea`, `select`, `[contenteditable]`, `[data-sensitive]`, `[data-private]`, password fields, and custom sensitive selectors.
- Browser annotation/session/design/rearrange/wireframe data defaults to `sessionStorage`; set `privacy.storage` to `"memory"` or `"local"` to change this.
- A local Agentation MCP transport does not make your coding agent or model local. If your AI agent uses a remote model, sanitized annotations may still be sent to that model by the agent.

## Programmatic Integration

Use callbacks to receive sanitized annotation data directly:

```tsx
import { Agentation, type Annotation } from "agentation";

function App() {
  const handleAnnotation = (annotation: Annotation) => {
    console.log(annotation.element);
    console.log(annotation.elementPath);
    console.log(annotation.boundingBox);
    sendToLocalAgent(annotation);
  };

  return (
    <>
      <YourApp />
      <Agentation
        onAnnotationAdd={handleAnnotation}
        copyToClipboard={false}
      />
    </>
  );
}
```

## Annotation Type

```typescript
type Annotation = {
  id: string;
  x: number;
  y: number;
  comment: string;
  element: string;
  elementPath: string;
  timestamp: number;
  selectedText?: string;
  boundingBox?: { x: number; y: number; width: number; height: number };
  nearbyText?: string;
  cssClasses?: string;
  nearbyElements?: string;
  computedStyles?: string;
  fullPath?: string;
  accessibility?: string;
  isMultiSelect?: boolean;
  isFixed?: boolean;
  reactComponents?: string;
  sourceFile?: string;
};
```

## MCP

Run the local MCP server when you want browser annotations available to your coding agent:

```bash
agentation-mcp server
```

The MCP HTTP server binds to `127.0.0.1` and reports `mode: "local-only"` from `/health` and `/status`. The default MCP store is in-memory; opt into SQLite with:

```bash
agentation-mcp server --store sqlite
```

## Requirements

- React 18+
- Desktop browser

## License

Copyright 2026 Benji Taylor

Licensed under PolyForm Shield 1.0.0

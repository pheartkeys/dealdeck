# WeThree Deal Desk — Rep Effectiveness & AI Agent Intake Plan

## 1. Executive Summary & Audit Findings
Our audit of the current WeThree Deal Desk identified two primary opportunities to increase acquisitions rep velocity and enable autonomous upstream lead flow:
1. **Eliminating Mid-Call Context Switching**: Currently, reps must navigate across Stage 5 (Call 1 Fact-Finding), Stage 6 (Seller Questionnaire), Stage 7 (Capital Stack), and Stage 8 (Call 2 Pitch) separately. During a live seller or listing-agent conversation, reps need scripts, objection battlecards, discovery inputs, and live stack sliders visible simultaneously on a single screen.
2. **Bridging Autonomous AI Agents to the Deal Desk**: Currently, deals can only be loaded manually in Stage 1 or selected from static benchmarks. Adding a dedicated REST Webhook API (`POST /api/v1/leads/ingest`) that accepts both structured JSON and raw text/voice transcripts allows upstream AI scrapers, voice AI dialers (e.g., Bland, Vapi, Retell), or automation workflows (n8n, Make, LangGraph, MCP) to push leads directly into a live **Agent Inbox Queue**.

---

## 2. Core Features to Build

### A. AI Agent Webhook API & Hybrid Payload Parser (`server.ts`)
- **`POST /api/v1/leads/ingest`**:
  - Accepts **Hybrid Payloads**:
    - **Structured JSON**: Direct property attributes (`address`, `city`, `state`, `askingPrice`, `dom`, `underlyingDebt`, `contactName`, `contactPhone`, etc.) + optional `agentMetadata` (`agentName`, `agentType`, `confidenceScore`, `callTranscript`, `detectedSignals`, `recommendedStructure`).
    - **Unstructured Raw Text / Voice Transcripts**: If `rawText` or `callTranscript` is provided with missing property fields, the endpoint automatically invokes Gemini (`gemini-3-flash-preview` with heuristic fallback) to extract structured property facts, seller motivation, underlying debt, and unknown questions to ask.
- **`GET /api/v1/leads/queue` & `PATCH /api/v1/leads/:id/status`**:
  - Maintains a live server-side queue of inbound AI-dispatched leads so the frontend can poll or fetch newly arrived leads, mark them as **Claimed / Loaded**, or dismiss them.
  - Pre-seeds 2 realistic inbound AI agent leads (one from an **MLS Creative Terms Scraper Agent** and one from an **Outbound AI Voice Qualifier Agent** with a pre-call transcript) so reps can immediately test the workflow.

### B. Agent Inbox Queue & Webhook Integration Hub (`src/components/AgentInboxDrawer.tsx`)
- **Top Utility Bar Trigger**:
  - Adds an **AI Agent Inbox** button with an unread lead badge counter in the top command bar.
- **3-Tab Drawer Interface**:
  1. **Inbound Agent Queue**: Displays leads pushed by external AI agents, pre-scored with their Stage 2 Matrix Score (`Tier 1`, `Tier 2`, `Dead`), AI agent source badge, confidence score, extracted call transcript summary, and a **Load into Deal Desk** button that initializes a full 11-stage deal session (pre-populating Call 1 discovery notes and debt figures from the upstream AI agent).
  2. **Live Agent Payload Simulator**: Allows the user or developer to test sending either a **Structured JSON Agent Handoff** or a **Raw AI Voice Call Transcript** directly to `POST /api/v1/leads/ingest` and watch it land in the queue in real time.
  3. **Webhook & MCP Spec**: Displays the live endpoint URL (`https://.../api/v1/leads/ingest`), copyable `cURL` examples for both structured JSON and raw transcript payloads, and an OpenAPI / MCP tool definition ready to paste into another AI agent.

### C. Split-Screen Live Call Cockpit (`src/components/LiveCallCockpit.tsx`)
- **Instant Toggle in Top Command Bar & Call Stages**:
  - Adds a high-contrast **Live Call Cockpit** toggle button (`Shortcut: C`) in the top command bar so reps can launch the split-screen view at any point without losing their place.
- **Left Pane — Conversation & Discovery Engine**:
  - Switchable tabs for **Call 1 Fact-Finding Script**, **Objection Battlecards** (with instant keyword filter for commission protection, due-on-sale, balloon pushback, etc.), **Stage 6 Seller Questionnaire**, and **Call 2 Precedent & Scarcity Pitch**.
  - Live editable **Discovery Bar** for `Discovered Debt Payoff ($)`, `Seller Motivation / Why Selling`, and `Condition Notes`—updating the underwriting score and capital stack in real time as the seller speaks.
  - Inline **AI Agent Handoff Brief** banner (when the lead originated from an upstream AI agent) showing the upstream transcript summary and flagged unknowns to verify.
- **Right Pane — Real-Time Stack & Reverse Counter-Offer Underwriter**:
  - Live interactive sliders and numeric inputs for **Purchase Price**, **Down Payment ($ / %)**, **Monthly Payment**, **Interest Rate**, and **Balloon Term**.
  - **Quick Counter-Offer Presets**: One-click buttons to test seller counter-offers (*"Match Seller Monthly Ask"*, *"Max 10% Down Guardrail"*, *"Stretch to 7-Yr Balloon"*, *"Hit 12.0% CoC Hurdle"*).
  - Live **12% Cash-on-Cash Hurdle Gauge**, **Net to Seller vs. Traditional Agent Sale Comparison**, and a one-click **"Lock Terms & Jump to LOI (Stage 9)"** action.

---

## 3. Architecture & File Changes
- **`src/types/deal.ts`**: Add `AgentIntakeMetadata` (`sourceAgentName`, `sourceAgentType`, `ingestedAt`, `confidenceScore`, `transcriptSummary`, `rawTranscript`, `extractedSignals`) to `FullDealSession` and define `InboundAgentLead`.
- **`server.ts`**: Implement `POST /api/v1/leads/ingest`, `GET /api/v1/leads/queue`, and `PATCH /api/v1/leads/:id` with hybrid JSON + Gemini transcript extraction and pre-seeded AI agent leads.
- **`src/services/dealStore.ts`**: Update `createInitialSession` and `resetWithNewListing` to accept optional `AgentIntakeMetadata` and pre-fill Stage 5 Call 1 discovery notes, discovered debt, and sticky notes from the upstream AI agent. Also maintain a multi-deal recent history list so switching leads never loses work on a prior deal.
- **`src/components/LiveCallCockpit.tsx`**: Build the split-screen Live Call Cockpit combining scripts, objection battlecards, questionnaire, and real-time stack sliders.
- **`src/components/AgentInboxDrawer.tsx`**: Build the slide-over drawer for managing incoming AI agent leads, inspecting webhook specs, and running the live payload simulator.
- **`src/App.tsx`**: Integrate the **Live Call Cockpit** mode toggle, **AI Agent Inbox** drawer button with live badge count, and multi-deal switcher in the top terminal header.

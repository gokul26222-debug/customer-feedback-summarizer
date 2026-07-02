# Customer Feedback Summarizer

## Goal

Build a free-resource MVP for product managers that reduces manual feedback triage. The tool should take ticket history and new customer feedback, group it into product themes, detect pain points and feature requests, match similar past tickets, rank urgency, and produce a PM-ready summary.

## First Principle

The first version should not depend on paid APIs. It should prove workflow value before adding AI, database storage, or third-party integrations.

## MVP Scope

### Inputs

- Ticket history CSV upload
- New feedback pasted into a text area
- Optional sample data for demo/testing

### Processing

- Parse CSV locally in the browser
- Split pasted feedback into individual feedback items
- Classify each item by type:
  - bug
  - performance
  - feature request
  - UX issue
  - pricing
  - support
  - general feedback
- Detect product theme using keyword rules
- Match new feedback against historical tickets using token similarity
- Score urgency using business and product signals

### Outputs

- Executive summary
- Top themes ranked by urgency
- Related historical tickets
- Suggested new tickets
- Markdown export

## Data Model

### Ticket History CSV

Recommended columns:

```csv
date,customer,segment,source,feedback_text,ticket_id,status,priority,revenue_impact
```

Minimum required column:

```csv
feedback_text
```

The MVP should be forgiving with names. These fields can also work:

- `feedback`
- `description`
- `body`
- `text`
- `summary`

### Feedback Item

```json
{
  "id": "FB-001",
  "text": "Export fails for large reports",
  "customer": "Acme",
  "segment": "Enterprise",
  "source": "Support",
  "type": "bug",
  "theme": "Reporting and exports",
  "severity": "high",
  "matchedTicketId": "BUG-124",
  "similarity": 0.82,
  "urgencyScore": 88
}
```

### Theme Group

```json
{
  "theme": "Reporting and exports",
  "typeCounts": {
    "bug": 4,
    "feature_request": 2
  },
  "customerCount": 5,
  "enterpriseMentions": 2,
  "matchedTicketCount": 3,
  "urgencyScore": 91,
  "recommendedAction": "Prioritize current export reliability work and add scheduled export discovery."
}
```

## Classification Rules

### Bug

Keywords:

- error
- fails
- broken
- bug
- crash
- incorrect
- not working

### Performance

Keywords:

- slow
- timeout
- takes forever
- latency
- delay
- loading

### Feature Request

Keywords:

- need
- want
- request
- add
- support
- ability
- can we
- missing

### UX Issue

Keywords:

- confusing
- hard to use
- unclear
- difficult
- cannot find
- too many clicks

### Pricing

Keywords:

- expensive
- price
- pricing
- plan
- billing
- cost

## Theme Rules

Initial themes:

- Reporting and exports
- Dashboard and analytics
- Integrations
- Permissions and admin
- Onboarding and usability
- Billing and pricing
- Reliability and performance
- Search and filtering
- Notifications
- Other

The MVP uses keyword mapping. Later versions can replace this with embeddings or a local model.

## Urgency Score

Simple scoring formula:

```text
score =
  theme mention count * 12
  + enterprise mentions * 10
  + high severity mentions * 15
  + historical matches * 8
  + open/in-progress ticket matches * 6
  + feature request count * 4
```

Cap at 100.

Priority bands:

- 80-100: High
- 50-79: Medium
- 0-49: Low

## Matching Logic

For each new feedback item:

1. Normalize text
2. Remove common stop words
3. Convert to tokens
4. Compare against historical ticket tokens
5. Score similarity using Jaccard overlap
6. Attach the best match if similarity is above threshold

MVP threshold:

```text
0.22
```

This is intentionally low because customer language is often messy. The UI should show similarity so the PM can judge.

## Product Workflow

1. PM exports recent tickets from Zendesk/Jira/Linear as CSV.
2. PM uploads the CSV.
3. PM pastes fresh feedback from calls, reviews, surveys, or support notes.
4. Tool analyzes locally.
5. PM reviews top themes, matches, and suggested tickets.
6. PM exports a markdown summary for Slack, Notion, Jira, or an internal update.

## Dashboard Design

The dashboard should answer five PM questions quickly:

1. What is the biggest customer pain right now?
2. Is this new, duplicate, or already in progress?
3. How confident are we in this pattern?
4. What evidence supports it?
5. What should I do next?

### Primary Widgets

- KPI strip:
  - feedback analyzed
  - historical tickets loaded
  - themes detected
  - matched duplicates
- Decision dashboard:
  - top ranked themes
  - priority
  - confidence
  - evidence count
  - recommended next action
- Theme table:
  - type mix
  - urgency score
  - confidence score
  - history matches
- Suggested tickets:
  - candidate issue title
  - priority
  - reason
- Evidence table:
  - original feedback
  - detected type
  - detected theme
  - matched ticket
  - similarity
- Export:
  - Markdown summary for Slack, Notion, Jira, Linear, or email

## Connector Strategy

The product should start with CSV and paste, then add connectors after the core analysis is trusted.

### Phase 1: Manual Import

Use this first because it is free, fast, and privacy-friendly.

- CSV upload from Jira, Linear, Zendesk, Intercom, HubSpot, or support tools
- Paste from Slack, Gmail, sales notes, call notes, reviews, or surveys
- Markdown export

This phase needs no OAuth, backend, database, or paid API.

### Phase 2: Read-Only Connectors

Add read-only import before write-back. This lowers risk and keeps the product focused on analysis.

Recommended connector order:

1. Jira or Linear
2. Slack
3. Zendesk or Intercom
4. Gmail
5. HubSpot or Salesforce

### Phase 3: Write-Back

Only after users trust the results:

- create Jira/Linear tickets
- attach evidence to existing tickets
- post stakeholder summary to Slack
- create a Notion page
- email weekly digest

Write-back actions should require explicit user confirmation.

## Connector Architecture

Production connectors should use a backend service. A local-only browser app should not hold long-lived OAuth secrets.

```text
External tools
  -> OAuth consent
  -> Connector service
  -> Normalization pipeline
  -> Feedback store
  -> Pattern engine
  -> PM dashboard
```

### Normalized Feedback Schema

Every connector should map external data into one common shape:

```json
{
  "external_id": "JIRA-123",
  "source": "jira",
  "source_url": "https://example.atlassian.net/browse/JIRA-123",
  "created_at": "2026-06-20",
  "author": "customer or internal reporter",
  "customer": "Acme",
  "segment": "Enterprise",
  "text": "Export fails for large reports",
  "status": "Open",
  "priority": "High",
  "labels": ["export", "bug"],
  "metadata": {
    "project": "Product",
    "assignee": "PM name"
  }
}
```

### Jira / Linear

Use for:

- historical tickets
- bug reports
- feature requests
- status and priority
- linking suggested work back to existing tickets

MVP connector mode:

- import issues by project, label, or date range
- normalize title + description + comments
- match feedback to existing tickets

Later:

- create candidate tickets
- attach evidence
- update labels

### Slack

Use for:

- customer escalations
- sales/customer-success notes
- internal support discussions

MVP connector mode:

- user selects specific channels
- import messages containing configured keywords or emoji reactions
- ignore private channels unless explicitly approved

Recommended Slack pattern:

- create a `#customer-feedback` or `#product-feedback` channel
- ask teams to forward feedback there
- import only that channel first

This keeps the privacy and noise problem manageable.

### Gmail

Use for:

- customer emails
- forwarded feedback
- sales/support conversations

MVP connector mode:

- read only emails with a specific label, for example `Product Feedback`
- import subject, body excerpt, sender domain, and date
- avoid full mailbox ingestion

Do not start with broad Gmail access. It creates privacy, trust, and compliance issues too early.

### Zendesk / Intercom

Use for:

- support tickets
- customer chats
- conversation volume
- issue severity

MVP connector mode:

- import tickets/conversations by tag or date range
- use ticket status, priority, and tags as scoring signals

### Connector Safety Rules

- Start read-only
- Let users select source, project/channel/label, and date range
- Store minimum required data
- Show exactly what was imported
- Allow deletion of imports
- Never post to Slack, create tickets, or email summaries without confirmation
- Redact sensitive data where possible

## Technical Architecture

### MVP

- Static HTML
- CSS
- Vanilla JavaScript
- Local browser processing
- No backend
- No database
- No paid API

### Future Production Architecture

- Frontend: React or Next.js
- Backend: FastAPI or Node.js
- Database: PostgreSQL
- Search: PostgreSQL full-text, pgvector, or Typesense
- Queue: background jobs for large imports
- Integrations: Jira, Linear, Zendesk, Intercom, Slack
- AI layer: optional OpenAI API, local model, or hybrid

### Recommended Production Services

- `web-app`: PM dashboard and import/export UI
- `api-service`: auth, projects, imports, feedback, themes
- `connector-service`: OAuth and external API sync
- `worker-service`: CSV parsing, normalization, scoring, matching
- `pattern-engine`: classification, theme detection, duplicate matching
- `evaluation-service`: benchmark sets, PM corrections, accuracy metrics

### Storage Tables

- `workspaces`
- `users`
- `sources`
- `imports`
- `feedback_items`
- `tickets`
- `theme_groups`
- `theme_evidence`
- `suggested_actions`
- `user_corrections`
- `benchmark_runs`

## Security and Privacy

MVP:

- Data stays in the browser
- No network calls
- No server storage

Production:

- Encrypt customer data at rest
- Use tenant isolation
- Add role-based access
- Redact PII where possible
- Maintain import audit logs
- Allow data deletion

## Build Milestones

### Milestone 1: Static MVP

- CSV upload
- Paste feedback
- Rule classification
- Ticket matching
- Urgency scoring
- Summary dashboard
- Markdown export

### Milestone 2: Better PM Workflow

- Editable themes
- Custom keywords
- Filter by segment/source
- Save local sessions
- Export suggested Jira stories

### Milestone 3: Integrations

- Jira import/export
- Zendesk import
- Intercom import
- Slack summary

### Milestone 4: AI Upgrade

- Semantic clustering
- Better summaries
- Duplicate detection
- Sentiment and churn-risk detection
- Auto-generated PRDs and tickets

## MVP Success Criteria

The MVP is successful if a PM can:

- reduce feedback triage time by at least 50%
- identify top themes in under 5 minutes
- discover duplicates against ticket history
- create a stakeholder summary without manually rereading every ticket

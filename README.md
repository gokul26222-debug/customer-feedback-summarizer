# Customer Feedback Summarizer

A free, local-first MVP for product managers to turn customer feedback and ticket history into prioritized product themes, related tickets, suggested actions, and Markdown summaries.

## Run Locally

Open this file in your browser:

```text
outputs/customer-feedback-summarizer.html
```

No server, API key, or database is required.

## Run Tests

```powershell
node tests/app.test.js
```

## What It Does

- Upload ticket history as CSV
- Paste new customer feedback
- Detect feedback type and product theme
- Match feedback against existing tickets
- Score urgency
- Show a PM decision dashboard
- Export a Markdown summary

## Files

- `outputs/customer-feedback-summarizer.html` - working prototype
- `outputs/sample-ticket-history.csv` - sample data
- `outputs/pm-feedback-summarizer-architecture.md` - architecture and connector plan

## Recommended CSV Columns

```csv
date,customer,segment,source,feedback_text,ticket_id,status,priority,revenue_impact
```

Minimum required column:

```csv
feedback_text
```

## Connector Plan

The MVP starts with CSV and pasted text. Future versions can add read-only connectors for Jira, Linear, Slack, Gmail, Zendesk, and Intercom, then add write-back actions after users trust the analysis.

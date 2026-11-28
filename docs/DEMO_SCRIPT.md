# SpendDesk demo script (2 minutes)

1. Sign in at `/login` with `demo@spenddesk.app` and `Demo@12345` (or the configured `DEMO_PASSWORD`).
2. In a fresh Claude chat connected to SpendDesk, say: “Add a claim for Priya: client dinner at Toit, 6,200 INR yesterday.” The meal policy should flag it for a manager note.
3. Open the new request in the dashboard, correct details if needed, add the manager note, and approve it.
4. Ask Claude to log a vendor invoice with line items. The server checks that line items plus tax match the total.
5. Ask “How much meal budget is left?” to demonstrate budget lookup when a matching budget has been configured.
6. Open the request’s public status link.
7. Ask “Summarize this month’s spend by type.”

SpendDesk tracks decisions and status only. It does not pay invoices or issue cards.

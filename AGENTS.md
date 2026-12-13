<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Architecture

- Keep household values and language preferences in browser `localStorage`; the imported planner has no shared database or user accounts, so adding a backend would change its data model without a source requirement.
- The bill estimate prints via `window.print()` with a print-only `PrintReport`; screens use `print:hidden`. Why: no PDF library or external service needed.
- Every dictionary in `src/i18n` is typed `Dict`, so a new key must be added to all nine languages or the typecheck fails.
- Calculate progressive tariffs and savings through the shared energy helpers; slab savings are the difference between whole-household bills, and individual appliance rupee estimates remain flat-rate only to avoid misleading allocations.
- Apply the saved or device theme after hydration in the shared shell, and override print-report tokens to monochrome so theme choice never affects printed readability.

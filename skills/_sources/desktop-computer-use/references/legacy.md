# Older desktop servers

Use the exact tool list and schema of this connection. Omit unsupported fields including `view`, `after`, `wait_ms`, `wait_for`, `automation_ids`, `include_focused_text` and `refresh_title`. For a count-only server no application is targetable.

- If `list_apps` exists, use an application reference for discovery and switching. Otherwise use the configured single app. Re-list after launch, a title change or `RELIST_WINDOWS`.
- Call `get_window_state` with only `window_ref` for UIA. In 0.3.1 this does not capture an image. Use the latest observation for one action. Re-read before the next operation.
- For Calculator, find the exact enabled digit, operator and equals controls by `automation_id` at each read. Call `click` with its current `element_index`. Verify the expression and result at the end. Do not attach screenshots to these reads.
- For ordinary edit controls verify keyboard focus and use one `type_text` per chunk. Never replay after a title change without checking what was entered.
- Use screenshot-based clicks only when needed and actually available. If an old server lacks batch support, explain that upgrading just the Skill cannot add the missing MCP tool.

# Desktop MCP 0.4 examples

Replace all example references with the current server's values. Do not type example content into a user's document.

## Calculator

Search `list_apps` for `calculator`. The packaged Windows app may be hosted by ApplicationFrameHost. Check the returned application identity and title. Preserve unfinished calculations. Only clear existing work when authorized.

Read an unfiltered compact view first to verify Standard mode, the current expression, display and available controls. If `switch_app` already returned that state, use it directly.

```json
{"window_ref":"W","view":"compact"}
```

If these buttons are present, enabled and list `click`, the display is clear and `foreground` is true, send one `execute_actions` for the example 12345 × 67.

```json
{
  "observation":"O",
  "actions":[
    {"automation_id":"num1Button"},{"automation_id":"num2Button"},
    {"automation_id":"num3Button"},{"automation_id":"num4Button"},
    {"automation_id":"num5Button"},{"automation_id":"multiplyButton"},
    {"automation_id":"num6Button"},{"automation_id":"num7Button"},
    {"automation_id":"equalButton"}
  ],
  "after":{"view":"compact","automation_ids":["CalculatorExpression","CalculatorResults"]}
}
```

Check `submitted_count` and the two controls under `state.elements`. The displayed result for this example should be 827115. Ignore localized labels and digit grouping, preserving signs and decimal separators. A stale or still-changing display calls for a **read**, never an automatic repeat. In a truncated tree, use the actual observed indices in the same batch or inspect the correct window again.

Alternative for an input-enabled server with reliable keyboard focus and a verified Calculator, chosen **before** sending anything. The numeric sequence only accepts 0–9, `+`, `-`, `*`, `/`, `.`, the named operators Add, Subtract, Multiply, Divide, Decimal, and final Enter or equals. Never assume Unicode text insertion will drive Calculator's shortcut handlers.

```json
{"observation":"O","actions":[{"key":"1"},{"key":"2"},{"key":"3"},{"key":"4"},{"key":"5"},{"key":"Multiply"},{"key":"6"},{"key":"7"},{"key":"Enter"}],"after":{"automation_ids":["CalculatorExpression","CalculatorResults"]}}
```

## Editor

Preserve existing documents. For a new document prefer the visible New Tab button, or a shortcut verified for that app. `Ctrl+N` may open a separate window or a save prompt. Never discard or overwrite an existing draft. Stop at a save prompt. For a new window, use `list_windows` with the app reference and reselect the new target. `refresh_title` only follows the same window. Check the selected document, blank content, editor focus and `keyboard_ready`. If focus did not transfer, focus that verified editor in a separate step and recheck. Do not read the old document's contents to test focus.

After checking the destination, send the whole requested line in one `type_text`. For a non-sensitive, user-authorized text check with `focusedText:true`, use `after:{"view":"focused","include_focused_text":true}`. The returned `focused_text.text` is a prefix of up to 1024 UTF-16 units. `focused_text.selected` covers up to 512 units of a single selection. Check truncation flags. If the title changed, use `refresh_title:true` on a new read and confirm it is still the intended document. If UIA lacks the needed evidence, a permitted screenshot of that window can verify it. Leave the document unsaved unless requested otherwise.

For separate ordinary form fields that expose `set_value`, a batch looks like this. The sample numbers are indices from a hypothetical prior observation.

```json
{"observation":"O","actions":[{"element_index":12,"value":"Example A"},{"element_index":17,"value":"Example B"}],"after":{"view":"interactive"}}
```

Each field must accept and immediately read back its value. Stop if changing one field triggers a dialog, focus transfer, navigation or unexpected validation. Check submit separately.

## Visual targets

On 0.5, a screenshot with UIA can include `bounds` for visible controls in returned PNG pixels. Prefer the control's listed action when available. If the task needs fine visual detail, use a second, smaller image region. The `region` input is measured in **original, unscaled window pixels**, from the upper left. Read `image.window_width`, `image.window_height` and the current `image.region` before choosing it. Convert a source PNG position via `region.x + x * region.width / image.width` and the equivalent for y. Round the outer crop edges outwards and keep the crop in bounds.

```json
{"window_ref":"W","include_screenshot":true,"region":{"x":80,"y":140,"width":76,"height":90}}
```

Send the next action in the returned **local PNG pixels**, with no offsets added. For a verified hover target use `hover` with the observation and integer x,y. Hover changes the desktop. Inspect any resulting menu or dialog before clicking, and acquire a new PNG for a coordinate click. A region reduces returned pixels. The UIA tree may still include controls outside that region. Request `include_text:false` for just pixels.

When UIA cannot identify the target, use `get_window_state` with `include_screenshot:true` and optionally `include_text:false` for pixels alone. The second MCP content block is a PNG. Pass integer x and y in that PNG's original pixel grid, origin upper left. Correct for viewer scaling. Never guess screen coordinates from an element's position in a list.

Use `click_at`, `drag` or `scroll` with this observation. Drag uses `to_x`, `to_y` and optional `duration_ms`. Scroll uses `steps` from −20 to 20 except zero, positive down or right. These actions require foreground and an unobscured point. Get a new image before the next coordinate action. Never reuse a frame after resizing. For `REDUCE_MAX_EDGE`, lower `max_edge` within 320–2048. Respect capture restrictions and do not act on blank or stale images.

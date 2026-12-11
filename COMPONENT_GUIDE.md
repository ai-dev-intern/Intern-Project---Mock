# Component guide

- Use `Button` for actions and `Button asChild` with a router link for navigation. Icon-only actions require an accessible label.
- Use `Dialog` for approval, deletion and modal workflows. The Radix primitive handles focus containment, Escape, and dialog semantics.
- Use `PageHeader`, `Card` and `CardHead` for page and section structure.
- Use `Field` to associate a visible label and optional hint with an input or select. Settings and Idea Bank use React Hook Form with Zod.
- Use `ResourceStatus` for asynchronous errors with retry and for loading skeletons. Use `Empty` to explain a genuinely empty result.
- Use `PlatformIcon`, `PlatformOptions`, `VersionEditor`, and `PlatformPreview` for platform identity, destination selection, editing, and rendering.
- Use `notify` or `notifyError` for completed asynchronous actions. Persistent resource errors should remain visible alongside any notification.
- Theme colors, surfaces, text, borders, and state colors are CSS variables in `src/styles/index.css`. Prefer tokens over new hard-coded values. Check both themes and keyboard focus when adding controls.

Platform content is rendered as React text with support for Markdown headings and emphasis. Uploaded preview images use local data URLs subject to a per-file size limit.

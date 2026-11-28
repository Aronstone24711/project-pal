# Reconcile GitHub Updates and Project Information

## Summary
The current app already contains the latest public GitHub feature commits. This update will preserve local Lovable-specific changes, make the app and project documentation accurately describe implemented behavior, and resolve the local blog type-check errors.

## Work
- Correct homepage explanations about photo scanning, AI-generated guidance, offline use, language coverage, weather visuals, and community posting so they match the code.
- Bring the selectable language list to 120 entries and correct an existing native-language spelling.
- Replace the generic README with a verified project overview; align the handover notes with current features and known limits.
- Add a local blog database type adapter in `src/lib/blog.ts`; leave generated integration types, migrations, auth, camera scanning, and edge functions untouched.

## Technical details
- GitHub `main` currently points to `635a412` (November 26, 2026). The local project already contains the public feature updates; only platform-specific integration/dependency differences remain.
- Offline lessons, board references, saved plans, workspace ideas, and the personal photo journal are local or cached. AI, weather, and community services need internet; community posts are text-only and profiles/drafts are private.
- Use the existing design tokens and components. Verify the preview and current build diagnostics after edits; do not overwrite local-only files from GitHub.
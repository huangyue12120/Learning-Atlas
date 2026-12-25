# Theory Reader Page

The theory reader at `/theory?theoryId=...` presents only nonempty reviewed Chinese theory documents whose source fingerprint matches the local theory submodule after synchronization with upstream `main`. Since v0.36.0, R0/R1 extends the v0.12.0 reference surface with continuous reading and isolated learning state; see ADR 0024. Theory notes, review-item collections, assessments, workspaces and tutor controls remain out of scope.

## Layout

Desktop uses a persistent chapter navigator beside one focused reading column. The navigator contains all 26 chapters and 139 target note links; the current note is uniquely highlighted. Text search matches Chinese titles, English source paths and chapter names. Status filtering offers all/readable Chinese/unread/started/understood/needs review. Matching chapters open during filtering and restore their previous expansion when filters clear; empty results are explicit. Chapter summaries count readable Chinese, explicitly understood and needs-review notes.

Below 1024px the navigator becomes a labelled modal drawer with a scrim, focus containment, inert background, Escape-key close behaviour and focus return to its trigger. Controls retain 44px touch targets. The article header shows the Chinese title, source path, reviewed status, and official English `main` source link. Any recorded revision is audit metadata only.

The body uses Source Serif 4 for prose, Atlas Sans SC for interface text, and DM Mono for code and source metadata. It supports stable heading anchors, a page table of contents, relative images, KaTeX formulas, Highlight.js code, code copy and Mermaid rendering. Mermaid rerenders with light/dark or system-theme changes; a rendering failure shows a clear message and the original diagram source. Images are real upstream assets served from the restricted read-only theory resource route.

## Reading and explicit state

Before the article contents, show browsing percentage, an explanation that browsing is not mastery, and independent “标记为已理解” / “标记为需复习” checkboxes. Only learner actions change these flags. Position saves after a short scroll pause, before adjacent navigation and on leaving the page; failures are visible with a retry control, and failed flag changes roll back their checkboxes.

Restore an unchanged document using its section anchor and relative offset, falling back to pixels. If the body fingerprint changed, restore only a surviving section's start or the top, and explain the fallback. An explicit URL anchor takes priority. Wait for document fonts, images and diagrams before restoring.

Previous/next controls at the article end follow catalog order across chapters and skip entries without readable Chinese; first/last boundaries are explicit and do not wrap. `[` / `]` work outside editable controls when the drawer is closed. Preserve the originating practice `lessonId` in all internal directory, pagination and keyboard links; reading theory never changes the practice continue target.

The homepage has a separate theory continue action and the same searchable state-aware directory. If the latest saved source is unreadable, link to its source-status page and keep its data visible rather than substituting another note.

## States and accessibility

Loading uses a two-column reader skeleton. Unknown content renders a safe error with retry and a link back to the theory directory. Stale, draft, archived, missing, empty or otherwise unpublished Chinese content renders an explicit source-status page without learning controls; retained personal records are not deleted. Maintain keyboard navigation, visible focus, readable formula/code/table overflow, alt text, light/dark token parity, and reduced-motion static behaviour. Verify desktop and 375px layouts, refresh/fresh-session restoration and browser back/forward navigation. After an upstream `main` update, a stale Chinese translation must not be shown until its SHA-256 is reviewed again.

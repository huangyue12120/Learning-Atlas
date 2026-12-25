# Theory Reader Page

The theory reader at `/theory?theoryId=...` presents only nonempty reviewed Chinese theory documents whose source fingerprint matches the local theory submodule after synchronization with upstream `main`. v0.36.0 added R0/R1 continuous reading and isolated state; v0.37.0 adds R2 notes/review, R3 tutoring and the R4 three-note assessment pilot; see ADR 0024. Theory workspaces and marimo remain out of scope.

## Layout

Desktop uses a persistent chapter navigator beside one focused reading column. The navigator contains all 26 chapters and 139 target note links; the current note is uniquely highlighted. Text search matches Chinese titles, English source paths and chapter names. Status filtering offers all/readable Chinese/unread/started/understood/needs review. Matching chapters open during filtering and restore their previous expansion when filters clear; empty results are explicit. Chapter summaries count readable Chinese, explicitly understood and needs-review notes.

Below 1024px the navigator becomes a labelled modal drawer with a scrim, focus containment, inert background, Escape-key close behaviour and focus return to its trigger. Controls retain 44px touch targets. The article header shows the Chinese title, source path, reviewed status, and official English `main` source link. Any recorded revision is audit metadata only.

The body uses Source Serif 4 for prose, Atlas Sans SC for interface text, and DM Mono for code and source metadata. It supports stable heading anchors, a page table of contents, relative images, KaTeX formulas, Highlight.js code, code copy and Mermaid rendering. Mermaid rerenders with light/dark or system-theme changes; a rendering failure shows a clear message and the original diagram source. Images are real upstream assets served from the restricted read-only theory resource route.

## Reading and explicit state

Before the article contents, show browsing percentage, an explanation that browsing is not mastery, and independent “标记为已理解” / “标记为需复习” checkboxes. Only learner actions change these flags. Position saves after a short scroll pause, before adjacent navigation and on leaving the page; failures are visible with a retry control, and failed flag changes roll back their checkboxes.

Restore an unchanged document using its section anchor and relative offset, falling back to pixels. If the body fingerprint changed, restore only a surviving section's start or the top, and explain the fallback. An explicit URL anchor takes priority. Wait for document fonts, images and diagrams before restoring.

Previous/next controls at the article end follow catalog order across chapters and skip entries without readable Chinese; first/last boundaries are explicit and do not wrap. `[` / `]` work outside editable controls when the drawer is closed. Preserve the originating practice `lessonId` in all internal directory, pagination and keyboard links; reading theory never changes the practice continue target.

The homepage has a separate theory continue action and the same searchable state-aware directory. If the latest saved source is unreadable, link to its source-status page and keep its data visible rather than substituting another note.

## Personal learning tools

The header offers a learner-opened “学习工具” toggle. At 1280px and above, a resizable right panel remains beside the reading column (280–560px; pointer or separator arrow/Home/End controls). Below 1280px, it is a labelled modal bottom drawer with a scrim, inert reader/navigation/header, contained keyboard focus, Escape close and focus return to the toggle. It never opens automatically or replaces the practice assistant.

Tabs separate notes, confirmed review items and tutoring. A shared section selector uses stable rendered heading anchors, including the article title. Notes and review items link back to their section when it still exists. Save text drafts after a short pause, restore on refresh/fresh session, and flush before internal navigation. Use separate live regions for action outcomes and draft-save outcomes, so a delayed autosave cannot hide a tutor failure or cancellation. Failed saves keep inputs intact.

Saved notes, confirmed review items and tutor messages are scoped to canonical `theoryId`, never the originating practice `lessonId`. Delete actions and clearing a conversation expose a 60-second undo control. Review resolution does not mark the note understood. The notes tab offers JSON/Markdown export and explicitly confirmed JSON import; successful import supports whole-import undo until a newer learner-data write. Model settings and private workspaces are excluded.

When a body fingerprint changes, show a warning without restoring old text or choice drafts. Keep saved records visible with a stale label and only link to surviving sections. If only the assessment changes, retain text drafts but clear old choices. Do not silently promote retained data into valid evidence.

## Theory tutor

The tutor shares compatible-model configuration but keeps independent theory history and question drafts. Identify the current source and section, and explain that only the selected/following section excerpt (at most 6000 characters) is sent as evidence. Default to a diagnostic question and minimal hint; the separate “需要完整解释” action explicitly requests a full explanation.

Stream into a transient live region with a stop control. Save only a complete user/assistant pair. Cancellation, failures, malformed or truncated replies and source changes preserve the question draft and do not leave half a conversation. Clearing history requires confirmation and supports undo. “确认卡点并加入待复习…” moves to the review form for learner wording and confirmation; it does not save an assistant's inferred misconception automatically.

## Assessment pilot

Only vector spaces, optimisation and sampling currently publish independent reviewed theory quizzes, each with three questions and one ungraded pre-reading prediction. Other readable notes explicitly state that no independent assessment is available; body self-check exercises are not scored quizzes.

Restore prediction/answer drafts only while both body and quiz fingerprints match. Missing answers focus the first incomplete question; submission shows score, selected/correct options, explanation and the approved section quote. Evidence links focus and highlight a matching paragraph, code block or table cell inside the real theory body, with a section fallback. Incorrect answers can be explicitly added to theory review, once per current question/anchor. History, reset and result replay never imply mastery. Changed quizzes keep stale historical scores without replaying obsolete answers.

## States and accessibility

Loading uses a two-column reader skeleton. Unknown content renders a safe error with retry and a link back to the theory directory. Stale, draft, archived, missing, empty or otherwise unpublished Chinese content renders an explicit source-status page without learning controls; retained personal records are not deleted. Maintain keyboard navigation, visible focus, readable formula/code/table overflow, alt text, light/dark token parity, and reduced-motion static behaviour. Verify desktop and 375px layouts, refresh/fresh-session restoration and browser back/forward navigation. After an upstream `main` update, a stale Chinese translation must not be shown until its SHA-256 is reviewed again.

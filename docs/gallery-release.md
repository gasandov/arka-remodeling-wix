# Project gallery release — November 30, 2026

Published to the existing ARKA site, ID `538a1f6a-682c-4bda-8ff2-985e0b90f8e1`.

Projects now use Gallery for the full photo set and Project Highlights for curated comparisons. The Gallery order controls the five additional preview photos, after excluding both sides of every displayed highlight. The separate Gallery page contains every unique Gallery image in order. A project without highlights uses its main image (or first Gallery photo) as the carousel image, so that image is excluded from the additional preview.

The migration appended After Photos to existing Gallery values and deduplicated by Wix media identity. Gallery counts are 8 for Test Karen, 12 for Bathroom Remodeling (`bathroom-remodeling-s`), 4 for Bathroom Remodeling (`bathroom-remodeling`), and 145 for Home Addition. The Before Photos and After Photos fields were removed only after gallery identity/order and unrelated-field checks passed. No Project Highlights records or Media Manager files were removed.

## Recovery

Local backups live in `.local-backups/2026-11-30/` (gitignored). `projects-cms.json` includes original item data and collection schema; `highlights-cms.json` includes the unchanged highlights and schema. `live-*.html`, `live-site.js` and `live-styles.css` contain the preceding public frontend. The other original HTML/JS/CSS copies contain the working tree as it was when this work began. Back up this folder separately if this checkout will be deleted.

To recover legacy fields, recreate `beforePhotos` and `afterPhotos` as `MEDIA_GALLERY` from the backed-up schema using the official Wix CMS collection recipe, then patch only those two item fields from `projects-cms.json`. Keep the populated Gallery field. Do not replace entire current items: that could undo subsequent owner edits. A frontend rollback uploads the corresponding previous files through Wix's merge upload; retain the new gallery page if any public links now use it.

## Validation

Run `node --test tests/media-and-reels.test.mjs`. Chrome checks against public Wix data verified the five-photo preview, full-gallery navigation (including all 145 Home Addition photos), comparison slider, modal keyboard/touch behavior, focus restoration, not-found routes, mobile overflow and the Instagram pre-authorization empty state. Existing pages remain static HTML with live CMS content; project and gallery metadata is updated client-side from the selected project.

The Instagram workflow requires the owner setup in [instagram-setup.md](instagram-setup.md). Without those credentials no initial reel sync or live embedded playback can be certified.

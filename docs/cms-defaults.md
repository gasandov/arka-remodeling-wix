# Automatic CMS defaults

After saving an item in Wix CMS, leave Slug or Order blank to have the **Fill missing CMS slugs and order** workflow populate them. It is scheduled at minutes **07, 22, 37 and 52 of every hour**, with a manual-run option under GitHub Actions. GitHub can delay scheduled runs, so this is not an immediate form default. Refresh the CMS after the run to see the saved values. The workflow runs on the repository's default branch and uses the existing `WIX_API_KEY` secret.

- **Projects:** Blank slugs come from the title; lowercase words are joined with hyphens, accents are normalized, and duplicates receive `-2`, `-3`, etc. Existing stored slugs remain stable after renaming a project. Projects missing a title are reported instead of receiving an invented slug.
- **Projects, Services, Team:** Blank Order gets the next integer after the collection's highest existing numeric order. Thus Services 1–7 makes the next service 8. Hidden items reserve their order too. Existing values, including gaps and manual overrides, are preserved.
- **Project Highlights:** Numbering is independent for each referenced project. A missing project reference is reported instead of guessed.
- **Multiple new items:** Creation date, then item ID, determines assignment order. The job reads all pages and patches only the missing fields. Repeat runs leave assigned values unchanged.
- **Links before assignment:** New projects use permanent `?id=<item-id>` links while waiting for a stored slug. Project and gallery pages continue accepting ID links after a slug is assigned. Existing slug links remain accepted.

For a non-mutating preview, use the workflow's **dry_run** input or run `node scripts/fill-cms-defaults.mjs --dry-run` with the Wix key provided privately through the environment. Do not put credentials in the repository or logs.

Runs are serialized with one concurrency group. Before writing a changed collection, the script re-reads its inventory and update timestamps. If it changed during the run, that collection is deferred to the next run. This reduces conflicts with owner edits; Wix field patches are not a transactional compare-and-set, so avoid editing the same fields while manually running the job. Failed requests or per-item errors fail the workflow visibly. No collection schema changes are involved.

Initial CMS and frontend backups are in `.local-backups/2026-12-01/` (gitignored). The supplied Principal.png is stored in Wix Media Manager and configured in Settings → Hero photos; it remains editable there. Small branding assets remain in `assets/` and are included by `python3 scripts/package-site.py /tmp/arka-site.zip`. That packager validates the logo/icon/favicon files before producing a merge-upload archive.

# Release process

- Use the existing `vX.Y.Z` tag format for every release.
- Give each GitHub Release the exact matching title `vX.Y.Z`; do not add the product name or other text to the title.
- A version tag is not a published release. Before tagging, add a `## X.Y.Z - YYYY-MM-DD` section to `CHANGELOG.md`: the publish workflow's `github-release` job creates the GitHub Release from that section and fails without it. If the job fails or is skipped, create the release yourself with the same title and notes.
- After publishing, verify the release appears in `gh release list`, has the matching tag and title, and is marked latest when it is the newest release.
- Start each changelog section with a one-sentence summary for users, then group entries under `### New`, `### Fixed` and `### Internal`, omitting empty groups. New and Fixed describe what users notice; Internal covers code, build and CI changes.

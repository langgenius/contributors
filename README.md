# Dify Contributor Plaza

Find your first contribution to [Dify](https://github.com/langgenius/dify), give it a face, and take your place in the plaza.

![The Dify Contributor Plaza with the GitHub lookup and a crowd of colorful 3D figures](docs/design/images/plaza.webp)

## Make a figure

Enter a GitHub username to see the earliest indexed public issue, pull request, or authored commit on Dify’s default branch. The result links to the original GitHub record. The idea comes from [OpenDAL’s contributor pages](https://opendal.apache.org/community/contributors/laipz8200/).

Mix five styles in each of nine categories, plus skin, hair, and outfit colors. Take the figure for a spin, join the current visit’s crowd, or share a link that opens with the same parts and colors. The studio is available in English, Simplified Chinese, and Japanese.

![The 3D studio with a lavender-haired figure wearing glasses and the accessory controls open](docs/design/images/studio.webp)

The X composer accepts the figure link. To attach an image to the post, download the PNG from the studio and upload it in X. The 80 mm STL includes a pedestal and opens in a 3D slicer as a single-color model.

<details>
<summary>See the Japanese mobile layout</summary>

<img src="docs/design/images/mobile.webp" width="390" alt="The Japanese mobile page with the GitHub lookup above the 3D crowd">

</details>

## Run locally

Use Node.js 24.

```sh
npm ci
npm run dev
npm test
npm run build
```

Local development uses GitHub’s public endpoints if a static index is unavailable. To build the index locally, set `GITHUB_TOKEN` in the environment and run `npm run index`.

## Deploy with GitHub Pages

1. In [repository Pages settings](https://github.com/langgenius/contributors/settings/pages), set **Build and deployment → Source** to **GitHub Actions**.
2. Merge to `main` or run [Contributor Plaza](https://github.com/langgenius/contributors/actions/workflows/pages.yml) on `main`. The workflow uses GitHub Actions’ built-in token, snapshots public contributions from `langgenius/dify`, and publishes the static build. Scheduled refreshes use the same workflow.
3. When the custom domain is ready, add it in Pages settings, set the DNS records GitHub specifies, and enable HTTPS. The build also works at the default project path.

The preview uses 126 sample figures. An optional public roster can be curated in [`data/claimed.json`](data/claimed.json). Each entry contains a GitHub `login` and its `figure` selections. Joining from the app is session-only, and a shared link restores the figure from the URL. There is no database or public signup endpoint.

## Design and assets

The complete design history is in [`docs/design/`](docs/design/).

| Version | Specification |
| --- | --- |
| 1 | [Contributor lookup and Dify palette](docs/design/01-foundation.md) |
| 2 | [3D plaza and public roster](docs/design/02-plaza.md) |
| 3 | [Modular figurine studio](docs/design/03-studio.md) |
| 4 | [Sharing, printing, and languages](docs/design/04-share-print.md) |
| 5 | [Crowd spotlight, responsive finish, and release](docs/design/05-release.md) |

The pictures show the built-in Three.js parts. The [Meshy asset plan](docs/design/mesh-parts.md) covers the 45 approved T2 jobs and the GLB import format. The connector timed out before returning a pilot task ID, so the pilot’s status is unknown and no generated GLBs have been imported. The five modeled selections per category work with the built-in geometry.

The Dify wordmark and `#0033FF` come from the supplied Dify Design Kit.

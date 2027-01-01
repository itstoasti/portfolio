# Dean Fields · App Shelf

Run `npm install` and `npm run dev`. Open the local address printed by Next.js.

## Import or archive a project

1. Use HTTPS or localhost for admin access. The editor uses a signed, secure, HTTP-only cookie for 30 days by default. Uncheck the option for a browser session lasting up to 12 hours. Lock clears the cookie on this device. Changing the password invalidates previous sessions. Open `/admin` and unlock the editor with `ADMIN_PASSWORD`. This server variable must be configured in the local environment or in the hosting project.
2. Paste a public App Store, Google Play, GitHub repository or HTTPS website link. Choose **Import** to build an unpublished draft. The importer reads the page once, without a separate AI key.
3. Review the title and description. Under **Page details and artwork**, check the extracted features, screenshots, icon and links. Store artwork stays hosted by the source. Supply your own images if those links expire or the source omits them. Plain websites default to **Website**. Choose **Web app** to show a launch button.
4. Choose **Add project**. The app gets a gallery tile, a landing page and a support form. In development, project changes only update the local files. On Vercel, saving writes to GitHub using the existing integration and triggers a rebuild. Keep secrets out of Git.

For an app on both stores, import one listing and add the other under **Page details and artwork**. Keep **Mobile app** selected. Fill in both **App Store URL** and **Google Play URL** to display both buttons on one landing page.

Use **Archive** or **Restore** beside a project to toggle its public badge. Active projects appear first in the gallery and editor. Each group follows the order in the catalog. Archived projects keep their links, page and support form. The Archived filter appears when at least one project has the tag.

Choose **Reorder** beside **Your projects**. Drag the handles or use the arrows within each group, then choose **Save order**. The four rows marked **Home** are the homepage lineup. **Cancel** discards the draft order.

## 3D shelf icons

In the editor, use **Generate 3D icon** after importing or entering an app name and description. Set the server variable `OPENAI_API_KEY` in `.env.local` or your hosting project's environment, then restart development or redeploy. Leave it unset for upload-only editing.

Each generation or regeneration makes one billable [OpenAI image edit](https://developers.openai.com/api/reference/resources/images/methods/edit) using `gpt-image-2.6-flare`. It sends the title, a short description, the shelf style reference and the public app icon when available. Importing, uploading artwork and viewing the site do not call OpenAI.

Review the preview, optionally uncheck **Match page colors**, then choose **Use this icon** and save the project. Only the chosen artwork is saved in `public/projects/`. **Use original** restores the original icon and palette. **Upload icon** accepts PNG, JPEG or WebP up to 3 MB.

## Edit the catalog directly

Each record in [projects.json](src/data/projects.json) generates a page at `/apps/<slug>` and a tile in [the gallery](src/app/projects/page.tsx). The home page shows the first four projects in gallery order.

1. Copy an existing record and change its title and unique slug. Keep the slug stable when renaming an app.
2. Add a category, a two-line headline, a short description, a section heading and a list of feature title and description pairs.
3. Put images in `public/projects/`. Use `iconSrc` for a square icon and `imageSrc` for a promotional banner. Remove the copied `icon` number and any old `screens`. A `screens` array of three portrait images with `src` and `alt` replaces the banner in the feature section.
4. Choose a palette of three CSS colors for the background, icon glow and accent. Use an accent that reads clearly on white.
5. Pick a platform and remove copied store and web links. Only add links you've verified.

| Platform | Gallery filters | Optional action fields |
| --- | --- | --- |
| `mobile` | Mobile | `playStore`, `appStore` |
| `both` | Mobile and Web | `playStore`, `appStore` |
| `web` | Web | `link` for the running web app |
| `website` | Web | None |

Run `npm run build` before publishing. Set `NEXT_PUBLIC_SITE_URL` to the public origin for canonical URLs and social previews. On Vercel it defaults to the production domain.

## App support

Every app has a support form at `/apps/<slug>#support`. Set the following server environment variables in `.env.local` or the hosting project, then restart development or rebuild the site.

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Resend API key with permission to send email |
| `SUPPORT_FROM_EMAIL` | Sender address on your verified Resend domain |

All email links and app support requests go to `apps@deanfieldz.com` via the shared contact address in `src/lib/catalog.ts`. Without both settings, the form opens a draft addressed to the public contact email. The visitor sends it in their email app. With both settings, the server uses [Resend](https://resend.com/docs/api-reference/emails/send-email) for direct delivery and sets Reply-To to the visitor’s email. The subject includes the app and topic. The API applies a per-instance limit of five requests per IP in five minutes.

## 📄 License

This project is open source and available under the MIT License.

---

⭐ Star this repo if you find it interesting!

## Analytics

Open **Analytics** after unlocking the project editor. The 7, 30 and 90 day periods include today, using UTC. Page views count page loads and client-side navigation. App clicks count links from the homepage, gallery and related projects. Link clicks count outbound store and web app buttons. These are events, so repeat clicks count and direct visits can add views without adding clicks. No tracking cookies, IP addresses or contact details are stored by these counters. Client-side events can be blocked or fabricated.

Development uses ignored daily files in `.analytics/`. For deployment, connect an Upstash Redis database and set server-only `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_URL` and `KV_REST_API_TOKEN`). Redeploy after setting variables. Production and preview use separate daily counters with a 91-day expiration. With no database configured, the deployed report shows a setup message. No historical data is imported.


Visit estimates use a tab-local timestamp in session storage. New tabs and gaps of 30 minutes between page views start visits. The dashboard groups entry pages, device types and referral categories without saving raw referrers. It counts each outbound click by destination and the first click per page view for click rate. Counts start when tracking is enabled and do not measure downloads.

Only the support server can increment sent or failed counters. Sent means Resend accepted the request. Drafts measure attempts to open an email client. These counters cannot verify delivery, count replies or read the mailbox.

## Agent access

See [the agent setup guide](scripts/agents/README.md) for the browser guide, OpenAPI definition and local MCP server.

## Landing pages and app documents

In Admin, choose Projects, Edit, then Landing page and artwork. Edit feature pairs, headlines, banners and platform links. Empty feature pairs are omitted on save. In Privacy policy and terms of use, choose Hidden, Host on this site (public plain text), or Link to another site (HTTPS) independently for each document. Hidden removes saved content. Hosted pages use `/apps/{slug}/privacy` and `/apps/{slug}/terms`. Keep the slug stable when sharing those URLs.

The authenticated MCP tool `update_landing_page` uses `PATCH /api/projects/add`. Send a slug and a changes object with only the fields you intend to edit. Arrays replace the previous array. Use `{"text":"…"}` or `{"url":"https://…"}` for privacy or terms and null to remove one. Published text is also in the public catalog. Production saves update GitHub and take effect after deployment.

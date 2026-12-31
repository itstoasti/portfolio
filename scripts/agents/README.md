# Connecting an agent

## Browser

Open the site’s `/llms.txt` for the navigation guide. Use `/admin` in a trusted browser session. An unlocked session has the same permissions as the owner. The analytics filter applies to the current browser profile and hostname. Signing in automatically excludes future visits, clicks and drafts unless that browser explicitly opts in. The preference lasts up to one year. Real support send results always count.

## Local MCP server

This is a stdio connector launched by an MCP client. It opens no network listener. Use Node 22 or newer. Install its dependencies with `npm ci --prefix scripts/agents` on a fresh checkout. The website must be running separately.

Use the adjacent `local.example.json` as a client configuration example. Merge the server entry with existing entries. The launcher reads only the admin password setting from the local development file for authentication and always targets the local server on port 4173. Adjust absolute paths if the project moves. Only register with clients you trust to operate the editor, including deleting projects.

For another machine, use the full path to `server.mjs` instead of `local.mjs` and provide `ADMIN_PASSWORD` through the client's secret environment and `PORTFOLIO_URL` as a trusted HTTPS site origin. Localhost on another PC refers to that PC. Do not send credentials to a plain HTTP LAN address. Restart the connector after changing credentials.

First try “List projects and show app clicks for the last seven days without making changes.” For an edit, read the latest project, merge the intended changes, and pass the full object with originalTitle. Preview icons return a temporary reference usable in the same connector process for the last eight previews. Image generation can incur charges. Sending support submits a real message when configured. The connector never retries writes.

## OpenAPI

Clients supporting OpenAPI 3.1 can import `/openapi.json`. Set the server to your trusted site origin and configure the admin header in a secret store. The published catalog is public. Use the authenticated catalog for edits. The LAN public preview only serves public pages and documentation. The editor and API require the admin server.

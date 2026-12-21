QuickTemp Mail - update notes

This update:
- Requests Mail.tm domain/account resources using application/ld+json.
- Sends the required seen:true merge-patch when marking a message as read.
- Shows clearer errors when the provider returns a non-JSON response.

Deployment:
Upload the contents of this ZIP as the static assets for the existing Cloudflare Worker.
Keep the asset directory set to /.
This does not add a backend or bypass Mail.tm browser CORS restrictions. If the browser still
shows "Failed to fetch", the provider may be rejecting cross-origin browser requests; do not
use a third-party proxy unless the provider explicitly permits it.

# Office order push

The admin layout advertises `/admin/manifest.webmanifest`, with a standalone launch into `/admin/orders`. Only the office uses the manifest. The no-cache `/admin-sw.js` has scope `/admin/`, displays server push payloads and opens validated local order links. It caches no authenticated pages or API responses.

The bell popover contains device-specific notification activation, test and unsubscribe controls. On iOS it explains Share → Add to Home Screen and opening SIYAG Office before requesting permission. Permission is requested only from a direct click. Public storefront users never get a subscription prompt. Authenticated API proxy routes are `GET push` and `POST push/subscription`, `push/test`, `push/unsubscribe`.

Deploy the paired API update first. It supplies the stable public VAPID key and stores device subscriptions. No private signing key is present in the browser or repository. API startup generates the keypair in encrypted integration settings. See API `docs/office-web-push.md` for persistence and delivery details.

After deployment, the owner must install the admin shortcut on iPhone, open it, sign in, open the bell and choose **تفعيل الإشعارات**, grant OS permission, then use **تجربة إشعار**. Provider acceptance is shown honestly; actual delivery is verified on the owner's device. Existing Focus and notification settings can suppress sound or presentation. The owner requested the order title «اوردر بيتزا جديد يا حموو», followed by customer name, products, sizes, quantities and total. OS previews may truncate long orders; tapping opens complete details.

Checks: `pnpm check` includes service worker payload/click-routing tests and verifies it never caches responses. `pnpm build` must also pass. Local browser review reached the protected login page; authenticated visual review and actual iPhone delivery require the user's session/device.

## Session renewal

Office sessions now renew automatically through an encrypted HttpOnly refresh credential (30-day idle window, 180-day maximum). Publish the paired API before the storefront and sign in once to obtain the new cookie. Expiring the browsing token does not revoke device push. Explicit logout, account/password/role revocation, and unsubscribing still revoke delivery. See `renewable-staff-sessions.md` in the API repository for the design, deployment and rollback details.

# Page polish log

One line per run: date, page, the numbers used, and the changes. Counts are approximate (the site is cookieless).

| Date | Page | PR | Numbers (PostHog 289357) | Changes |
|---|---|---|---|---|
| 2026-12-14 | `/guide/` | – | 2026-11-16 to 2026-12-14: 5 pageviews, 4 visitors (1 from localhost), 0 `guide_downloaded`, 0 guide signups. 2026-10-19 to 2026-11-16: 7 pageviews, 6 visitors, 2 `guide_downloaded`, 1 `workshop_booking_initiated` (navigation). No `newsletter_subscription_completed` with placement `guide` in the project's history. | Subscribe button amber; workshop line no longer says "next date TBA"; cover served as a 25 KB WebP with the right width and height. |
| 2026-12-21 | `/booked/` | #37 | 2026-11-23 to 2026-12-20: 0 pageviews, 0 `workshop_call_booked`; 2026-10-26 to 2026-11-22: 0 pageviews. No Cal.com bookings of the workshop call since 2026-11-23. Cal.com success redirect to `/booked/` is not set, so the page cannot be reached yet. 3 `workshop_booking_initiated` (hero) on `/` in the current window, 4 in the previous one. | Inline links underlined; one-pager and email clicks on the page send `one_pager_downloaded` and `contact_initiated` with placement `booked`. |

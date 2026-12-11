# Publishing from the dashboard

One click per platform, from `npm.cmd run dev` → Library. No paid posting service: the dashboard talks to the
YouTube Data API and to Meta's Graph API (v27.0) with your own app.

## What each button does

| Item | Source file | API | Visibility |
|---|---|---|---|
| YouTube video / Short | `video.mp4` / `short.mp4` | YouTube Data API (existing uploader) | always **private** |
| Instagram Reel | `short.mp4` | `graph.instagram.com/{ig}/media` (REELS, resumable) → rupload → poll → `media_publish` | public |
| Facebook Reel | `short.mp4` | `/{page}/video_reels` start → rupload → finish (PUBLISHED) | public |
| Facebook video | `video.mp4` | `graph-video.facebook.com/{page}/videos` (multipart) | public |
| Facebook picture post | any PNG/JPEG you pick (≤10 MB) | `/{page}/photos` (multipart, `published=true`) | public |

Instagram and Facebook posts need a confirmation dialog (watch the video, see the exact text, tick the box). The
server refuses a Meta post without `confirm: true` and the current fields hash (so text edited after the dialog
opened is never posted unseen).

## Safety

- Remote ids are written to `posts.json` before the bytes go up; a second press resumes (or reports "processing")
  instead of posting twice. Graph POSTs are never retried automatically.
- One job per item; the two YouTube items share a lock. Jobs run in the server process.
- Format checks (ffprobe) per platform; if a file breaks a fixable rule, a compliant copy is made in
  `output/<episode>/platform/<item>.mp4` (H.264, AAC 48 kHz, 9:16 padded for Reels, faststart).
- Tokens live only in `.env` (written by the Connect buttons); no API response ever includes them.
- Edits live in `output/<episode>/platforms.json`; "Reset to suggested" drops an edit.

## Setup (once)

Instagram and Facebook are connected separately, so the Instagram account never has to be linked to the Page.

**Instagram** (Instagram API with Instagram Login):
1. In the Instagram app, switch to a Creator or Business account.
2. developers.facebook.com → your app (Business) → add the Instagram product → API setup with Instagram login.
3. Generate access tokens → Add account (sign in to the channel's Instagram) → Generate token → copy it.
4. Dashboard → Connections → Instagram: paste it, press Connect Instagram. It is saved to `.env` as
   `INSTAGRAM_TOKEN`; the dashboard renews the 60-day token when it is a week old (on opening the Library or
   posting). Unused for ~60 days, it expires: paste a new one.

No redirect address is involved, because Instagram's sign-in does not redirect to `http://localhost`.

**Facebook Page** (Facebook Login):
1. In the same app add Facebook Login for Business; add the redirect URI shown on the Connections page
   (default `http://localhost:3000/api/meta/callback`).
2. Put `META_APP_ID` and `META_APP_SECRET` in `.env`, restart, press Connect Facebook.

Permissions: Facebook `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `business_management`;
Instagram `instagram_business_basic`, `instagram_business_content_publish` (granted when generating the token).

## Known risks

- While the Meta app is in Development mode, posts may be visible only to people with a role on the app; check
  the first post from a logged-out browser. Going Live can need a privacy policy URL or App Review.
- The Instagram cover can only be a frame offset (a custom image needs a public URL).
- The Facebook long-video endpoint is the least verified path; test it with one video first.

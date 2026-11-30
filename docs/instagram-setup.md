# Connect ARKA Instagram reels

The site reads the `latest` record in Wix CMS → Instagram Feed. A daily GitHub job publishes one complete snapshot containing at most five public reel permalinks, captions, dates and media IDs. Meta credentials never go into Wix CMS, site files, workflow artifacts or logs. The existing Google reviews job is unchanged.

## One-time owner setup

1. In the [Meta App Dashboard](https://developers.facebook.com/apps), create or select a Business app and add Instagram API with Instagram Login. Connect the professional account **@arkaremodeling** as an account you own/manage. Use Standard Access and request only `instagram_business_basic`. If the account is personal, convert it to Business or Creator first.
2. Under Instagram → API setup with Instagram business login, generate an account access token. Meta's App Dashboard tokens are long-lived (60 days). Record the generation time in UTC. This avoids adding an OAuth callback to the public site. Never paste the token into chat.
3. Obtain the `user_id` from the dashboard or the documented `/me?fields=user_id,username` request, executed privately. Confirm the username is `arkaremodeling`.
4. Open [repository Actions secrets](https://github.com/gasandov/arka-remodeling-wix/settings/secrets/actions). Add `INSTAGRAM_CREDENTIALS` containing this JSON with the actual token and actual generation time:
   ```json
   {"accessToken":"YOUR_LONG_LIVED_TOKEN","issuedAt":"YYYY-MM-DDTHH:mm:ss.sssZ"}
   ```
5. Create a fine-grained GitHub personal access token restricted to **gasandov/arka-remodeling-wix**, with repository **Secrets: read and write**. Save it as the Actions secret `INSTAGRAM_SECRET_WRITE_TOKEN`. Select an expiry appropriate for your maintenance schedule and renew it before it expires. The default workflow `GITHUB_TOKEN` cannot update repository secrets. This extra credential exists only to save refreshed Meta tokens securely.
6. Add the repository Actions variable `INSTAGRAM_USER_ID` with the numeric account ID. `WIX_API_KEY` already exists; its permissions must allow reading/writing the InstagramFeed CMS collection.
7. Run **Sync Instagram reels to Wix** manually from [Actions](https://github.com/gasandov/arka-remodeling-wix/actions). Confirm a successful run, five reels (or the available count), and playback/fallback links on the homepage and Projects page. The workflow must be on the default branch to run daily.

## Operation

The schedule is **14:37 UTC daily**, twenty minutes after Google reviews. GitHub scheduled jobs can be delayed. The job paginates media, chooses videos with `/reel/` permalinks (the `media_product_type` field is unavailable with Instagram Login), orders by publication date, then replaces the single feed snapshot. No website deployment is needed for new reels.

Tokens are refreshed after seven days, satisfying Meta's 24-hour minimum age. The token and its timestamp are saved together in the encrypted credential secret before syncing content. Authorization revoked or expired, API/network failures, repeated pagination cursors and malformed responses fail the job without replacing the previous snapshot. Monitor GitHub Actions failure notifications. If authorization expires/revokes, repeat token generation and replace `INSTAGRAM_CREDENTIALS`.

The public page always provides direct reel links alongside embeds, including when Instagram scripts, tracking protection or an Instagram setting prevent embedded playback. Before the first successful sync it shows the existing Instagram follow message.

References: [Meta setup and media reads](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/get-started), [Meta token lifecycle](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login), [GitHub secret command](https://cli.github.com/manual/gh_secret_set).

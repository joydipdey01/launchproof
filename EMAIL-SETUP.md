# Email codes (OTP) and keeping emails out of spam

## A. Make Supabase send a CODE, not a link
Supabase sends whatever is in the email template. A link is sent only if the template contains `{{ .ConfirmationURL }}`.
1. Supabase > **Authentication > Emails (Email Templates)**. Open each template, delete everything in the Body, paste the matching file from `supabase/email-templates/`, set the Subject from the matching `.subject.txt`, press **Save**:
   - Confirm sign up  = `1-confirm-signup.html`  (code sent when someone creates an account)
   - Reset password   = `3-reset-password.html`  (code sent by "Forgot password?". Needed!)
   - Magic Link       = `2-magic-link-login.html` (optional: the site no longer uses it, but keep it code-only)
   - Change email address = `4-change-email.html`
2. Do not leave lines such as `**Subject: ...**` inside the Body. That is plain text and shows up in the email.
3. **Authentication > Providers > Email**: Confirm email = ON, Email OTP Length = 6, Email OTP Expiration = 600.
4. Still getting a link? (a) you did not press Save, (b) the Magic Link template still has the link, (c) you are testing the OLD website. Use the new zip and restart `npm run dev` or redeploy on Vercel.

## B. Stop emails going to spam
Supabase's built-in sender is shared by thousands of projects, is limited to a few emails per hour and often lands in spam. Use your own SMTP sender.

**Option 1: Gmail SMTP (fastest, no domain needed, about 500 emails/day)**
1. Google Account > Security > turn on 2-Step Verification, then create an **App password** (name it "LaunchProof").
2. Supabase > **Authentication > Emails > SMTP Settings** (or Project Settings > Authentication): Enable custom SMTP.
   - Host `smtp.gmail.com`, Port `465`, Username = your full Gmail address, Password = the 16-letter app password
   - Sender email = the same Gmail address, Sender name = `LaunchProof`
3. Save, then sign up with another email to test.

**Option 2: your own domain (best, for a real launch)**
1. Create a free account on Resend (resend.com) or Brevo (brevo.com) and add your domain.
2. Add the DNS records they show you: **SPF, DKIM and DMARC** (this is what makes Gmail/Outlook trust you).
3. Put their SMTP details in Supabase SMTP Settings. Sender e.g. `no-reply@yourdomain.com`.
   - Resend: host `smtp.resend.com`, port 465, username `resend`, password = your API key
   - Brevo: host `smtp-relay.brevo.com`, port 587, username/password = your Brevo SMTP login and key
4. Then raise Authentication > Rate Limits (emails per hour) to what you need.

**Content tips (already applied in the templates):** subject contains the code, no links, no images, no ALL CAPS or "!!!", plain friendly text.
If your own test emails still land in spam the first time, open one and click **Not spam**: it teaches Gmail.
The sign-up screen also tells users to check Spam/Promotions.

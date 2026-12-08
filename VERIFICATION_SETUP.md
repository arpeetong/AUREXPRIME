# Turning on real verification codes

Out of the box the account verification works in **DEMO mode**: the 6-digit code is shown on screen and nothing is sent.
To send codes for real, fill in `verify-config.js`.

## Email codes (free) with EmailJS
1. Create a free account at https://www.emailjs.com and add an **Email Service** (Gmail works). Copy its **Service ID**.
2. Create an **Email Template**. In the template set:
   - **To Email:** `{{to_email}}`
   - **Subject:** `Your Aurex Prime verification code`
   - **Content:** `Hi {{to_name}}, your {{site_name}} verification code is {{code}}. It expires in {{minutes}} minutes. Never share this code.`
   Copy the **Template ID**.
3. In EmailJS open **Account > General** and copy your **Public Key**.
4. Paste the three values into `verify-config.js` (`serviceId`, `templateId`, `publicKey`). Save. Done: codes are now emailed and no longer shown on screen.

## SMS codes
A website alone cannot send SMS. Put `smsEndpoint` in `verify-config.js` pointing to a small server of yours that receives
`{ "phone": "09171234567", "message": "..." }` as JSON and forwards it to an SMS provider (Semaphore, Twilio, ...).
Until then the mobile-number step stays in demo mode.

## Good to know
- Verified email + mobile number are required to place an order at checkout, and the order must use those same details.
- This site keeps its data in the browser (localStorage), so verification is a customer-facing check, not a hard security barrier.
  For real security, send and check codes from a server.

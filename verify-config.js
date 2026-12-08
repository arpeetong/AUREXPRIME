/* Aurex Prime: account verification delivery settings.

   EMAIL  (free, works from a plain website): create an account at https://www.emailjs.com, then paste the three values below.
          The full step-by-step is in VERIFICATION_SETUP.md. Leave them empty and the site stays in DEMO mode
          (the code is shown on screen and no email is sent).

   SMS    A website alone cannot send SMS. Point smsEndpoint at a small server of yours that receives
          { phone, message } as JSON and forwards it to an SMS provider (Semaphore, Twilio, ...). Leave it empty to stay in DEMO mode. */
window.AUREX_VERIFY = {
  emailjs: {
    serviceId: '',    // e.g. 'service_abc123'
    templateId: '',   // e.g. 'template_xyz789'
    publicKey: ''     // e.g. 'AbCdEfGhIjKlMnOp'
  },
  smsEndpoint: '',    // e.g. 'https://your-server.example.com/send-sms'
  codeMinutes: 5      // how long a code stays valid
};

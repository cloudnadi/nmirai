/** What is left to do before admin can send. */
export const EmailSetup = () => (
  <div className="panel stack-16">
    <h2>Sending isn’t set up yet</h2>
    <p>You can write and save emails now. To send them:</p>
    <ol>
      <li>Create an account at <a href="https://resend.com">resend.com</a> and add your domain, <code>nmirai.com</code>. Resend shows the DNS records to add.</li>
      <li>In Resend, create an API key. In the Vercel project, save it as <code>RESEND_API_KEY</code>.</li>
      <li>Also set <code>EMAIL_FROM</code>, like <code>NMirai &lt;info@nmirai.com&gt;</code>. Add <code>EMAIL_REPLY_TO</code> if replies should go to another address.</li>
      <li>Redeploy.</li>
    </ol>
  </div>
);

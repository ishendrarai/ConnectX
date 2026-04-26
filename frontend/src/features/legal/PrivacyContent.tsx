import React from 'react'

const H3: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="font-semibold text-base mt-5 mb-1.5" style={{ color: 'var(--text-primary)' }}>{children}</h3>
)

const P: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p style={{ color: 'var(--text-secondary)' }}>{children}</p>
)

export const PrivacyContent: React.FC = () => (
  <>
    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
      Effective date: <strong>January 1, 2025</strong> &nbsp;|&nbsp; Last updated: <strong>April 1, 2025</strong>
    </p>

    <P>
      At ConnectX, your privacy is fundamental to everything we do. This Privacy Policy explains
      what information we collect, how we use it, and the choices you have over your data.
    </P>

    <H3>1. Information We Collect</H3>
    <P>
      <strong>Account information:</strong> When you register, we collect your name, username, email
      address, and hashed password. We never store plaintext passwords.
    </P>
    <P>
      <strong>Content you share:</strong> Posts, images, and profile information you publish on
      ConnectX are stored securely in our database.
    </P>
    <P>
      <strong>Usage data:</strong> We collect anonymised data about how you interact with the
      platform — pages visited, features used, and session duration — to improve the product.
    </P>
    <P>
      <strong>Cookies &amp; tokens:</strong> We use an HTTP-only cookie to store your refresh
      token. This cookie cannot be accessed by JavaScript, protecting you against XSS attacks.
    </P>

    <H3>2. How We Use Your Information</H3>
    <ul className="list-disc list-inside space-y-1" style={{ color: 'var(--text-secondary)' }}>
      <li>To authenticate you and keep your account secure.</li>
      <li>To personalise your feed and suggest relevant connections.</li>
      <li>To send real-time notifications via WebSocket.</li>
      <li>To detect and prevent abuse, spam, and security threats.</li>
      <li>To improve and develop new features based on aggregated usage patterns.</li>
    </ul>

    <H3>3. Data Sharing</H3>
    <P>
      We <strong>do not sell your personal data</strong> to third parties. We may share data with
      trusted service providers (e.g., hosting infrastructure) solely to operate the platform, under
      strict confidentiality agreements.
    </P>

    <H3>4. Data Retention</H3>
    <P>
      We retain your data for as long as your account is active. If you delete your account, we
      permanently delete your personal information within 30 days, except where we are legally
      required to retain it.
    </P>

    <H3>5. Security</H3>
    <P>
      ConnectX uses bcrypt (cost factor 12) for password hashing, HTTPS for all data in transit,
      and JWT tokens with short expiry windows. Our infrastructure is protected by firewalls, rate
      limiting, and NoSQL injection prevention.
    </P>

    <H3>6. Your Rights</H3>
    <ul className="list-disc list-inside space-y-1" style={{ color: 'var(--text-secondary)' }}>
      <li><strong>Access:</strong> Request a copy of the data we hold about you.</li>
      <li><strong>Correction:</strong> Update your profile information at any time via Settings.</li>
      <li><strong>Deletion:</strong> Request account deletion through our Contact page.</li>
      <li><strong>Portability:</strong> Export your posts and profile data in JSON format.</li>
    </ul>

    <H3>7. Children's Privacy</H3>
    <P>
      ConnectX is not directed at children under 13 years of age. We do not knowingly collect
      personal data from children under 13. If you believe a child has provided us data, please
      contact us immediately.
    </P>

    <H3>8. Changes to This Policy</H3>
    <P>
      We may update this Privacy Policy from time to time. We will notify you of significant
      changes via an in-app notification or email. Continued use of ConnectX after changes take
      effect constitutes acceptance of the updated policy.
    </P>

    <H3>9. Contact Us</H3>
    <P>
      For privacy-related requests, email us at{' '}
      <strong>privacy@connectx.io</strong> or use the Contact form.
    </P>
  </>
)

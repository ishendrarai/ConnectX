import React from 'react'

const H3: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="font-semibold text-base mt-5 mb-1.5" style={{ color: 'var(--text-primary)' }}>{children}</h3>
)

const P: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p style={{ color: 'var(--text-secondary)' }}>{children}</p>
)

export const TermsContent: React.FC = () => (
  <>
    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
      Effective date: <strong>January 1, 2025</strong> &nbsp;|&nbsp; Last updated: <strong>April 1, 2025</strong>
    </p>

    <P>
      Please read these Terms of Service carefully before using ConnectX. By creating an account
      or accessing the platform, you agree to be bound by these terms.
    </P>

    <H3>1. Acceptance of Terms</H3>
    <P>
      By accessing or using ConnectX, you confirm that you are at least 13 years of age, have read
      and understood these Terms, and agree to be bound by them. If you do not agree, do not use
      the platform.
    </P>

    <H3>2. Your Account</H3>
    <ul className="list-disc list-inside space-y-1" style={{ color: 'var(--text-secondary)' }}>
      <li>You are responsible for maintaining the confidentiality of your credentials.</li>
      <li>You must provide accurate and complete information during registration.</li>
      <li>One person may not maintain more than one account.</li>
      <li>You must notify us immediately of any unauthorised use of your account.</li>
    </ul>

    <H3>3. Acceptable Use</H3>
    <P>You agree not to use ConnectX to:</P>
    <ul className="list-disc list-inside space-y-1" style={{ color: 'var(--text-secondary)' }}>
      <li>Post content that is illegal, harmful, threatening, abusive, or harassing.</li>
      <li>Impersonate any person or entity, or misrepresent your affiliation.</li>
      <li>Upload or transmit malware, viruses, or any disruptive code.</li>
      <li>Scrape, crawl, or use automated tools to extract data from the platform.</li>
      <li>Spam, phish, or send unsolicited commercial communications.</li>
      <li>Attempt to gain unauthorised access to any part of the service.</li>
    </ul>

    <H3>4. Content You Post</H3>
    <P>
      You retain ownership of the content you post on ConnectX. By posting, you grant us a
      non-exclusive, royalty-free, worldwide licence to display, distribute, and store your content
      for the purpose of operating the platform.
    </P>
    <P>
      We reserve the right to remove content that violates these Terms without prior notice.
    </P>

    <H3>5. Intellectual Property</H3>
    <P>
      ConnectX and its original content, features, and functionality are owned by ConnectX Inc.
      and protected by international copyright, trademark, and other intellectual property laws.
    </P>

    <H3>6. Termination</H3>
    <P>
      We may suspend or permanently terminate your account at our discretion if you violate these
      Terms or engage in behaviour that is harmful to other users or to ConnectX. You may delete
      your account at any time by contacting support.
    </P>

    <H3>7. Disclaimer of Warranties</H3>
    <P>
      ConnectX is provided "as is" without warranties of any kind. We do not guarantee that the
      service will be uninterrupted, error-free, or free from viruses or other harmful components.
    </P>

    <H3>8. Limitation of Liability</H3>
    <P>
      To the maximum extent permitted by law, ConnectX shall not be liable for any indirect,
      incidental, special, consequential, or punitive damages arising out of or relating to your
      use of the platform.
    </P>

    <H3>9. Governing Law</H3>
    <P>
      These Terms are governed by the laws of the State of Delaware, USA, without regard to its
      conflict-of-law provisions.
    </P>

    <H3>10. Changes to Terms</H3>
    <P>
      We reserve the right to modify these Terms at any time. We will provide at least 14 days'
      notice of material changes via in-app notification or email. Continued use after changes
      take effect constitutes your acceptance.
    </P>

    <H3>11. Contact</H3>
    <P>
      Questions about these Terms? Email <strong>legal@connectx.io</strong> or use our Contact form.
    </P>
  </>
)

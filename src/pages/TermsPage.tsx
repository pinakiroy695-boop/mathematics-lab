import { Link } from '../app/router';

/**
 * Plain-language terms for Mathematics Lab.
 *
 * This document deliberately avoids inventing owner details, a legal
 * jurisdiction, a registered company or a support address. Everything the site
 * owner must supply is marked as a visible placeholder.
 */

export const TERMS_LAST_UPDATED = '22 November 2026';

const SECTIONS = [
  { id: 'introduction', title: '1. Introduction' },
  { id: 'acceptance', title: '2. Acceptance of Terms' },
  { id: 'purpose', title: '3. Purpose of the Website' },
  { id: 'content', title: '4. Educational Content' },
  { id: 'responsibilities', title: '5. User Responsibilities' },
  { id: 'ip', title: '6. Intellectual Property' },
  { id: 'availability', title: '7. Website Availability' },
  { id: 'accuracy', title: '8. Accuracy of Information' },
  { id: 'third-party', title: '9. Third-Party Services' },
  { id: 'liability', title: '10. Limitation of Liability' },
  { id: 'changes', title: '11. Changes to These Terms' },
  { id: 'contact', title: '12. Contact Information' },
];

function Placeholder({ children }: { children: string }) {
  return (
    <span className="legal-placeholder" title="To be completed by the site owner">
      [{children}]
    </span>
  );
}

export function TermsPage() {
  return (
    <>
      <header className="page-head">
        <div className="eyebrow"><span className="rule" /> Legal</div>
        <h1>Terms and Conditions</h1>
        <p>Read these terms before you use Mathematics Lab.</p>
        <p className="tiny muted legal-updated">
          Last updated: <time dateTime="2026-11-22">{TERMS_LAST_UPDATED}</time>
        </p>
      </header>

      <div className="legal-layout">
        <aside className="legal-toc" aria-label="Contents">
          <div className="eyebrow" style={{ marginBottom: 8 }}>Contents</div>
          <ol>
            {SECTIONS.map((section) => (
              <li key={section.id}>
                <a href={`#/terms`} onClick={(event) => {
                  event.preventDefault();
                  document.getElementById(section.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}>
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </aside>

        <article className="legal-doc">
          <div className="legal-notice">
            <strong>Please note</strong>
            <p>
              These terms are written in plain language for a small educational website. They have not been reviewed
              by a lawyer, and they are not legal advice. Items in square brackets are placeholders that the site
              owner must complete before relying on this page.
            </p>
          </div>

          <section id="introduction" aria-labelledby="introduction-title">
            <h2 id="introduction-title">1. Introduction</h2>
            <p>
              Mathematics Lab is an educational website that provides mathematics lessons, interactive
              demonstrations, worked examples and practice questions for Class 7 and Class 8 students following the
              ICSE syllabus.
            </p>
            <p>
              The website is operated by <Placeholder>site owner name</Placeholder>. By using the website, you accept
              the terms that apply to it. If you do not agree with them, please do not use the website.
            </p>
          </section>

          <section id="acceptance" aria-labelledby="acceptance-title">
            <h2 id="acceptance-title">2. Acceptance of Terms</h2>
            <p>
              Read and understand these terms before you use the platform. Using the website means you accept them.
              That includes reading a lesson, starting a practice session or taking a mock test.
            </p>
            <p>
              If you are a minor, please use the website with the knowledge and permission of a parent or guardian.
            </p>
          </section>

          <section id="purpose" aria-labelledby="purpose-title">
            <h2 id="purpose-title">3. Purpose of the Website</h2>
            <p>
              Mathematics Lab provides educational mathematics content, learning materials and practice activities. It
              is a study aid intended to support classroom learning and revision. It is not a school, an examining
              body or a substitute for a teacher.
            </p>
          </section>

          <section id="content" aria-labelledby="content-title">
            <h2 id="content-title">4. Educational Content</h2>
            <p>
              The website provides educational information for learning and revision. Explanations, examples,
              generated practice questions and worked solutions are provided in good faith to help you understand the
              syllabus.
            </p>
            <p>
              Check important academic requirements against your prescribed syllabus and school materials. That
              includes the exact syllabus, methods and notation your school expects. Where a school's method differs
              from the method shown here, follow your school's guidance.
            </p>
          </section>

          <section id="responsibilities" aria-labelledby="responsibilities-title">
            <h2 id="responsibilities-title">5. User Responsibilities</h2>
            <p>You agree to use the website lawfully and responsibly. In particular, you must not:</p>
            <ul>
              <li>attempt to damage, disrupt, overload or misuse the website or the services that host it;</li>
              <li>attempt to gain unauthorised access to restricted areas, systems or data;</li>
              <li>introduce malicious code, scrape the site aggressively or interfere with other visitors' use;</li>
              <li>copy, republish or redistribute the website's content as your own, except as permitted in section 6;</li>
              <li>use the website in a way that breaks any applicable law or regulation.</li>
            </ul>
            <p>
              You are responsible for keeping your own device, browser and any backup files you export safe.
            </p>
          </section>

          <section id="ip" aria-labelledby="ip-title">
            <h2 id="ip-title">6. Intellectual Property</h2>
            <p>
              The original content of Mathematics Lab belongs to the site owner or is used with permission. That
              covers the written lessons, the design and visual identity, the branding, and the practice question
              templates and explanations created for this site.
            </p>
            <p>
              You may read, study and print material for your own personal, non-commercial learning. You may not
              republish, sell or redistribute the material without permission.
            </p>
            <p>
              Some parts of the website rely on third-party software, fonts and typesetting libraries. Those remain the
              property of their respective owners and are governed by their own licences. This document does not claim
              ownership of material that belongs to others. Mathematical facts, formulas and standard syllabus
              terminology are not owned by anyone.
            </p>
          </section>

          <section id="availability" aria-labelledby="availability-title">
            <h2 id="availability-title">7. Website Availability</h2>
            <p>
              The website is provided as available. Maintenance, technical issues, hosting problems or updates may
              temporarily affect availability, and some features may change or be withdrawn.
            </p>
            <p>
              Mathematics Lab stores progress in your own browser. Because there is no account or cloud sync, clearing
              your browser's site data, changing device or changing browser will remove access to that progress. Export
              a backup if you need to keep it.
            </p>
          </section>

          <section id="accuracy" aria-labelledby="accuracy-title">
            <h2 id="accuracy-title">8. Accuracy of Information</h2>
            <p>
              Reasonable efforts are made to keep the educational content accurate and consistent with the intended
              syllabus. Even so, no guarantee is given that every answer, explanation or generated question is
              error-free. Practice questions are produced from templates and checked programmatically, and an
              occasional error is possible.
            </p>
            <p>
              If you think an answer or explanation is wrong, check it with your teacher or textbook before you rely
              on it.
            </p>
          </section>

          <section id="third-party" aria-labelledby="third-party-title">
            <h2 id="third-party-title">9. Third-Party Services</h2>
            <p>
              The website may use external services, such as hosting, fonts or a mathematics typesetting library.
              Where third-party services are used, they may have their own terms and privacy policies, and the site
              owner does not control them.
            </p>
            <p>
              This build does not include user accounts, payment processing or advertising. If any of those are added
              later, this section should be updated to name the services involved.
            </p>
          </section>

          <section id="liability" aria-labelledby="liability-title">
            <h2 id="liability-title">10. Limitation of Liability</h2>
            <p>
              The website is provided for educational purposes on an “as available” basis. To the extent permitted by
              applicable law, the site owner is not responsible for losses arising from reliance on educational
              content, from the website being unavailable, or from data stored in a browser being lost or cleared.
            </p>
            <p>
              Nothing in these terms excludes or limits liability that cannot lawfully be excluded or limited,
              including liability for fraud or for death or personal injury caused by negligence.
            </p>
          </section>

          <section id="changes" aria-labelledby="changes-title">
            <h2 id="changes-title">11. Changes to These Terms</h2>
            <p>
              These terms may be updated as the website changes. The latest version is always the one published on
              this page, and the “Last updated” date at the top identifies it.
            </p>
            <p>
              Continuing to use the website after a change means you accept the updated terms. Please check this page
              occasionally if you want to stay informed.
            </p>
          </section>

          <section id="contact" aria-labelledby="contact-title">
            <h2 id="contact-title">12. Contact Information</h2>
            <p>
              There is currently no published support address for this build of Mathematics Lab. The site owner should
              complete the details below before relying on this page:
            </p>
            <ul className="legal-placeholders">
              <li>Owner or organisation: <Placeholder>site owner name</Placeholder></li>
              <li>Contact email address: <Placeholder>contact email address</Placeholder></li>
              <li>Postal address, if required: <Placeholder>postal address</Placeholder></li>
              <li>Jurisdiction, if required: <Placeholder>governing jurisdiction</Placeholder></li>
            </ul>
            <p>
              Until these details are filled in, use the <Link to="/help">Help and Support</Link> page for guidance on
              troubleshooting and on exporting your progress.
            </p>
          </section>
        </article>
      </div>
    </>
  );
}

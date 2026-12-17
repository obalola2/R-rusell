import Link from "next/link";
import { SUPPORT_EMAIL } from "@/config/tracking";
import type { LegalDoc } from "@/data/legal";
import CreamTheme from "./cream/CreamTheme";
import CreamWordmark from "./cream/CreamWordmark";
import SiteFooter from "./cream/SiteFooter";
import PageViewOnly from "./PageViewOnly";

/**
 * Shell for the three /legal/* pages: same logo, type and footer as /. Prints
 * the document from data/legal.ts, or its pending paragraph while the client's
 * text is not in yet. Server component; PageView-only tracking.
 */
export default function LegalPage({ doc }: { doc: LegalDoc }) {
  return (
    <CreamTheme>
      <PageViewOnly />
      <main className="d-legal">
        <div className="d-wrap">
          <CreamWordmark />
          <h1 className="d-h1">{doc.title}</h1>
          {doc.updated ? <p className="d-legal-updated">Last updated {doc.updated}</p> : null}
          {doc.intro ? <p className="d-legal-callout">{doc.intro}</p> : null}
          {doc.sections ? (
            doc.sections.map((s) => (
              <section key={s.heading}>
                <h2>{s.heading}</h2>
                {s.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </section>
            ))
          ) : (
            <p data-pending="">
              {`${doc.pending} `}
              <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
            </p>
          )}
          <p className="d-legal-back">
            <Link href="/">Back to the home page</Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </CreamTheme>
  );
}

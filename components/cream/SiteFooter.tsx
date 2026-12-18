import Link from "next/link";
import { HOME } from "@/data/home";
import CreamWordmark from "./CreamWordmark";

/**
 * Footer for every page but /bio, after channellaunch.co: the logo and the
 * three legal links, the earnings disclaimer, the copyright and company line,
 * the platform line and the support address. Copy: data/home.ts `footer`.
 */
export default function SiteFooter({ compact = false }: { compact?: boolean }) {
  const { footer } = HOME;
  return (
    <footer className={`d-footer${compact ? " d-footer--compact" : ""}`}>
      <div className="d-wrap">
        <div className="d-footer-top">
          {compact ? null : (
            <div>
              <CreamWordmark />
            </div>
          )}
          <nav aria-label="Legal" className="d-footer-links">
            {footer.links.map((l) => (
              <Link key={l.href} href={l.href}>
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="d-footer-legal">
          <p data-disclaimer="">
            {`${footer.disclaimer} `}
            <Link href={footer.disclaimerLink.href}>{footer.disclaimerLink.label}</Link>.
          </p>
          <p className="d-footer-company">{footer.copyright}</p>
          <p className="d-footer-company">{footer.company}</p>
          <p>{footer.meta}</p>
          <p className="d-footer-support">
            {`${footer.supportLead} `}
            <a href={`mailto:${footer.supportEmail}`}>{footer.supportEmail}</a>
          </p>
        </div>
      </div>
    </footer>
  );
}

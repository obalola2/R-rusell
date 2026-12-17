import Link from "next/link";
import { HOME } from "@/data/home";

/** Footer for the dark-theme pages (/bio, /bio/thank-you). Same copy as SiteFooter: data/home.ts `footer`. */
export default function Footer() {
  const { footer } = HOME;
  return (
    <footer className="border-t border-line px-4 py-10 sm:py-12">
      <div className="mx-auto max-w-2xl text-center">
        <nav aria-label="Legal" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-muted">
          {footer.links.map((l, i) => (
            <span key={l.href} className="flex items-center gap-4">
              {i > 0 ? (
                <span aria-hidden="true" className="text-faint">
                  ·
                </span>
              ) : null}
              <Link href={l.href} className="link-quiet">
                {l.label}
              </Link>
            </span>
          ))}
        </nav>
        <p className="mt-6 text-[12px] leading-relaxed text-faint">
          {`${footer.disclaimer} `}
          <Link href={footer.disclaimerLink.href} className="underline">
            {footer.disclaimerLink.label}
          </Link>
          .
        </p>
        <p className="mt-4 text-[12px] leading-relaxed text-faint">{footer.copyright}</p>
        <p className="mt-1 text-[12px] leading-relaxed text-faint">{footer.company}</p>
        <p className="mt-4 text-[12px] leading-relaxed text-faint">{footer.meta}</p>
        <p className="mt-4 text-[12px] leading-relaxed text-faint">
          {`${footer.supportLead} `}
          <a href={`mailto:${footer.supportEmail}`} className="underline">
            {footer.supportEmail}
          </a>
        </p>
      </div>
    </footer>
  );
}

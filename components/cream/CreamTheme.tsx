import "./cream.css";

// The site theme: /, /confirmed, /thank-you and the legal pages. Channel
// Launch black and gold. Every colour comes from the --d-* tokens in
// cream.css, scoped to the .demo wrapper (the class names are kept from the
// template this site was built on). The fonts (Archivo for display, Inter for
// body) come from the root layout, lib/fonts.ts.
export default function CreamTheme({ children }: { children: React.ReactNode }) {
  return <div className="demo">{children}</div>;
}

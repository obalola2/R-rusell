import CreamWordmark from "./cream/CreamWordmark";

/** The Channel Launch lockup on the /bio pages (same as every other page). */
export default function Wordmark({ className = "" }: { className?: string }) {
  return <CreamWordmark className={className} />;
}

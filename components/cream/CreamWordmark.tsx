import Image from "next/image";
import Link from "next/link";
import { BRAND } from "@/config/tracking";

/**
 * The Channel Launch lockup: the round CL mark, then CHANNEL in white and
 * LAUNCH in gold, letter-spaced. The mark is public/brand/logo-mark-128.png.
 */
export default function CreamWordmark({ className = "" }: { className?: string }) {
  return (
    <Link href="/" aria-label={`${BRAND} home`} className={`d-wordmark ${className}`}>
      <Image src="/brand/logo-mark-128.png" alt="" width={128} height={128} className="d-wordmark-mark" priority />
      <span className="d-wordmark-text">
        CHANNEL <span>LAUNCH</span>
      </span>
    </Link>
  );
}

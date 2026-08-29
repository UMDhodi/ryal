import { Wallet } from "lucide-react";

/**
 * Lightweight, brand-flavoured payment marks drawn inline as SVG so no
 * third-party logo assets are bundled.
 */
export function PaymentIcon({ id, className = "size-9" }: { id: string; className?: string }) {
  const box = `${className} shrink-0 rounded-lg`;

  switch (id) {
    case "wallet":
      return (
        <span
          aria-hidden="true"
          className={`${box} flex items-center justify-center bg-primary text-primary-foreground`}
        >
          <Wallet className="size-4" />
        </span>
      );

    case "upi":
      return (
        <svg aria-hidden="true" viewBox="0 0 40 40" className={box} role="presentation">
          <rect width="40" height="40" rx="9" fill="#ffffff" stroke="#d8d8d8" />
          <path d="M13 9h5l-6 22h-5z" fill="#e2601f" />
          <path d="M20 9h5l-6 22h-5z" fill="#0b8457" />
          <text x="24" y="27" fontSize="11" fontWeight="700" fill="#0b8457">
            ₹
          </text>
        </svg>
      );

    case "gpay":
      return (
        <svg aria-hidden="true" viewBox="0 0 40 40" className={box} role="presentation">
          <rect width="40" height="40" rx="9" fill="#ffffff" stroke="#d8d8d8" />
          <path
            d="M20 12a8 8 0 1 0 7.7 10.2h-7.7v-4.4h12.2a10 10 0 0 1 .1 1.8A12 12 0 1 1 20 8z"
            fill="#4285f4"
          />
          <path d="M8.6 25.6A12 12 0 0 1 8 20h4.2a8 8 0 0 0 .4 2.6z" fill="#fbbc04" />
          <path
            d="M12.6 22.6A8 8 0 0 0 20 28a7.9 7.9 0 0 0 5.1-1.8l3 2.9A12 12 0 0 1 9.4 27z"
            fill="#34a853"
          />
          <path
            d="M20 12a7.9 7.9 0 0 1 5 1.8l3-2.9A12 12 0 0 0 9.4 13l3.5 2.7A8 8 0 0 1 20 12z"
            fill="#ea4335"
          />
        </svg>
      );

    case "phonepe":
      return (
        <svg aria-hidden="true" viewBox="0 0 40 40" className={box} role="presentation">
          <rect width="40" height="40" rx="9" fill="#5f259f" />
          <circle cx="20" cy="20" r="11" fill="#ffffff" opacity="0.12" />
          <text x="20" y="26" textAnchor="middle" fontSize="16" fontWeight="700" fill="#ffffff">
            ₹
          </text>
        </svg>
      );

    case "paytm":
      return (
        <svg aria-hidden="true" viewBox="0 0 40 40" className={box} role="presentation">
          <rect width="40" height="40" rx="9" fill="#ffffff" stroke="#d8d8d8" />
          <rect x="7" y="14" width="8" height="12" rx="4" fill="#00baf2" />
          <rect x="17" y="14" width="7" height="12" rx="3.5" fill="#20336b" />
          <rect x="26" y="14" width="7" height="12" rx="3.5" fill="#20336b" />
        </svg>
      );

    case "bhim":
      return (
        <svg aria-hidden="true" viewBox="0 0 40 40" className={box} role="presentation">
          <rect width="40" height="40" rx="9" fill="#ffffff" stroke="#d8d8d8" />
          <path d="M11 10h7l-4 20h-7z" fill="#ff7300" />
          <path d="M18 10h7l-4 20h-7z" fill="#1b6ca8" />
          <path d="M25 10h5l-4 20h-5z" fill="#0f9d58" />
        </svg>
      );

    case "amazonpay":
      return (
        <svg aria-hidden="true" viewBox="0 0 40 40" className={box} role="presentation">
          <rect width="40" height="40" rx="9" fill="#232f3e" />
          <text x="20" y="21" textAnchor="middle" fontSize="10" fontWeight="700" fill="#ffffff">
            pay
          </text>
          <path
            d="M9 26c4 3 18 4 23-1"
            stroke="#ff9900"
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      );

    case "rupay":
      return (
        <svg aria-hidden="true" viewBox="0 0 40 40" className={box} role="presentation">
          <rect width="40" height="40" rx="9" fill="#ffffff" stroke="#d8d8d8" />
          <text x="20" y="19" textAnchor="middle" fontSize="9" fontWeight="700" fill="#097969">
            RuPay
          </text>
          <path d="M9 24h22" stroke="#e2601f" strokeWidth="3" strokeLinecap="round" />
          <path d="M9 29h14" stroke="#0f4c81" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case "visa":
      return (
        <svg aria-hidden="true" viewBox="0 0 40 40" className={box} role="presentation">
          <rect width="40" height="40" rx="9" fill="#ffffff" stroke="#d8d8d8" />
          <text
            x="20"
            y="24"
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            fontStyle="italic"
            fill="#1a1f71"
          >
            VISA
          </text>
        </svg>
      );

    case "mastercard":
      return (
        <svg aria-hidden="true" viewBox="0 0 40 40" className={box} role="presentation">
          <rect width="40" height="40" rx="9" fill="#ffffff" stroke="#d8d8d8" />
          <circle cx="16" cy="20" r="8" fill="#eb001b" />
          <circle cx="24" cy="20" r="8" fill="#f79e1b" opacity="0.9" />
        </svg>
      );

    default:
      return (
        <span
          aria-hidden="true"
          className={`${box} flex items-center justify-center bg-secondary text-xs font-semibold`}
        >
          ₹
        </span>
      );
  }
}

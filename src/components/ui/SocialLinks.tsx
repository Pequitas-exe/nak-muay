import { NAK_MUAY_SOCIALS } from '@/lib/brand';

interface SocialLinksProps {
  instagramUrl?: string | null;
  facebookUrl?: string | null;
  compact?: boolean;
}

export function SocialLinks({
  instagramUrl,
  facebookUrl,
  compact = false,
}: SocialLinksProps) {
  const ig = instagramUrl || NAK_MUAY_SOCIALS.instagramUrl;
  const fb = facebookUrl || NAK_MUAY_SOCIALS.facebookUrl;

  return (
    <div className={`flex items-center ${compact ? 'gap-2' : 'gap-3'}`}>
      <a
        href={ig}
        target="_blank"
        rel="noopener noreferrer"
        title="Instagram oficial de NAK MUAY"
        aria-label="Instagram oficial de NAK MUAY"
        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-secondary/70 px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:border-primary-red/50 hover:text-text-primary transition-colors"
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth={2}>
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </svg>
        {!compact && <span>Instagram</span>}
      </a>

      <a
        href={fb}
        target="_blank"
        rel="noopener noreferrer"
        title="Facebook oficial de NAK MUAY"
        aria-label="Facebook oficial de NAK MUAY"
        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-secondary/70 px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:border-primary-red/50 hover:text-text-primary transition-colors"
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth={2}>
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
        {!compact && <span>Facebook</span>}
      </a>
    </div>
  );
}

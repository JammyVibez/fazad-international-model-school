import { Facebook, Instagram, Twitter, Youtube } from 'lucide-react';
import { useSiteData } from '../context/DataContext';
import { cn } from '../lib/utils';

interface SocialLinksProps {
  className?: string;
  size?: number;
  tone?: 'light' | 'dark';
}

export function SocialLinks({ className, size = 16, tone = 'dark' }: SocialLinksProps) {
  const { content } = useSiteData();
  const socials = content.contact.socials;
  const links = [
    { key: 'facebook', label: 'Facebook', url: socials.facebook, Icon: Facebook },
    { key: 'instagram', label: 'Instagram', url: socials.instagram, Icon: Instagram },
    { key: 'x', label: 'X (Twitter)', url: socials.x, Icon: Twitter },
    { key: 'youtube', label: 'YouTube', url: socials.youtube, Icon: Youtube },
  ];

  return (
    <div className={cn('social-links', `social-links--${tone}`, className)}>
      {links.map(({ key, label, url, Icon }) =>
        url ? (
          <a
            key={key}
            href={url}
            target="_blank"
            rel="noreferrer"
            className="social-links__item"
            aria-label={`${label} (opens in a new tab)`}
            title={label}
          >
            <Icon size={size} aria-hidden="true" />
          </a>
        ) : (
          <span
            key={key}
            className="social-links__item social-links__item--placeholder"
            aria-label={`${label} link coming soon`}
            title={`${label} — link coming soon`}
          >
            <Icon size={size} aria-hidden="true" />
          </span>
        ),
      )}
    </div>
  );
}

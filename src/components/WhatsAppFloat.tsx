import { MessageCircle } from 'lucide-react';
import { useSiteData } from '../context/DataContext';
import { whatsappLink } from '../lib/utils';

export function WhatsAppFloat() {
  const { content } = useSiteData();
  const number = content.contact.whatsapp || content.contact.phones[0] || '';
  if (!number) return null;

  return (
    <a
      className="whatsapp-float"
      href={whatsappLink(number, 'Hello FAZAD INTERNATIONAL MODEL SCHOOL, I would like to make an enquiry.')}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with FAZAD INTERNATIONAL MODEL SCHOOL on WhatsApp (opens in a new tab)"
    >
      <span className="whatsapp-float__icon">
        <MessageCircle size={26} aria-hidden="true" />
      </span>
      <span className="whatsapp-float__label">Chat with us</span>
    </a>
  );
}

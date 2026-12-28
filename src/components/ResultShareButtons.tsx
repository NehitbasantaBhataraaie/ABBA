import React, { useState } from 'react';
import { AlertTriangle, MessageCircle, Send, Share2 } from 'lucide-react';
import { Language } from '../types';
import { isAiStudioHostUrl, isPrivatePreviewUrl } from '../lib/grading';

interface ResultShareButtonsProps {
  lang: Language;
  url: string;
  shareText: string;
  compact?: boolean;
}

export const ResultShareButtons: React.FC<ResultShareButtonsProps> = ({
  lang,
  url,
  shareText,
  compact = false,
}) => {
  const isNe = lang === 'ne';
  const [messengerNote, setMessengerNote] = useState(false);

  const isMobile =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');

  const needsPublicHost = isPrivatePreviewUrl(url) || isAiStudioHostUrl(url);

  const fbHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
  const waHref = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${url}`)}`;
  const messengerHref = isMobile
    ? `fb-messenger://share/?link=${encodeURIComponent(url)}`
    : 'https://www.messenger.com/';

  const handleMessengerClick = () => {
    try {
      navigator.clipboard?.writeText(`${shareText}\n${url}`);
    } catch {
      // ignore clipboard errors inside restricted contexts
    }
    if (!isMobile) {
      setMessengerNote(true);
      window.setTimeout(() => setMessengerNote(false), 3500);
    }
  };

  const padClass = compact ? 'px-2.5 py-1.5 text-[11.5px]' : 'px-3 py-1.5 text-xs';

  return (
    <div className="inline-flex flex-col items-start sm:items-end gap-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <a
          href={fbHref}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1.5 rounded-lg bg-[#1877F2] hover:bg-[#1465d1] text-white font-semibold transition-colors ${padClass}`}
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>{isNe ? 'फेसबुक' : 'Facebook'}</span>
        </a>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] hover:bg-[#1eb958] text-white font-semibold transition-colors ${padClass}`}
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>{isNe ? 'ह्वाट्सएप' : 'WhatsApp'}</span>
        </a>
        <a
          href={messengerHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleMessengerClick}
          className={`inline-flex items-center gap-1.5 rounded-lg bg-[#0084FF] hover:bg-[#0073e0] text-white font-semibold transition-colors ${padClass}`}
        >
          <Send className="w-3.5 h-3.5" />
          <span>{isNe ? 'मेसेन्जर' : 'Messenger'}</span>
        </a>
      </div>
      {messengerNote && (
        <span className="text-[10.5px] font-medium text-[#047857]">
          {isNe
            ? 'नतिजा लिंक कपी भयो — मेसेन्जरमा पेस्ट गरेर पठाउनुहोस्।'
            : 'Result link copied — paste in Messenger to send.'}
        </span>
      )}
      {needsPublicHost && !compact && (
        <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-0.5">
          <AlertTriangle className="w-3 h-3 shrink-0" />
          {isNe
            ? 'Facebook/WhatsApp/Messenger मा 403 नआउन पब्लिक result.html URL (GitHub Pages) सेट गर्नुहोस्।'
            : 'Set a public result.html URL (GitHub Pages) so Facebook/WhatsApp/Messenger links do not return 403.'}
        </span>
      )}
    </div>
  );
};

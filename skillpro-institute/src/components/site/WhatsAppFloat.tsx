import { waLink } from "@/lib/format";

/** Floating click-to-chat button. Uses the WhatsApp number from Settings; hidden when none is set. */
export function WhatsAppFloat({ number, shortName }: { number: string; shortName: string }) {
  if (!number) return null;
  return (
    <a
      href={waLink(number, `Hello ${shortName}, I would like to know more about your courses.`)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="wa-float fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 font-display text-sm font-bold !text-white no-underline shadow-[0_10px_30px_-8px_rgba(11,47,107,0.5)] transition-transform hover:scale-105"
    >
      <svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true" fill="currentColor"><path d="M16.04 3C8.84 3 3 8.83 3 16.02c0 2.3.6 4.55 1.75 6.53L3 29l6.62-1.73a13 13 0 0 0 6.42 1.64h.01c7.2 0 13.04-5.84 13.04-13.02C29.09 8.83 23.24 3 16.04 3zm0 23.7h-.01a10.7 10.7 0 0 1-5.45-1.49l-.39-.23-3.93 1.03 1.05-3.83-.25-.4a10.67 10.67 0 0 1-1.64-5.7c0-5.9 4.8-10.7 10.7-10.7 2.86 0 5.54 1.11 7.56 3.14a10.62 10.62 0 0 1 3.13 7.57c0 5.9-4.8 10.6-10.77 10.6zm5.87-8c-.32-.16-1.9-.94-2.2-1.05-.3-.1-.51-.16-.73.16-.21.32-.84 1.05-1.03 1.26-.19.22-.38.24-.7.08-.32-.16-1.36-.5-2.59-1.6a9.7 9.7 0 0 1-1.79-2.22c-.19-.32-.02-.5.14-.66.15-.14.32-.38.48-.57.16-.19.21-.32.32-.54.1-.21.05-.4-.03-.56-.08-.16-.73-1.76-1-2.4-.26-.63-.53-.54-.73-.55h-.62c-.21 0-.56.08-.85.4-.3.32-1.12 1.1-1.12 2.68 0 1.58 1.15 3.1 1.31 3.32.16.21 2.26 3.45 5.47 4.84.76.33 1.36.53 1.82.68.77.24 1.46.2 2.01.12.61-.09 1.9-.78 2.17-1.53.27-.75.27-1.4.19-1.53-.08-.13-.3-.21-.62-.37z"/></svg>
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}

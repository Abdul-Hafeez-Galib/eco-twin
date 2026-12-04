/** Share text + link: the phone's share sheet if available, otherwise WhatsApp. */
export async function shareText(text: string, url: string): Promise<void> {
  if (navigator.share) {
    try {
      await navigator.share({ text, url });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return; // user closed the share sheet
    }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, '_blank', 'noopener');
}

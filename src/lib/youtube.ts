// src/lib/youtube.ts
// Detects when an embedded YouTube video finishes, so "Play all" can move on to the next item.
// Uses the embed's postMessage protocol (needs enablejsapi=1 in the embed URL); no extra script is loaded.
import { RefObject, useEffect, useRef } from 'react';

const ENDED = 0;

/** Calls onEnded when the video in the given YouTube iframe finishes playing. */
export function useYouTubeEnded(iframeRef: RefObject<HTMLIFrameElement | null>, onEnded: () => void, key: unknown) {
  // Always call the newest handler, without re-subscribing every render.
  const handler = useRef(onEnded);
  handler.current = onEnded;

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    // Ask the player to send its state changes to this page.
    const listen = () => {
      iframe.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'zemahub', channel: 'widget' }), '*');
      iframe.contentWindow?.postMessage(
        JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'], id: 'zemahub', channel: 'widget' }),
        '*'
      );
    };
    iframe.addEventListener('load', listen);

    let fired = false;
    const onMessage = (e: MessageEvent) => {
      if (e.source !== iframe.contentWindow || !/youtube(-nocookie)?\.com$/.test(new URL(e.origin).hostname)) return;
      let data: { event?: string; info?: unknown };
      try {
        data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
      } catch {
        return;
      }
      const state = data.event === 'onStateChange' ? data.info
        : data.event === 'infoDelivery' ? (data.info as { playerState?: number } | undefined)?.playerState
        : undefined;
      if (state === ENDED && !fired) {
        fired = true;
        handler.current();
      }
    };
    window.addEventListener('message', onMessage);
    return () => {
      iframe.removeEventListener('load', listen);
      window.removeEventListener('message', onMessage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iframeRef, key]);
}

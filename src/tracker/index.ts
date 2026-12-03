(() => {
  const script = document.currentScript as HTMLScriptElement | null;
  if (!script) return;

  const websiteId = script.getAttribute('data-website-id');
  if (!websiteId) return;

  const allowLocal = script.getAttribute('data-allow-local') === 'true';
  const hostUrl =
    script.getAttribute('data-host-url')?.replace(/\/+$/, '') ||
    new URL(script.src).origin;
  const endpoint = `${hostUrl}/v1/collect`;

  const isDisabled = () => {
    try {
      if (localStorage.getItem('numo.disabled') === '1') return true;
    } catch {
      // ignore storage errors
    }
    const h = location.hostname;
    if (!allowLocal && (h === 'localhost' || h === '127.0.0.1' || h === '::1')) {
      return true;
    }
    return false;
  };

  let currentUrl = location.pathname + location.search;
  let currentReferrer = document.referrer;

  const send = (payload: Record<string, unknown>) => {
    if (isDisabled()) return;
    const body = JSON.stringify({
      websiteId,
      url: currentUrl,
      title: document.title,
      referrer: currentReferrer,
      screen: `${window.screen.width}x${window.screen.height}`,
      language: navigator.language,
      ...payload,
    });

    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'text/plain' });
      if (navigator.sendBeacon(endpoint, blob)) return;
    }

    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body,
      credentials: 'omit',
      keepalive: true,
    }).catch(() => {});
  };

  const trackPageview = () => {
    send({ type: 'pageview' });
  };

  const track = (eventName: string, data?: Record<string, string | number | boolean>) => {
    if (!eventName) return;
    send({ type: 'custom', eventName, data });
  };

  const handleNavigation = () => {
    const nextUrl = location.pathname + location.search;
    if (nextUrl === currentUrl) return;
    currentReferrer = location.origin + currentUrl;
    currentUrl = nextUrl;
    trackPageview();
  };

  const origPush = history.pushState.bind(history);
  history.pushState = (...args) => {
    origPush(...args);
    handleNavigation();
  };

  const origReplace = history.replaceState.bind(history);
  history.replaceState = (...args) => {
    origReplace(...args);
    handleNavigation();
  };

  window.addEventListener('popstate', handleNavigation);

  document.addEventListener(
    'click',
    (e) => {
      const target = (e.target as HTMLElement | null)?.closest?.('[data-numo-event]');
      if (!target) return;
      const eventName = target.getAttribute('data-numo-event');
      if (!eventName) return;
      const data: Record<string, string> = {};
      for (const attr of Array.from(target.attributes)) {
        if (attr.name.startsWith('data-numo-event-')) {
          data[attr.name.slice('data-numo-event-'.length)] = attr.value;
        }
      }
      track(eventName, Object.keys(data).length > 0 ? data : undefined);
    },
    true,
  );

  (window as unknown as { numo?: { track: typeof track } }).numo = { track };

  if (document.readyState === 'complete') {
    trackPageview();
  } else {
    window.addEventListener('load', trackPageview, { once: true });
  }
})();

/** Native builds never load web analytics. */
export const useWebAnalytics = () => {};
/** Native no-op; the web build counts anonymous GoatCounter events. */
export const trackEvent = (_name: string) => {};

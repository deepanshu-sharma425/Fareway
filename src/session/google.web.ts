export const getReturnTo = () => `${window.location.origin}/google`;

/** The browser is already running. */
export const warmUpGoogle = () => {};

/** Leaves for Google. The person comes back to the /google page, in the same tab. */
export function openGoogle(url: string): Promise<string | null> {
  window.location.assign(url);
  // This page only goes on if the person comes here again with the back button of the browser.
  return new Promise((done) => {
    window.addEventListener('pageshow', () => done(null), { once: true });
  });
}

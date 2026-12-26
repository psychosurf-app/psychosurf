// What the site is opened on: for the "на экран «Домой»" instruction (I-61).

const ua = () => navigator.userAgent;

// iPad says it is a Mac, but a Mac has no touch screen.
export const isApple = () => /iPhone|iPad|iPod/.test(ua()) || (/Macintosh/.test(ua()) && navigator.maxTouchPoints > 1);
export const isPhoneOrTablet = () => isApple() || /Android/.test(ua());

// Already opened from the home screen icon.
export const isInstalled = () =>
  window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

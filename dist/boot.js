"use strict";
// Runs before the first paint. If scripts are blocked the portfolio remains visible.
{
    let hasPlayed = false;
    try {
        hasPlayed = sessionStorage.getItem('akash.intro.v1') === 'shown';
    }
    catch { /* Storage is optional. */ }
    if (!hasPlayed && (!location.hash || location.hash === '#home') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        document.documentElement.classList.add('intro-active');
        window.setTimeout(() => document.documentElement.classList.remove('intro-active'), 3800);
    }
}

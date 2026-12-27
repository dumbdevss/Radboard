// Shared by the root layout (server) and the theme hook (client), so no "use client" here.

export const THEME_KEY = "radboard:theme";

/**
 * Runs in <head> before first paint (see the root layout), so the page never flashes the wrong theme.
 * Kept as a string because it executes before any bundle loads.
 */
export const themeScript = `(function(){try{var k=${JSON.stringify(THEME_KEY)},d=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)");function a(){var s=localStorage.getItem(k);var t=s==="light"||s==="dark"?s:m.matches?"dark":"light";d.dataset.theme=t;d.style.colorScheme=t}a();m.addEventListener("change",a);addEventListener("storage",function(e){if(e.key===k)a()})}catch(e){}})();`;

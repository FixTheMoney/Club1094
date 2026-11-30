// Runs before the page is drawn, so a saved light/dark choice
// (or the system setting) applies without a flash of the wrong theme.
export const themeScript = `(function(){try{
var d=document.documentElement;
var t=localStorage.getItem("dashboard-theme");
if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";
d.dataset.theme=t;
var l=localStorage.getItem("dashboard-lang");
if(l==="ja"||l==="en")d.lang=l;
}catch(e){}})();`;

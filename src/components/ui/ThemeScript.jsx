/** Sets light or dark before anything is drawn, so the page never flashes. */
const script = `(function(){var v="auto";try{v=localStorage.getItem("falcoon-theme")||"auto"}catch(e){}document.documentElement.dataset.theme=v==="auto"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):v})()`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}

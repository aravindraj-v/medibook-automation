import { Toast } from "../components/toast.ts";
import { GeneratedPages } from "./pages.generated.ts";

/** Every page object of the app, built on first use. A spec receives this as the `pages` fixture. The pages of src/pages come from the generated registry (`npm run pages:gen`); only what cannot be generated is written here. */
export class Pages extends GeneratedPages {
  /** The toast component (a component, not a screen). */
  get toast(): Toast {
    return this.lazy("toast", (p) => new Toast(p));
  }
}

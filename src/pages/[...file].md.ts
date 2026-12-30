import { pages, type Page } from "../lib/site";
import { markdown, resource } from "../lib/resources";

export function getStaticPaths() {
  return pages.map(page => ({
    params: { file: page.markdown.slice(1, -3) },
    props: { page },
  }));
}
export function GET({ props }: { props: { page: Page } }) {
  return resource(markdown(props.page), "text/markdown", props.page.path);
}

import { readFile } from "node:fs/promises";
import { media } from "../../lib/site";

export const getStaticPaths = () => media.map(filename => ({ params: { filename } }));
export async function GET({ params: { filename } }: { params: { filename: string } }) {
  if (!media.includes(filename)) return new Response(null, { status: 404 });
  const bytes = await readFile("src/assets/" + filename);
  const type = filename.endsWith(".jpg") ? "jpeg" : filename.split(".").pop();
  return new Response(new Uint8Array(bytes), { headers: { "Content-Type": "image/" + type } });
}

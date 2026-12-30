import { fullText, resource } from "../lib/resources";
export const GET = () => resource(fullText(), "text/plain");

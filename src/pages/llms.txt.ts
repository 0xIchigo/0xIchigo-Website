import { directory, resource } from "../lib/resources";
export const GET = () => resource(directory, "text/plain");

import { getCollection, type CollectionEntry } from "astro:content";

/** Homepage order of the tracks; `order` sorts the projects inside a track. */
const tracks = ["humanoid", "hardware", "rag", "vision", "coursework"] as const;

/** Published projects in the order the homepage and the previous/next links show them. */
export async function sortedProjects(): Promise<CollectionEntry<"projects">[]> {
  const projects = await getCollection("projects", ({ data }) => !data.draft);
  return projects.sort(
    (a, b) =>
      tracks.indexOf(a.data.track) - tracks.indexOf(b.data.track) || a.data.order - b.data.order,
  );
}

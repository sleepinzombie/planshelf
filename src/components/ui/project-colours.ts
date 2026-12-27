/**
 * @file The colour that tells a project apart from the others, in the sidebar and wherever projects are
 * listed. Every class is written out in full, because Tailwind only creates the classes it finds
 * written in the source.
 */

const PROJECT_COLOURS = [
  "bg-project-1",
  "bg-project-2",
  "bg-project-3",
  "bg-project-4",
  "bg-project-5",
  "bg-project-6",
  "bg-project-7",
  "bg-project-8",
] as const;

/**
 * Picks the colour of a project from its place in the list of all projects, which is in the same
 * order everywhere, so neighbours never share a colour. After eight projects the colours repeat.
 * @param index - The project's place among all projects, from 0.
 * @returns The class that fills something with the colour.
 * @example
 * projectColour(0); // "bg-project-1"
 */
export const projectColour = (index: number): string =>
  PROJECT_COLOURS[index % PROJECT_COLOURS.length]!;

import { rescueEpisodes } from "./rescue";
import { selfRescueEpisodes } from "./selfRescue";
import type { Episode } from "../types";

export const episodes: Episode[] = [...rescueEpisodes, ...selfRescueEpisodes];

export function getEpisode(id: string): Episode | undefined {
  return episodes.find((e) => e.id === id);
}

export { rescueEpisodes, selfRescueEpisodes };

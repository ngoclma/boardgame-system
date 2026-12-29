import { useQuery } from "@tanstack/react-query";
import { getGames, getGame, getGameCategories } from "../api/gameApi";

export const useGames = (filters?: {
  gameType?: string;
  categories?: Array<number | string>;
}) => {
  return useQuery({
    queryKey: ["games", filters?.gameType ?? null, filters?.categories ?? []],
    queryFn: () => getGames(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useGameCategories = () => {
  return useQuery({
    queryKey: ["gameCategories"],
    queryFn: getGameCategories,
    staleTime: 5 * 60 * 1000,
  });
};

export const useGameDetail = (id: number) => {
  return useQuery({
    queryKey: ["game", id],
    queryFn: () => getGame(id),
    staleTime: 5 * 60 * 1000,
  });
};

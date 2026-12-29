import apiClient from './index';
import { Game, GameCategory } from '../models/Game';

export const getGames = async (filters?: {
    gameType?: string;
    categories?: Array<number | string>;
}): Promise<Game[]> => {
    const params = new URLSearchParams();
    if (filters?.gameType) params.set('game_type', filters.gameType);
    filters?.categories?.forEach((category) => params.append('category', String(category)));

    const query = params.toString();
    const response = await apiClient.get<Game[]>(`/games${query ? `?${query}` : ''}`);
    return response.data;
};

export const getGame = async (gameId: number): Promise<Game> => {
  const response = await apiClient.get<Game>(`/games/${gameId}`);
  return response.data;
};

export const createGame = async (game: Partial<Game>): Promise<Game> => {
  const response = await apiClient.post<Game>('/games', game);
  return response.data;
};

export const updateGame = async (gameId: number, game: Partial<Game>): Promise<Game> => {
  const response = await apiClient.put<Game>(`/games/${gameId}`, game);
  return response.data;
};

export const deleteGame = async (gameId: number): Promise<void> => {
  await apiClient.delete(`/games/${gameId}`);
};

export const getCategories = async (): Promise<GameCategory[]> => {
  const response = await apiClient.get<GameCategory[]>('/categories');
  return response.data;
};

export const getGameCategories = async (): Promise<GameCategory[]> => {
    const response = await apiClient.get<GameCategory[]>('/games/categories');
    return response.data;
};
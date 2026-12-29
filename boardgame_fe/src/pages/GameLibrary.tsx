import React, { useState } from "react";
import { Link } from "react-router-dom";
import Card from "../components/common/Card";
import LoadingSpinner from "../components/common/LoadingSpinner";
import ErrorMessage from "../components/common/ErrorMessage";
import { importBGGCollection } from "../api/importBgg";
import { useGames, useGamePlays, useGameCategories } from '../hooks';
import { useQueryClient } from '@tanstack/react-query';
import { calculateAveragePlayTimeByPlayerCount } from "../utils/calculations";
import { formatDate } from "../utils/formatters";
import { cleanDescription } from "../utils/textUtils";
import { ChevronDownIcon } from "@heroicons/react/24/outline";

const GameLibrary: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);
  const {
    data: games = [],
    isLoading: gamesLoading,
    error: gamesError,
  } = useGames({ categories: selectedCategoryIds });
  const {
    data: gamePlays = [],
    isLoading: playsLoading,
    error: playsError,
  } = useGamePlays();
  const {
    data: categories = [],
    isLoading: categoriesLoading,
    error: categoriesError,
  } = useGameCategories();
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<
    | "name"
    | "avg_play_time"
    | "actual_play_time_asc"
    | "actual_play_time_desc"
    | "last_played_recent"
    | "last_played_oldest"
  >("name");
  const [playerCount, setPlayerCount] = useState(2);
  const [importing, setImporting] = useState(false);

  const availablePlayerCounts = Array.from(
    new Set(gamePlays.flatMap((play) => play.results?.length ?? 0).filter((count) => count > 0))
  ).sort((a, b) => a - b);
  const selectedPlayerCount = availablePlayerCounts.includes(playerCount)
    ? playerCount
    : availablePlayerCounts[0] ?? playerCount;

    const toggleCategory = (categoryId: number) => {
    setSelectedCategoryIds((current) =>
      current.includes(categoryId)
        ? current.filter((id) => id !== categoryId)
        : [...current, categoryId]
    );
  };

  const getLastPlayedDate = (gameId: number): Date | null => {
    const dates = gamePlays
      .filter((play) => play.game_id === gameId)
      .map((play) => play.start_time || play.end_time || play.created_at)
      .filter((date): date is string => Boolean(date))
      .map((date) => new Date(date))
      .filter((date) => !Number.isNaN(date.getTime()));

    if (dates.length === 0) return null;
    return new Date(Math.max(...dates.map((date) => date.getTime())));
  };

  const handleBGGImport = async () => {
    try {
      setImporting(true);

      const result = await importBGGCollection("HarryTr");

      // Invalidate and refetch games
      await queryClient.invalidateQueries({ queryKey: ['games'] });

      // Show success message
      alert(`Successfully imported ${result.addedGames.length} games from BGG`);
    } catch (err) {
      console.error("BGG import error:", err);
    } finally {
      setImporting(false);
    }
  };

  const filteredAndSortedGames = [...games]
    .filter((game) =>
      game.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "avg_play_time") return b.avg_play_time - a.avg_play_time;

      if (sortBy === "last_played_recent" || sortBy === "last_played_oldest") {
        const aLastPlayed = getLastPlayedDate(a.game_id);
        const bLastPlayed = getLastPlayedDate(b.game_id);

        if (!aLastPlayed && !bLastPlayed) return a.name.localeCompare(b.name);
        if (!aLastPlayed) return 1;
        if (!bLastPlayed) return -1;

        return sortBy === "last_played_recent"
          ? bLastPlayed.getTime() - aLastPlayed.getTime()
          : aLastPlayed.getTime() - bLastPlayed.getTime();
      }

      const aAverage = calculateAveragePlayTimeByPlayerCount(
        gamePlays.filter((play) => play.game_id === a.game_id)
      )[selectedPlayerCount] ?? 0;
      const bAverage = calculateAveragePlayTimeByPlayerCount(
        gamePlays.filter((play) => play.game_id === b.game_id)
      )[selectedPlayerCount] ?? 0;

      if (aAverage === 0 && bAverage !== 0) return 1;
      if (bAverage === 0 && aAverage !== 0) return -1;
      return sortBy === "actual_play_time_asc"
        ? aAverage - bAverage
        : bAverage - aAverage;
    });

    const getActualPlayTime = (gameId: number): number | undefined =>
      calculateAveragePlayTimeByPlayerCount(
        gamePlays.filter((play) => play.game_id === gameId)
      )[selectedPlayerCount];

    if (gamesLoading || playsLoading || categoriesLoading) return <LoadingSpinner />;
    if (gamesError || playsError || categoriesError) {
      return <ErrorMessage message={(gamesError || playsError || categoriesError as Error).message} />;
    }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6 flex justify-between items-center">
        <h1 className="text-3xl font-bold">Game Library</h1>
        <button
          onClick={handleBGGImport}
          disabled={importing}
          className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {importing ? "Importing..." : "Retrieve from BGG"}
        </button>
      </div>

      <div className="mb-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <input
          type="text"
          placeholder="Search games..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-1 px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <div className="relative">
          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as
                  | "name"
                  | "avg_play_time"
                  | "actual_play_time_asc"
                  | "actual_play_time_desc"
                  | "last_played_recent"
                  | "last_played_oldest"
              )
            }
            className="w-full appearance-none px-4 py-2 pr-10 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="name">Sort by Name</option>
            <option value="avg_play_time">Sort by Catalog Play Time</option>
            <option value="actual_play_time_asc" disabled={availablePlayerCounts.length === 0}>
              Actual Play Time: Shortest to Longest
            </option>
            <option value="actual_play_time_desc" disabled={availablePlayerCounts.length === 0}>
              Actual Play Time: Longest to Shortest
            </option>
            <option value="last_played_recent">Last Played: Nearest to Furthest</option>
            <option value="last_played_oldest">Last Played: Furthest to Nearest</option>
          </select>
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
            <ChevronDownIcon className="w-5 h-5 text-gray-400" aria-hidden="true" />
          </div>
        </div>
        {availablePlayerCounts.length > 0 && (
          <div className="relative w-full">
            <select
              value={selectedPlayerCount}
              onChange={(e) => setPlayerCount(Number(e.target.value))}
              className="w-full appearance-none px-4 py-2 pr-10 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {availablePlayerCounts.map((count) => (
                <option key={count} value={count}>
                  Display actual time for {count} players
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
              <ChevronDownIcon className="w-5 h-5 text-gray-400" aria-hidden="true" />
            </div>
          </div>
        )}
        <details className="relative">
          <summary className="w-full list-none cursor-pointer rounded-md border px-4 py-2 pr-10 flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-blue-500">
            <span>
              {selectedCategoryIds.length === 0
                ? "Filter by Category"
                : `${selectedCategoryIds.length} category${selectedCategoryIds.length === 1 ? "" : "ies"} selected`}
            </span>
            <ChevronDownIcon className="w-5 h-5 text-gray-400" aria-hidden="true" />
          </summary>
          <div className="absolute z-20 mt-2 w-full max-h-64 overflow-y-auto rounded-md border border-gray-200 bg-white p-2 shadow-lg">
            {categoriesLoading ? (
              <p className="px-2 py-1 text-sm text-gray-500">Loading categories...</p>
            ) : categories.length === 0 ? (
              <p className="px-2 py-1 text-sm text-gray-500">No categories available</p>
            ) : (
              categories.map((category) => (
                <label
                  key={category.category_id}
                  className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-gray-50"
                >
                  <input
                    type="checkbox"
                    checked={selectedCategoryIds.includes(category.category_id)}
                    onChange={() => toggleCategory(category.category_id)}
                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>{category.name}</span>
                </label>
              ))
            )}
            {selectedCategoryIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedCategoryIds([])}
                className="mt-2 w-full rounded px-2 py-1.5 text-sm text-blue-600 hover:bg-blue-50"
              >
                Clear categories
              </button>
            )}
          </div>
        </details>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredAndSortedGames.map((game) => {
          const lastPlayed = getLastPlayedDate(game.game_id);

          return (
          <Card key={game.game_id} className="transition-all duration-300 hover:ring-4 hover:ring-blue-600 hover:ring-opacity-50 rounded-lg">
            <Link
              to={`/games/${game.game_id}`}
              className="block"
            >
              <div className="aspect-w-16 aspect-h-9 relative">
                {game.image_url ? (
                  <img
                    src={game.image_url}
                    alt={game.name}
                    className="w-full h-64 object-cover rounded-t-lg"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.src = "/placeholder-game.png";
                    }}
                  />
                ) : (
                  <div className="w-full h-64 bg-gray-200 flex items-center justify-center rounded-t-lg">
                    <span className="text-gray-400">No image available</span>
                  </div>
                )}
              </div>
              <div className="p-4">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold">{game.name}</h2>
                  {game.game_type === "boardgameexpansion" && (
                    <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-semibold text-purple-700">
                      Expansion
                    </span>
                  )}
                </div>
                {game.categories && game.categories.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {game.categories.map((category) => (
                      <span
                        key={category.category_id}
                        className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700"
                      >
                        {category.name}
                      </span>
                    ))}
                  </div>
                )}
                <p className="text-gray-600 mb-2">{game.publisher}</p>
                <p className="text-sm text-gray-500">{game.release_year}</p>
                <div className="mt-4 text-sm text-gray-600">
                  {game.min_players}-{game.max_players} players • Catalog: {game.avg_play_time} min
                </div>
                <div className="mt-1 text-sm font-medium text-blue-600">
                  Actual ({selectedPlayerCount} players): {getActualPlayTime(game.game_id) ?? "No plays"} min
                </div>
                <div className="mt-1 text-sm font-medium text-gray-700">
                  Last played: {lastPlayed ? formatDate(lastPlayed.toISOString()) : "Never"}
                </div>
                <p className="mt-2 text-sm text-gray-600 line-clamp-2 whitespace-pre-wrap">
                  {game.description
                    ? cleanDescription(game.description)
                    : "No description available"}
                </p>
              </div>
            </Link>
          </Card>
          );
        })}
      </div>

      {filteredAndSortedGames.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          No games found matching your search criteria.
        </div>
      )}
    </div>
  );
};

export default GameLibrary;

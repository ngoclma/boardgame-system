export interface GameCategory {
    category_id: number;
    name: string;
    bgg_id?: number;
}

export interface Game {
    game_id: number;
    name: string;
    description?: string;
    release_year: number;
    publisher?: string;
    min_players?: number;
    max_players?: number;
    avg_play_time: number;
    image_url?: string;
    bgg_id?: number;
    comments?: string;
    complexity: number;
    game_type?: string;
    categories?: GameCategory[];
    created_at?: string;
}
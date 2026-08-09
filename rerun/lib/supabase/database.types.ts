export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      rerun_profiles: {
        Row: {
          id: string
          username: string | null
          display_name: string | null
          bio: string | null
          favorite_genres: string[]
          avatar_url: string | null
          is_private: boolean
          follows_private: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          username?: string | null
          display_name?: string | null
          bio?: string | null
          favorite_genres?: string[]
          avatar_url?: string | null
          is_private?: boolean
          follows_private?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          username?: string | null
          display_name?: string | null
          bio?: string | null
          favorite_genres?: string[]
          avatar_url?: string | null
          is_private?: boolean
          follows_private?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      rerun_reviews: {
        Row: {
          id: string
          user_id: string
          tmdb_id: number
          season: number | null
          episode: number | null
          rating: number
          text: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          tmdb_id: number
          season?: number | null
          episode?: number | null
          rating: number
          text?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          tmdb_id?: number
          season?: number | null
          episode?: number | null
          rating?: number
          text?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      rerun_user_shows: {
        Row: {
          id: string
          user_id: string
          tmdb_id: number
          rating: number | null
          liked: boolean
          watched: boolean
          watchlist: boolean
          status: string | null
          current_season: number | null
          current_episode: number | null
          progress: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          tmdb_id: number
          rating?: number | null
          liked?: boolean
          watched?: boolean
          watchlist?: boolean
          status?: string | null
          current_season?: number | null
          current_episode?: number | null
          progress?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          tmdb_id?: number
          rating?: number | null
          liked?: boolean
          watched?: boolean
          watchlist?: boolean
          status?: string | null
          current_season?: number | null
          current_episode?: number | null
          progress?: number | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      rerun_follows: {
        Row: {
          follower_id: string
          following_id: string
          created_at: string
        }
        Insert: {
          follower_id: string
          following_id: string
          created_at?: string
        }
        Update: {
          follower_id?: string
          following_id?: string
          created_at?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      rerun_is_username_available: {
        Args: { p_username: string }
        Returns: boolean
      }
      rerun_login_email_for_username: {
        Args: { p_username: string }
        Returns: string
      }
      rerun_change_username: {
        Args: { p_username: string }
        Returns: string
      }
      rerun_get_follow_counts: {
        Args: { target_user_id: string }
        Returns: {
          followers: number
          following: number
        }[]
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

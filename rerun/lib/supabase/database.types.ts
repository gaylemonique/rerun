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
          top_shows: number[] | null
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
          top_shows?: number[] | null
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
          top_shows?: number[] | null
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
      rerun_notifications: {
        Row: {
          id: string
          user_id: string
          type: "new_follower" | "review_like" | "new_episode" | "app_update"
          dedupe_key: string
          actor_id: string | null
          review_id: string | null
          tmdb_id: number | null
          season: number | null
          episode: number | null
          episode_count: number
          show_title: string | null
          title: string | null
          body: string | null
          link_url: string | null
          created_at: string
          read_at: string | null
          pushed_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          type: "new_follower" | "review_like" | "new_episode" | "app_update"
          dedupe_key: string
          actor_id?: string | null
          review_id?: string | null
          tmdb_id?: number | null
          season?: number | null
          episode?: number | null
          episode_count?: number
          show_title?: string | null
          title?: string | null
          body?: string | null
          link_url?: string | null
          created_at?: string
          read_at?: string | null
          pushed_at?: string | null
        }
        Update: {
          show_title?: string | null
          read_at?: string | null
          pushed_at?: string | null
        }
        Relationships: []
      }
      rerun_notification_settings: {
        Row: {
          user_id: string
          new_episodes: boolean
          new_followers: boolean
          review_likes: boolean
          app_updates: boolean
          updated_at: string
        }
        Insert: {
          user_id: string
          new_episodes?: boolean
          new_followers?: boolean
          review_likes?: boolean
          app_updates?: boolean
          updated_at?: string
        }
        Update: {
          new_episodes?: boolean
          new_followers?: boolean
          review_likes?: boolean
          app_updates?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      rerun_push_tokens: {
        Row: {
          token: string
          user_id: string
          platform: "android"
          created_at: string
          updated_at: string
        }
        Insert: {
          token: string
          user_id: string
          platform: "android"
          created_at?: string
          updated_at?: string
        }
        Update: {
          updated_at?: string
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
      rerun_get_show_community_reviews: {
        Args: { target_tmdb_id: number; max_results?: number }
        Returns: {
          id: string
          user_id: string
          username: string
          display_name: string
          avatar_url: string | null
          rating: number
          text: string
          season: number | null
          episode: number | null
          updated_at: string
          like_count: number
          liked_by_me: boolean
        }[]
      }
      rerun_set_review_like: {
        Args: { target_review_id: string; liked: boolean }
        Returns: undefined
      }
      rerun_get_my_review_likes: {
        Args: Record<string, never>
        Returns: {
          review_id: string
          like_count: number
        }[]
      }
      rerun_mark_notifications_read: {
        Args: Record<string, never>
        Returns: undefined
      }
      rerun_register_push_token: {
        Args: { push_token: string; push_platform: "android" }
        Returns: undefined
      }
      rerun_unregister_push_token: {
        Args: { push_token: string }
        Returns: undefined
      }
      rerun_get_show_community_stats: {
        Args: { target_tmdb_id: number }
        Returns: {
          avg_rating: number | null
          rating_count: number
          tracker_count: number
        }[]
      }
      rerun_get_community_rankings: {
        Args: { ranking: "popular" | "top_rated"; max_results?: number }
        Returns: {
          tmdb_id: number
          tracker_count: number
          rating_count: number
          avg_rating: number | null
        }[]
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

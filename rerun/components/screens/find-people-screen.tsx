"use client"

import { useCallback, useEffect, useState } from "react"
import {
  fetchSuggestedUsers,
  followUser,
  searchUsers,
  unfollowUser,
} from "@/lib/social"
import type { PublicProfile, UserProfile, UserSearchResult } from "@/lib/types"
import { useDebouncedValue } from "@/lib/tmdb/hooks"
import { MobileHeader } from "../mobile-header"
import { UserAvatar } from "../user-avatar"

type FindPeopleScreenProps = {
  profile: UserProfile
  onBack: () => void
  onViewProfile: (profile: PublicProfile) => void
}

export const FindPeopleScreen = ({
  profile,
  onBack,
  onViewProfile,
}: FindPeopleScreenProps) => {
  const [searchQuery, setSearchQuery] = useState("")
  const [results, setResults] = useState<UserSearchResult[]>([])
  const [suggested, setSuggested] = useState<UserSearchResult[]>([])
  const [loading, setLoading] = useState(true)
  const [searching, setSearching] = useState(false)

  const debouncedQuery = useDebouncedValue(searchQuery)

  useEffect(() => {
    const loadSuggested = async () => {
      setLoading(true)
      const users = await fetchSuggestedUsers(profile.id)
      setSuggested(users)
      setLoading(false)
    }
    loadSuggested()
  }, [profile.id])

  useEffect(() => {
    const runSearch = async () => {
      if (!debouncedQuery.trim()) {
        setResults([])
        setSearching(false)
        return
      }

      setSearching(true)
      const users = await searchUsers(debouncedQuery, profile.id)
      setResults(users)
      setSearching(false)
    }
    runSearch()
  }, [debouncedQuery, profile.id])

  const handleToggleFollow = useCallback(
    async (user: UserSearchResult) => {
      const success = user.isFollowing
        ? await unfollowUser(user.id)
        : await followUser(user.id)

      if (!success) return

      const toggle = (list: UserSearchResult[]) =>
        list.map((item) =>
          item.id === user.id ? { ...item, isFollowing: !item.isFollowing } : item
        )

      setResults(toggle)
      setSuggested(toggle)
    },
    []
  )

  const displayUsers = debouncedQuery.trim() ? results : suggested
  const isLoading = debouncedQuery.trim() ? searching : loading

  return (
    <div className="flex min-h-full flex-col bg-bg">
      <MobileHeader
        profile={profile}
        title="Find People"
        subtitle="Follow friends to see what they're watching"
        showBack
        onBack={onBack}
        showSearch
        searchPlaceholder="Search by username or name..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <section className="px-4 py-5 lg:px-6">
        <h2 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
          {debouncedQuery.trim() ? "Results" : "Suggested"}
        </h2>

        {isLoading && (
          <div className="mt-4 flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-[72px] animate-pulse rounded-xl border border-rule bg-panel/40"
              />
            ))}
          </div>
        )}

        {!isLoading && displayUsers.length === 0 && (
          <p className="mt-4 rounded-xl border border-rule bg-panel/30 p-5 text-[13px] text-muted">
            {debouncedQuery.trim()
              ? "No users found. Try a different search."
              : "No other members yet. Check back soon."}
          </p>
        )}

        <div className="mt-4 flex flex-col gap-3">
          {displayUsers.map((user, index) => (
            <UserRow
              key={user.id}
              user={user}
              index={index}
              onViewProfile={() => onViewProfile(user)}
              onToggleFollow={() => handleToggleFollow(user)}
            />
          ))}
        </div>
      </section>
    </div>
  )
}

type UserRowProps = {
  user: UserSearchResult
  index: number
  onViewProfile: () => void
  onToggleFollow: () => void
}

const UserRow = ({ user, index, onViewProfile, onToggleFollow }: UserRowProps) => {
  const stagger = ["stagger-1", "stagger-2", "stagger-3", "stagger-4", "stagger-5", "stagger-6"][
    Math.min(index, 5)
  ]

  return (
    <article
      className={`flex items-center gap-3 rounded-xl border border-rule bg-bg p-3 animate-slide-in-left ${stagger}`}
    >
      <button
        type="button"
        onClick={onViewProfile}
        className="pressable flex min-w-0 flex-1 items-center gap-3 text-left"
        aria-label={`View ${user.displayName}'s profile`}
      >
        <UserAvatar profile={user} size="md" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink">{user.displayName}</p>
          <p className="truncate font-[family-name:var(--font-space-mono)] text-[10px] text-muted">
            @{user.username}
          </p>
          {user.bio && (
            <p className="mt-0.5 line-clamp-1 text-[12px] text-muted">{user.bio}</p>
          )}
        </div>
      </button>

      <button
        type="button"
        onClick={onToggleFollow}
        aria-label={user.isFollowing ? `Unfollow ${user.displayName}` : `Follow ${user.displayName}`}
        className={`pressable shrink-0 rounded-full px-4 py-2 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider transition-colors ${
          user.isFollowing
            ? "border border-rule text-muted hover:border-rose/30 hover:text-ink"
            : "bg-olive text-bg hover:bg-olive-deep"
        }`}
      >
        {user.isFollowing ? "Following" : "Follow"}
      </button>
    </article>
  )
}

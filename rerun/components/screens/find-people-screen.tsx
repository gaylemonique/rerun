"use client"

import { useCallback, useEffect, useState } from "react"
import {
  fetchFollowList,
  followUser,
  searchUsers,
  unfollowUser,
} from "@/lib/social"
import type { PublicProfile, UserProfile, UserSearchResult } from "@/lib/types"
import { useDebouncedValue } from "@/lib/tmdb/hooks"
import { MobileHeader } from "../mobile-header"
import { UserRow } from "../user-row"

type FindPeopleScreenProps = {
  profile: UserProfile
  onViewProfile: (profile: PublicProfile) => void
  onBack?: () => void
  onFollowChange?: () => void
  initialQuery?: string
}

export const FindPeopleScreen = ({
  profile,
  onViewProfile,
  onBack,
  onFollowChange,
  initialQuery = "",
}: FindPeopleScreenProps) => {
  const [searchQuery, setSearchQuery] = useState(initialQuery)
  const [results, setResults] = useState<UserSearchResult[]>([])
  const [followers, setFollowers] = useState<UserSearchResult[]>([])
  const [loading, setLoading] = useState(true)
  const [searching, setSearching] = useState(false)

  const debouncedQuery = useDebouncedValue(searchQuery)

  useEffect(() => {
    const loadFollowers = async () => {
      setLoading(true)
      const result = await fetchFollowList(profile.id, "followers", profile.id)
      setFollowers(result.users)
      setLoading(false)
    }
    loadFollowers()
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
      setFollowers(toggle)
      onFollowChange?.()
    },
    [onFollowChange]
  )

  const displayUsers = debouncedQuery.trim() ? results : followers
  const isLoading = debouncedQuery.trim() ? searching : loading

  return (
    <div className="flex min-h-full flex-col bg-bg">
      <MobileHeader
        profile={profile}
        title="People"
        subtitle="Search by username or name"
        showBack={Boolean(onBack)}
        onBack={onBack}
        showSearch
        searchPlaceholder="Search by username or name..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <section className="px-4 py-5 lg:px-6">
        <h2 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
          {debouncedQuery.trim() ? "Results" : "Your followers"}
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
              : "No followers yet. Search above to find people."}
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

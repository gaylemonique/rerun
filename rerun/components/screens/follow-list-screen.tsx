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

type FollowListType = "followers" | "following"

type FollowListScreenProps = {
  profile: UserProfile
  userId: string
  type: FollowListType
  onBack: () => void
  onViewProfile: (profile: PublicProfile) => void
  onFollowChange?: () => void
}

export const FollowListScreen = ({
  profile,
  userId,
  type,
  onBack,
  onViewProfile,
  onFollowChange,
}: FollowListScreenProps) => {
  const [users, setUsers] = useState<UserSearchResult[]>([])
  const [allowed, setAllowed] = useState(true)
  const [loading, setLoading] = useState(true)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<UserSearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const debouncedQuery = useDebouncedValue(searchQuery)
  const isOwnFollowingList = userId === profile.id && type === "following"
  // People you unfollow here keep their row (so you can undo) but stop counting.
  const listCount = isOwnFollowingList
    ? users.filter((user) => user.isFollowing).length
    : users.length

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      const result = await fetchFollowList(userId, type, profile.id)
      setAllowed(result.allowed)
      setUsers(result.users)
      setLoading(false)
    }
    load()
  }, [userId, type, profile.id])

  useEffect(() => {
    const runSearch = async () => {
      if (!debouncedQuery.trim()) {
        setSearchResults([])
        setSearching(false)
        return
      }

      setSearching(true)
      const results = await searchUsers(debouncedQuery, profile.id)
      setSearchResults(results)
      setSearching(false)
    }
    runSearch()
  }, [debouncedQuery, profile.id])

  const handleToggleFollow = useCallback(
    async (user: UserSearchResult) => {
      if (user.id === profile.id) return

      const success = user.isFollowing
        ? await unfollowUser(user.id)
        : await followUser(user.id)

      if (!success) return

      const toggle = (list: UserSearchResult[]) =>
        list.map((item) =>
          item.id === user.id ? { ...item, isFollowing: !item.isFollowing } : item
        )

      setUsers((list) => {
        // Someone followed from search belongs in your own Following list right away.
        const joinsList =
          isOwnFollowingList && !user.isFollowing && !list.some((item) => item.id === user.id)
        return joinsList ? [{ ...user, isFollowing: true }, ...list] : toggle(list)
      })
      setSearchResults(toggle)
      onFollowChange?.()
    },
    [isOwnFollowingList, onFollowChange, profile.id]
  )

  const handleToggleSearch = () => {
    setSearchOpen((open) => {
      if (open) {
        setSearchQuery("")
        setSearchResults([])
      }
      return !open
    })
  }

  const title = type === "followers" ? "Followers" : "Following"
  const emptyMessage =
    type === "followers" ? "No followers yet." : "Not following anyone yet."
  const isSearchingPeople = searchOpen && Boolean(searchQuery.trim())
  const displayUsers = isSearchingPeople ? searchResults : users
  const isLoading = isSearchingPeople ? searching : loading

  return (
    <div className="flex min-h-full flex-col bg-bg">
      <MobileHeader
        profile={profile}
        title={title}
        subtitle={
          !allowed
            ? "Private"
            : searchOpen
              ? "Search people"
              : loading
                ? "Loading..."
                : `${listCount} ${listCount === 1 ? "person" : "people"}`
        }
        showBack
        onBack={onBack}
        showSearch={allowed && searchOpen}
        searchPlaceholder="Search by username or name..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchAutoFocus
        headerRight={
          allowed ? (
            <button
              type="button"
              aria-label={searchOpen ? "Close search" : "Find people"}
              aria-pressed={searchOpen}
              onClick={handleToggleSearch}
              className={`pressable flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                searchOpen
                  ? "bg-rose/15 text-rose-deep"
                  : "text-ink hover:bg-panel"
              }`}
            >
              {searchOpen ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M6 6l12 12M18 6L6 18"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
                  <path
                    d="M20 20l-3-3"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </button>
          ) : undefined
        }
      />

      <section className="px-4 py-5 lg:px-6">
        {!loading && !allowed && (
          <div className="rounded-xl border border-rule bg-panel/30 px-5 py-8 text-center">
            <p className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
              This list is private
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              Only this account can see their followers and following.
            </p>
          </div>
        )}

        {allowed && isSearchingPeople && (
          <h2 className="mb-4 font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
            Results
          </h2>
        )}

        {allowed && isLoading && (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-[72px] animate-pulse rounded-xl border border-rule bg-panel/40"
              />
            ))}
          </div>
        )}

        {allowed && !isLoading && displayUsers.length === 0 && (
          <p className="rounded-xl border border-rule bg-panel/30 p-5 text-[13px] text-muted">
            {isSearchingPeople ? "No users found. Try a different search." : emptyMessage}
          </p>
        )}

        {allowed && !isLoading && displayUsers.length > 0 && (
          <div className="flex flex-col gap-3">
            {displayUsers.map((user, index) => (
              <UserRow
                key={user.id}
                user={user}
                index={index}
                showFollow={user.id !== profile.id}
                onViewProfile={() => onViewProfile(user)}
                onToggleFollow={() => handleToggleFollow(user)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

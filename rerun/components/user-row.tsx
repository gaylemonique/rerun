"use client"

import type { UserSearchResult } from "@/lib/types"
import { UserAvatar } from "./user-avatar"

type UserRowProps = {
  user: UserSearchResult
  index?: number
  showFollow?: boolean
  onViewProfile: () => void
  onToggleFollow?: () => void
}

export const UserRow = ({
  user,
  index = 0,
  showFollow = true,
  onViewProfile,
  onToggleFollow,
}: UserRowProps) => {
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

      {showFollow && onToggleFollow && (
        <button
          type="button"
          onClick={onToggleFollow}
          aria-label={
            user.isFollowing ? `Unfollow ${user.displayName}` : `Follow ${user.displayName}`
          }
          className={`pressable shrink-0 rounded-full px-4 py-2 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider transition-colors ${
            user.isFollowing
              ? "border border-rule text-muted hover:border-rose/30 hover:text-ink"
              : "bg-olive text-cream hover:bg-olive-deep"
          }`}
        >
          {user.isFollowing ? "Following" : "Follow"}
        </button>
      )}
    </article>
  )
}

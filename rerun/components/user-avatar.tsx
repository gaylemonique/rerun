"use client"

import Image from "next/image"
import { getInitials } from "@/lib/auth"
import type { PublicProfile, UserProfile } from "@/lib/types"

type UserAvatarProps = {
  profile: UserProfile | PublicProfile
  size?: "sm" | "md" | "lg"
  className?: string
}

const sizeClasses = {
  sm: "h-9 w-9 text-[11px] border",
  md: "h-12 w-12 text-sm border-[1.5px]",
  lg: "h-20 w-20 text-2xl border-2",
}

const imageSizes = {
  sm: 36,
  md: 48,
  lg: 80,
} as const

export const UserAvatar = ({ profile, size = "md", className = "" }: UserAvatarProps) => {
  const initials = getInitials(profile as UserProfile)
  const avatarUrl = profile.avatarUrl
  const label = profile.displayName || "User"

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border-rose bg-panel font-[family-name:var(--font-anton)] text-rose-deep shadow-[0_4px_16px_rgba(169,110,123,0.12)] ring-1 ring-rose/10 ${sizeClasses[size]} ${className}`}
      aria-label={avatarUrl ? `Profile photo of ${label}` : undefined}
      aria-hidden={avatarUrl ? undefined : true}
    >
      {avatarUrl ? (
        <Image
          src={avatarUrl}
          alt={`${label}'s profile photo`}
          width={imageSizes[size]}
          height={imageSizes[size]}
          className="h-full w-full object-cover"
          unoptimized
        />
      ) : (
        initials
      )}
    </div>
  )
}

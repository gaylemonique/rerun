"use client"

import { useRef, useState, type ChangeEvent, type KeyboardEvent } from "react"
import { uploadAvatarPreview, uploadUserAvatar } from "@/lib/avatar"
import type { PublicProfile, UserProfile } from "@/lib/types"
import { UserAvatar } from "./user-avatar"

type AvatarPickerProps = {
  profile: UserProfile | PublicProfile
  size?: "sm" | "md" | "lg"
  editable?: boolean
  persistProfile?: boolean
  className?: string
  onAvatarChange?: (avatarUrl: string) => void
  onError?: (message: string) => void
}

export const AvatarPicker = ({
  profile,
  size = "lg",
  editable = false,
  persistProfile = true,
  className = "",
  onAvatarChange,
  onError,
}: AvatarPickerProps) => {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  const displayProfile = previewUrl
    ? { ...profile, avatarUrl: previewUrl }
    : profile

  const handlePick = () => {
    if (!editable || uploading) return
    inputRef.current?.click()
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    if (!editable || uploading) return
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      inputRef.current?.click()
    }
  }

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""

    if (!file || !editable) return

    setUploading(true)
    const result = persistProfile
      ? await uploadUserAvatar(file)
      : await uploadAvatarPreview(file)
    setUploading(false)

    if (!result.ok) {
      setPreviewUrl(null)
      onError?.(result.error)
      return
    }

    setPreviewUrl(result.avatarUrl)
    onAvatarChange?.(result.avatarUrl)
  }

  if (!editable) {
    return <UserAvatar profile={displayProfile} size={size} className={className} />
  }

  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        onClick={handlePick}
        onKeyDown={handleKeyDown}
        disabled={uploading}
        aria-label="Change profile photo"
        className="group relative rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose/50 focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:cursor-wait"
      >
        <UserAvatar profile={displayProfile} size={size} />
        <span
          className="absolute inset-0 flex items-center justify-center rounded-full bg-ink/0 transition-colors group-hover:bg-ink/35 group-focus-visible:bg-ink/35"
          aria-hidden="true"
        >
          <svg
            className="h-5 w-5 text-cream opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
            viewBox="0 0 24 24"
            fill="none"
          >
            <path
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect
              x="3"
              y="5"
              width="18"
              height="14"
              rx="2"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <circle cx="8.5" cy="10" r="1.5" fill="currentColor" />
          </svg>
        </span>
        {uploading && (
          <span
            className="absolute inset-0 flex items-center justify-center rounded-full bg-ink/45"
            aria-hidden="true"
          >
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-bg/30 border-t-bg" />
          </span>
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={handleFileChange}
        aria-hidden="true"
        tabIndex={-1}
      />
    </div>
  )
}

"use client"

import { useEffect, useState } from "react"
import { changeUsername, updatePrivacySettings } from "@/lib/auth"
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  fetchNotificationSettings,
  saveNotificationSettings,
} from "@/lib/notifications"
import { USERNAME_MAX_LENGTH } from "@/lib/security/validation"
import type { NotificationSettings, UserProfile } from "@/lib/types"
import { MobileHeader } from "../mobile-header"
import { PalettePicker } from "../palette-picker"
import { PushAlertsCard } from "../push-alerts-card"

type SettingsScreenProps = {
  profile: UserProfile
  onBack: () => void
  onProfileUpdate?: (profile: UserProfile) => void
}

type PrivacyToggleProps = {
  id: string
  label: string
  description: string
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}

const PrivacyToggle = ({
  id,
  label,
  description,
  checked,
  disabled = false,
  onChange,
}: PrivacyToggleProps) => {
  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      if (!disabled) onChange(!checked)
    }
  }

  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-rule px-4 py-3">
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="block text-[14px] font-medium text-ink">
          {label}
        </label>
        <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        tabIndex={0}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        onKeyDown={handleKeyDown}
        className={`pressable relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
          checked ? "bg-olive" : "bg-rule"
        }`}
      >
        <span
          aria-hidden="true"
          className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-cream transition-transform ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  )
}

export const SettingsScreen = ({
  profile,
  onBack,
  onProfileUpdate,
}: SettingsScreenProps) => {
  const [usernameDraft, setUsernameDraft] = useState(profile.username)
  const [usernameError, setUsernameError] = useState<string | null>(null)
  const [usernameSaving, setUsernameSaving] = useState(false)
  const [usernameSaved, setUsernameSaved] = useState(false)

  const [isPrivate, setIsPrivate] = useState(profile.isPrivate)
  const [followsPrivate, setFollowsPrivate] = useState(profile.followsPrivate)
  const [privacySaving, setPrivacySaving] = useState(false)
  const [privacyError, setPrivacyError] = useState<string | null>(null)
  const [privacySaved, setPrivacySaved] = useState(false)

  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>(
    DEFAULT_NOTIFICATION_SETTINGS
  )
  const [notificationSettingsLoaded, setNotificationSettingsLoaded] = useState(false)
  const [notificationError, setNotificationError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetchNotificationSettings(profile.id).then((settings) => {
      if (cancelled) return
      setNotificationSettings(settings)
      setNotificationSettingsLoaded(true)
    })
    return () => {
      cancelled = true
    }
  }, [profile.id])

  const handleNotificationChange = async (key: keyof NotificationSettings, checked: boolean) => {
    const previous = notificationSettings
    const next = { ...previous, [key]: checked }
    setNotificationError(null)
    setNotificationSettings(next)

    if (!(await saveNotificationSettings(profile.id, next))) {
      setNotificationSettings(previous)
      setNotificationError("Couldn't save that. Check your connection and try again.")
    }
  }

  useEffect(() => {
    setUsernameDraft(profile.username)
  }, [profile.username])

  useEffect(() => {
    setIsPrivate(profile.isPrivate)
    setFollowsPrivate(profile.followsPrivate)
  }, [profile.isPrivate, profile.followsPrivate])

  useEffect(() => {
    if (!usernameSaved) return
    const timeoutId = window.setTimeout(() => setUsernameSaved(false), 2500)
    return () => window.clearTimeout(timeoutId)
  }, [usernameSaved])

  useEffect(() => {
    if (!privacySaved) return
    const timeoutId = window.setTimeout(() => setPrivacySaved(false), 2500)
    return () => window.clearTimeout(timeoutId)
  }, [privacySaved])

  const handleSaveUsername = async () => {
    setUsernameError(null)
    setUsernameSaved(false)
    setUsernameSaving(true)
    const result = await changeUsername(usernameDraft)
    setUsernameSaving(false)

    if (!result.ok) {
      setUsernameError(result.error)
      return
    }

    onProfileUpdate?.({ ...profile, username: result.username })
    setUsernameDraft(result.username)
    setUsernameSaved(true)
  }

  const handleUsernameKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault()
      handleSaveUsername()
    }
  }

  const persistPrivacy = async (next: {
    isPrivate: boolean
    followsPrivate: boolean
  }) => {
    setPrivacyError(null)
    setPrivacySaved(false)
    setPrivacySaving(true)

    const previous = {
      isPrivate,
      followsPrivate,
    }

    setIsPrivate(next.isPrivate)
    setFollowsPrivate(next.followsPrivate)

    const result = await updatePrivacySettings(next)
    setPrivacySaving(false)

    if (!result.ok) {
      setIsPrivate(previous.isPrivate)
      setFollowsPrivate(previous.followsPrivate)
      setPrivacyError(result.error)
      return
    }

    onProfileUpdate?.({
      ...profile,
      isPrivate: result.isPrivate,
      followsPrivate: result.followsPrivate,
    })
    setPrivacySaved(true)
  }

  const handlePrivateProfileChange = (checked: boolean) => {
    void persistPrivacy({ isPrivate: checked, followsPrivate })
  }

  const handlePrivateFollowsChange = (checked: boolean) => {
    void persistPrivacy({ isPrivate, followsPrivate: checked })
  }

  const usernameChanged = usernameDraft.trim() !== profile.username

  return (
    <div className="flex flex-col">
      <MobileHeader
        title="Settings"
        subtitle="Themes, notifications, privacy, and account"
        showBack
        onBack={onBack}
      />

      <div className="flex flex-col gap-6 px-4 pb-8 pt-4 lg:px-6">
        <section>
          <h2 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
            Themes
          </h2>
          <p className="mt-1 text-[13px] text-muted">
            Pick a color palette for the whole app
          </p>
          <PalettePicker className="mt-4" />
        </section>

        <section className="border-t border-rule pt-6">
          <h2 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
            Notifications
          </h2>
          <p className="mt-1 text-[13px] text-muted">
            Choose what shows up under the bell
          </p>

          <div className="mt-4 flex flex-col gap-3">
            <PushAlertsCard showWhenOn />
            <PrivacyToggle
              id="settings-notify-episodes"
              label="New episodes"
              description="When a show you're watching or saved gets a new episode"
              checked={notificationSettings.newEpisodes}
              disabled={!notificationSettingsLoaded}
              onChange={(checked) => handleNotificationChange("newEpisodes", checked)}
            />
            <PrivacyToggle
              id="settings-notify-followers"
              label="New followers"
              description="When someone starts following you"
              checked={notificationSettings.newFollowers}
              disabled={!notificationSettingsLoaded}
              onChange={(checked) => handleNotificationChange("newFollowers", checked)}
            />
            <PrivacyToggle
              id="settings-notify-likes"
              label="Likes on your reviews"
              description="When someone likes a review you wrote"
              checked={notificationSettings.reviewLikes}
              disabled={!notificationSettingsLoaded}
              onChange={(checked) => handleNotificationChange("reviewLikes", checked)}
            />
            <PrivacyToggle
              id="settings-notify-updates"
              label="App updates"
              description="When a new version of Rerun has big changes"
              checked={notificationSettings.appUpdates}
              disabled={!notificationSettingsLoaded}
              onChange={(checked) => handleNotificationChange("appUpdates", checked)}
            />
          </div>

          {notificationError && (
            <p className="mt-2 text-[13px] text-rose-deep" role="alert">
              {notificationError}
            </p>
          )}
        </section>

        <section className="border-t border-rule pt-6">
          <h2 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
            Privacy
          </h2>
          <p className="mt-1 text-[13px] text-muted">
            Control who can see your profile and follow lists
          </p>

          <div className="mt-4 flex flex-col gap-3">
            <PrivacyToggle
              id="settings-private-profile"
              label="Private profile"
              description="Only followers can see your shows, bio, and genres"
              checked={isPrivate}
              disabled={privacySaving}
              onChange={handlePrivateProfileChange}
            />
            <PrivacyToggle
              id="settings-private-follows"
              label="Private follower lists"
              description="Hide your followers and following lists from everyone else"
              checked={followsPrivate}
              disabled={privacySaving}
              onChange={handlePrivateFollowsChange}
            />
          </div>

          {privacyError && (
            <p className="mt-2 text-[13px] text-rose-deep" role="alert">
              {privacyError}
            </p>
          )}

          {privacySaved && (
            <p
              className="mt-2 animate-scale-in font-[family-name:var(--font-space-mono)] text-[11px] text-olive-deep"
              role="status"
            >
              Privacy settings saved
            </p>
          )}
        </section>

        <section className="border-t border-rule pt-6">
          <h2 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
            Username
          </h2>
          <p className="mt-1 text-[13px] text-muted">Change the handle others see on your profile</p>

          <label
            htmlFor="settings-username"
            className="mt-4 mb-1.5 block font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted"
          >
            Username
          </label>
          <div className="flex items-center gap-2">
            <span
              className="font-[family-name:var(--font-space-mono)] text-[13px] text-muted"
              aria-hidden="true"
            >
              @
            </span>
            <input
              id="settings-username"
              type="text"
              value={usernameDraft}
              autoComplete="username"
              maxLength={USERNAME_MAX_LENGTH}
              aria-label="Edit username"
              onChange={(event) =>
                setUsernameDraft(
                  event.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9._]/g, "")
                    .slice(0, USERNAME_MAX_LENGTH)
                )
              }
              onKeyDown={handleUsernameKeyDown}
              className="pressable min-w-0 flex-1 rounded-xl border border-rule bg-bg px-3 py-2 text-[15px] text-ink outline-none focus:border-rose focus:shadow-[0_0_0_3px_rgba(206,143,158,0.15)]"
            />
          </div>

          {usernameError && (
            <p className="mt-2 text-[13px] text-rose-deep" role="alert">
              {usernameError}
            </p>
          )}

          {usernameSaved && (
            <p
              className="mt-2 animate-scale-in font-[family-name:var(--font-space-mono)] text-[11px] text-olive-deep"
              role="status"
            >
              Username saved
            </p>
          )}

          <button
            type="button"
            aria-label="Save username"
            onClick={handleSaveUsername}
            disabled={usernameSaving || !usernameChanged}
            className="pressable mt-4 w-full rounded-full bg-olive px-4 py-3 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider text-cream hover:bg-olive-deep disabled:opacity-50"
          >
            {usernameSaving ? "Saving..." : "Save username"}
          </button>
        </section>
      </div>
    </div>
  )
}

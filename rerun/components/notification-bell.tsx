"use client"

type NotificationBellProps = {
  unreadCount: number
  onClick: () => void
}

export const NotificationBell = ({ unreadCount, onClick }: NotificationBellProps) => (
  <button
    type="button"
    aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
    onClick={onClick}
    className="pressable relative flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-panel"
  >
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M6 9a6 6 0 0 1 12 0c0 4.5 1.5 6.5 2 7H4c.5-.5 2-2.5 2-7z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M10 19.5a2.2 2.2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
    {unreadCount > 0 && (
      <span
        aria-hidden="true"
        className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-bg bg-rose-deep"
      />
    )}
  </button>
)

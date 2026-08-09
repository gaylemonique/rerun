export const PASSWORD_MIN_LENGTH = 8
export const USERNAME_MAX_LENGTH = 30
export const DISPLAY_NAME_MAX_LENGTH = 50
export const BIO_MAX_LENGTH = 280
export const REVIEW_TEXT_MAX_LENGTH = 2000
export const SEARCH_QUERY_MAX_LENGTH = 50

const USERNAME_PATTERN = /^[a-z0-9._]+$/

export const validateEmail = (email: string): string | null => {
  const normalized = email.trim().toLowerCase()
  if (!normalized) return "Email is required."
  if (normalized.length > 254) return "Email is too long."
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return "Enter a valid email address."
  return null
}

export const validatePassword = (password: string): string | null => {
  if (!password) return "Password is required."
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`
  }
  if (password.length > 128) return "Password is too long."
  return null
}

/** Lowercase + trim. Auth always uses this plain username — never an email. */
export const normalizeUsernameInput = (username: string) =>
  username.trim().toLowerCase()

export const validateUsername = (username: string): string | null => {
  const normalized = normalizeUsernameInput(username)
  if (!normalized) return "Choose a username."
  if (normalized.includes("@")) {
    return "Use your username, not an email."
  }
  if (normalized.length > USERNAME_MAX_LENGTH) {
    return `Username must be ${USERNAME_MAX_LENGTH} characters or fewer.`
  }
  if (!USERNAME_PATTERN.test(normalized)) {
    return "Username can only use letters, numbers, dots, and underscores."
  }
  return null
}

export const validateDisplayName = (displayName: string): string | null => {
  const trimmed = displayName.trim()
  if (!trimmed) return "Enter your display name."
  if (trimmed.length > DISPLAY_NAME_MAX_LENGTH) {
    return `Display name must be ${DISPLAY_NAME_MAX_LENGTH} characters or fewer.`
  }
  return null
}

export const validateBio = (bio?: string): string | null => {
  if (!bio) return null
  if (bio.trim().length > BIO_MAX_LENGTH) {
    return `Bio must be ${BIO_MAX_LENGTH} characters or fewer.`
  }
  return null
}

export const validateReviewText = (text: string): string | null => {
  const trimmed = text.trim()
  if (trimmed.length > REVIEW_TEXT_MAX_LENGTH) {
    return `Review must be ${REVIEW_TEXT_MAX_LENGTH} characters or fewer.`
  }
  return null
}

export const sanitizeSearchQuery = (query: string): string =>
  query
    .trim()
    .slice(0, SEARCH_QUERY_MAX_LENGTH)
    .replace(/[,.()"'\\%_]/g, "")

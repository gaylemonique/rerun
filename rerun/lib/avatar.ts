import { createClient } from "@/lib/supabase/client"

const AVATAR_MAX_DIMENSION = 256
const AVATAR_QUALITY = 0.82
const MAX_INPUT_BYTES = 10 * 1024 * 1024
const AVATAR_BUCKET = "avatars"

const scaleDimensions = (width: number, height: number, maxDimension: number) => {
  if (width <= maxDimension && height <= maxDimension) {
    return { width, height }
  }

  const ratio = Math.min(maxDimension / width, maxDimension / height)
  return {
    width: Math.round(width * ratio),
    height: Math.round(height * ratio),
  }
}

const loadImage = (file: File): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error("Could not read image file."))
    }
    image.src = url
  })

const canvasToBlob = (canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob)
          return
        }
        reject(new Error("Could not compress image."))
      },
      type,
      quality
    )
  })

export const compressAvatarImage = async (file: File): Promise<Blob> => {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please choose an image file.")
  }

  if (file.size > MAX_INPUT_BYTES) {
    throw new Error("Image must be under 10 MB.")
  }

  const image = await loadImage(file)
  const canvas = document.createElement("canvas")
  const context = canvas.getContext("2d")

  if (!context) {
    throw new Error("Could not process image.")
  }

  const { width, height } = scaleDimensions(image.width, image.height, AVATAR_MAX_DIMENSION)
  canvas.width = width
  canvas.height = height

  context.drawImage(image, 0, 0, width, height)

  const webpBlob = await canvasToBlob(canvas, "image/webp", AVATAR_QUALITY)
  if (webpBlob.size > 0) {
    return webpBlob
  }

  return canvasToBlob(canvas, "image/jpeg", AVATAR_QUALITY)
}

const buildAvatarPath = (userId: string, contentType: string) => {
  const extension = contentType === "image/jpeg" ? "jpg" : "webp"
  return `${userId}/avatar.${extension}`
}

export const uploadUserAvatar = async (
  file: File
): Promise<{ ok: true; avatarUrl: string } | { ok: false; error: string }> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { ok: false, error: "Session expired. Please log in again." }
  }

  try {
    const blob = await compressAvatarImage(file)
    const contentType = blob.type || "image/webp"
    const path = buildAvatarPath(user.id, contentType)

    const { error: uploadError } = await supabase.storage
      .from(AVATAR_BUCKET)
      .upload(path, blob, {
        upsert: true,
        contentType,
        cacheControl: "3600",
      })

    if (uploadError) {
      return { ok: false, error: uploadError.message }
    }

    const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path)
    const avatarUrl = `${data.publicUrl}?v=${Date.now()}`

    const { error: profileError } = await supabase
      .from("rerun_profiles")
      .update({ avatar_url: avatarUrl })
      .eq("id", user.id)

    if (profileError) {
      return { ok: false, error: profileError.message }
    }

    return { ok: true, avatarUrl }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed."
    return { ok: false, error: message }
  }
}

export const uploadAvatarPreview = async (
  file: File
): Promise<{ ok: true; avatarUrl: string } | { ok: false; error: string }> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { ok: false, error: "Session expired. Please log in again." }
  }

  try {
    const blob = await compressAvatarImage(file)
    const contentType = blob.type || "image/webp"
    const path = buildAvatarPath(user.id, contentType)

    const { error: uploadError } = await supabase.storage
      .from(AVATAR_BUCKET)
      .upload(path, blob, {
        upsert: true,
        contentType,
        cacheControl: "3600",
      })

    if (uploadError) {
      return { ok: false, error: uploadError.message }
    }

    const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path)
    return { ok: true, avatarUrl: `${data.publicUrl}?v=${Date.now()}` }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed."
    return { ok: false, error: message }
  }
}

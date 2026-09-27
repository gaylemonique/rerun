"use client"

import { useEffect } from "react"
import { startOutboxSync } from "@/lib/offline/sync"

export const OutboxSync = () => {
  useEffect(() => startOutboxSync(), [])
  return null
}

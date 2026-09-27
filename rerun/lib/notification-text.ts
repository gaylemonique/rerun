import type { AppNotification } from "@/lib/types"

/** The line shown in the list and, on the server, in the phone alert. */
export const describeNotification = (
  notification: Pick<AppNotification, "type" | "season" | "episode" | "episodeCount" | "showTitle" | "title"> & {
    actorName?: string
  }
): string => {
  const showTitle = notification.showTitle ?? "a show"
  const actorName = notification.actorName ?? "Someone"

  switch (notification.type) {
    case "new_follower":
      return `${actorName} started following you`
    case "review_like": {
      const what =
        notification.season && notification.episode
          ? `review of ${showTitle} S${notification.season}E${notification.episode}`
          : `review of ${showTitle}`
      return `${actorName} liked your ${what}`
    }
    case "app_update":
      return notification.title ?? "Rerun has been updated"
    case "new_episode": {
      const { season, episode, episodeCount } = notification
      if (episodeCount > 1) return `${episodeCount} new episodes of ${showTitle} are out`
      if (season && episode === 1) return `Season ${season} of ${showTitle} has started`
      if (season && episode) return `A new episode of ${showTitle} is out: S${season}E${episode}`
      return `A new episode of ${showTitle} is out`
    }
  }
}

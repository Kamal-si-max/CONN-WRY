"use client"

import { Share2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { getSharePath, type ShareType } from "@/lib/share-links"

export function ShareLinkButton({
  type,
  id,
  referralCode,
  title,
}: {
  type: ShareType
  id: number
  referralCode: string | null
  title: string
}) {
  async function share() {
    const url = `${window.location.origin}${getSharePath(type, id, referralCode)}`
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title, text: `Check this out on CONN-WRY: ${title}`, url })
      } else {
        await navigator.clipboard.writeText(url)
        toast.success("Share link copied")
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return
      try {
        await navigator.clipboard.writeText(url)
        toast.success("Share link copied")
      } catch {
        toast.error("Could not share this link")
      }
    }
  }

  return (
    <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => void share()}>
      <Share2 className="size-4" aria-hidden="true" />
      Share
    </Button>
  )
}
import Image from "next/image"
import Link from "next/link"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import parse from "html-react-parser"
import DOMPurify from "dompurify"
import { ExtendedAnnouncement } from "@/types/ExtendedAnnouncement"
import { Badge } from "@/components/ui/badge"
import { Icon } from "@iconify/react"
import { motion, AnimatePresence } from "framer-motion"
import { cn } from "@/lib/utils"

function formatDate(date: string | Date) {
  return new Date(date).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  })
}

interface AnnouncementsGridProps {
  announcements: ExtendedAnnouncement[]
  onPinToggle?: (announcement: ExtendedAnnouncement) => void
  onDelete?: (id: string) => void
  loading?: boolean
}

export function AnnouncementsGrid({
  announcements,
  onPinToggle,
  onDelete,
  loading,
}: AnnouncementsGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      <AnimatePresence mode="popLayout">
        {announcements.map((announcement, index) => {
          const plainText = announcement.text.replace(/<[^>]*>/g, "")
          const snippet = plainText.slice(0, 150) + (plainText.length >= 150 ? "..." : "")
          const safeSnippet = typeof window !== "undefined" ? DOMPurify.sanitize(snippet) : snippet

          return (
            <motion.div
              key={announcement.id}
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.4, delay: index * 0.05 }}
              className="h-full"
            >
              <Card className="group h-full flex flex-col bg-card border-border hover:border-primary/20 hover:shadow-2xl hover:shadow-primary/5 transition-all duration-500 rounded-[2.5rem] overflow-hidden">
                {/* Image Section */}
                <div className="relative aspect-video w-full overflow-hidden">
                  {announcement.imageUrl ? (
                    <Image
                      src={announcement.imageUrl}
                      alt={announcement.title}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                  ) : (
                    <div className="w-full h-full bg-muted/30 flex items-center justify-center">
                      <Icon icon="ph:megaphone-simple-bold" className="text-4xl text-muted-foreground/20" />
                    </div>
                  )}
                  {announcement.pinned && (
                    <div className="absolute top-4 left-4">
                      <Badge className="bg-primary text-primary-foreground border-none font-black text-[0.6rem] uppercase tracking-widest px-3 py-1 rounded-full shadow-lg">
                        <Icon icon="ph:push-pin-fill" className="mr-1" />
                        Pinned
                      </Badge>
                    </div>
                  )}
                </div>

                <CardContent className="p-8 flex-1 flex flex-col">
                  <div className="flex items-center gap-2 mb-3 text-[0.65rem] font-black uppercase tracking-widest text-muted-foreground">
                    <Icon icon="ph:calendar-blank-bold" className="text-primary" />
                    <span>{formatDate(announcement.dateCreated)}</span>
                  </div>
                  
                  <h2 className="text-xl font-black tracking-tight mb-4 group-hover:text-primary transition-colors line-clamp-2 leading-[1.1]">
                    {announcement.title}
                  </h2>

                  <div className="text-sm text-muted-foreground font-medium leading-relaxed mb-6 line-clamp-3">
                    {parse(safeSnippet)}
                  </div>

                  <div className="mt-auto flex items-center justify-between pt-6 border-t border-border/50">
                    <Link
                      href={`/announcements/${announcement.id}`}
                      className="inline-flex items-center text-[0.65rem] font-black uppercase tracking-[0.1em] text-primary hover:gap-3 transition-all duration-300"
                    >
                      Read full story
                      <Icon icon="ph:arrow-right-bold" className="ml-2" />
                    </Link>

                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
                      {onPinToggle && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className={cn("h-9 w-9 rounded-xl transition-colors", 
                            announcement.pinned ? "text-primary hover:bg-primary/10" : "text-muted-foreground hover:bg-muted"
                          )}
                          onClick={() => onPinToggle(announcement)}
                          disabled={loading}
                        >
                          <Icon icon={announcement.pinned ? "ph:push-pin-fill" : "ph:push-pin-bold"} className="text-xl" />
                        </Button>
                      )}
                      {onDelete && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9 rounded-xl text-destructive hover:bg-destructive/10"
                          onClick={() => onDelete(announcement.id)}
                          disabled={loading}
                        >
                          <Icon icon="ph:trash-bold" className="text-xl" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}

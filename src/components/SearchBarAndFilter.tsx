import { Dispatch, SetStateAction } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Icon } from "@iconify/react"
import { cn } from "@/lib/utils"

interface SearchBarProps {
  searchTerm: string
  setSearchTerm: Dispatch<SetStateAction<string>>
  showPinnedOnly: boolean
  setShowPinnedOnly: Dispatch<SetStateAction<boolean>>
  showArchived: boolean
  setShowArchived: Dispatch<SetStateAction<boolean>>
  onClearAll?: () => void
  isLoading?: boolean
  className?: string
}

export function SearchBarAndFilter({
  searchTerm,
  setSearchTerm,
  showPinnedOnly,
  setShowPinnedOnly,
  showArchived,
  setShowArchived,
  onClearAll,
  isLoading,
  className,
}: SearchBarProps) {
  return (
    <div className={cn("flex flex-col xl:flex-row xl:items-center justify-between gap-6", className)}>
      {/* Search Input with Icon */}
      <div className="relative flex-1 max-w-2xl group">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors">
          <Icon icon="ph:magnifying-glass-bold" className="text-xl" />
        </div>
        <Input
          placeholder="Filter announcements by title or content..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="h-14 pl-12 rounded-2xl bg-muted/20 border-border focus:ring-primary/20 text-base font-medium placeholder:text-muted-foreground/50 transition-all"
        />
      </div>

      {/* Filter Toggles Group */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={() => setShowPinnedOnly(!showPinnedOnly)}
          className={cn(
            "flex items-center gap-2 px-6 py-3 rounded-2xl border text-xs font-black uppercase tracking-widest transition-all duration-300",
            showPinnedOnly 
              ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20" 
              : "bg-muted/20 border-border text-muted-foreground hover:border-primary/30 hover:text-primary"
          )}
        >
          <Icon icon={showPinnedOnly ? "ph:push-pin-fill" : "ph:push-pin-bold"} className="text-lg" />
          <span>Pinned</span>
        </button>

        <button
          onClick={() => setShowArchived(!showArchived)}
          className={cn(
            "flex items-center gap-2 px-6 py-3 rounded-2xl border text-xs font-black uppercase tracking-widest transition-all duration-300",
            showArchived 
              ? "bg-accent text-accent-foreground border-accent shadow-lg shadow-accent/20" 
              : "bg-muted/20 border-border text-muted-foreground hover:border-primary/30 hover:text-primary"
          )}
        >
          <Icon icon={showArchived ? "ph:archive-box-fill" : "ph:archive-box-bold"} className="text-lg" />
          <span>Archived</span>
        </button>

        {onClearAll && (
          <Button
            variant="ghost"
            onClick={onClearAll}
            disabled={isLoading}
            className="h-12 px-6 rounded-2xl text-destructive hover:bg-destructive/10 font-black text-xs uppercase tracking-widest ml-auto xl:ml-0"
          >
            {isLoading ? (
              <Icon icon="ph:spinner-gap-bold" className="animate-spin text-lg" />
            ) : (
              <>
                <Icon icon="ph:trash-bold" className="mr-2 text-lg" />
                Clear Archive
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  )
}

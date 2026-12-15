"use client";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface IconActionProps {
  icon: React.ElementType;
  /** Shown as a tooltip and read by screen readers */
  label: string;
  onClick: () => void;
  danger?: boolean;
}

/** Icon-only button with a tooltip, e.g. for the actions of a table row. */
export function IconAction({ icon: Icon, label, onClick, danger }: IconActionProps) {
  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={label}
            onClick={onClick}
            className={cn(
              "h-8 w-8 text-muted-foreground",
              danger && "hover:bg-bad-bg hover:text-bad"
            )}
          >
            <Icon className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

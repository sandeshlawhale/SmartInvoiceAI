"use client"

import * as React from "react"
import { Check, ChevronsUpDown, Plus } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"

export interface Option {
    value: string
    label: string
    [key: string]: unknown
}

interface AsyncComboboxProps {
    fetcher: (query: string) => Promise<Option[]>
    onSelect: (value: string) => void
    onCreate?: (value: string) => void
    label: string
    value?: string
    /** Name of the selected entry, for when it is not in the loaded list */
    selectedLabel?: string
    placeholder?: string
    emptyText?: string
    className?: string
}

export function AsyncCombobox({
    fetcher,
    onSelect,
    onCreate,
    label,
    value,
    selectedLabel,
    placeholder = "Select...",
    emptyText = "No results found.",
    className,
}: AsyncComboboxProps) {
    const [open, setOpen] = React.useState(false)
    const [query, setQuery] = React.useState("")
    const [options, setOptions] = React.useState<Option[]>([])
    const [loading, setLoading] = React.useState(false)

    const changeOpen = (isOpen: boolean) => {
        setOpen(isOpen)
        if (isOpen) setLoading(true)
        // Start the next search with the full list
        else setQuery("")
    }

    // Load the list each time it opens, so newly added entries are in it
    React.useEffect(() => {
        if (!open) return
        let outdated = false
        const timer = setTimeout(() => {
            setLoading(true)
            fetcher(query)
                .catch((err) => {
                    console.error("Failed to fetch options", err)
                    return []
                })
                .then((data) => {
                    if (outdated) return
                    setOptions(data)
                    setLoading(false)
                })
        }, query ? 300 : 0)

        return () => {
            outdated = true
            clearTimeout(timer)
        }
    }, [open, query, fetcher])

    const currentLabel = options.find((option) => option.value === value)?.label || selectedLabel

    return (
        <Popover open={open} onOpenChange={changeOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className={cn("w-full justify-between", className)}
                >
                    <span className="truncate">{(value && currentLabel) || placeholder}</span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="z-[9999] w-[--radix-popover-trigger-width] p-0">
                <Command shouldFilter={false}>
                    <CommandInput
                        placeholder={`Search ${label.toLowerCase()}...`}
                        value={query}
                        onValueChange={setQuery}
                    />
                    <CommandList>
                        {loading && <div className="py-6 text-center text-sm">Loading...</div>}
                        {!loading && options.length === 0 && (
                            <CommandEmpty>{emptyText}</CommandEmpty>
                        )}
                        <CommandGroup>
                            {options.map((option) => (
                                <CommandItem
                                    key={option.value}
                                    value={option.value}
                                    onSelect={() => {
                                        // Picking the selected one again keeps it
                                        if (option.value !== value) onSelect(option.value)
                                        changeOpen(false)
                                    }}
                                >
                                    <Check
                                        className={cn(
                                            "mr-2 h-4 w-4",
                                            value === option.value ? "opacity-100" : "opacity-0"
                                        )}
                                    />
                                    {option.label}
                                    {option.phone ? ` - ${String(option.phone)}` : null}
                                </CommandItem>
                            ))}
                        </CommandGroup>
                        {!loading && onCreate && query.trim() !== "" && (
                            <CommandGroup>
                                <CommandItem
                                    disabled={false}
                                    onSelect={() => {
                                        onCreate(query.trim())
                                        changeOpen(false)
                                    }}
                                    className="text-link cursor-pointer"
                                >
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add &quot;{query}&quot;
                                </CommandItem>
                            </CommandGroup>
                        )}
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    )
}

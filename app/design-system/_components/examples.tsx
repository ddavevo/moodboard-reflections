/**
 * Examples — interactive controls for Playground. No props or external callbacks.
 * Tracks sample selections, confirmation and feedback locally. No refs or saves.
 * Example labels each group with its source files and renders its children.
 */
import { useEffect, useState, type ReactNode } from 'react'
import { Info } from 'lucide-react'
import { Button } from '@/app/_components/ui/button'
import { Checkbox } from '@/app/_components/ui/checkbox'
import { Input } from '@/app/_components/ui/input'
import { Textarea } from '@/app/_components/ui/textarea'
import { RadioGroup, RadioGroupItem } from '@/app/_components/ui/radio-group'
import { ToggleGroup, ToggleGroupItem } from '@/app/_components/ui/toggle-group'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/app/_components/ui/select'
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from '@/app/_components/ui/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from '@/app/_components/ui/popover'
import { Tooltip, TooltipProvider } from '@/app/_components/ui/tooltip'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/app/_components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/app/_components/ui/alert-dialog'
import { Notification } from '@/app/_components/ui/notification'

function Example({ files, children }: { files: string, children: ReactNode }) {
  return (
    <section className="grid gap-4 border-b border-divider py-6">
      <h3 className="font-mono text-xs text-muted-foreground">{files}</h3>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  )
}

export function Examples() {
  const [chosen, setChosen] = useState(true)
  const [layout, setLayout] = useState('grid')
  const [confirm, setConfirm] = useState(false)
  const [message, setMessage] = useState('')
  const [result, setResult] = useState<'success' | 'error'>('success')

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 2500)
    return () => clearTimeout(timer)
  }, [message])

  return (
    <div data-slot="component-examples">
      <Example files="button.tsx">
        <Button onClick={() => setMessage('Primary button pressed')}>Primary</Button>
        <Button variant="secondary" size="lg" onClick={() => setMessage('Large button pressed')}>Large</Button>
        <Button variant="choice" aria-pressed={chosen} onClick={() => setChosen(!chosen)}>Choice</Button>
        <Button variant="destructive" onClick={() => setConfirm(true)}>Remove</Button>
        <Button variant="outline" size="xs" onClick={() => setMessage('Outline pressed')}>Outline</Button>
        <Button variant="link" size="sm" onClick={() => setMessage('Link pressed')}>Link</Button>
        {(['icon-xs', 'icon-sm', 'icon', 'icon-lg'] as const).map(size => (
          <Button key={size} variant="ghost" size={size} aria-label={`Info (${size})`} onClick={() => setMessage(size)}>
            <Info aria-hidden />
          </Button>
        ))}
        <Button disabled>Disabled</Button>
      </Example>
      <Example files="input.tsx · textarea.tsx">
        <Input aria-label="Group name" placeholder="Group name" />
        <Textarea aria-label="Reflection" placeholder="What stood out this week?" />
      </Example>
      <Example files="checkbox.tsx · radio-group.tsx">
        <label className="flex items-center gap-2"><Checkbox defaultChecked /> Show labels</label>
        <RadioGroup aria-label="Pin size" defaultValue="small" className="flex gap-3">
          <label className="flex items-center gap-2"><RadioGroupItem value="small" /> Small</label>
          <label className="flex items-center gap-2"><RadioGroupItem value="large" /> Large</label>
        </RadioGroup>
      </Example>
      <Example files="toggle-group.tsx · select.tsx">
        <ToggleGroup label="Layout" value={layout} onValueChange={setLayout} className="gap-2">
          <ToggleGroupItem value="grid">Grid</ToggleGroupItem>
          <ToggleGroupItem value="list">List</ToggleGroupItem>
        </ToggleGroup>
        <Select defaultValue="recent">
          <SelectTrigger aria-label="Sort order" className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="recent">Newest first</SelectItem>
              <SelectItem value="oldest">Oldest first</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </Example>
      <Example files="dropdown-menu.tsx · popover.tsx · tooltip.tsx">
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="secondary">Actions</Button></DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuGroup>
              <DropdownMenuItem onSelect={() => setMessage('Copy preview')}>Copy</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setMessage('Share preview')}>Share</DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <Popover>
          <PopoverTrigger asChild><Button variant="secondary">Details</Button></PopoverTrigger>
          <PopoverContent aria-label="Details">Three pins in this sample group.</PopoverContent>
        </Popover>
        <TooltipProvider>
          <Tooltip label="More information">
            <Button aria-label="More information" variant="secondary" onClick={() => setMessage('Sample information')}>
              <Info data-icon="only" aria-hidden="true" />
            </Button>
          </Tooltip>
        </TooltipProvider>
      </Example>
      <Example files="dialog.tsx · alert-dialog.tsx">
        <Dialog>
          <DialogTrigger asChild><Button>Open dialog</Button></DialogTrigger>
          <DialogContent showCloseButton={false} className="grid gap-4">
            <DialogTitle>Weekly notes</DialogTitle>
            <DialogDescription>This sample has no saved data.</DialogDescription>
            <DialogClose asChild><Button>Close</Button></DialogClose>
          </DialogContent>
        </Dialog>
        <Button variant="secondary" onClick={() => setConfirm(true)}>Open alert dialog</Button>
        <AlertDialog open={confirm} onOpenChange={setConfirm}>
          <AlertDialogContent>
            <AlertDialogTitle>Remove sample pin?</AlertDialogTitle>
            <AlertDialogDescription>This only previews the confirmation.</AlertDialogDescription>
            <AlertDialogCancel asChild><Button variant="secondary">Cancel</Button></AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button variant="destructive" onClick={() => setMessage('Removal confirmed')}>Remove</Button>
            </AlertDialogAction>
          </AlertDialogContent>
        </AlertDialog>
      </Example>
      <Example files="notification.tsx">
        <Button variant="secondary" onClick={() => setResult('success')}>Success</Button>
        <Button variant="secondary" onClick={() => setResult('error')}>Error</Button>
        <Button onClick={() => setMessage('Sample toast')}>Show toast</Button>
        <div className="w-full">
          <Notification variant={result}>{result === 'success' ? 'Sample saved' : 'Could not save sample'}</Notification>
          <Notification variant="toast">{message}</Notification>
        </div>
      </Example>
    </div>
  )
}

import { Slot } from 'radix-ui'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'
import type { ComponentProps } from 'react'

const styles = cva('inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50', {
  variants: { variant: {
    default: 'bg-teal-800 text-white hover:bg-teal-900',
    outline: 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50',
    destructive: 'bg-red-700 text-white hover:bg-red-800',
  } },
  defaultVariants: { variant: 'default' },
})

export function Button({ asChild, variant, className, ...props }: ComponentProps<'button'> & VariantProps<typeof styles> & { asChild?: boolean }) {
  const Component = asChild ? Slot.Root : 'button'
  return <Component className={cn(styles({ variant }), className)} {...props} />
}

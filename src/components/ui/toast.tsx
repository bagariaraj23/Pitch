"use client"

import { Toast as ToastPrimitive } from "@base-ui/react/toast"
import { cn } from "cn"
import { XIcon } from "lucide-react"

function ToastProvider({ timeout = 4000, ...props }: ToastPrimitive.Provider.Props) {
  return <ToastPrimitive.Provider timeout={timeout} {...props} />
}

function Toaster() {
  const { toasts } = ToastPrimitive.useToastManager()

  return (
    <ToastPrimitive.Portal>
      <ToastPrimitive.Viewport className="fixed bottom-4 left-1/2 z-50 flex w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 flex-col gap-2 outline-none">
        {toasts.map((toast) => (
          <ToastPrimitive.Root
            key={toast.id}
            toast={toast}
            className={cn(
              "flex items-start gap-3 rounded-2xl bg-popover px-3.5 py-3 text-sm text-popover-foreground shadow-lg ring-1 ring-foreground/10 transition-all duration-200 data-ending-style:translate-y-2 data-ending-style:opacity-0 data-limited:hidden data-starting-style:translate-y-2 data-starting-style:opacity-0",
            )}
          >
            <ToastPrimitive.Content className="min-w-0 flex-1">
              <ToastPrimitive.Title className="font-sans text-sm font-medium tracking-normal" />
              <ToastPrimitive.Description className="mt-0.5 text-sm leading-5 text-muted-foreground" />
            </ToastPrimitive.Content>
            <ToastPrimitive.Close className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Dismiss">
              <XIcon className="size-3.5" />
            </ToastPrimitive.Close>
          </ToastPrimitive.Root>
        ))}
      </ToastPrimitive.Viewport>
    </ToastPrimitive.Portal>
  )
}

export { ToastProvider, Toaster, ToastPrimitive as Toast }

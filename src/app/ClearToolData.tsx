import { Trash2 } from "lucide-react"
import { useId, useRef } from "react"
import { GlassButton } from "@/components/glass/GlassButton"
import { useMessages } from "@/i18n/locale"
import { ui } from "@/i18n/ui"
import { useLightDismiss } from "@/lib/dialog"
import { clearToolData } from "@/lib/persist"
import { toast } from "@/lib/toast"

export function ClearToolData() {
  const id = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const t = useMessages(ui).toolData
  const close = () => dialogRef.current?.close()
  const lightDismiss = useLightDismiss()

  const confirm = () => {
    clearToolData()
    close()
    toast(t.cleared)
  }

  return (
    <>
      <p className="text-sm text-ink-soft">{t.hint}</p>
      <GlassButton onClick={() => dialogRef.current?.showModal()} className="self-start">
        <Trash2 aria-hidden="true" className="size-4" />
        {t.clear}
      </GlassButton>
      <dialog
        ref={dialogRef}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-body`}
        {...lightDismiss}
        className="glass glass-strong m-auto w-[min(420px,calc(100%-2rem))] rounded-glass p-0 text-ink backdrop:bg-black/30"
      >
        <div className="flex flex-col gap-4 p-6">
          <h2 id={`${id}-title`} className="text-lg font-semibold tracking-tight">
            {t.confirmTitle}
          </h2>
          <p id={`${id}-body`} className="text-sm text-ink-soft">
            {t.confirmBody}
          </p>
          <div className="flex justify-end gap-2">
            <GlassButton onClick={close}>{t.cancel}</GlassButton>
            <GlassButton variant="key" onClick={confirm}>
              {t.confirm}
            </GlassButton>
          </div>
        </div>
      </dialog>
    </>
  )
}

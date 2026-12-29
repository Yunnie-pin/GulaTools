import { json } from "@codemirror/lang-json"
import { TriangleAlert } from "lucide-react"
import { useCallback, useMemo } from "react"
import { GlassPanel } from "@/components/glass/GlassPanel"
import { Segmented } from "@/components/glass/Segmented"
import { TransformTool } from "@/components/TransformTool"
import { useMessages } from "@/i18n/locale"
import { isOption, usePersistentState } from "@/lib/persist"
import { findDuplicateKeys, formatJson, type Indent, minifyJson } from "./logic"
import { messages } from "./messages"

const language = json()

const SAMPLE = '{"name":"GulaTools","private":true,"tools":["json","jwt","bcrypt"],"meta":{"version":1,"offline":true}}'

const MAX_LISTED_KEYS = 10

type Mode = "format" | "minify"

const MODES = [
  { value: "format", label: "Format" },
  { value: "minify", label: "Minify" },
] as const satisfies readonly { value: Mode; label: string }[]

function DuplicateKeysNotice({ output }: { output: string }) {
  const t = useMessages(messages)
  const keys = useMemo(() => findDuplicateKeys(output), [output])
  if (keys.length === 0) return null

  const listed = keys.slice(0, MAX_LISTED_KEYS).map((key) => JSON.stringify(key))
  if (keys.length > MAX_LISTED_KEYS) listed.push(t.more(keys.length - MAX_LISTED_KEYS))
  return (
    <GlassPanel variant="solid" className="px-4 py-3">
      <p role="status" className="flex items-start gap-2 text-sm text-ink">
        <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-300" />
        <span className="min-w-0 break-words">{t.duplicateKeys(listed.join(", "))}</span>
      </p>
    </GlassPanel>
  )
}

export default function JsonFormatter() {
  const t = useMessages(messages)
  const indents = [
    { value: 2, label: t.spaces(2) },
    { value: 4, label: t.spaces(4) },
    { value: "\t", label: "Tab" },
  ] as const satisfies readonly { value: Indent; label: string }[]
  const [mode, setMode] = usePersistentState<Mode>("mode", "format", isOption(MODES))
  const [indent, setIndent] = usePersistentState<Indent>("indent", 2, isOption(indents))

  const transform = useCallback(
    (input: string) => (mode === "format" ? formatJson(input, indent) : minifyJson(input)),
    [mode, indent],
  )

  return (
    <TransformTool
      transform={transform}
      inputLanguage={language}
      sample={SAMPLE}
      accept=".json,application/json"
      outputFileName="output.json"
      notice={(output) => <DuplicateKeysNotice output={output} />}
      options={
        <>
          <Segmented<Mode> label="Mode" value={mode} options={MODES} onChange={setMode} />
          {mode === "format" && (
            <Segmented<Indent> label={t.indent} value={indent} options={indents} onChange={setIndent} />
          )}
        </>
      }
    />
  )
}

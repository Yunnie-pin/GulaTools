import {
  createContext,
  type Dispatch,
  type SetStateAction,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react"
import { isRecord } from "./guards"
import type { Tool } from "./tool"

// I have nothing but my burger and I want nothing more
const PREFIX = "gulatools:tool:"

type StoredTool = Pick<Tool, "id" | "sensitive">

const ToolStateContext = createContext<StoredTool | null>(null)

export const ToolStateProvider = ToolStateContext.Provider

const toolPrefix = (tool: StoredTool) => `${PREFIX}${tool.id}:`

const isStorable = ({ sensitive }: StoredTool, name: string) =>
  !sensitive || sensitive.options.some((option) => option === name || option.startsWith(`${name}.`))

/** The part of a value that may leave memory, or undefined when none of it may. */
function storable(tool: StoredTool, path: string, value: unknown): unknown {
  if (!tool.sensitive) return value
  if (!isRecord(value)) return tool.sensitive.options.includes(path) ? value : undefined
  const entries = Object.entries(value)
    .map(([key, item]) => [key, storable(tool, `${path}.${key}`, item)] as const)
    .filter(([, item]) => item !== undefined)
  return entries.length ? Object.fromEntries(entries) : undefined
}

function save(tool: StoredTool, name: string, value: unknown) {
  const allowed = storable(tool, name, value)
  if (allowed !== undefined) localStorage.setItem(`${toolPrefix(tool)}${name}`, JSON.stringify(allowed))
}

function parseStored(raw: string | null): unknown {
  try {
    return JSON.parse(raw ?? "null")
  } catch {
    return undefined
  }
}

function storedNames(prefix: string): string[] {
  const names: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key?.startsWith(prefix)) names.push(key.slice(prefix.length))
  }
  return names
}

export const oneOf = (values: readonly unknown[]) => (value: unknown) => values.includes(value)

export const inRange = (min: number, max: number) => (value: unknown) =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max

export const isOption = (options: readonly { value: unknown }[]) => oneOf(options.map((option) => option.value))

function matchShape<T>(initial: T, raw: unknown): T {
  if (isRecord(initial)) {
    if (!isRecord(raw)) return initial
    const merged: Record<string, unknown> = {}
    for (const key of Object.keys(initial)) merged[key] = matchShape(initial[key], raw[key])
    return merged as T
  }
  if (typeof raw !== typeof initial || Array.isArray(raw) !== Array.isArray(initial) || raw === null) return initial
  return raw as T
}

function load<T>(key: string, initial: T, isValid?: (value: T) => boolean): T {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return initial
    const parsed: unknown = JSON.parse(raw)
    if (!isValid) return matchShape(initial, parsed)

    const value = (isRecord(initial) ? matchShape(initial, parsed) : parsed) as T
    return isValid(value) ? value : initial
  } catch {
    return initial
  }
}

export function usePersistentState<T>(
  name: string,
  initial: T | (() => T),
  isValid?: (value: T) => boolean,
): [T, Dispatch<SetStateAction<T>>] {
  const tool = useContext(ToolStateContext)
  const key = tool && isStorable(tool, name) ? `${toolPrefix(tool)}${name}` : null
  const [value, setValue] = useState(() => {
    const start = initial instanceof Function ? initial() : initial
    return key ? load(key, start, isValid) : start
  })

  useEffect(() => {
    if (!tool || !key) return
    try {
      save(tool, name, value)
    } catch {
      try {
        localStorage.removeItem(key)
      } catch {}
    }
  }, [tool, name, key, value])

  return [value, setValue]
}

export const useToolId = () => useContext(ToolStateContext)?.id ?? null

export type ToolState = Record<string, unknown>

export function readToolState(tool: StoredTool): ToolState {
  const prefix = toolPrefix(tool)
  const state: ToolState = {}
  try {
    for (const name of storedNames(prefix)) {
      const value = storable(tool, name, parseStored(localStorage.getItem(prefix + name)))
      if (value !== undefined) state[name] = value
    }
  } catch {}
  return state
}

export function writeToolState(tool: StoredTool, state: ToolState) {
  try {
    for (const [name, value] of Object.entries(state)) save(tool, name, value)
  } catch {}
}

/** Older versions stored the input of some sensitive tools. */
export function purgeSensitiveState(tools: readonly StoredTool[]) {
  try {
    for (const tool of tools) {
      if (!tool.sensitive) continue
      const prefix = toolPrefix(tool)
      for (const name of storedNames(prefix)) {
        const value = parseStored(localStorage.getItem(prefix + name))
        localStorage.removeItem(prefix + name)
        save(tool, name, value)
      }
    }
  } catch {}
}

let clearCount = 0
const clearListeners = new Set<() => void>()

export function clearToolData() {
  try {
    for (const name of storedNames(PREFIX)) localStorage.removeItem(PREFIX + name)
  } catch {}
  clearCount++
  for (const listener of clearListeners) listener()
}

/** Changes after every clear; use it as a key so an open tool drops the values it still holds in memory. */
export const useClearCount = () =>
  useSyncExternalStore(
    (listener) => {
      clearListeners.add(listener)
      return () => clearListeners.delete(listener)
    },
    () => clearCount,
  )

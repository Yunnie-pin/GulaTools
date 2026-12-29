import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Tool } from "@/lib/tool"
import { findTool, tools } from "@/tools/registry"
import { decodeSharedState, sharedStateFromHash } from "./share"
import { copyToolShareLink } from "./tool-share"

const SECRET = "sangat-rahasia"

const stored = new Map<string, string>()
const writeText = vi.fn(async (_text: string) => {})

beforeEach(() => {
  stored.clear()
  writeText.mockClear()
  vi.stubGlobal("localStorage", {
    get length() {
      return stored.size
    },
    key: (index: number) => [...stored.keys()][index] ?? null,
    getItem: (key: string) => stored.get(key) ?? null,
  })
  vi.stubGlobal("navigator", { clipboard: { writeText } })
  vi.stubGlobal("window", {
    location: { origin: "https://gulatools.dev", pathname: "/tool" },
    setTimeout: vi.fn(),
  })
  return () => vi.unstubAllGlobals()
})

async function sharedState(tool: Tool) {
  await copyToolShareLink(tool)
  const url = new URL(writeText.mock.lastCall?.[0] ?? "")
  return decodeSharedState(sharedStateFromHash(url.hash) ?? "")
}

const store = (tool: Tool, name: string, value: unknown) =>
  stored.set(`gulatools:tool:${tool.id}:${name}`, JSON.stringify(value))

describe("copyToolShareLink", () => {
  it.each(tools.filter((tool) => tool.sensitive))("never shares what was entered in $id", async (tool) => {
    for (const name of ["input", "text", "ssid", "key", "password"]) store(tool, name, SECRET)
    store(tool, "signSettings", { alg: "HS256", key: SECRET })
    expect(JSON.stringify(await sharedState(tool))).not.toContain(SECRET)
  })

  it("still shares the options of a sensitive tool and the input of other tools", async () => {
    const curl = findTool("curl")!
    store(curl, "target", "go")
    expect(await sharedState(curl)).toEqual({ target: "go" })

    const json = findTool("json-formatter")!
    store(json, "input", "{}")
    expect(await sharedState(json)).toEqual({ input: "{}" })
  })
})

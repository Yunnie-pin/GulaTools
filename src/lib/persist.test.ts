import { beforeEach, describe, expect, it, vi } from "vitest"
import { findTool, tools } from "@/tools/registry"
import { clearToolData, purgeSensitiveState, readToolState, writeToolState } from "./persist"

const curl = { id: "curl", sensitive: { options: ["target"] } }
const json = { id: "json-formatter" }

let stored: Map<string, string>

beforeEach(() => {
  stored = new Map()
  vi.stubGlobal("localStorage", {
    get length() {
      return stored.size
    },
    key: (index: number) => [...stored.keys()][index] ?? null,
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
    removeItem: (key: string) => stored.delete(key),
  })
  return () => vi.unstubAllGlobals()
})

describe("writeToolState", () => {
  it("keeps only the declared options of a sensitive tool, whatever a link carries", () => {
    writeToolState(curl, { target: "go", input: "curl -u me:secret", token: "secret" })
    expect(readToolState(curl)).toEqual({ target: "go" })
    expect([...stored.values()].join()).not.toContain("secret")
  })

  it("drops secrets nested inside the JWT sign settings", () => {
    const jwt = findTool("jwt")!
    const settings = { alg: "HS256", expiresIn: "1h", issuedAt: true }
    writeToolState(jwt, { signSettings: { ...settings, key: "secret", payload: "secret" } })
    expect([...stored.values()].join()).not.toContain("secret")
    expect(readToolState(jwt)).toEqual({ signSettings: settings })
  })

  it("keeps the input of other tools", () => {
    writeToolState(json, { indent: 4, input: "{}" })
    expect(readToolState(json)).toEqual({ indent: 4, input: "{}" })
  })
})

describe("purgeSensitiveState", () => {
  it("removes input saved by older versions without touching options or other tools", () => {
    stored.set("gulatools:tool:curl:input", '"curl -u me:secret"')
    stored.set("gulatools:tool:curl:target", '"go"')
    stored.set("gulatools:tool:wifi-qr:ssid", '"Rumah"')
    stored.set("gulatools:tool:wifi-qr:hidden", "true")
    stored.set("gulatools:tool:json-formatter:input", '"{}"')
    stored.set("gulatools:theme", "{}")

    purgeSensitiveState(tools)

    expect(Object.fromEntries(stored)).toEqual({
      "gulatools:tool:curl:target": '"go"',
      "gulatools:tool:wifi-qr:hidden": "true",
      "gulatools:tool:json-formatter:input": '"{}"',
      "gulatools:theme": "{}",
    })
  })

  it("strips secrets nested inside a stored option", () => {
    stored.set("gulatools:tool:jwt:signSettings", '{"alg":"HS512","key":"secret"}')
    purgeSensitiveState(tools)
    expect(stored.get("gulatools:tool:jwt:signSettings")).toBe('{"alg":"HS512"}')
  })
})

describe("clearToolData", () => {
  it("removes every tool's data and keeps preferences", () => {
    stored.set("gulatools:tool:json-formatter:input", '"{}"')
    stored.set("gulatools:tool:curl:target", '"go"')
    stored.set("gulatools:theme", "{}")
    stored.set("gulatools:usage", "{}")

    clearToolData()

    expect([...stored.keys()]).toEqual(["gulatools:theme", "gulatools:usage"])
  })
})

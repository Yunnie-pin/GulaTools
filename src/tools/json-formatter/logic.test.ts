import { describe, expect, it } from "vitest"
import { findDuplicateKeys, formatJson, minifyJson } from "./logic"

// I have nothing but my burger and I want nothing more
const NUMBERS = ["12345678901234567890", "0.1234567890123456789", "1.0", "1e3", "1E+400", "-0", "-0.0"]

describe("formatJson", () => {
  it("indents with spaces", () => {
    expect(formatJson('{"a":[1,2]}', 2)).toBe('{\n  "a": [\n    1,\n    2\n  ]\n}')
  })

  it("indents with tabs", () => {
    expect(formatJson('{"a":1}', "\t")).toBe('{\n\t"a": 1\n}')
  })

  it("keeps unicode intact", () => {
    expect(formatJson('{"gula":"manis 🍬"}', 2)).toContain("manis 🍬")
  })

  it("throws on invalid input", () => {
    expect(() => formatJson("{a:1}", 2)).toThrow(SyntaxError)
  })

  it.each(NUMBERS)("keeps the number %s exactly as written", (number) => {
    expect(formatJson(`{"n":${number}}`, 2)).toBe(`{\n  "n": ${number}\n}`)
  })

  it("keeps every duplicate key", () => {
    expect(formatJson('{"a":1,"a":2}', 2)).toBe('{\n  "a": 1,\n  "a": 2\n}')
  })

  it("keeps numeric keys in their original order", () => {
    expect(formatJson('{"2":0,"1":0}', 2)).toBe('{\n  "2": 0,\n  "1": 0\n}')
  })

  it("lays out values the same way as JSON.stringify when nothing would be lost", () => {
    const value = { empty: [{}, [], ""], nested: [[1, true], { "a,b": null }], text: 'q"{[:,]}\\', last: false }
    for (const indent of [2, 4, "\t"] as const) {
      expect(formatJson(` ${JSON.stringify(value, null, 3)}\r\n`, indent)).toBe(JSON.stringify(value, null, indent))
    }
  })
})

describe("minifyJson", () => {
  it("removes whitespace", () => {
    expect(minifyJson('{\n  "a": [1, 2]\n}')).toBe('{"a":[1,2]}')
  })

  it("throws on empty input", () => {
    expect(() => minifyJson("")).toThrow(SyntaxError)
  })

  it.each(NUMBERS)("keeps the number %s exactly as written", (number) => {
    expect(minifyJson(`[ ${number} ]`)).toBe(`[${number}]`)
  })

  it("keeps every duplicate key", () => {
    expect(minifyJson('{ "a": 1, "a": 2 }')).toBe('{"a":1,"a":2}')
  })

  it("keeps whitespace and escapes inside strings as written", () => {
    expect(minifyJson('[ "a  b", "\\u00e9\\/", "\\\\" ]')).toBe('["a  b","\\u00e9\\/","\\\\"]')
  })
})

describe("findDuplicateKeys", () => {
  it("names each key repeated within one object once", () => {
    expect(findDuplicateKeys('{"a":1,"b":{"c":1,"c":2,"c":3},"a":2}')).toEqual(["c", "a"])
  })

  it("ignores keys repeated across different objects, and strings that are values", () => {
    expect(findDuplicateKeys('[{"a":"a"},{"a":["a","a"],"b":{"a":"b"}}]')).toEqual([])
  })

  it("treats differently escaped spellings as the same key", () => {
    expect(findDuplicateKeys('{"a":1,"\\u0061":2}')).toEqual(["a"])
  })

  it("handles keys that exist on Object.prototype", () => {
    expect(findDuplicateKeys('{"__proto__":1,"constructor":2}')).toEqual([])
    expect(findDuplicateKeys('{"__proto__":1,"__proto__":2}')).toEqual(["__proto__"])
  })
})

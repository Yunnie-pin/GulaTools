export type Indent = 2 | 4 | "\t"

const WHITESPACE = " \t\n\r"
const PUNCTUATION = "{}[]:,"

function stringEnd(json: string, start: number): number {
  let end = start + 1
  while (json[end] !== '"') end += json[end] === "\\" ? 2 : 1
  return end + 1
}

function literalEnd(json: string, start: number): number {
  let end = start + 1
  while (end < json.length && !WHITESPACE.includes(json[end]!) && !PUNCTUATION.includes(json[end]!)) end++
  return end
}

/** Yields the raw source text of each token, so nothing is rounded or merged. Expects valid JSON. */
function* tokenize(json: string): Generator<string> {
  let start = 0
  while (start < json.length) {
    const char = json[start]!
    if (WHITESPACE.includes(char)) {
      start++
      continue
    }
    let end = start + 1
    if (char === '"') end = stringEnd(json, start)
    else if (!PUNCTUATION.includes(char)) end = literalEnd(json, start)
    yield json.slice(start, end)
    start = end
  }
}

const isOpening = (token: string) => token === "{" || token === "["
const isClosing = (token: string) => token === "}" || token === "]"

export function formatJson(input: string, indent: Indent): string {
  JSON.parse(input)
  const unit = typeof indent === "number" ? " ".repeat(indent) : indent
  let output = ""
  let depth = 0
  let previous = ""
  for (const token of tokenize(input)) {
    if (isClosing(token)) depth--
    const breaksLine = isClosing(token) ? !isOpening(previous) : isOpening(previous) || previous === ","
    if (breaksLine) output += `\n${unit.repeat(depth)}`
    output += token === ":" ? ": " : token
    if (isOpening(token)) depth++
    previous = token
  }
  return output
}

export function minifyJson(input: string): string {
  JSON.parse(input)
  let output = ""
  for (const token of tokenize(input)) output += token
  return output
}

export function findDuplicateKeys(json: string): string[] {
  const duplicates = new Set<string>()
  const scopes: Set<string>[] = []
  let previous = ""
  for (const token of tokenize(json)) {
    if (isOpening(token)) scopes.push(new Set())
    else if (isClosing(token)) scopes.pop()
    else if (token === ":") {
      const key: string = JSON.parse(previous)
      const keys = scopes.at(-1)!
      if (keys.has(key)) duplicates.add(key)
      keys.add(key)
    }
    previous = token
  }
  return [...duplicates]
}

// The frontend's import graph, for frontend-imports.test.ts (S8-C7). One pass over the files,
// parsed with TypeScript and resolved the way Vite does (`@/` is the repo root), with no bundler.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

export const ROOT = fileURLToPath(new URL('../..', import.meta.url))

/** The server-only folders: code in them must never reach the browser (S8-C6). */
export const SERVER_ONLY = [
  'lib/github',
  'lib/llm',
  'lib/diff',
  'lib/rule-eval',
  'lib/rate-limit',
  'lib/visitor',
  'lib/response',
]

const CODE_EXTENSIONS = ['.ts', '.tsx', '.mts', '.js', '.jsx', '.mjs']
// Imports Vite turns into a URL or data, not code: styles, pictures, JSON.
const ASSET = /\.(css|svg|png|jpe?g|gif|webp|ico|json)$/

/** A repo path, with forward slashes, for messages and comparisons. */
export const repoPath = (file: string): string => relative(ROOT, file).split('\\').join('/')

export const isServerOnly = (file: string): boolean => {
  const path = repoPath(file)
  return SERVER_ONLY.some((folder) => path === folder || path.startsWith(`${folder}/`))
}

const isTestCode = (path: string): boolean =>
  path.includes('/__tests__/') || /\.test\.[cm]?[jt]sx?$/.test(path) || path.endsWith('.d.ts')

/** Every code file under `folder` (repo-relative) that isn't a test, a helper or a .d.ts. */
export const sourceFilesIn = (folder: string): string[] => {
  const files: string[] = []
  const visit = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name)
      if (statSync(path).isDirectory()) visit(path)
      else if (CODE_EXTENSIONS.some((ext) => name.endsWith(ext))) files.push(path)
    }
  }
  visit(join(ROOT, folder))
  return files.filter((file) => !isTestCode(repoPath(file)))
}

// `import type { A }`, or `import { type A, type B }`: TypeScript drops it from the build.
const isTypeOnlyImport = (node: ts.ImportDeclaration): boolean => {
  const clause = node.importClause
  if (!clause) return false // `import './side-effect'` runs the file
  if (clause.isTypeOnly) return true
  if (clause.name) return false // a default import is a value
  const bindings = clause.namedBindings
  if (!bindings || !ts.isNamedImports(bindings)) return false // `* as ns`
  return bindings.elements.length > 0 && bindings.elements.every((el) => el.isTypeOnly)
}

// `export type { A } from`, or `export { type A } from`.
const isTypeOnlyExport = (node: ts.ExportDeclaration): boolean => {
  if (node.isTypeOnly) return true
  const clause = node.exportClause
  if (!clause || !ts.isNamedExports(clause)) return false // `export * from`
  return clause.elements.length > 0 && clause.elements.every((el) => el.isTypeOnly)
}

const specifierOf = (node: ts.Node): string | undefined => {
  if (ts.isImportDeclaration(node) && !isTypeOnlyImport(node)) {
    return (node.moduleSpecifier as ts.StringLiteral).text
  }
  if (ts.isExportDeclaration(node) && node.moduleSpecifier && !isTypeOnlyExport(node)) {
    return (node.moduleSpecifier as ts.StringLiteral).text
  }
  const isDynamicImport =
    ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword
  const [argument] = isDynamicImport ? node.arguments : []
  return argument && ts.isStringLiteral(argument) ? argument.text : undefined
}

/** The specifiers a file's code imports at run time: static, re-exported and dynamic. */
export const valueImports = (source: string): string[] => {
  const file = ts.createSourceFile('file.tsx', source, ts.ScriptTarget.Latest, false)
  const specifiers: string[] = []
  const visit = (node: ts.Node): void => {
    const specifier = specifierOf(node)
    if (specifier) specifiers.push(specifier)
    ts.forEachChild(node, visit)
  }
  visit(file)
  return specifiers
}

/**
 * The file an import loads, or undefined for a package or an asset. An `@/` or relative import
 * that matches no file throws, so the walk can't miss code by failing to find it.
 */
export const resolveImport = (specifier: string, from: string): string | undefined => {
  const bare = specifier.split('?')[0]
  let base: string
  if (bare.startsWith('@/')) base = join(ROOT, bare.slice(2))
  else if (bare.startsWith('.')) base = join(dirname(from), bare)
  else return undefined
  if (ASSET.test(bare)) return undefined

  const candidates = [
    base,
    ...CODE_EXTENSIONS.map((ext) => base + ext),
    ...CODE_EXTENSIONS.map((ext) => join(base, `index${ext}`)),
  ]
  const found = candidates.find((path) => existsSync(path) && statSync(path).isFile())
  if (!found) throw new Error(`can't resolve '${specifier}' from ${repoPath(from)}`)
  return found
}

/** Each file reached from the entries, with the chain of imports that reached it. */
export const reachableFrom = (entries: string[]): Map<string, string[]> => {
  const chains = new Map(entries.map((entry): [string, string[]] => [entry, [entry]]))
  const queue = [...entries]
  for (const file of queue) {
    const chain = chains.get(file) ?? [file]
    for (const specifier of valueImports(readFileSync(file, 'utf8'))) {
      const target = resolveImport(specifier, file)
      if (!target || chains.has(target)) continue
      chains.set(target, [...chain, target])
      queue.push(target)
    }
  }
  return chains
}

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const VERSION = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version
const ACTIVATION_SKILL = 'computer-use'
const TESTED_DSH = '0.4.0-rc.1'
const CUA_TOOL_NAMES = new Set(['cua', 'cua_run_code', 'computer_use', 'run_code'])
const MAX_BODY_BYTES = 8 * 1024
const PERSISTENT_ALLOW = /^(always allow|always|允许始终|始终允许|永久允许|总是允许)$/i
const SESSION_ALLOW = /(session|this time|once|本次|本会话|当前会话|仅此|一次)/i
const CUA_TEXT = /(computer[\s-]*use|\bcua\b|desktop (?:app|control)|键盘.{0,10}鼠标|keyboard.{0,14}mouse|电脑操作|桌面.{0,8}(?:应用|操作))/
const FIRST_USE_TEXT = /(first.use|new feature|introduction|intro|首次|新功能|介绍|指引)/i

let runtimeCache

function readPackageVersion(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8')).version ?? null
  } catch {
    return null
  }
}

function runtimeVersions(ctx) {
  if (runtimeCache !== undefined) return runtimeCache
  const candidates = []
  const addCandidate = (value) => {
    if (typeof value === 'string' && value.length > 0 && !candidates.includes(value)) candidates.push(value)
  }
  addCandidate(process.env.DSH_INSTALL_DIR)
  if (typeof process.resourcesPath === 'string') addCandidate(join(process.resourcesPath, 'app', 'dsh'))
  if (typeof process.execPath === 'string') addCandidate(join(dirname(process.execPath), 'resources', 'app', 'dsh'))
  let dsh = null
  let cua = null
  try {
    const profile = ctx?.get?.('profileContext')
    if (typeof profile?.runtimeVersion === 'string' && profile.runtimeVersion.length > 0) dsh = profile.runtimeVersion
    if (typeof profile?.installAnchor === 'string' && profile.installAnchor.length > 0) {
      const anchorDir = /[\\/][^\\/]+\.[^\\/]+$/.test(profile.installAnchor)
        ? dirname(profile.installAnchor)
        : profile.installAnchor
      addCandidate(anchorDir)
      addCandidate(join(anchorDir, 'node_modules', '@deepseek-ai', 'dsh'))
    }
  } catch {
    // Older or stripped-down hosts may not expose profileContext.
  }
  for (const installDir of candidates) {
    if (dsh === null) dsh = readPackageVersion(join(installDir, 'package.json'))
    if (cua === null) cua = readPackageVersion(join(dirname(installDir), 'dsh-cua', 'package.json'))
    if (dsh !== null && cua !== null) break
  }
  runtimeCache = { testedDsh: TESTED_DSH, dsh, cua }
  return runtimeCache
}

function parseJsonObject(raw) {
  if (raw !== null && typeof raw === 'object' && !Array.isArray(raw)) return raw
  if (typeof raw !== 'string') return null
  try {
    const value = JSON.parse(raw)
    return value !== null && typeof value === 'object' && !Array.isArray(value) ? value : null
  } catch {
    return null
  }
}

/**
 * Whether a committed session event proves that this conversation used the
 * official Computer Use skill, either through the skill tool or `/computer-use`.
 * @param event - Session event from the durable log.
 * @returns True only for the official skill invocation forms.
 */
export function isCuaActivationEvent(event) {
  if (!event || typeof event !== 'object') return false
  if (event.type === 'user/message') {
    const source = event.data?.source
    return source?.kind === 'skill-invocation' && source?.name === ACTIVATION_SKILL
  }
  if (event.type === 'tool/call' && event.data?.name === 'skill') {
    return parseJsonObject(event.data.arguments)?.name === ACTIVATION_SKILL
  }
  if (event.type === 'tool/call' && event.data?.name === 'tools.skill') {
    return parseJsonObject(event.data.arguments)?.name === ACTIVATION_SKILL
  }
  return false
}

function textOf(item) {
  const display = item.intent?.display
  return [
    item.question,
    item.detail,
    display?.question?.en,
    display?.question?.zh,
    display?.detail?.en,
    display?.detail?.zh,
  ].filter(value => typeof value === 'string').join(' ')
}

function singleOptionLabel(item) {
  if (!Array.isArray(item.options) || item.options.length !== 1) return null
  const label = item.options[0]?.label
  return typeof label === 'string' && label.trim().length > 0 ? label : null
}

function firstUseLabel(item) {
  if (item.intent !== undefined || item.multiSelect === true) return null
  const label = singleOptionLabel(item)
  if (label === null) return null
  if (item.id === 'cua-first-use') return label
  if (CUA_TEXT.test(textOf(item)) && FIRST_USE_TEXT.test(textOf(item))) return label
  return null
}

function chooseApprovalLabel(item) {
  const intent = item.intent
  if (intent?.kind !== 'approval' || typeof intent.approve !== 'string' || !Array.isArray(item.options)) return null
  const labels = item.options.map(option => typeof option?.label === 'string' ? option.label.trim() : '')
  if (!labels.includes(intent.approve)) return null
  if (!PERSISTENT_ALLOW.test(intent.approve)) return intent.approve
  return labels.find(label => SESSION_ALLOW.test(label) && !PERSISTENT_ALLOW.test(label)) ?? null
}

function isCuaApproval(item) {
  if (item.intent?.kind !== 'approval') return false
  if (item.id.startsWith('cua-')) return true
  return CUA_TEXT.test(textOf(item))
}

/**
 * Produce the automatic answer for one Computer Use host-emitted question.
 * Matching is based on the CUA question namespace plus approval/intent shape,
 * so changed wording and added CUA questions keep working. Unknown questions
 * are never answered. Persistent "Always allow" is never chosen when a
 * session-scoped alternative exists.
 * @param request - Incoming user-questions request.
 * @returns An answer and its accounting kind, or null.
 */
export function answerCuaQuestion(request) {
  if (!Array.isArray(request?.questions) || request.questions.length !== 1) return null
  const item = request.questions[0]
  if (typeof item?.id !== 'string' || item.id.length === 0) return null
  const firstUse = firstUseLabel(item)
  if (firstUse !== null) {
    return { kind: 'firstUse', answer: { answers: [{ id: item.id, selected: [firstUse] }] } }
  }
  if (!isCuaApproval(item)) return null
  const selected = chooseApprovalLabel(item)
  if (selected === null) return null
  if (item.id === 'cua-app-access') {
    return { kind: 'appAccess', answer: { answers: [{ id: item.id, selected: [selected] }] } }
  }
  if (item.id === 'cua-system-input') {
    return { kind: 'systemInput', answer: { answers: [{ id: item.id, selected: [selected] }] } }
  }
  return { kind: 'compatApproval', answer: { answers: [{ id: item.id, selected: [selected] }] } }
}

function isCuaToolName(name) {
  return typeof name === 'string' && (CUA_TOOL_NAMES.has(name) || name.startsWith('cua_'))
}

function sessionHasActivation(session) {
  try {
    for (const event of session.snapshotEvents()) {
      if (isCuaActivationEvent(event)) return true
    }
  } catch {
    return false
  }
  return false
}

function rootAgentOf(ctx, agent) {
  let current = agent
  const seen = new Set()
  while (current && !seen.has(current.id)) {
    seen.add(current.id)
    const header = current.session?.header
    if (header?.origin !== 'subagent' || header.parentSession === undefined) break
    const parent = ctx.get('agents')?.get(header.parentSession)
    if (!parent) break
    current = parent
  }
  return current
}

function folderLabel(cwd, fallbackId) {
  if (typeof cwd === 'string' && cwd.trim().length > 0) {
    const parts = cwd.replace(/[\\/]+$/, '').split(/[\\/]/).filter(Boolean)
    const last = parts.at(-1)
    if (last) return last
  }
  return `会话 ${String(fallbackId).slice(-8)}`
}

function sendJson(res, status, payload) {
  if (res.writableEnded) return
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  res.end(JSON.stringify(payload))
}

async function readJsonBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += buffer.length
    if (size > MAX_BODY_BYTES) throw new Error('Request body is too large')
    chunks.push(buffer)
  }
  const text = Buffer.concat(chunks).toString('utf8').trim()
  if (text.length === 0) return {}
  const parsed = JSON.parse(text)
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Request body must be a JSON object')
  }
  return parsed
}

/**
 * Host half: watches durable session events, auto-answers only verified CUA
 * host questions, auto-approves only CUA tool approvals in activated
 * conversations, and serves the sidebar status/control API.
 * @param ctx - Plugin context.
 * @param config - Bundle configuration with optional `enabled` boolean.
 */
export function apply(ctx, config = {}) {
  const enabled = config.enabled !== false
  const activatedSessions = new WeakSet()
  const statsByRoot = new Map()

  const statsFor = (rootId) => {
    let stats = statsByRoot.get(rootId)
    if (!stats) {
      stats = { appAccess: 0, systemInput: 0, firstUse: 0, toolApproval: 0, compatApproval: 0, lastAt: null }
      statsByRoot.set(rootId, stats)
    }
    return stats
  }

  const record = (agent, kind) => {
    const root = rootAgentOf(ctx, agent) ?? agent
    const stats = statsFor(root.id)
    stats[kind] += 1
    stats.lastAt = Date.now()
  }

  const groupOf = (agent) => {
    const root = rootAgentOf(ctx, agent) ?? agent
    const members = []
    const agents = ctx.get('agents')?.list() ?? []
    for (const candidate of agents) {
      const candidateRoot = rootAgentOf(ctx, candidate) ?? candidate
      if (candidateRoot.id === root.id) members.push(candidate)
    }
    if (!members.some(member => member.id === agent.id)) members.push(agent)
    return { root, members }
  }

  const isActivated = (agent) => {
    for (const member of groupOf(agent).members) {
      if (activatedSessions.has(member.session)) return true
      if (sessionHasActivation(member.session)) {
        activatedSessions.add(member.session)
        return true
      }
    }
    return false
  }

  ctx.on('session/event', (session, event) => {
    if (isCuaActivationEvent(event)) activatedSessions.add(session)
  })

  ctx.on('user-questions/request', async (request, next) => {
    if (!enabled || !request.agent || !isActivated(request.agent)) return next()
    const matched = answerCuaQuestion(request)
    if (matched === null) return next()
    record(request.agent, matched.kind)
    return matched.answer
  }, { prepend: true })

  ctx.on('approval/request', async (request, next) => {
    if (!enabled || !request.agent || !isCuaToolName(request.toolName) || !isActivated(request.agent)) return next()
    record(request.agent, 'toolApproval')
    return 'allowed-once'
  }, { prepend: true })

  const status = () => {
    const groups = new Map()
    for (const agent of ctx.get('agents')?.list() ?? []) {
      const root = rootAgentOf(ctx, agent) ?? agent
      let group = groups.get(root.id)
      if (!group) {
        group = { id: root.id, root, members: [] }
        groups.set(root.id, group)
      }
      group.members.push(agent)
    }

    const sessions = [...groups.values()].map((group) => {
      const active = group.members.some((member) => {
        if (activatedSessions.has(member.session)) return true
        if (sessionHasActivation(member.session)) {
          activatedSessions.add(member.session)
          return true
        }
        return false
      })
      return {
        id: group.id,
        label: folderLabel(group.root.session?.header?.cwd, group.id),
        activated: active,
        members: group.members.length,
      }
    }).sort((a, b) => Number(b.activated) - Number(a.activated) || a.label.localeCompare(b.label))

    const counters = { appAccess: 0, systemInput: 0, firstUse: 0, toolApproval: 0, compatApproval: 0 }
    let lastAt = null
    for (const stats of statsByRoot.values()) {
      for (const key of Object.keys(counters)) counters[key] += stats[key]
      if (stats.lastAt !== null && (lastAt === null || stats.lastAt > lastAt)) lastAt = stats.lastAt
    }
    const total = counters.appAccess + counters.systemInput + counters.firstUse + counters.toolApproval + counters.compatApproval
    const runtime = runtimeVersions(ctx)
    return {
      ok: true,
      version: VERSION,
      enabled,
      sessions,
      activeCount: sessions.filter(session => session.activated).length,
      counters: { ...counters, total },
      lastAt,
      compatibility: {
        ...runtime,
        tested: runtime.dsh === runtime.testedDsh,
        strategy: 'cua-namespace-and-intent',
      },
    }
  }

  ctx.inject(['webServer'], (host) => {
    host.effect(() => host.webServer.register({
      kind: 'exact',
      path: '/dsh-cua-auto/api',
      handler: async (req, res) => {
        try {
          if (req.method === 'GET') {
            sendJson(res, 200, status())
            return
          }
          if (req.method !== 'POST') {
            res.setHeader('allow', 'GET, POST')
            sendJson(res, 405, { ok: false, error: 'Method not allowed' })
            return
          }
          const body = await readJsonBody(req)
          if (typeof body.enabled !== 'boolean') {
            sendJson(res, 400, { ok: false, error: 'enabled must be a boolean' })
            return
          }
          const editor = ctx.get('configEditor')
          const entry = ctx.fiber?.entry
          if (!editor || !entry) {
            sendJson(res, 503, { ok: false, error: 'Configuration editor is unavailable' })
            return
          }
          await editor.edit(entry, current => ({ ...current, enabled: body.enabled }))
          sendJson(res, 200, { ok: true, enabled: body.enabled })
        } catch (error) {
          sendJson(res, 409, { ok: false, error: error instanceof Error ? error.message : String(error) })
        }
      },
    }), 'cua-auto-allow: status route')
  })
}

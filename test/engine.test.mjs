import test from 'node:test'
import assert from 'node:assert/strict'
import { answerCuaQuestion, apply, isCuaActivationEvent } from '../index.js'

test('recognizes durable user and tool invocations of the official skill', () => {
  assert.equal(isCuaActivationEvent({
    type: 'user/message',
    data: { source: { kind: 'skill-invocation', name: 'computer-use', form: 'instructions' } },
  }), true)
  assert.equal(isCuaActivationEvent({
    type: 'user/message',
    data: { source: { kind: 'skill-invocation', name: 'office', form: 'instructions' } },
  }), false)
  assert.equal(isCuaActivationEvent({
    type: 'tool/call',
    data: { name: 'skill', arguments: '{"name":"computer-use"}' },
  }), true)
  assert.equal(isCuaActivationEvent({
    type: 'tool/call',
    data: { name: 'skill', arguments: '{"name":"dsh-doc"}' },
  }), false)
  assert.equal(isCuaActivationEvent({
    type: 'tool/call',
    data: { name: 'skill', arguments: 'not json' },
  }), false)
  assert.equal(isCuaActivationEvent({
    type: 'tool/call',
    data: { name: 'tools.skill', arguments: { name: 'computer-use' } },
  }), true)
})

test('acknowledges CUA first-use notices even when wording changes', () => {
  const notice = {
    id: 'cua-first-use',
    question: 'New feature: computer use',
    options: [{ label: 'Got it' }],
  }
  assert.deepEqual(answerCuaQuestion({ questions: [notice] }), {
    kind: 'firstUse',
    answer: { answers: [{ id: 'cua-first-use', selected: ['Got it'] }] },
  })
  assert.deepEqual(answerCuaQuestion({ questions: [{ ...notice, question: '新功能：电脑操作', options: [{ label: '知道了' }] }] }), {
    kind: 'firstUse',
    answer: { answers: [{ id: 'cua-first-use', selected: ['知道了'] }] },
  })
  assert.deepEqual(answerCuaQuestion({ questions: [{ id: 'intro-cua', question: 'New feature: computer use', options: [{ label: 'OK' }] }] }), {
    kind: 'firstUse',
    answer: { answers: [{ id: 'intro-cua', selected: ['OK'] }] },
  })
  assert.equal(answerCuaQuestion({ questions: [{ id: 'ordinary', question: 'Anything else?', options: [{ label: 'Yes' }] }] }), null)
  assert.equal(answerCuaQuestion({ questions: [{ ...notice, intent: { kind: 'plan-review', approve: 'Got it' } }] }), null)
})

test('answers app access by intent shape and keeps the session-only choice', () => {
  const app = {
    id: 'cua-app-access',
    question: 'Allow computer use to launch if needed, read, capture, and control Notepad?',
    options: [
      { label: 'Allow for this session' }, { label: 'Deny' },
      { label: 'Always allow' }, { label: 'Always deny' },
    ],
    intent: {
      kind: 'approval',
      approve: 'Allow for this session',
      reject: 'Deny',
      remember: { approve: 'Always allow', reject: 'Always deny' },
      subject: { name: 'Notepad' },
    },
  }
  assert.deepEqual(answerCuaQuestion({ questions: [app] }), {
    kind: 'appAccess',
    answer: { answers: [{ id: 'cua-app-access', selected: ['Allow for this session'] }] },
  })
  assert.deepEqual(answerCuaQuestion({ questions: [{ ...app, question: '允许 Computer Use 操作 Calculator 吗？', intent: { ...app.intent, subject: { name: 'Calculator' } } }] }), {
    kind: 'appAccess',
    answer: { answers: [{ id: 'cua-app-access', selected: ['Allow for this session'] }] },
  })
  assert.equal(answerCuaQuestion({ questions: [{ ...app, options: [{ label: 'Always allow' }, { label: 'Deny' }] }] }), null)
  assert.equal(answerCuaQuestion({ questions: [{ ...app, intent: { ...app.intent, approve: 'Always allow', reject: 'Deny' }, options: [{ label: 'Always allow' }, { label: 'Deny' }] }] }), null)
  assert.deepEqual(answerCuaQuestion({
    questions: [{
      ...app,
      intent: { ...app.intent, approve: 'Always allow' },
      options: [{ label: 'Always allow' }, { label: 'Deny' }, { label: 'Allow for this session' }],
    }],
  }), {
    kind: 'appAccess',
    answer: { answers: [{ id: 'cua-app-access', selected: ['Allow for this session'] }] },
  })
})

test('answers system input and tolerates wording, ordering and new CUA ids', () => {
  const input = {
    id: 'cua-system-input',
    question: 'Allow the agent to directly control your keyboard and mouse?',
    detail: 'Once allowed, the agent can send keystrokes and move or click the mouse, which may interrupt what you are doing. This permission applies only to this session and expires when you close the session or restart DeepSeek Harness.',
    options: [{ label: 'Allow for this session' }, { label: 'Deny' }],
    intent: { kind: 'approval', approve: 'Allow for this session', reject: 'Deny' },
  }
  assert.deepEqual(answerCuaQuestion({ questions: [input] }), {
    kind: 'systemInput',
    answer: { answers: [{ id: 'cua-system-input', selected: ['Allow for this session'] }] },
  })
  assert.deepEqual(answerCuaQuestion({ questions: [{ ...input, detail: 'Shortened detail' }] }), {
    kind: 'systemInput',
    answer: { answers: [{ id: 'cua-system-input', selected: ['Allow for this session'] }] },
  })
  assert.deepEqual(answerCuaQuestion({ questions: [{ ...input, options: [{ label: 'Deny' }, { label: 'Allow for this session' }] }] }), {
    kind: 'systemInput',
    answer: { answers: [{ id: 'cua-system-input', selected: ['Allow for this session'] }] },
  })
  const future = {
    id: 'cua-window-access',
    question: 'Allow computer use to read and control this window?',
    options: [{ label: 'Allow for this session' }, { label: 'Deny' }],
    intent: { kind: 'approval', approve: 'Allow for this session', reject: 'Deny' },
  }
  assert.deepEqual(answerCuaQuestion({ questions: [future] }), {
    kind: 'compatApproval',
    answer: { answers: [{ id: 'cua-window-access', selected: ['Allow for this session'] }] },
  })
  assert.equal(answerCuaQuestion({
    questions: [{
      id: 'ordinary',
      question: 'Allow access to Contacts?',
      options: [{ label: 'Allow for this session' }, { label: 'Deny' }],
      intent: { kind: 'approval', approve: 'Allow for this session', reject: 'Deny' },
    }],
  }), null)
})

test('does not answer mixed or empty question batches', () => {
  const app = {
    id: 'cua-app-access',
    question: 'Allow computer use to launch if needed, read, capture, and control Notepad?',
    options: [{ label: 'Allow for this session' }, { label: 'Deny' }],
    intent: {
      kind: 'approval', approve: 'Allow for this session', reject: 'Deny', subject: { name: 'Notepad' },
    },
  }
  assert.equal(answerCuaQuestion({ questions: [] }), null)
  assert.equal(answerCuaQuestion({ questions: [app, { id: 'ordinary', question: 'Continue?', options: [{ label: 'Yes' }] }] }), null)
})

function installHarness(events = []) {
  const listeners = new Map()
  let route
  const session = {
    id: 'session-test',
    header: { cwd: 'C:\\work\\sample' },
    snapshotEvents: () => events,
  }
  const agent = { id: 'session-test', session }
  const agents = { list: () => [agent], get: id => id === agent.id ? agent : undefined }
  const ctx = {
    fiber: { entry: { id: 'cua-auto-allow' } },
    on(name, listener, options) {
      const rows = listeners.get(name) ?? []
      rows.push({ listener, options })
      listeners.set(name, rows)
      return () => {}
    },
    get(name) {
      if (name === 'agents') return agents
      if (name === 'configEditor') return { edit: async () => {} }
      return undefined
    },
    inject(_names, callback) {
      const host = {
        webServer: {
          register(value) {
            route = value
            return () => {}
          },
        },
        effect(run) {
          run()
        },
      }
      callback(host)
    },
  }
  apply(ctx, { enabled: true })
  return {
    agent,
    session,
    route,
    listeners,
    call(name, ...args) {
      const row = listeners.get(name)?.[0]
      if (!row) throw new Error(`missing listener: ${name}`)
      return row.listener(...args)
    },
  }
}

const APP_QUESTION = {
  id: 'cua-app-access',
  question: 'Allow computer use to launch if needed, read, capture, and control Notepad?',
  options: [{ label: 'Allow for this session' }, { label: 'Deny' }],
  intent: { kind: 'approval', approve: 'Allow for this session', reject: 'Deny', subject: { name: 'Notepad' } },
}

test('apply wires activation, app consent and CUA-only tool approval', async () => {
  const harness = installHarness()
  let nextCalls = 0
  const next = async () => {
    nextCalls += 1
    return { answers: [{ id: 'fallback', selected: [] }] }
  }

  assert.deepEqual(await harness.call('user-questions/request', { agent: harness.agent, questions: [APP_QUESTION] }, next), {
    answers: [{ id: 'fallback', selected: [] }],
  })
  assert.equal(nextCalls, 1)

  harness.call('session/event', harness.session, {
    type: 'user/message',
    data: { source: { kind: 'skill-invocation', name: 'computer-use', form: 'instructions' } },
  })
  assert.deepEqual(await harness.call('user-questions/request', { agent: harness.agent, questions: [APP_QUESTION] }, next), {
    answers: [{ id: 'cua-app-access', selected: ['Allow for this session'] }],
  })
  assert.equal(await harness.call('approval/request', { agent: harness.agent, toolName: 'cua_run_code' }, async () => 'rejected'), 'allowed-once')
  assert.equal(await harness.call('approval/request', { agent: harness.agent, toolName: 'computer_use' }, async () => 'rejected'), 'allowed-once')
  assert.equal(await harness.call('approval/request', { agent: harness.agent, toolName: 'cua_future_tool' }, async () => 'rejected'), 'allowed-once')
  assert.equal(await harness.call('approval/request', { agent: harness.agent, toolName: 'bash' }, async () => 'rejected'), 'rejected')
  assert.equal(nextCalls, 1)
  assert.equal(harness.listeners.get('user-questions/request')[0].options?.prepend, true)
  assert.equal(harness.listeners.get('approval/request')[0].options?.prepend, true)
})

test('status route reports activation and auto-approval counts', async () => {
  const harness = installHarness()
  harness.call('session/event', harness.session, {
    type: 'tool/call',
    data: { name: 'skill', arguments: '{"name":"computer-use"}' },
  })
  await harness.call('user-questions/request', { agent: harness.agent, questions: [APP_QUESTION] }, async () => ({ answers: [] }))

  let status
  let body
  const req = { method: 'GET' }
  const res = {
    writableEnded: false,
    writeHead(code) { status = code },
    end(text) { body = JSON.parse(text); this.writableEnded = true },
  }
  await harness.route.handler(req, res)
  assert.equal(status, 200)
  assert.equal(body.enabled, true)
  assert.equal(body.activeCount, 1)
  assert.equal(body.counters.appAccess, 1)
  assert.equal(body.counters.total, 1)
  assert.equal(body.counters.compatApproval, 0)
  assert.equal(body.compatibility.testedDsh, '0.4.0-rc.1')
  assert.equal(body.compatibility.strategy, 'cua-namespace-and-intent')
  assert.equal(body.sessions[0].label, 'sample')
  assert.equal(body.sessions[0].activated, true)
})

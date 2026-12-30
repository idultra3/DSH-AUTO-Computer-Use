window.__ModuleLoader__.load({
  id: '@local/dsh-cua-auto-allow',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useState } = React
    const NS = 'cuaAutoAllow'

    const zh = {
      entry: 'Computer Use 授权',
      eyebrow: 'DSH 插件',
      title: 'Computer Use 自动授权',
      subtitle: '调用官方 /computer-use 技能后，让当前会话的桌面操作不再等待授权；其他工具仍按正常审批处理。',
      enabled: '自动放行已启用',
      disabled: '自动放行已暂停',
      enabledHint: '看到官方技能被调用后自动生效，无需逐次点击。',
      disabledHint: '暂停后，Computer Use 恢复原有的授权弹窗。',
      switchLabel: '启用自动放行',
      activeSessions: '已激活会话',
      recordedSessions: '已记录会话',
      autoApprovals: '本次运行已自动放行',
      activeValue: '生效中',
      pausedValue: '已暂停',
      sessionsTitle: '当前会话',
      refresh: '刷新',
      loading: '正在读取状态…',
      requestError: '读取状态失败：',
      toggleError: '切换失败：',
      emptySessions: '暂时没有活动会话。打开一个会话并调用 /computer-use 后，这里会显示为“已激活”。',
      activated: '已激活',
      pausedRecorded: '已记录 · 暂停中',
      waiting: '等待技能调用',
      rootSession: '会话',
      subagentNote: '含 {count} 个子代理',
      howTitle: '工作方式',
      howOneTitle: '只认真实技能调用',
      howOne: '只有在会话日志中出现官方 computer-use 技能调用（/computer-use 或 skill 工具）后才激活。',
      howTwoTitle: '只批 CUA 自己的请求',
      howTwo: '应用授权选择“本会话允许”，不写入“始终允许”；系统键鼠授权也只对当前会话生效。',
      howThreeTitle: '系统边界保持原样',
      howThree: '不会更改其他工具的审批，也不能绕过 Windows UAC、锁屏或操作系统权限。',
      lastApproval: '最近自动放行',
      noApprovalYet: '尚未自动放行',
      appLabel: '应用',
      inputLabel: '键鼠',
      introLabel: '提示',
      toolLabel: '工具',
      compatLabel: '兼容',
      compatTitle: '兼容性',
      compatBadgeTested: '测试版本一致',
      compatBadgeForward: '兼容模式',
      compatTested: '已测试 DSH {version}',
      compatCurrent: '当前 DSH {dsh} · CUA {cua}',
      compatSame: '运行版本与测试版本一致。',
      compatForward: '运行版本与已测试版本不同；插件会继续按 CUA 命名空间和审批结构匹配。若长时间不生效，请更新插件或查看仓库里的兼容性指南。',
      compatNoData: '未能读取运行版本；插件仍会按 CUA 命名空间和审批结构尝试匹配。',
      compatUnknown: '未知',
      sessionId: 'ID',
      totalSuffix: '次',
      footer: 'Computer Use Auto Allow · v{version}',
    }

    const en = {
      entry: 'Computer Use access',
      eyebrow: 'DSH plugin',
      title: 'Computer Use auto-allow',
      subtitle: 'After you invoke the official /computer-use skill, desktop actions in that conversation stop waiting for approval. Other tools keep their normal approvals.',
      enabled: 'Auto-allow is on',
      disabled: 'Auto-allow is paused',
      enabledHint: 'It activates after the official skill is invoked, with no click needed for each request.',
      disabledHint: 'While paused, Computer Use shows its normal approval prompts again.',
      switchLabel: 'Enable auto-allow',
      activeSessions: 'Activated sessions',
      recordedSessions: 'Recorded sessions',
      autoApprovals: 'Auto-approved this run',
      activeValue: 'Active',
      pausedValue: 'Paused',
      sessionsTitle: 'Current sessions',
      refresh: 'Refresh',
      loading: 'Reading status…',
      requestError: 'Could not read status: ',
      toggleError: 'Could not switch: ',
      emptySessions: 'No live sessions right now. Open one and invoke /computer-use; it will appear here as Activated.',
      activated: 'Activated',
      pausedRecorded: 'Recorded · paused',
      waiting: 'Waiting for skill',
      rootSession: 'Session',
      subagentNote: '{count} subagents',
      howTitle: 'How it works',
      howOneTitle: 'Only real skill invocations count',
      howOne: 'A conversation activates only after its session log records the official computer-use skill via /computer-use or the skill tool.',
      howTwoTitle: 'Only Computer Use requests are answered',
      howTwo: 'App access uses Allow for this session, never Always allow. System keyboard and mouse approval is also session-only.',
      howThreeTitle: 'System boundaries stay intact',
      howThree: 'Other tool approvals are unchanged. Windows UAC, the lock screen, and operating-system permissions are never bypassed.',
      lastApproval: 'Latest auto-approval',
      noApprovalYet: 'No auto-approvals yet',
      appLabel: 'App',
      inputLabel: 'Input',
      introLabel: 'Intro',
      toolLabel: 'Tool',
      compatLabel: 'Compat',
      compatTitle: 'Compatibility',
      compatBadgeTested: 'Tested version',
      compatBadgeForward: 'Compatibility mode',
      compatTested: 'Tested on DSH {version}',
      compatCurrent: 'Current DSH {dsh} · CUA {cua}',
      compatSame: 'The running version matches the tested version.',
      compatForward: 'This version differs from the tested one. The plugin keeps matching by the CUA namespace and approval shape. If it stops working, update the plugin or follow the compatibility guide in the repository.',
      compatNoData: 'The running versions could not be read. The plugin will still try matching by CUA namespace and approval shape.',
      compatUnknown: 'unknown',
      sessionId: 'ID',
      totalSuffix: '',
      footer: 'Computer Use Auto Allow · v{version}',
    }

    function apiUrl(path) {
      const relative = path.replace(/^\/+/, '')
      if (typeof document === 'undefined') return `/${relative}`
      try {
        const url = new URL(relative, document.baseURI)
        return `${url.pathname}${url.search}`
      } catch {
        return `/${relative}`
      }
    }

    function SidebarIcon({ size = 18 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, style: { display: 'block' },
      },
      h('path', { d: 'M12 3.2 18.6 6v5.1c0 4-2.5 7-6.6 9.1-4.1-2.1-6.6-5.1-6.6-9.1V6L12 3.2Z' }),
      h('path', { d: 'm9.1 10.2 5.1 2-1.9 1.1-1 2.1-2.2-5.2Z' }))
    }

    function Badge({ active, children }) {
      return h('span', {
        style: {
          display: 'inline-flex', alignItems: 'center', gap: '5px',
          padding: '3px 9px', borderRadius: '999px', fontSize: '12px', fontWeight: 600,
          color: active ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-label-secondary)',
          border: `1px solid ${active ? 'currentColor' : 'var(--dsw-alias-border-l2)'}`,
          whiteSpace: 'nowrap',
        },
      }, active ? h('span', { 'aria-hidden': true, style: { width: '6px', height: '6px', borderRadius: '50%', background: 'currentColor' } }) : null, children)
    }

    function Stat({ label, value, suffix }) {
      return h('div', {
        style: {
          flex: '1 1 180px', minWidth: 0, padding: '16px 18px', borderRadius: '14px',
          background: 'var(--dsw-alias-bg-layer-1)', border: '1px solid var(--dsw-alias-border-l1)',
        },
      },
      h('div', { style: { fontSize: '12px', color: 'var(--dsw-alias-label-secondary)', marginBottom: '8px' } }, label),
      h('div', { style: { fontSize: '26px', lineHeight: 1.1, fontWeight: 700, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' } },
        String(value),
        suffix ? h('span', { style: { fontSize: '13px', fontWeight: 500, color: 'var(--dsw-alias-label-secondary)', marginLeft: '5px' } }, suffix) : null))
    }

    function InfoItem({ title, body, index }) {
      return h('div', { style: { display: 'flex', gap: '12px', alignItems: 'flex-start' } },
        h('span', {
          'aria-hidden': true,
          style: {
            flex: '0 0 26px', width: '26px', height: '26px', borderRadius: '8px',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '12px', fontWeight: 700, color: 'var(--dsw-alias-brand-primary)',
            background: 'var(--dsw-alias-bg-layer-2)', border: '1px solid var(--dsw-alias-border-l1)',
          },
        }, index),
        h('div', { style: { minWidth: 0 } },
          h('div', { style: { fontSize: '13px', fontWeight: 650, marginBottom: '3px' } }, title),
          h('div', { style: { fontSize: '13px', lineHeight: 1.65, color: 'var(--dsw-alias-label-secondary)' } }, body)))
    }

    function AutoAllowPanel({ t }) {
      const [data, setData] = useState(null)
      const [error, setError] = useState('')
      const [toggleError, setToggleError] = useState('')
      const [busy, setBusy] = useState(false)
      const [loading, setLoading] = useState(true)

      const load = useCallback(async (quiet = false) => {
        if (!quiet) setLoading(true)
        try {
          const response = await fetch(apiUrl('/dsh-cua-auto/api'), { cache: 'no-store' })
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          const next = await response.json()
          if (!next?.ok) throw new Error(next?.error || 'Bad response')
          setData(next)
          setError('')
        } catch (reason) {
          setError(String(reason?.message || reason))
        } finally {
          if (!quiet) setLoading(false)
        }
      }, [])

      useEffect(() => {
        void load()
        const timer = window.setInterval(() => {
          if (!document.hidden) void load(true)
        }, 5000)
        const onVisible = () => { if (!document.hidden) void load(true) }
        document.addEventListener('visibilitychange', onVisible)
        return () => {
          window.clearInterval(timer)
          document.removeEventListener('visibilitychange', onVisible)
        }
      }, [load])

      const toggle = async () => {
        if (!data || busy) return
        setBusy(true)
        setToggleError('')
        const wanted = !data.enabled
        try {
          const response = await fetch(apiUrl('/dsh-cua-auto/api'), {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ enabled: wanted }),
          })
          const body = await response.json().catch(() => null)
          if (!response.ok || !body?.ok) throw new Error(body?.error || `HTTP ${response.status}`)
          setData(current => current ? { ...current, enabled: wanted } : current)
          await new Promise(resolve => window.setTimeout(resolve, 350))
          await load(true)
        } catch (reason) {
          setToggleError(String(reason?.message || reason))
        } finally {
          setBusy(false)
        }
      }

      const enabled = data?.enabled === true
      const c = data?.counters ?? { total: 0, appAccess: 0, systemInput: 0, firstUse: 0, toolApproval: 0, compatApproval: 0 }
      const sessions = Array.isArray(data?.sessions) ? data.sessions : []
      const lastAt = data?.lastAt
      const lastText = lastAt ? new Date(lastAt).toLocaleString() : t('noApprovalYet')

      const header = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '22px' } },
          h('div', { style: { maxWidth: '660px' } },
            h('div', { style: { fontSize: '11px', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--dsw-alias-brand-primary)', fontWeight: 700, marginBottom: '8px' } }, t('eyebrow')),
            h('h1', { style: { margin: 0, fontSize: '30px', lineHeight: 1.2, letterSpacing: '-0.025em' } }, t('title')),
            h('p', { style: { margin: '10px 0 0', fontSize: '14px', lineHeight: 1.7, color: 'var(--dsw-alias-label-secondary)' } }, t('subtitle'))),
          h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } },
            h('button', {
              type: 'button', onClick: () => void load(), disabled: loading,
              style: {
                height: '34px', padding: '0 13px', borderRadius: '9px', cursor: loading ? 'default' : 'pointer',
                border: '1px solid var(--dsw-alias-border-l2)', background: 'var(--dsw-alias-bg-layer-1)',
                color: 'var(--dsw-alias-label-primary)', fontSize: '13px', opacity: loading ? 0.6 : 1,
              },
            }, loading ? t('loading') : t('refresh'))))

      const errorBanner = error ? h('div', {
          role: 'alert',
          style: {
            marginBottom: '16px', padding: '11px 14px', borderRadius: '10px', fontSize: '13px',
            color: 'var(--dsw-alias-state-error-primary)', border: '1px solid var(--dsw-alias-state-error-primary)',
            background: 'var(--dsw-alias-bg-layer-1)',
          },
        }, `${t('requestError')}${error}`) : null

      if (data === null) {
        const loadingCard = error ? null : h('section', {
          style: {
            padding: '22px', borderRadius: '16px',
            background: 'var(--dsw-alias-bg-layer-1)', border: '1px solid var(--dsw-alias-border-l1)',
            color: 'var(--dsw-alias-label-secondary)', fontSize: '13px',
          },
        }, t('loading'))
        return h('div', {
          style: {
            height: '100%', overflowY: 'auto', color: 'var(--dsw-alias-label-primary)',
            background: 'var(--dsw-alias-bg-base)',
          },
        }, h('div', { style: { maxWidth: '980px', margin: '0 auto', padding: '34px 28px 64px', boxSizing: 'border-box' } },
          header, errorBanner, loadingCard))
      }

      const statusCopy = h('div', { style: { minWidth: 0, flex: '1 1 300px' } },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '5px' } },
            h('div', { style: { fontSize: '17px', fontWeight: 650 } }, enabled ? t('enabled') : t('disabled')),
            h(Badge, { active: enabled }, enabled ? t('activeValue') : t('pausedValue'))),
          h('div', { style: { fontSize: '13px', lineHeight: 1.6, color: 'var(--dsw-alias-label-secondary)' } }, enabled ? t('enabledHint') : t('disabledHint')))

      const switchButton = h('button', {
          type: 'button', role: 'switch', 'aria-checked': enabled, 'aria-label': t('switchLabel'),
          onClick: () => void toggle(), disabled: busy || !data,
          style: {
            display: 'inline-flex', alignItems: 'center', gap: '10px', padding: '4px 6px 4px 12px',
            border: '1px solid var(--dsw-alias-border-l2)', borderRadius: '999px', cursor: busy || !data ? 'default' : 'pointer',
            background: 'var(--dsw-alias-bg-layer-2)', color: 'var(--dsw-alias-label-primary)',
            fontSize: '12px', fontWeight: 600, opacity: busy || !data ? 0.65 : 1,
          },
        },
        h('span', null, t('switchLabel')),
        h('span', {
          'aria-hidden': true,
          style: {
            width: '38px', height: '22px', borderRadius: '999px', padding: '2px', boxSizing: 'border-box',
            background: enabled ? 'var(--dsw-alias-brand-primary)' : 'var(--dsw-alias-border-l2)',
            display: 'inline-flex', alignItems: 'center', justifyContent: enabled ? 'flex-end' : 'flex-start',
            transition: 'background 120ms ease',
          },
        }, h('span', { style: { width: '18px', height: '18px', borderRadius: '50%', background: 'var(--dsw-alias-bg-base)' } })))

      const statusCard = h('section', {
          style: {
            display: 'flex', gap: '20px', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap',
            padding: '20px 22px', borderRadius: '16px', marginBottom: '16px',
            background: 'var(--dsw-alias-bg-layer-1)', border: '1px solid var(--dsw-alias-border-l1)',
          },
        }, statusCopy, switchButton)

      const toggleBanner = toggleError ? h('div', {
          role: 'alert',
          style: { marginBottom: '16px', fontSize: '13px', color: 'var(--dsw-alias-state-error-primary)' },
        }, `${t('toggleError')}${toggleError}`) : null

      const lastCard = h('div', {
          style: {
            flex: '1 1 220px', minWidth: 0, padding: '16px 18px', borderRadius: '14px',
            background: 'var(--dsw-alias-bg-layer-1)', border: '1px solid var(--dsw-alias-border-l1)',
          },
        },
        h('div', { style: { fontSize: '12px', color: 'var(--dsw-alias-label-secondary)', marginBottom: '8px' } }, t('lastApproval')),
        h('div', { style: { fontSize: '13px', lineHeight: 1.55, fontWeight: 550, wordBreak: 'break-word' } }, c.total > 0 ? lastText : t('noApprovalYet')),
        h('div', { style: { marginTop: '4px', fontSize: '11px', color: 'var(--dsw-alias-label-secondary)' } },
          `${t('appLabel')} ${c.appAccess} · ${t('inputLabel')} ${c.systemInput} · ${t('introLabel')} ${c.firstUse} · ${t('toolLabel')} ${c.toolApproval} · ${t('compatLabel')} ${c.compatApproval ?? 0}`))

      const statsRow = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' } },
          h(Stat, { label: enabled ? t('activeSessions') : t('recordedSessions'), value: data?.activeCount ?? 0 }),
          h(Stat, { label: t('autoApprovals'), value: c.total, suffix: t('totalSuffix') }),
          lastCard)

      const sessionRows = sessions.map((session, index) => h('div', {
          key: session.id,
          style: {
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '14px',
            padding: '13px 0', borderTop: index === 0 ? 'none' : '1px solid var(--dsw-alias-border-l1)',
          },
        },
        h('div', { style: { minWidth: 0 } },
          h('div', { style: { fontSize: '14px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, session.label),
          h('div', { style: { marginTop: '3px', fontSize: '11px', color: 'var(--dsw-alias-label-secondary)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' } },
            `${t('sessionId')} ${String(session.id).slice(-12)}${session.members > 1 ? ` · ${t('subagentNote').replace('{count}', String(session.members - 1))}` : ''}`)),
        h(Badge, { active: enabled && session.activated },
          !enabled && session.activated ? t('pausedRecorded') : session.activated ? t('activated') : t('waiting'))))

      const sessionsCard = h('section', {
          style: {
            padding: '20px 22px', borderRadius: '16px', marginBottom: '16px',
            background: 'var(--dsw-alias-bg-layer-1)', border: '1px solid var(--dsw-alias-border-l1)',
          },
        },
        h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '12px' } },
          h('h2', { style: { margin: 0, fontSize: '15px', fontWeight: 650 } }, t('sessionsTitle')),
          h('span', { style: { fontSize: '12px', color: 'var(--dsw-alias-label-secondary)' } }, `${sessions.length}`)),
        sessions.length === 0
          ? h('div', { style: { fontSize: '13px', lineHeight: 1.65, color: 'var(--dsw-alias-label-secondary)' } }, t('emptySessions'))
          : sessionRows)

      const howCard = h('section', {
          style: {
            padding: '20px 22px', borderRadius: '16px',
            background: 'var(--dsw-alias-bg-layer-1)', border: '1px solid var(--dsw-alias-border-l1)',
          },
        },
        h('h2', { style: { margin: '0 0 14px', fontSize: '15px', fontWeight: 650 } }, t('howTitle')),
        h('div', { style: { display: 'grid', gap: '14px' } },
          h(InfoItem, { index: '1', title: t('howOneTitle'), body: t('howOne') }),
          h(InfoItem, { index: '2', title: t('howTwoTitle'), body: t('howTwo') }),
          h(InfoItem, { index: '3', title: t('howThreeTitle'), body: t('howThree') })))

      const compat = data?.compatibility ?? {}
      const runtimeDsh = compat.dsh || t('compatUnknown')
      const runtimeCua = compat.cua || t('compatUnknown')
      const compatText = compat.dsh ? (compat.tested ? t('compatSame') : t('compatForward')) : t('compatNoData')
      const compatCard = h('section', {
          style: {
            padding: '16px 22px', borderRadius: '16px', marginTop: '16px',
            background: 'var(--dsw-alias-bg-layer-1)', border: '1px solid var(--dsw-alias-border-l1)',
          },
        },
        h('div', { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 12px', marginBottom: '6px' } },
          h('h2', { style: { margin: 0, fontSize: '14px', fontWeight: 650 } }, t('compatTitle')),
          h(Badge, { active: compat.tested === true }, compat.tested === true ? t('compatBadgeTested') : t('compatBadgeForward'))),
        h('div', { style: { fontSize: '12px', lineHeight: 1.65, color: 'var(--dsw-alias-label-secondary)' } },
          `${t('compatCurrent').replace('{dsh}', runtimeDsh).replace('{cua}', runtimeCua)} · ${compatText}`))

      const footer = h('div', { style: { marginTop: '18px', fontSize: '11px', color: 'var(--dsw-alias-label-secondary)', textAlign: 'center' } },
        t('footer').replace('{version}', data?.version || '1.1.0'))

      return h('div', {
        style: {
          height: '100%', overflowY: 'auto', color: 'var(--dsw-alias-label-primary)',
          background: 'var(--dsw-alias-bg-base)',
        },
      }, h('div', { style: { maxWidth: '980px', margin: '0 auto', padding: '34px 28px 64px', boxSizing: 'border-box' } },
        header, errorBanner, statusCard, toggleBanner, statsRow, sessionsCard, howCard, compatCard, footer))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'cua-auto-allow: dictionaries')
        const t = ctx.locale.bind(NS)
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'cua-auto-allow',
          order: 35,
          label: () => t('entry'),
        }, SidebarIcon))
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: 'cua-auto-allow',
          inject: () => ({ t }),
        }, AutoAllowPanel))
      },
    }
  },
})

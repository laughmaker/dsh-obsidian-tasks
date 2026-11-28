/**
 * Offline source-text regression for the 2026-11-06 P0 fixes (contract C2).
 *
 * 只读源码文本、不渲染、不连库：除 C 的标签口径外，把 A（BoardPage.tsx /
 * locales.ts）与 B（Calendar.tsx / styles.ts）最终实现里的 7 个 P0 修复点钉住，
 * 防止后续改动悄悄回退。断言按 task-2 / task-3 定稿后的实际源码文本书写。
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/** Read a source file relative to the repo root. */
const source = (file: string): string => readFileSync(join(process.cwd(), file), 'utf8')

/** Slice one exported function's body out of a source file, for scoped assertions. */
function body(file: string, from: string, to: string): string {
  const text = source(file)
  const start = text.indexOf(from)
  const end = text.indexOf(to, start + 1)
  if (start < 0 || end < 0) throw new Error(`could not locate "${from}" … "${to}" in ${file}`)
  return text.slice(start, end)
}

describe('C1 · 标签口径（本轮已修复，不依赖 A/B）', () => {
  it('timelineFor.tags 只累计未完成任务', () => {
    const timelineFor = body('src/board.ts', 'export function timelineFor', 'export function tasksInRange')
    expect(timelineFor).toMatch(/const open = tasks\.filter\(\(t\) => !t\.done\)/)
    expect(timelineFor).toMatch(/for \(const task of open\)/)
    expect(timelineFor).not.toMatch(/for \(const task of tasks\)/)
  })

  it('api.ts 与 README 同步声明「已完成任务不计入标签」', () => {
    expect(source('src/client/api.ts')).toMatch(/Completed tasks are excluded/)
    expect(source('README.md')).toMatch(/未完成.*标签/)
  })
})

const board = source('src/client/BoardPage.tsx')
const calendar = source('src/client/Calendar.tsx')
const styles = source('src/client/styles.ts')
const locales = source('src/client/locales.ts')

describe('P0-1 · 删除守卫', () => {
  it('onStartEdit 重置 deleteGuard，删除按钮阻止 mousedown 抢焦点，onBlur 跳过同编辑行删除按钮', () => {
    expect(board).toContain('const deleteGuard = useRef<boolean>(false)')
    expect(board).toMatch(/const onStartEdit = useCallback\(\(task: DatedTask\) => \{\s*deleteGuard\.current = false/)
    expect(board).toMatch(/const onDeleteTask = useCallback\([\s\S]*?deleteGuard\.current = true/)
    expect(board).toContain('onMouseDown={(event) => { event.preventDefault() }}')
    expect(board).toContain("next.closest('.ob-rem-editrow')")
  })
})

describe('P0-2 · busy 拆分', () => {
  it('全局 busy 锁移除，adding 只管提交按钮，写操作逐条 pending', () => {
    expect(board).toContain('No global busy lock: each write tracks its own task key in `pending`')
    expect(board).not.toMatch(/trackBusy/)
    expect(board).not.toMatch(/disabled=\{busy\b/)
    expect(board).toContain('const [adding, setAdding] = useState<boolean>(false)')
    expect(board).toContain('const [pending, setPending] = useState<string[]>([])')
    expect(board).toContain('const runPending = useCallback(')
    expect(board).toContain("disabled={adding || composerDisabled || addText.trim() === ''}")
    expect(board).toContain('const isPending = pending.includes(key)')
    expect(board).toContain('disabled={isPending}')
    expect(board).toContain('disabled={composerDisabled}')
  })
})

describe('P0-3 · status 不矛盾', () => {
  it('Today 只渲染一条 statusbar，overdue 时不显示绿色完成卡', () => {
    expect(board).toContain('One status bar replaces the old done banner and overdue card')
    expect(board).toMatch(/visibleOpen === 0 && visibleDone > 0 && overdueCount === 0/)
    expect(board).toMatch(/view\.kind === 'today' && overdueCount > 0 && !countsUnavailable/)
    expect(board).toContain('timelineError === undefined')
    expect(board).toContain('className={`ob-rem-statusbar ob-rem-statusbar-${statusBar.variant}`}')
    expect(board).not.toMatch(/ob-rem-done-banner|ob-rem-overdue/)
    expect(styles).not.toMatch(/ob-rem-done-banner|ob-rem-overdue/)
    expect(styles).toContain('.ob-rem-statusbar {')
    expect(styles).toContain('color-mix(')
  })
})

describe('P0-4 · month addDate', () => {
  it('month / year 的 listDate 指向当月 1 日 / 当年 1 月 1 日，并同步 addDate', () => {
    expect(board).toContain("view.kind === 'month' ? `${view.month}-01`")
    expect(board).toContain("view.kind === 'year' ? `${view.year}-01-01`")
    expect(board).toContain('useEffect(() => { setAddDate(listDate) }, [listDate])')
    expect(board).toContain('fetchBoard(vault, effectiveAddDate, 0, controller.signal)')
  })
})

describe('P0-5 · vault selector', () => {
  it('下拉接入 setDefaultVault，失败回滚并提示，切库重置状态', () => {
    expect(board).toContain("className={'ob-rem-vaultselect'}")
    expect(board).toContain('onChange={(event) => { onVaultChange(event.target.value) }}')
    expect(board).toContain('void setDefaultVault(name)')
    expect(board).toContain('setVault(vault)')
    expect(board).toContain("fill(t('vault.switchFailed'), { message:")
    expect(board).toContain("const previousVaultRef = useRef<string>('')")
    expect(locales).toContain('vault.switchFailed')
    expect(styles).toContain('.ob-rem-vaultselect {')
  })
})

describe('P0-6 · aria-modal', () => {
  it('三处日历 dialog 带 aria-modal，onClose 统一 closeCalendar 并把焦点还给触发按钮', () => {
    expect((board.match(/aria-modal=\{'true'\}/g) ?? []).length).toBe(3)
    expect((board.match(/onClose=\{closeCalendar\}/g) ?? []).length).toBe(3)
    expect(board).toContain("aria-label={t('calendar.jump')}")
    expect(board).toContain("aria-label={t('calendar.add')}")
    expect(board).toContain("aria-label={t('calendar.move')}")
    expect(board).toContain('lastCalTriggerRef.current?.focus()')
    expect(locales).toContain('calendar.jump')
  })
})

describe('P0-9 · 视觉收敛（无多余边框/背景）', () => {
  it('任务行无 hover 填充、编辑行去背景但保留底边、添加卡片与状态条无边框', () => {
    expect(styles).toContain('.ob-rem-trow:hover { background: transparent; }')
    expect(styles).toContain('.ob-rem-trow-editing')
    expect(styles).toMatch(/\.ob-rem-trow-editing[\s\S]*?background: transparent;/)
    expect(styles).not.toMatch(/\.ob-rem-trow-editing[\s\S]{0,120}border-bottom-color: transparent/)
    expect(styles).toMatch(/\.ob-rem-addcard \{[\s\S]*?border: 0;/)
    expect(styles).toMatch(/\.ob-rem-statusbar \{[\s\S]*?border: 0;/)
  })
})

describe('P0-8 · 行号写入版本前置校验', () => {
  it('读回的每个任务带 note 版本，页面写入必须携带 expectedVersion', () => {
    const boardSrc = source('src/board.ts')
    expect(boardSrc).toContain('version: string')
    expect(boardSrc).toContain('createHash("sha256")'.replace(/"/g, "'"))
    expect(boardSrc).toContain("throw new Error('TASK_CONFLICT: note changed since it was loaded')")
    expect(board).toContain('function requireVersion(')
    expect(board).toContain('TASK_VERSION_UNAVAILABLE')
    expect(board).toContain('requireVersion(task)')
    const api = source('src/client/api.ts')
    expect(api).toContain('expectedVersion')
  })
})

describe('P0-7 · role=row/gridcell', () => {
  it('日历 6×7 网格、data-iso、roving tabIndex 与方向键/Home/End/Escape 语义', () => {
    expect(calendar).toContain('const GRID_COLUMNS = 7')
    expect(calendar).toContain('const GRID_ROWS = 6')
    expect(calendar).toContain("role={'grid'}")
    expect(calendar).toContain("className={'ob-rem-cal-row'} role={'row'}")
    expect(calendar).toContain("role={'gridcell'}")
    expect(calendar).toContain('data-iso={cell.iso}')
    expect(calendar).toContain('tabIndex={cell.iso === activeIso ? 0 : -1}')
    for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End']) {
      expect(calendar).toContain(`case '${key}'`)
    }
    expect(calendar).toContain("if (event.key === 'Escape') onClose?.()")
    expect(calendar).toContain('.ob-rem-cal-row {')
    expect(calendar).toContain('.ob-rem-cal-cellwrap {')
  })
})

describe('Inbox · 待安排任务', () => {
  it('配置与选择器暴露 inboxFile，默认落在日记同级目录', () => {
    const config = source('src/config.ts')
    expect(config).toContain('inboxFile?: string')
    expect(config).toContain("inboxFile: '20 Daily/Inbox.md'")
    const boardSrc = source('src/board.ts')
    expect(boardSrc).toContain("return `${vault.dailyDir}/Inbox.md`")
    expect(boardSrc).toContain('export function addInboxTask')
    expect(boardSrc).toContain('export function moveTaskToInbox')
    expect(boardSrc).toContain('export function newInboxNote')
    expect(source('src/client/api.ts')).toContain('inboxFile?: string')
  })

  it('快照始终带 inbox，路由支持 inbox 添加与双向移动', () => {
    const routes = source('src/routes.ts')
    expect(routes).toContain('inbox,')
    expect(routes).toContain('exists: note !== undefined')
    expect(routes).toContain("body.inbox === true || body.target === 'inbox'")
    expect(routes).toContain('addInboxTask(target.vault')
    expect(routes).toContain('body.toInbox === true')
    expect(routes).toContain('moveTaskToInbox(target.vault')
  })

  it('模型工具暴露 inbox / toInbox 参数', () => {
    const tools = source('src/tools.ts')
    expect(tools).toContain("inbox: { type: 'boolean', description: 'Only undated tasks in the vault Inbox file' }")
    expect(tools).toContain("inbox: { type: 'boolean', description: 'Add to the undated Inbox file instead of a dated note' }")
    expect(tools).toContain("toInbox: { type: 'boolean', description: 'Move the task into the undated Inbox file' }")
    expect(tools).toContain('addInboxTask(vault, args.text')
    expect(tools).toContain('moveTaskToInbox(vault, args.file')
  })

  it('页面有「待安排」视图、目标菜单与移回按钮', () => {
    expect(board).toContain("| { kind: 'inbox' }")
    expect(board).toContain("key: 'inbox' as const")
    expect(board).toContain("case 'inbox':")
    expect(board).toContain("const addToInbox = effectiveAddDate === 'inbox'")
    expect(board).toContain("chooseAddTarget(item.value)")
    expect(board).toContain("value: 'inbox', label: t('smart.inbox')")
    expect(board).toContain("role={'menu'}")
    expect(board).toContain('onMoveToInbox(task)')
    expect(board).toContain("task.date !== 'inbox'")
    expect(styles).toContain('.ob-rem-targetmenu {')
    expect(locales).toContain("'smart.inbox'")
    expect(locales).toContain("'task.inboxTitle'")
  })

  it('全部与已完成视图包含 Inbox，Inbox 不进时间线', () => {
    expect(board).toContain('[...inboxGroup((task) => !task.done), ...byDay(listedGroups, (task) => !task.done)')
    expect(board).toContain('...inboxGroup((task) => task.done)]')
    expect(board).toContain('+ inboxOpen')
  })
})

describe('v0.15 · 吸顶留白、可拖侧栏与旧服务端降级', () => {
  it('吸顶添加条留出顶部留白', () => {
    expect(styles).toMatch(/\.ob-rem-addbar \{ position: sticky; top: 0;[^}]*padding: 16px 0 16px/)
  })

  it('侧栏宽度由 CSS 变量驱动并可拖动', () => {
    expect(styles).toContain('--ob-side-w: 248px;')
    expect(styles).toContain('display: grid; grid-template-columns: minmax(0, 1fr) var(--ob-side-w);')
    expect(styles).toContain('.ob-rem-page > .ob-rem-side { grid-column: 2; grid-row: 1; }')
    expect(styles).toContain('.ob-rem-page > .ob-rem-pane { grid-column: 1; grid-row: 1; }')
    expect(styles).toContain('.ob-rem-resizer {')
    expect(board).toContain("const [sideWidth, setSideWidth] = useState<number>(")
    expect(board).toContain("persist('ob.sideWidth', String(appliedSide))")
    expect(board).toContain('onPointerDown={onResizeStart}')
    expect(board).toContain('onPointerMove={onResizeMove}')
    expect(board).toContain('onPointerUp={onResizeEnd}')
    expect(board).toContain("role={'separator'}")
    expect(board).toContain("aria-orientation={'vertical'}")
    expect(board).toContain('onKeyDown={onResizeKey}')
    expect(locales).toContain("'side.resize'")
    expect(locales).toContain("'side.resizeHint'")
  })

  it('时间线显示任务总数，未完成数仍供智能视图使用', () => {
    const server = source('src/board.ts')
    const client = source('src/client/BoardPage.tsx')
    const api = source('src/client/api.ts')
    const locales = source('src/client/locales.ts')
    const readme = source('README.md')
    // Server keeps count=open for the smart views and adds total per period.
    expect(server).toContain('const monthAgg = months.get(month) ?? { open: 0, total: 0 }')
    expect(server).toContain('map(([month, agg]) => ({ month, count: agg.open, total: agg.total }))')
    expect(server).toContain('map(([year, agg]) => ({ year, count: agg.open, total: agg.total }))')
    // API types carry both numbers; old Hosts fall back to count in the tree.
    expect(api).toContain('export interface TimelineMonth')
    expect(api).toContain('total: number')
    expect(client).toContain('total: year.total ?? year.count')
    expect(client).toContain('total: month.total ?? month.count')
    expect(client).toContain('total: day.total ?? day.count')
    // The tree renders totals and hover copy shows both numbers.
    expect(client).toContain('<span className={\'ob-rem-tlcount\'}>{year.total}</span>')
    expect(client).toContain("fill(t('timeline.totalCount'), { n: year.total, m: year.count })")
    expect((locales.match(/'timeline\.totalCount'/g) ?? []).length).toBe(2)
    expect(readme).toContain('任务总数')
  })

  it('蓝色 + 与完成勾选使用看板蓝，分类图标独立保留原色', () => {
    expect(styles).toContain('body[data-ds-dark-theme] .ob-rem-page')
    expect(styles).toContain('background: var(--ob-accent); color: var(--ob-on-accent); cursor: pointer;')
    expect(styles).toContain('.ob-rem-addbtn:hover { background: var(--ob-action-hover); }')
    expect(styles).toContain('.ob-rem-check-done { background: var(--ob-accent); border-color: var(--ob-accent); color: var(--ob-on-accent); }')
    expect(styles).toContain('.ob-rem-railbtn-add { background: var(--ob-accent);')
    expect(styles).toContain('color: var(--ob-nav-color, var(--ob-accent));')
    expect(styles).not.toContain('.ob-rem-navrow-active .ob-rem-navicon')
  })

  it('输入聚焦只加粗同色下划线', () => {
    expect(styles).toMatch(/\.ob-rem-add-input \{[^}]*border-bottom: 1px solid var\(--ob-border\)/)
    expect(styles).toContain('.ob-rem-add-input:focus,')
    expect(styles).not.toContain('.ob-rem-add-input:focus-visible,')
    expect(styles).not.toMatch(/\.ob-rem-add-input:focus[^}]*border-bottom-color:/)
  })

  it('四处分隔线统一使用同一淡色变量', () => {
    expect(styles).toContain('--ob-border:')
    expect(styles).toContain('border-left: 1px solid var(--ob-border);')
    expect(styles).toContain('border-bottom: 1px solid var(--ob-border);')
    expect(styles).toContain('border-top: 1px solid var(--ob-border);')
    // Only interactive popovers/chips may still use the raw token.
    expect(styles).not.toContain('border-bottom: 1px solid var(--dsw-alias-border-l2, #eee);')
  })

  it('任务行不画底部分隔线', () => {
    const trow = styles.match(/\.ob-rem-trow \{([\s\S]*?)\}/)?.[1] ?? ''
    expect(trow).toContain('padding: 10px 42px 10px 6px;')
    expect(trow).not.toContain('border-bottom')
    expect(trow).not.toContain('border-radius')
  })

  it('编辑共用下划线色且保持零布局位移', () => {
    const editor = styles.match(/\.ob-rem-edit-input \{([^}]*)\}/)?.[1] ?? ''
    expect(editor).toContain('border-bottom: 1px solid var(--ob-border);')
    expect(editor).toContain('padding: 0 0 1px; margin-bottom: -2px;')
    const focus = styles.match(/\.ob-rem-edit-input:focus \{([^}]*)\}/)?.[1] ?? ''
    expect(focus).toContain('outline: none;')
    expect(focus).toContain('box-shadow: none;')
    expect(focus).toContain('border-bottom-width: 2px;')
    expect(styles).toContain('.ob-rem-page .ob-rem-add-input:focus { padding-bottom: 2px; }')
    expect(styles).toContain('.ob-rem-page .ob-rem-edit-input:focus { padding-bottom: 0; }')
    expect(styles).not.toContain('.ob-rem-edit-input:focus-visible,')
    expect(styles).toContain('.ob-rem-editrow { display: flex; align-items: flex-start; gap: 8px; }')
    expect(styles).not.toContain('padding: 1px 2px 3px')
    expect(styles).not.toContain('.ob-rem-edit-input:focus { border-bottom-color:')
  })

  it('侧栏与容器同底色、有左边框、图标统一 15px', () => {
    expect(styles).toContain('background: var(--ob-canvas);')
    expect(styles).toContain('border-left: 1px solid var(--ob-border);')
    expect(styles).toContain('box-sizing: border-box;')
    expect(styles).not.toContain('.ob-rem-side::before')
    expect(styles).not.toContain('.ob-rem-side::after')
    expect(styles).toContain('background: transparent;')
    expect(styles).toContain('width: 15px; height: 15px; max-width: 15px; max-height: 15px;')
    expect(board).toContain('<PanelLeftIcon size={15} />')
  })

  it('旧服务端不支持 Inbox 时不再谎报路径并禁用目标', () => {
    expect(board).toContain('const inboxSupported = snapshot?.inbox !== undefined')
    expect(board).toContain("file: snapshot?.inbox?.file ?? inboxRelPath(vaultOption)")
    expect(board).toContain("(addDate === 'inbox' && !inboxSupported)")
    expect(board).toContain('disabled: !inboxSupported')
    expect(board).not.toContain("?? 'Inbox.md'")
    expect(source('src/client/paths.ts')).toContain('export function inboxRelPath')
    expect(locales).toContain("'add.inboxUnavailable'")
  })
})

describe('侧栏底栏入口 · 与 Plugin 并排', () => {
  it('在 sidebar.footer.action 注册任务入口，点击打开看板主面板', () => {
    const idx = source('src/client/index.tsx')
    expect(idx).toContain("inject = ['slots', 'locale', 'layout', 'sessions']")
    expect(idx).toContain("name: 'sidebar.footer.action'")
    expect(idx).toContain("id: 'obsidian-tasks'")
    expect(idx).toContain('order: 10')
    expect(idx).toContain('ctx.layout.selectPanel(PANEL_ID)')
    // The foot button collapses to a round icon in the rail and shows a label
    // when the sidebar is wide.
    expect(idx).toContain("data-rail={wide ? undefined : 'true'}")
    expect(idx).toContain("<ChecklistIcon size={wide ? 16 : 18} />")
    expect(styles).toContain('.ob-foot-badge {')
    expect(styles).toContain(".ob-foot-root[data-rail='true'] .ob-foot-badge {")
    expect(locales).toContain("'footer.open'")
    expect((locales.match(/'footer\.open'/g) ?? []).length).toBe(2)
  })
})

describe('DS Bot 底栏入口 · 原生 Plugins 右侧（自清理）', () => {
  const adapter = source('src/client/dsbotFooter.ts')

  it('锚定 DS Bot 原生 Plugins 按钮并在其后插入自有按钮', () => {
    expect(adapter).toContain("DSBOT_FOOT_ATTR = 'data-dsh-obsidian-tasks-foot'")
    expect(adapter).toContain('.bt-leftcol-foot')
    expect(adapter).toContain("button.bt-account[aria-label=\"Plugins\"], button.bt-account[title=\"Plugins\"]")
    expect(adapter).toContain("anchor.insertAdjacentElement('afterend'")
    expect(adapter).toContain('doc.createElementNS')
    expect(adapter).toContain("t('footer.open')")
  })

  it('自清理：MutationObserver 重锚定、去重并在 dispose 移除后停止观察', () => {
    expect(adapter).toContain('new MutationObserver(schedule)')
    expect(adapter).toContain('observer.disconnect()')
    expect(adapter).toContain("doc.querySelectorAll<HTMLElement>(`[${DSBOT_FOOT_ATTR}]`)")
    expect(adapter).toContain('if (owned.length === 1 && anchor.nextElementSibling === owned[0]) return')
    expect(adapter).toContain('layout.selectPanel?.(PANEL_ID)')
  })

  it('仅 DS Bot 生效：无底栏/无 layout 时安全退回既有 Plugins → Tasks', () => {
    // No anchor / no footer → early return, no throw.
    expect(adapter).toContain('if (!foot) return')
    expect(adapter).toContain('if (!anchor) return')
    expect(adapter).toContain("if (!layout || typeof layout.selectPanel !== 'function') return () => {}")
    // The generic footer action is suppressed in DS Bot to avoid a hidden/duplicate entry.
    expect(source('src/client/index.tsx')).toContain('if (dsBotHostActive(')
    expect(source('src/client/index.tsx')).toContain('installDsBotFooter(ctx, t)')
    expect(source('src/client/index.tsx')).toContain("'obsidian-tasks: dsbot-foot'")
  })
})

describe('看板打开时真实折叠 DS Bot 右侧群详情栏（宿主动作，按进入前状态恢复）', () => {
  const adapter = source('src/client/dsbotHostPanel.ts')

  it('入口是公开槽位：读 shell.overlay 条目的 inject() face，做能力检查', () => {
    expect(adapter).toContain("const OVERLAY_SLOT = 'shell.overlay' as const")
    expect(adapter).toContain('slots.entries(OVERLAY_SLOT)')
    expect(adapter).toContain('entry.inject()')
    // Capability check: DS Bot's own closePanel plus its state source, or no-op.
    expect(adapter).toContain("typeof actions?.closePanel !== 'function'")
    expect(adapter).toContain("typeof ui?.getSnapshot !== 'function'")
    // A throwing inject on some other entry must not disable the fold.
    expect(adapter).toMatch(/try \{\s*face = entry\.inject\(\)\s*\} catch \{\s*continue\s*\}/)
  })

  it('折叠 = 宿主自己的 closePanel，恢复 = showDetails(原 id)，不写任何偏好', () => {
    expect(adapter).toContain('face.actions.closePanel?.()')
    expect(adapter).toContain('actions.showDetails?.(restore.id, restore.tab)')
    expect(adapter).toContain("if (restore.view === 'side') actions.openSideChat?.(restore.id, restore.side)")
    expect(adapter).toContain("else if (restore.view === 'browser') actions.setPanelView?.('browser')")
    // The temporary fold must never reach storage or DS Bot's sidebar preference.
    expect(adapter).not.toMatch(/localStorage|sessionStorage|toggleExpanded/)
    // No visual substitute: the CSS-hiding guard is gone for good.
    expect(adapter).not.toMatch(/display\s*:\s*none|margin-right|createElement\('style'\)/)
    expect(() => source('src/client/dsbotSidePanel.ts')).toThrow()
    expect(board).not.toContain('installDsBotSidePanelGuard')
    expect(board).not.toContain('dsbotSidePanel')
  })

  it('只看板存在时挂载：BoardPage 在 layout effect 中折叠，插件 apply 里绑定槽位上下文', () => {
    expect(board).toContain("from './dsbotHostPanel.ts'")
    expect(board).toContain('useLayoutEffect(() => foldDsBotPanelForBoard(), [])')
    expect(source('src/client/index.tsx')).toContain('bindDsBotHost(ctx)')
    expect(source('src/client/index.tsx')).toContain("'obsidian-tasks: dsbot-host-panel'")
  })

  /** Minimal fake DS Bot: one overlay entry whose inject() yields a face. */
  function fakeHost(initial: { details?: string | null; view?: string; tab?: string | null; side?: string | null } = {}) {
    const calls: string[] = []
    const state: { details?: string | null; view?: string; tab?: string | null; side?: string | null } = {
      details: null,
      view: 'details',
      tab: null,
      side: null,
      ...initial,
    }
    const face = {
      actions: {
        closePanel() { calls.push('closePanel'); state.details = null; state.view = 'details'; state.tab = null; state.side = null },
        showDetails(id: string, tab?: string | null) { calls.push(`showDetails:${id}:${tab ?? ''}`); state.details = id; state.view = 'details'; state.tab = tab ?? null },
        openSideChat(id: string, side?: string | null) { calls.push(`openSideChat:${id}:${side ?? ''}`); state.details = id; state.view = 'side'; state.side = side ?? null },
        setPanelView(view: string) { calls.push(`setPanelView:${view}`); state.view = view },
      },
      hooks: { ui: { getSnapshot: () => state } },
    }
    // The release banner registers on the same slot but injects another shape.
    const entries = [
      { options: { id: 'host-release-change' }, inject: () => ({ dismissRelease: () => {}, reloadPage: () => {} }) },
      { options: { id: 'bot' }, inject: () => face },
    ]
    const session = { id: 'active-session', retainedBy: { mainView: 1 } }
    const ctx = {
      slots: { entries: (key: string) => (key === 'shell.overlay' ? entries : []) },
      sessions: { list: { getSnapshot: () => ({ byId: { current: session } }) } },
    }
    return { ctx, state, calls, session }
  }

  it('进入折叠 / 离开恢复：原先打开的面板按原 id 与视图复原', async () => {
    const mod = await import('../src/client/dsbotHostPanel.ts')
    const host = fakeHost({ details: 'room-1', view: 'details' })
    mod.bindDsBotHost(host.ctx as never)
    const off = mod.foldDsBotPanelForBoard()
    expect(host.calls).toEqual(['closePanel'])
    expect(host.state.details).toBeNull()
    off()
    expect(host.calls).toEqual(['closePanel', 'showDetails:room-1:'])
    expect(host.state.details).toBe('room-1')
  })

  it('原先关闭则不触动：进入不折叠，离开不打开', async () => {
    const mod = await import('../src/client/dsbotHostPanel.ts')
    const host = fakeHost({ details: null })
    mod.bindDsBotHost(host.ctx as never)
    const off = mod.foldDsBotPanelForBoard()
    expect(host.calls).toEqual([])
    off()
    expect(host.calls).toEqual([])
    expect(host.state.details).toBeNull()
  })

  it('side / browser 视图按原样恢复', async () => {
    const mod = await import('../src/client/dsbotHostPanel.ts')
    const side = fakeHost({ details: 'bot-1', view: 'side', side: 'chat-9' })
    mod.bindDsBotHost(side.ctx as never)
    mod.foldDsBotPanelForBoard()()
    expect(side.calls).toEqual(['closePanel', 'showDetails:bot-1:', 'openSideChat:bot-1:chat-9'])
    expect(side.state.view).toBe('side')

    const browser = fakeHost({ details: 'bot-2', view: 'browser', tab: 'files' })
    mod.bindDsBotHost(browser.ctx as never)
    mod.foldDsBotPanelForBoard()()
    expect(browser.calls).toEqual(['closePanel', 'showDetails:bot-2:files', 'setPanelView:browser'])
  })

  it('重复挂载共享一次折叠：只在计数归零时恢复一次', async () => {
    const mod = await import('../src/client/dsbotHostPanel.ts')
    const host = fakeHost({ details: 'room-2' })
    mod.bindDsBotHost(host.ctx as never)
    const a = mod.foldDsBotPanelForBoard()
    const b = mod.foldDsBotPanelForBoard()
    expect(host.calls).toEqual(['closePanel'])
    a()
    expect(host.calls).toEqual(['closePanel']) // still held by b
    b()
    b() // idempotent, no throw, no second restore
    expect(host.calls).toEqual(['closePanel', 'showDetails:room-2:'])
  })

  it('期间用户自己另开了面板：离开不覆盖用户的选择', async () => {
    const mod = await import('../src/client/dsbotHostPanel.ts')
    const host = fakeHost({ details: 'room-3' })
    mod.bindDsBotHost(host.ctx as never)
    const off = mod.foldDsBotPanelForBoard()
    host.state.details = 'user-opened' // the user picked another panel meanwhile
    off()
    expect(host.calls).toEqual(['closePanel'])
    expect(host.state.details).toBe('user-opened')
  })

  it('切换会话时不恢复上个会话的面板', async () => {
    const mod = await import('../src/client/dsbotHostPanel.ts')
    const host = fakeHost({ details: 'room-3' })
    mod.bindDsBotHost(host.ctx)
    const off = mod.foldDsBotPanelForBoard()
    host.session.id = 'another-session'
    off()
    expect(host.calls).toEqual(['closePanel'])
  })

  it('没有宿主 face（纯 dsh-web / 尚未注册）时是 no-op，不抛错', async () => {
    const mod = await import('../src/client/dsbotHostPanel.ts')
    mod.bindDsBotHost(undefined)
    expect(mod.resolveDsBotFace()).toBeUndefined()
    const off = mod.foldDsBotPanelForBoard()
    expect(() => off()).not.toThrow()
    // An empty registry is equally harmless.
    mod.bindDsBotHost({ slots: { entries: () => [] } } as never)
    expect(mod.resolveDsBotFace()).toBeUndefined()
    expect(() => mod.foldDsBotPanelForBoard()()).not.toThrow()
  })
})

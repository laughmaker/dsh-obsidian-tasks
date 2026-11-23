import { useLayoutEffect, useRef, useState } from 'react'
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots'
import type { DailySummary as Summary, SummaryPatch } from './api.ts'
import type { LOCALE_NS } from './locales.ts'

interface SummaryProps extends PropsLocale<typeof LOCALE_NS> {
  date: string
  summary: Summary | null | undefined
  save: (summary: Summary, patch: SummaryPatch) => Promise<Summary | undefined>
}

export function DailySummary({ date, summary, save, t }: SummaryProps) {
  const [added, setAdded] = useState('')
  const [edit, setEdit] = useState<{ line: number; text: string; summary: Summary }>()
  const [latest, setLatest] = useState<{ base: string; summary: Summary }>()
  const [saving, setSaving] = useState(false)
  const pending = useRef(false)
  const mounted = useRef(false)
  const addInput = useRef<HTMLInputElement>(null)
  const current = latest && summary?.version === latest.base && summary.file === latest.summary.file ? latest.summary : summary

  useLayoutEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  async function apply(base: Summary, patch: SummaryPatch): Promise<void> {
    if (pending.current) return
    pending.current = true
    setSaving(true)
    try {
      const saved = await save(base, patch)
      if (!mounted.current || saved === undefined) return
      setLatest({ base: summary?.version ?? base.version, summary: saved })
      if (patch.action === 'add') {
        setAdded('')
      } else if (patch.action === 'edit') {
        setEdit({ line: patch.line, text: patch.text.trim(), summary: saved })
      } else {
        setEdit(undefined)
      }
    } finally {
      pending.current = false
      if (mounted.current) setSaving(false)
    }
  }

  return (
    <section className={'ob-rem-summary'} aria-label={`${t('summary.title')} · ${date}`} data-summary-date={date}>
      <h3 className={'ob-rem-grouplabel'}>{t('summary.title')}</h3>
      {current == null ? <p className={'ob-rem-summary-unavailable'}>{t('summary.unavailable')}</p> : (
        <>
          {current.bullets.length > 0 && (
            <ul>
              {current.bullets.map((bullet) => (
                <li key={bullet.line} className={'ob-rem-trow'}>
                  {edit?.line === bullet.line && edit.summary.file === current.file ? (
                    <div className={'ob-rem-editrow'}>
                      <input
                        className={'ob-rem-edit-input'}
                        autoFocus
                        aria-label={t('summary.edit')}
                        value={edit.text}
                        readOnly={saving}
                        onChange={(event) => { setEdit({ ...edit, text: event.target.value }) }}
                        onKeyDown={(event) => {
                          if (event.nativeEvent.isComposing || event.keyCode === 229) return
                          if (event.key === 'Escape' && !pending.current) setEdit(undefined)
                          if (event.key === 'Enter') {
                            event.preventDefault()
                            if (edit.text.trim() && edit.text.trim() !== bullet.text) void apply(edit.summary, { action: 'edit', line: bullet.line, text: edit.text })
                          }
                        }}
                      />
                      <div className={'ob-rem-tmeta'}>
                        <button className={'ob-rem-editbtn'} type={'button'} aria-label={t('summary.cancel')} title={t('summary.cancel')} disabled={saving} onClick={() => { setEdit(undefined) }}>
                          <svg viewBox={'0 0 16 16'} width={'11'} height={'11'} aria-hidden={'true'}><path d={'M4 4l8 8M12 4l-8 8'} fill={'none'} stroke={'currentColor'} strokeWidth={'1.8'} strokeLinecap={'round'} /></svg>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <button className={'ob-rem-tedit'} type={'button'} disabled={saving} title={t('summary.edit')} onClick={() => { setEdit({ ...bullet, summary: current }) }}>{bullet.text}</button>
                      <div className={'ob-rem-tmeta'}>
                        <button className={'ob-rem-editbtn ob-rem-editbtn-danger'} type={'button'} aria-label={t('summary.delete')} title={t('summary.delete')} disabled={saving} onClick={() => { void apply(current, { action: 'delete', line: bullet.line }) }}>
                          <svg viewBox={'0 0 16 16'} width={'11'} height={'11'} aria-hidden={'true'}><path d={'M4 4l8 8M12 4l-8 8'} fill={'none'} stroke={'currentColor'} strokeWidth={'1.8'} strokeLinecap={'round'} /></svg>
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
          <div className={'ob-rem-addcard'}>
            <div className={'ob-rem-addbar-row ob-rem-summary-add'}>
              <button
                className={'ob-rem-addbtn'}
                type={'button'}
                aria-label={t('summary.new')}
                title={t('summary.new')}
                onClick={() => { addInput.current?.focus() }}
              >
                <svg viewBox={'0 0 16 16'} width={'13'} height={'13'} aria-hidden={'true'}>
                  <path d={'M8 3.5v9M3.5 8h9'} fill={'none'} stroke={'currentColor'} strokeWidth={'1.9'} strokeLinecap={'round'} />
                </svg>
              </button>
              <input
                className={'ob-rem-add-input'}
                ref={addInput}
                value={added}
                aria-label={t('summary.new')}
                placeholder={t('summary.new')}
                readOnly={saving}
                onChange={(event) => { setAdded(event.target.value) }}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229) return
                  event.preventDefault()
                  if (added.trim()) void apply(current, { action: 'add', text: added })
                }}
              />
              <button className={'ob-rem-add-submit'} type={'button'} disabled={saving || !added.trim()} onClick={() => {
                addInput.current?.focus()
                void apply(current, { action: 'add', text: added })
              }}>{t('summary.add')}</button>
            </div>
          </div>
        </>
      )}
    </section>
  )
}

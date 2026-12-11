import { useState } from 'react'
import { useNavigate } from 'react-router'
import { ArrowLeft, ArrowRight, AudioLines, Check, Layers3, Sparkles } from 'lucide-react'
import { Card, CardHead, Empty, Field, PageHeader, PlatformIcon } from '@/components/shared/ui'
import { Button } from '@/components/ui/button'
import { config } from '@/app/config'
import { platformInfo } from '@/constants/platforms'
import { GenerationSettings } from '@/features/composer/GenerationSettings'
import { useDeveloper } from '@/stores/developer'
import { notify, notifyError } from '@/stores/notifications'
import { services } from '@/services'
import { createDraft, platforms, type Platform } from '@/types/content'

const questions = [
  [
    'accomplishment',
    'What did you accomplish?',
    'Describe an accomplishment or outcome you want to share.',
  ],
  [
    'experience',
    'What were you working on?',
    'Explain the project, your role, and the relevant context.',
  ],
  [
    'problem',
    'What problem did you solve?',
    'Describe the need or constraint that prompted the work.',
  ],
  [
    'technologies',
    'Which technologies did you use?',
    'Name the tools or techniques you actually used.',
  ],
  ['challenges', 'What challenges did you face?', 'Describe a concrete obstacle or trade-off.'],
  [
    'lessons',
    'What did you learn?',
    'Share an insight, change in approach, or follow-up you would try.',
  ],
  ['audience', 'Who is this for?', 'Describe the people who would benefit from your experience.'],
] as const

export default function Studio() {
  const flags = useDeveloper((state) => state.flags)
  const [mode, setMode] = useState<'interview' | 'transform'>(
    flags.interview ? 'interview' : 'transform',
  )
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [draft, setDraft] = useState(() => ({ ...createDraft(), selected: [...platforms] }))
  const [active, setActive] = useState<Platform>('linkedin')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const interview = flags.interview && (mode === 'interview' || !flags.intelligence)
  const [key, title, hint] = questions[step]
  const facts = Object.fromEntries(
    questions
      .filter(([key]) => key !== 'audience' && answers[key]?.trim())
      .map(([key]) => [key, answers[key].trim()]),
  )
  async function generate() {
    const idea = interview ? Object.values(facts).join('\n') : draft.idea.trim()
    if (!idea || !draft.selected.length) return
    setBusy(true)
    try {
      const requestDraft = { ...draft, idea }
      if (interview) {
        for (const platform of platforms)
          requestDraft.settings = {
            ...requestDraft.settings,
            [platform]: { ...requestDraft.settings[platform], audience: answers.audience || '' },
          }
      }
      const versions = await services.ai.generate({
        idea,
        targets: draft.selected,
        draft: requestDraft,
        revision: 0,
        interview: interview ? facts : undefined,
      })
      const saved = await services.drafts.save({
        ...requestDraft,
        versions: { ...requestDraft.versions, ...versions },
        updatedAt: new Date().toISOString(),
      })
      notify('Drafts are ready for review.')
      void navigate('/create?draft=' + saved.id)
    } catch (error) {
      notifyError(error)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="flow">
      <PageHeader
        title="Smart Content Studio"
        description={
          config.mock
            ? 'Use mock generation to turn your experience or an idea into platform-specific drafts.'
            : 'Turn your experience or an idea into platform-specific drafts.'
        }
      />
      {!flags.interview && !flags.intelligence ? (
        <Card>
          <Empty
            title="Studio features are disabled"
            description="Enable a Studio feature in Developer Tools to continue."
            route="/developer"
            action="Developer Tools"
          />
        </Card>
      ) : (
        <>
          <div className="studio-modes">
            {flags.interview && (
              <button
                className={'card mode-option ' + (interview ? 'selected' : '')}
                aria-pressed={interview}
                onClick={() => setMode('interview')}
                disabled={busy}
              >
                <span className="icon-tile tint-mint">
                  <AudioLines size={20} />
                </span>
                <span>
                  <strong>Interview-to-Post</strong>
                  <small>Build drafts from answers about your work.</small>
                </span>
                {interview && <Check size={17} />}
              </button>
            )}
            {flags.intelligence && (
              <button
                className={'card mode-option ' + (!interview ? 'selected' : '')}
                aria-pressed={!interview}
                onClick={() => setMode('transform')}
                disabled={busy}
              >
                <span className="icon-tile tint-purple">
                  <Layers3 size={20} />
                </span>
                <span>
                  <strong>Platform Intelligence</strong>
                  <small>Adapt one idea for several audiences.</small>
                </span>
                {!interview && <Check size={17} />}
              </button>
            )}
          </div>
          <div className="dashboard-charts studio-grid">
            <Card>
              <CardHead
                title={interview ? 'Your experience' : 'Source idea'}
                description={
                  interview
                    ? 'Use your own details. Skip any prompt that does not apply, and add at least one project detail.'
                    : 'Add the facts and context each version should keep.'
                }
              />
              {interview ? (
                <div className="form-stack">
                  <progress
                    value={step + 1}
                    max={questions.length}
                    aria-label="Interview progress"
                  />
                  <div className="muted">
                    Question {step + 1} of {questions.length}
                  </div>
                  <Field label={title} hint={hint}>
                    <textarea
                      key={key}
                      rows={5}
                      value={answers[key] || ''}
                      onChange={(event) => setAnswers({ ...answers, [key]: event.target.value })}
                      disabled={busy}
                    />
                  </Field>
                  <div className="actions">
                    <Button
                      variant="outline"
                      disabled={step === 0 || busy}
                      onClick={() => setStep(step - 1)}
                    >
                      <ArrowLeft size={16} /> Back
                    </Button>
                    {step < questions.length - 1 ? (
                      <Button onClick={() => setStep(step + 1)}>
                        Next question <ArrowRight size={16} />
                      </Button>
                    ) : (
                      <Button
                        onClick={() => void generate()}
                        disabled={!Object.keys(facts).length || !draft.selected.length || busy}
                      >
                        <Sparkles size={16} />
                        {busy ? 'Generating…' : 'Generate from interview'}
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="form-stack">
                  <Field label="What is your idea?">
                    <textarea
                      rows={6}
                      value={draft.idea}
                      onChange={(event) => setDraft({ ...draft, idea: event.target.value })}
                      disabled={busy}
                    />
                  </Field>
                  <div
                    className="tabs"
                    role="group"
                    aria-label="Generation preferences by platform"
                  >
                    {draft.selected.map((platform) => (
                      <button
                        key={platform}
                        className={active === platform ? 'active' : ''}
                        aria-pressed={active === platform}
                        onClick={() => setActive(platform)}
                        disabled={busy}
                      >
                        {platformInfo[platform].label}
                      </button>
                    ))}
                  </div>
                  {draft.selected.length > 0 && (
                    <fieldset disabled={busy}>
                      <GenerationSettings
                        value={draft.settings[active]}
                        onChange={(value) =>
                          setDraft({ ...draft, settings: { ...draft.settings, [active]: value } })
                        }
                      />
                    </fieldset>
                  )}
                  <div>
                    <Button
                      onClick={() => void generate()}
                      disabled={!draft.idea.trim() || !draft.selected.length || busy}
                    >
                      <Sparkles size={16} />
                      {busy ? 'Generating…' : 'Generate platform versions'}
                    </Button>
                  </div>
                </div>
              )}
            </Card>
            <Card>
              <CardHead title="Target platforms" description="Choose which versions to create." />
              <fieldset className="platform-selects" disabled={busy}>
                {platforms.map((platform) => (
                  <label className="platform-option" key={platform}>
                    <PlatformIcon platform={platform} />
                    <span>
                      <strong>{platformInfo[platform].label}</strong>
                      <small>{platformInfo[platform].description}</small>
                    </span>
                    <input
                      type="checkbox"
                      checked={draft.selected.includes(platform)}
                      aria-label={platformInfo[platform].label}
                      onChange={(event) => {
                        const selected = event.target.checked
                          ? [...draft.selected, platform]
                          : draft.selected.filter((item) => item !== platform)
                        setDraft({ ...draft, selected })
                        if (!selected.includes(active)) setActive(selected[0] || 'linkedin')
                      }}
                    />
                  </label>
                ))}
              </fieldset>
              <p className="muted studio-note">
                {config.mock ? 'Mock generation uses your input and templates. ' : ''}Review and
                edit each version in the composer.
              </p>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}

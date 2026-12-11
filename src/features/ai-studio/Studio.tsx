import { useState } from 'react'
import { useNavigate } from 'react-router'
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react'
import { Card, CardHead, Empty, Field, PageHeader, PlatformIcon } from '@/components/shared/ui'
import { Button } from '@/components/ui/button'
import { config } from '@/app/config'
import { useAuth } from '@/app/AuthContext'
import { businessChannels } from '@/constants/businessChannels'
import { platformInfo } from '@/constants/platforms'
import { useDeveloper } from '@/stores/developer'
import { notify, notifyError } from '@/stores/notifications'
import { services } from '@/services'
import { createDraft, platforms, type BusinessPlatform, type BusinessPost } from '@/types/content'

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
  const { session } = useAuth()
  const business = session?.workspaceRole === 'business'
  const interviewEnabled = useDeveloper((state) => state.flags.interview)
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [invalidStep, setInvalidStep] = useState<number>()
  const [draft, setDraft] = useState(() => ({ ...createDraft(), selected: [...platforms] }))
  const [businessTargets, setBusinessTargets] = useState<BusinessPlatform[]>(() =>
    businessChannels.map(({ id }) => id),
  )
  const hasTargets = business ? businessTargets.length > 0 : draft.selected.length > 0
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const [key, title, hint] = questions[step]
  const showAnswerError = invalidStep === step && !answers[key]?.trim()

  function advanceInterview() {
    const firstUnanswered = questions
      .slice(0, step + 1)
      .findIndex(([questionKey]) => !answers[questionKey]?.trim())
    if (firstUnanswered !== -1) {
      setInvalidStep(firstUnanswered)
      setStep(firstUnanswered)
      return
    }

    setInvalidStep(undefined)
    if (step < questions.length - 1) {
      setStep(step + 1)
    } else {
      void generate()
    }
  }

  async function generate() {
    const facts = Object.fromEntries(
      questions
        .filter(([questionKey]) => questionKey !== 'audience')
        .map(([questionKey]) => [questionKey, answers[questionKey].trim()]),
    )
    const idea = Object.values(facts).join('\n')
    if (!hasTargets || busy) return
    setBusy(true)
    try {
      if (business) {
        const posts: Record<BusinessPlatform, BusinessPost> = {
          facebook: {
            title: '',
            body: [
              facts.accomplishment,
              facts.experience,
              facts.problem,
              facts.technologies,
              facts.challenges,
              facts.lessons,
            ].join('\n\n'),
          },
          instagram: {
            title: '',
            body: [facts.accomplishment, facts.challenges, facts.lessons].join('\n\n'),
          },
          'youtube-shorts': {
            title: facts.accomplishment.replace(/\s+/g, ' ').slice(0, 100),
            body: [facts.experience, facts.problem, facts.technologies, facts.lessons].join('\n\n'),
          },
        }
        const saved = await services.drafts.save({
          ...createDraft(idea),
          business: {
            selected: businessTargets,
            posts: Object.fromEntries(
              businessTargets.map((platform) => [platform, posts[platform]]),
            ),
          },
        })
        notify('Drafts are ready for review.')
        void navigate('/create?draft=' + saved.id)
        return
      }

      const requestDraft = { ...draft, idea }
      for (const platform of platforms)
        requestDraft.settings = {
          ...requestDraft.settings,
          [platform]: { ...requestDraft.settings[platform], audience: answers.audience.trim() },
        }
      const versions = await services.ai.generate({
        idea,
        targets: draft.selected,
        draft: requestDraft,
        revision: 0,
        interview: facts,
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
            ? 'Use mock generation to turn your experience into platform-specific drafts.'
            : 'Turn your experience into platform-specific drafts.'
        }
      />
      {!interviewEnabled ? (
        <Card>
          <Empty
            title="Interview-to-Post is disabled"
            description="Enable Interview-to-Post in Developer Tools to continue."
            route="/developer"
            action="Developer Tools"
          />
        </Card>
      ) : (
        <div className="dashboard-charts studio-grid">
          <Card>
            <CardHead
              title="Interview-to-Post"
              description="Answer all seven questions to generate your drafts."
            />
            <div className="form-stack">
              <progress value={step + 1} max={questions.length} aria-label="Interview progress" />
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
                  required
                  aria-invalid={showAnswerError}
                  aria-describedby={showAnswerError ? 'interview-answer-error' : undefined}
                />
              </Field>
              {showAnswerError && (
                <small className="text-danger" id="interview-answer-error" role="alert">
                  Field cannot be empty.
                </small>
              )}
              <div className="actions">
                <Button
                  variant="outline"
                  disabled={step === 0 || busy}
                  onClick={() => setStep(step - 1)}
                >
                  <ArrowLeft size={16} /> Back
                </Button>
                {step < questions.length - 1 ? (
                  <Button onClick={advanceInterview} disabled={busy}>
                    Next question <ArrowRight size={16} />
                  </Button>
                ) : (
                  <Button onClick={advanceInterview} disabled={!hasTargets || busy}>
                    <Sparkles size={16} />
                    {busy ? 'Generating…' : 'Generate from interview'}
                  </Button>
                )}
              </div>
            </div>
          </Card>
          <Card>
            <CardHead title="Target platforms" description="Choose which versions to create." />
            <fieldset className="platform-selects" disabled={busy}>
              {business
                ? businessChannels.map(({ id, name, icon: Icon, tone }) => (
                    <label className="platform-option" key={id}>
                      <span className={'icon-tile ' + tone} aria-hidden="true">
                        <Icon size={17} />
                      </span>
                      <span>
                        <strong>{name}</strong>
                      </span>
                      <input
                        type="checkbox"
                        aria-label={name}
                        checked={businessTargets.includes(id)}
                        onChange={(event) => {
                          setBusinessTargets(
                            event.target.checked
                              ? [...businessTargets, id]
                              : businessTargets.filter((target) => target !== id),
                          )
                        }}
                      />
                    </label>
                  ))
                : platforms.map((platform) => (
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
                        }}
                      />
                    </label>
                  ))}
            </fieldset>
            <p className="muted studio-note">
              {business
                ? 'Drafts use your interview answers and channel templates. '
                : config.mock
                  ? 'Mock generation uses your input and templates. '
                  : ''}
              Review and edit each version in the composer.
            </p>
          </Card>
        </div>
      )}
    </div>
  )
}

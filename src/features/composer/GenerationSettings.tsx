import { Field } from '@/components/shared/ui'
import type { Settings } from '@/types/content'

const choices = {
  tone: ['Professional', 'Conversational', 'Educational'],
  length: ['Short', 'Medium', 'Long'],
  language: ['English', 'Spanish', 'French'],
  style: ['Storytelling', 'Concise', 'Structured'],
  purpose: ['Share a lesson', 'Start a discussion', 'Explain a topic'],
}
export function GenerationSettings({
  value,
  onChange,
}: {
  value: Settings
  onChange: (value: Settings) => void
}) {
  return (
    <div className="generation-fields">
      <Field label="Target audience">
        <input
          value={value.audience}
          placeholder="e.g. Early-career developers"
          onChange={(event) => onChange({ ...value, audience: event.target.value })}
        />
      </Field>
      {Object.entries(choices).map(([key, options]) => (
        <Field key={key} label={key[0].toUpperCase() + key.slice(1)}>
          <select
            value={value[key as keyof typeof choices]}
            onChange={(event) => onChange({ ...value, [key]: event.target.value })}
          >
            {options.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </Field>
      ))}
    </div>
  )
}

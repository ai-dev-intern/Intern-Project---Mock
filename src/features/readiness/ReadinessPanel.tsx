import { AlertCircle, Check, ScanLine } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Readiness } from '@/types/content'

export function ReadinessPanel({
  result,
  onRun,
  busy,
}: {
  result?: Readiness
  onRun: () => void
  busy: boolean
}) {
  return (
    <section className="readiness-section">
      <div className="rail-title">
        <ScanLine size={17} />
        <h3>Content readiness</h3>
      </div>
      <Button variant="outline" onClick={onRun} disabled={busy}>
        <ScanLine size={16} />
        {busy ? 'Checking…' : 'Evaluate readiness'}
      </Button>
      {result && (
        <div className="readiness-result" aria-live="polite">
          <div className="score">
            <strong>{result.score}%</strong>
            <span>Validation checks met</span>
          </div>
          <h4>Deterministic validation</h4>
          {result.checks.map((item) => (
            <div className={item.ok ? 'check-pass' : 'check-warn'} key={item.label}>
              {item.ok ? <Check size={15} /> : <AlertCircle size={15} />}
              <div>
                <strong>{item.label}</strong>
                {!item.ok && <small>{item.detail}</small>}
              </div>
            </div>
          ))}
          <h4>Assessment suggestions · Mock AI</h4>
          <ul>
            {result.assessment.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

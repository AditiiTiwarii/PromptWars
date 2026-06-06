import { useMemo, useState, useEffect } from 'react'
import { fetchSupport, type SupportResponse } from './lib/api'
import { buildInsights, buildSupportRequest } from './lib/insights'
import { loadCheckIns, newId, saveCheckIns } from './lib/storage'
import {
  EMOTIONS,
  EXAM_TYPES,
  MOODS,
  TRIGGERS,
  type CheckIn,
  type ExamTypeId,
} from './shared/domain'
import { CRISIS_RESOURCES, detectCrisis } from './shared/crisis'
import './App.css'

type FormState = {
  examType: ExamTypeId
  mood: number
  energy: number
  daysToExam: string
  emotions: string[]
  triggers: string[]
  reflection: string
}

const INITIAL_FORM: FormState = {
  examType: 'other',
  mood: 3,
  energy: 3,
  daysToExam: '',
  emotions: [],
  triggers: [],
  reflection: '',
}

type TabId = 'checkin' | 'dashboard' | 'wellness'

function App() {
  const [checkIns, setCheckIns] = useState<CheckIn[]>(() => loadCheckIns())
  const [form, setForm] = useState<FormState>(INITIAL_FORM)
  const [support, setSupport] = useState<SupportResponse | null>(null)
  const [loadingSupport, setLoadingSupport] = useState(false)
  const [activeTab, setActiveTab] = useState<TabId>('checkin')

  // Box Breathing meditation state
  const [breathingState, setBreathingState] = useState<'Inhale' | 'Hold' | 'Exhale' | 'Rest'>('Inhale')
  const [breathingSeconds, setBreathingSeconds] = useState(4)

  useEffect(() => {
    const interval = setInterval(() => {
      setBreathingSeconds((prev) => {
        if (prev === 1) {
          setBreathingState((state) => {
            if (state === 'Inhale') return 'Hold'
            if (state === 'Hold') return 'Exhale'
            if (state === 'Exhale') return 'Rest'
            return 'Inhale'
          })
          return 4
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  const insights = useMemo(() => buildInsights(checkIns), [checkIns])
  const latest = checkIns.length > 0 ? checkIns[checkIns.length - 1] : null

  function toggleListValue(kind: 'emotions' | 'triggers', value: string): void {
    setForm((prev) => {
      const has = prev[kind].includes(value)
      return {
        ...prev,
        [kind]: has ? prev[kind].filter((x) => x !== value) : [...prev[kind], value],
      }
    })
  }

  function submitCheckIn(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    const days = form.daysToExam.trim()
    const daysToExam = days.length > 0 ? Math.max(0, Math.min(3650, Number(days))) : null

    const next: CheckIn = {
      id: newId(),
      ts: Date.now(),
      examType: form.examType,
      mood: form.mood,
      energy: form.energy,
      daysToExam: Number.isFinite(daysToExam) ? daysToExam : null,
      emotions: form.emotions,
      triggers: form.triggers,
      reflection: form.reflection.trim(),
    }

    setCheckIns((prev) => {
      const updated = [...prev, next]
      saveCheckIns(updated)
      return updated
    })
    setForm((prev) => ({ ...INITIAL_FORM, examType: prev.examType }))
    // Auto-switch to dashboard to show instant visualization feedback
    setActiveTab('dashboard')
  }

  async function getWellnessSupport(): Promise<void> {
    if (checkIns.length === 0 || loadingSupport) return
    setLoadingSupport(true)
    try {
      const req = buildSupportRequest(checkIns)
      const result = await fetchSupport(req)
      setSupport(result)
    } finally {
      setLoadingSupport(false)
    }
  }

  function clearData(): void {
    setCheckIns([])
    saveCheckIns([])
    setSupport(null)
    setActiveTab('checkin')
  }

  return (
    <main className="app-shell">
      <header className="hero">
        <p className="eyebrow">NEET, JEE, UPSC & Board Exams Wellness Companion</p>
        <h1>WellMind</h1>
        <p className="subtitle">
          Track your emotional wellness, identify stress triggers early, and get personalized
          wellness plans and calming coping strategies tailored to your academic journey.
        </p>
      </header>

      {/* Tabs Navigation */}
      <nav className="tab-nav" aria-label="Main Navigation">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'checkin' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('checkin')}
        >
          📝 Check-in
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'dashboard' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          📊 Progress
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'wellness' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('wellness')}
        >
          🧘 Wellness Oasis
        </button>
      </nav>

      {/* Tab Contents: Daily Check-in */}
      {activeTab === 'checkin' && (
        <section className="panel checkin-panel" aria-labelledby="checkin-title">
          <div className="panel-header">
            <h2 id="checkin-title">Daily Check-in</h2>
            <p>Reflect on your mood, stressors, and mental workload today.</p>
          </div>

          <form onSubmit={submitCheckIn} className="checkin-form">
            <label>
              Exam focus
              <select
                value={form.examType}
                onChange={(e) => setForm((prev) => ({ ...prev, examType: e.target.value as ExamTypeId }))}
              >
                {EXAM_TYPES.map((exam) => (
                  <option key={exam.id} value={exam.id}>
                    {exam.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="range-grid">
              <label>
                Mood ({form.mood}/5)
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={form.mood}
                  onChange={(e) => setForm((prev) => ({ ...prev, mood: Number(e.target.value) }))}
                />
                <div className="mood-row" aria-hidden="true">
                  {MOODS.map((m) => (
                    <span key={m.value} className={m.value === form.mood ? 'is-active' : ''}>
                      {m.emoji}
                    </span>
                  ))}
                </div>
              </label>

              <label>
                Energy ({form.energy}/5)
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={form.energy}
                  onChange={(e) => setForm((prev) => ({ ...prev, energy: Number(e.target.value) }))}
                />
              </label>
            </div>

            <label>
              Days until exam (optional)
              <input
                type="number"
                min={0}
                max={3650}
                value={form.daysToExam}
                onChange={(e) => setForm((prev) => ({ ...prev, daysToExam: e.target.value }))}
                placeholder="e.g. 42"
              />
            </label>

            <fieldset>
              <legend>How are you feeling?</legend>
              <div className="chip-grid">
                {EMOTIONS.map((emotion) => (
                  <label key={emotion} className="chip-option">
                    <input
                      type="checkbox"
                      checked={form.emotions.includes(emotion)}
                      onChange={() => toggleListValue('emotions', emotion)}
                    />
                    <span>{emotion}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend>Stress triggers today</legend>
              <div className="chip-grid">
                {TRIGGERS.map((trigger) => (
                  <label key={trigger} className="chip-option">
                    <input
                      type="checkbox"
                      checked={form.triggers.includes(trigger)}
                      onChange={() => toggleListValue('triggers', trigger)}
                    />
                    <span>{trigger}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <label>
              Reflection
              <textarea
                rows={4}
                maxLength={1000}
                placeholder="What felt hardest today? What helped even a little?"
                value={form.reflection}
                onChange={(e) => setForm((prev) => ({ ...prev, reflection: e.target.value }))}
              />
            </label>

            <button type="submit" className="cta-btn">
              Save check-in
            </button>
          </form>
        </section>
      )}

      {/* Tab Contents: Progress Dashboard */}
      {activeTab === 'dashboard' && (
        <section className="panel dashboard-panel" aria-labelledby="dashboard-title">
          <div className="panel-header">
            <h2 id="dashboard-title">Progress Dashboard</h2>
            <p>{insights.count === 0 ? 'No entries logged yet. Complete a check-in to see your analytics.' : `${insights.count} check-ins recorded`}</p>
          </div>

          {insights.count > 0 ? (
            <>
              <div className="stat-grid">
                <article>
                  <h3>Average mood</h3>
                  <p>{insights.avgMood}/5</p>
                </article>
                <article>
                  <h3>Trend</h3>
                  <p className="trend-text">{insights.trend.toUpperCase()}</p>
                </article>
                <article>
                  <h3>Streak</h3>
                  <p>{insights.streak} day(s)</p>
                </article>
                <article>
                  <h3>Low mood days</h3>
                  <p>{insights.lowMoodDays}</p>
                </article>
              </div>

              <div className="chart-card">
                <h3>Mood history (last 14 check-ins)</h3>
                <div className="mood-chart" role="img" aria-label="Bar chart of mood over recent check-ins">
                  {insights.moodSeries.map((point) => (
                    <div key={point.ts} className="bar-col" title={`Mood ${point.mood}/5`}>
                      <div style={{ height: `${(point.mood / 5) * 100}%` }} />
                    </div>
                  ))}
                </div>
              </div>

              <div className="trigger-card">
                <h3>Top triggers</h3>
                {insights.topTriggers.length === 0 ? (
                  <p className="muted">No trigger patterns reported yet.</p>
                ) : (
                  <ul>
                    {insights.topTriggers.map((t) => (
                      <li key={t.name}>
                        <span>{t.name}</span>
                        <strong>{t.count}x</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          ) : (
            <div className="empty-state">
              <span className="empty-icon">📊</span>
              <p>Your charts and wellness trends will appear here after your first daily check-in.</p>
              <button type="button" className="cta-btn" onClick={() => setActiveTab('checkin')}>
                Start check-in
              </button>
            </div>
          )}
        </section>
      )}

      {/* Tab Contents: Wellness Oasis */}
      {activeTab === 'wellness' && (
        <section className="panel support-panel" aria-labelledby="support-title">
          <div className="panel-header">
            <h2 id="support-title">Wellness Oasis</h2>
            <p>Access immediate box-breathing tools, contact helplines, or generate an AI-powered coping plan.</p>
          </div>

          {/* Meditative Breathing Tool */}
          <div className="meditation-card">
            <h3>Box Breathing Meditative Guide</h3>
            <p className="muted">Use this visual box-breathing cycle to immediately calm exam jitters or anxiety.</p>
            <div className={`breathing-circle ${breathingState.toLowerCase()}`}>
              <span className="breathing-txt">{breathingState}</span>
              <span className="breathing-sec">{breathingSeconds}s</span>
            </div>
            <p className="breathing-desc text-center">
              {breathingState === 'Inhale' && 'Slowly fill your lungs with air.'}
              {breathingState === 'Hold' && 'Hold the breath in, centering your mind.'}
              {breathingState === 'Exhale' && 'Slowly release all tension with the air.'}
              {breathingState === 'Rest' && 'Keep lungs empty before the next breath.'}
            </p>
          </div>

          {/* AI Support Coping Plan */}
          <div className="ai-support-card">
            <h3>Personalized Wellness Support Plan</h3>
            <p className="muted">Generates practical customized study-wellness recommendations based on your check-ins.</p>

            <div className="support-actions">
              <button
                type="button"
                className="cta-btn"
                onClick={getWellnessSupport}
                disabled={checkIns.length === 0 || loadingSupport}
              >
                {loadingSupport ? 'Preparing support...' : 'Generate support plan'}
              </button>
              {checkIns.length > 0 && (
                <button type="button" className="ghost-btn" onClick={clearData}>
                  Clear check-in history
                </button>
              )}
            </div>

            {latest ? (
              <p className="muted">
                Latest check-in logged: mood {latest.mood}/5, energy {latest.energy}/5
              </p>
            ) : (
              <p className="muted">Please save your first check-in under the Check-in tab to unlock custom plans.</p>
            )}

            {support && (
              <article className="support-result">
                <span className="source-pill">Source: {support.source === 'ai' ? 'Gemini AI Model' : 'Local Fallback'}</span>
                <h3>Affirmation</h3>
                <p>{support.support.affirmation}</p>

                <h3>Insights</h3>
                <ul>
                  {support.support.insights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>

                <h3>Strategies</h3>
                {support.support.strategies.map((strategy) => (
                  <div key={strategy.title} className="strategy-block">
                    <h4>{strategy.title}</h4>
                    <p>{strategy.why}</p>
                    <ol>
                      {strategy.steps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  </div>
                ))}

                <h3>Encouragement</h3>
                <p>{support.support.encouragement}</p>
              </article>
            )}
          </div>

          {/* Crisis Helplines */}
          {((support?.crisis ?? false) || detectCrisis(latest?.reflection ?? '')) && (
            <aside className="crisis-banner" aria-label="Crisis resources">
              <h3>Immediate Support Resources</h3>
              <p>
                If you are feeling extremely overwhelmed, please reach out to one of these free, trusted
                confidential helplines. Reaching out is a sign of strength.
              </p>
              <ul>
                {CRISIS_RESOURCES.map((resource) => (
                  <li key={resource.name}>
                    <span>{resource.name}</span>
                    <strong>{resource.contact}</strong>
                    <em>{resource.note}</em>
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </section>
      )}

      <footer className="footer-note">
        WellMind is a wellness support tool, not a medical service. For emergencies, call 112.
      </footer>
    </main>
  )
}

export default App

import { useState } from 'react';
import type { TrajectoryStep } from '../../../shared/trajectoryStep';

function StepCard({ step }: { step: TrajectoryStep }) {
  const [open, setOpen] = useState(step.source !== 'user');
  return (
    <article className={`trajectory-step source-${step.source}`}>
      <button className="step-toggle" onClick={() => setOpen((value) => !value)}>
        <span className="badge">{step.source}</span>
        <span>step {step.id}</span>
        {step.metrics && <span className="muted">{step.metrics.promptTokens ?? 0}→{step.metrics.completionTokens ?? 0} tokens</span>}
      </button>
      {open && (
        <div className="step-body">
          {step.reasoning && <details><summary>Reasoning</summary><pre>{step.reasoning}</pre></details>}
          {step.message && <pre className="message">{step.message}</pre>}
          {step.commands.map((command, index) => (
            <pre key={index} className="command">$ {command.keystrokes}{command.duration != null ? `\n# waited ${command.duration}s` : ''}</pre>
          ))}
          {step.observations.map((observation, index) => <pre key={index} className="observation">{observation}</pre>)}
        </div>
      )}
    </article>
  );
}

export function TrajectoryView({ steps }: { steps: TrajectoryStep[] }) {
  if (steps.length === 0) return <p className="muted">No trajectory steps found.</p>;
  return <div className="trajectory">{steps.map((step) => <StepCard key={step.id} step={step} />)}</div>;
}

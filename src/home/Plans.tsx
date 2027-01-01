import type { Plan } from '../../shared/answers.ts';
import { kilometers, monthOf } from '../../shared/words.ts';

/** The trips still to come, the next one first. There is nothing more to see of them, so they lead nowhere and nothing lights up. */
export function Plans({ plans }: { plans: Plan[] }) {
  return (
    <section>
      <h2>Planned</h2>
      <ul className="plans">
        {plans.map((p) => (
          <li key={`${p.month} ${p.name}`}>
            <h3>{p.name}</h3>
            <p className="num">{monthOf(p.month)}{p.distanceMeters > 0 && `, about ${kilometers(p.distanceMeters)}`}</p>
            {p.summary !== null && <p>{p.summary}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

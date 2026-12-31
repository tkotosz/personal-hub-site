/** The site's metrics as Prometheus reads them. */
const BUCKETS = [0.005, 0.025, 0.1, 0.5, 1, 2.5];

export function metrics() {
  const requests = new Map<string, number>();
  const asked = new Map<string, number>();
  const buckets = BUCKETS.map(() => 0);
  let [seconds, answered] = [0, 0];
  const more = (counts: Map<string, number>, labels: string) => { counts.set(labels, (counts.get(labels) ?? 0) + 1); };
  const lines = (name: string, counts: Map<string, number>) => [...counts].map(([labels, n]) => `${name}{${labels}} ${n}`);

  return {
    /** `page`: a kind of page, never an address, or whoever makes up addresses makes up metrics. */
    request(page: string, status: number, took: number) {
      more(requests, `page="${page}",status="${status}"`);
      BUCKETS.forEach((most, i) => { if (took <= most) buckets[i]++; });
      seconds += took;
      answered++;
    },
    asked(operation: string, outcome: string) { more(asked, `operation="${operation}",outcome="${outcome}"`); },
    text: () =>
      [
        '# HELP site_requests_total Requests answered.',
        '# TYPE site_requests_total counter',
        ...lines('site_requests_total', requests),
        '# HELP site_request_duration_seconds How long an answer took, with the wait for the public API.',
        '# TYPE site_request_duration_seconds histogram',
        ...BUCKETS.map((most, i) => `site_request_duration_seconds_bucket{le="${most}"} ${buckets[i]}`),
        `site_request_duration_seconds_bucket{le="+Inf"} ${answered}`,
        `site_request_duration_seconds_sum ${seconds}`,
        `site_request_duration_seconds_count ${answered}`,
        '# HELP site_api_questions_total Questions to the public API.',
        '# TYPE site_api_questions_total counter',
        ...lines('site_api_questions_total', asked),
        '# HELP site_memory_bytes Memory of the process.',
        '# TYPE site_memory_bytes gauge',
        `site_memory_bytes ${process.memoryUsage.rss()}`,
        '',
      ].join('\n'),
  };
}
export type Metrics = ReturnType<typeof metrics>;

/** Something that could not be loaded, and a way to try again. */
export function Problem({ text, retry, action = 'Try again' }: { text: string; retry: () => void; action?: string }) {
  return (
    <div className="problem" role="alert">
      <p>{text}</p>
      <button type="button" onClick={retry}>{action}</button>
    </div>
  );
}

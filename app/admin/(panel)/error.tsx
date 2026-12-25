'use client';

export default function AdminError({ reset }: { reset: () => void }) {
  return (
    <div className="stack-16">
      <h1>This didn’t work</h1>
      <p>Your last change may not have been saved. Check it after trying again.</p>
      <div><button className="button" type="button" onClick={reset}>Try again</button></div>
    </div>
  );
}

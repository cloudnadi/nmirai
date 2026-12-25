import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="wrap section stack">
      <h1>This page doesn’t exist</h1>
      <p className="lead">The address may have changed.</p>
      <div className="actions">
        <Link className="button" href="/">Go to the homepage</Link>
        <Link className="button outline" href="/course-details">See the courses</Link>
      </div>
    </main>
  );
}

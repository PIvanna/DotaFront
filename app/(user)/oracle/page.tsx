import { redirect } from 'next/navigation';

/** Merged with /predictions — one prediction UI with history + results. */
export default function OracleMergedPage() {
  redirect('/predictions');
}

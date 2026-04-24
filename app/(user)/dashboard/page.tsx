import { redirect } from 'next/navigation';

/** User dashboard tab removed — matches hub is the main overview. */
export default function UserDashboardGone() {
  redirect('/matches');
}

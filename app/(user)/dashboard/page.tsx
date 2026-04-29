import { redirect } from 'next/navigation';

export default function UserDashboardGone() {
  redirect('/matches');
}

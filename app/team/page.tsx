import type { Metadata } from 'next';

import { TeamView } from './_components/team-view';
import { TEAM_TEXT } from './constants';

export const metadata: Metadata = {
  title: TEAM_TEXT.PAGE_TITLE,
};

export default function TeamPage() {
  return <TeamView />;
}

import { NotFoundView } from '../../_components/not-found-view';
import { INVITE_TEXT } from '../constants';

export default function InviteLinkNotFound() {
  return <NotFoundView title={INVITE_TEXT.LINK_CHANGED} />;
}

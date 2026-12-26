'use client';

import { useEffect, useRef, useState } from 'react';

import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { useEndSession, useEndWithdrawnSession, useHoldSessionEnd } from '@/features/auth';
import {
  useGetAccountWithdrawalResult,
  useMyAccount,
  useWithdrawAccount,
} from '@/hooks/queries/account/use-account-queries';
import { useMyClubs } from '@/hooks/queries/club/use-club-queries';
import { useFocusAfterRender } from '@/hooks/use-focus-after-render';
import { useSingleRequest } from '@/hooks/use-single-request';
import { useUnknownResultToast } from '@/hooks/use-unknown-result-toast';
import {
  getSessionChangeCount,
  getSessionStartCount,
  isLeaderWithdrawalNotAllowedError,
  isUnauthorizedError,
  isUnknownResultError,
  toProviderUnlinkMessage,
  type SocialProvider,
} from '@/services/auth';

import { ACCOUNT_WITHDRAWAL_ID, ACCOUNT_WITHDRAWAL_TEXT, MANUAL_UNLINK_PROVIDER_LIST } from '../constants';
import { AccountWithdrawalMessageBox } from './account-withdrawal-message-box';
import { AccountWithdrawalMobileHeader } from './account-withdrawal-mobile-header';
import { AccountWithdrawalView } from './account-withdrawal-view';

const styles = {
  main: 'flex flex-1 flex-col bg-bg-page md:px-10 md:pt-22 md:pb-50',
  container: 'mx-auto flex w-full flex-1 flex-col gap-5 px-5 pt-6 md:max-w-160 md:gap-6 md:px-0 md:pt-0',
  title: 'text-heading-28-bold text-text-primary max-md:hidden',
} as const;

const getFocusElementList = () =>
  [ACCOUNT_WITHDRAWAL_ID.SUBMIT, ACCOUNT_WITHDRAWAL_ID.LEADER_CLUB_BOX].map((id) => document.getElementById(id));

export function AccountWithdrawalContent() {
  const [withdrawReqId] = useState(() => crypto.randomUUID());
  const [openedDtm] = useState(() => Date.now());
  const [openedSessionStartCount] = useState(getSessionStartCount);
  const [openedSessionChangeCount] = useState(getSessionChangeCount);
  const [leaderCheckDtm, setLeaderCheckDtm] = useState(openedDtm);
  const [isChecked, setIsChecked] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);
  const [isResultUnknown, setIsResultUnknown] = useState(false);
  const [hasUnknownResult, setHasUnknownResult] = useState(false);
  const isUnmountedRef = useRef(false);

  const account = useMyAccount({ refetchOnMount: 'always' });
  const myClubs = useMyClubs({ refetchOnMount: 'always' });
  const { mutateAsync: withdrawAccount } = useWithdrawAccount();
  const { mutateAsync: getAccountWithdrawalResult } = useGetAccountWithdrawalResult();
  const endSession = useEndSession();
  const endWithdrawnSession = useEndWithdrawnSession();
  const { showToast, showNextToast } = useToast();
  const { showUnknownResultToast, hideUnknownResultToast } = useUnknownResultToast({ isKept: true });
  const singleRequest = useSingleRequest();
  const requestFocus = useFocusAfterRender(getFocusElementList);
  useHoldSessionEnd(isRequesting || isResultUnknown);

  useEffect(() => {
    isUnmountedRef.current = false;
    return () => {
      isUnmountedRef.current = true;
    };
  }, []);

  // 화면을 떠난 뒤에 성공해도 계정은 이미 없으므로 똑같이 알린다
  const showWithdrawnToast = (failedUnlinkProviderList: readonly SocialProvider[]) => {
    showToast({ message: ACCOUNT_WITHDRAWAL_TEXT.WITHDRAWN });
    if (failedUnlinkProviderList.includes('KAKAO')) showNextToast({ message: toProviderUnlinkMessage('KAKAO') });
  };

  const runRequest = async (request: () => Promise<void>): Promise<void> => {
    if (!singleRequest.start()) return;
    setIsRequesting(true);
    try {
      await request();
    } finally {
      singleRequest.finish();
      requestFocus();
      setIsRequesting(false);
    }
  };

  const markResultUnknown = () => {
    if (isUnmountedRef.current) return;
    setIsResultUnknown(true);
    setHasUnknownResult(true);
    showUnknownResultToast(() => void runRequest(checkUnknownResult));
  };

  const confirmNotWithdrawn = async (): Promise<boolean> => {
    try {
      const { withdrawn, failedUnlinkProviderList } = await getAccountWithdrawalResult(withdrawReqId);
      if (withdrawn) {
        // 결과 조회는 쿠키를 건드리지 않아, 갱신을 거쳐 서버가 탈퇴한 계정의 쿠키를 지우게 한다
        await endWithdrawnSession(openedSessionStartCount);
        showWithdrawnToast(failedUnlinkProviderList);
      }
      return !withdrawn && !isUnmountedRef.current;
    } catch {
      markResultUnknown();
      return false;
    }
  };

  const checkUnknownResult = async (): Promise<void> => {
    hideUnknownResultToast();
    if (!(await confirmNotWithdrawn())) return;
    setIsResultUnknown(false);
    showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  };

  const submitWithdrawal = async (): Promise<void> => {
    // 결과를 모르던 앞의 요청이 그사이 탈퇴를 끝냈을 수 있다
    if (hasUnknownResult && !(await confirmNotWithdrawn())) return;
    const sentDtm = Date.now();
    try {
      const { failedUnlinkProviderList } = await withdrawAccount({ withdrawReqId, openedSessionChangeCount });
      endSession(ROUTES.HOME);
      showWithdrawnToast(failedUnlinkProviderList);
    } catch (error) {
      // 브라우저는 끊긴 연결의 요청을 스스로 다시 보내기도 한다. 앞의 것이 탈퇴를 끝냈으면 다시 보낸 것은 401 을 받는다
      if (isUnauthorizedError(error)) return void (await confirmNotWithdrawn());
      if (isUnmountedRef.current) return;
      if (isUnknownResultError(error)) return markResultUnknown();
      if (isLeaderWithdrawalNotAllowedError(error)) return setLeaderCheckDtm(sentDtm);
      showToast({ message: COMMON_MESSAGE.REQ_FAILED });
    }
  };

  // 캐시의 옛 목록으로 막거나 열지 않게 화면을 연 뒤(모임장이라 거부됐으면 그 요청 뒤)에 받은 값만 쓴다
  const loadedAccount = account.dataUpdatedAt >= openedDtm ? account.data : undefined;
  const loadedMyClubList = myClubs.dataUpdatedAt >= leaderCheckDtm ? myClubs.data : undefined;

  const renderSectionState = () => {
    if (isUnauthorizedError(account.error) || isUnauthorizedError(myClubs.error)) return null;
    const failedQueryList = [
      ...(loadedAccount === undefined ? [account] : []),
      ...(loadedMyClubList === undefined ? [myClubs] : []),
    ].filter(({ isError, isFetching }) => isError && !isFetching);
    if (failedQueryList.length === 0) return <SectionSkeleton variant="card" />;
    return <SectionFailed onRetry={() => failedQueryList.forEach(({ refetch }) => void refetch())} />;
  };

  return (
    <main className={styles.main}>
      <AccountWithdrawalMobileHeader />
      <div className={styles.container}>
        <h1 className={styles.title}>{ACCOUNT_WITHDRAWAL_TEXT.TITLE}</h1>
        <AccountWithdrawalMessageBox
          title={ACCOUNT_WITHDRAWAL_TEXT.DELETED}
          messageList={ACCOUNT_WITHDRAWAL_TEXT.DELETED_MESSAGE_LIST}
        />
        {loadedAccount === undefined || loadedMyClubList === undefined ? (
          renderSectionState()
        ) : (
          <AccountWithdrawalView
            manualUnlinkProviderList={MANUAL_UNLINK_PROVIDER_LIST.filter((provider) =>
              loadedAccount.loginMethodList.some(({ loginMethod, linked }) => loginMethod === provider && linked)
            )}
            leaderClubList={loadedMyClubList.filter(({ myMemberRole }) => myMemberRole === 'LEADER')}
            isChecked={isChecked}
            isInputDisabled={isRequesting || isResultUnknown}
            isSubmitting={isRequesting}
            onCheckedChange={setIsChecked}
            onSubmit={() => void runRequest(submitWithdrawal)}
          />
        )}
      </div>
    </main>
  );
}

import { useRouter } from 'next/navigation';
import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { useLeaveWarning } from '@/hooks/use-leave-warning';
import { useUnknownResultToast } from '@/hooks/use-unknown-result-toast';
import {
  isClubClosedError,
  isClubMemberRequiredError,
  isMeetingNotFoundError,
  isUnknownResultError,
  toTmText,
} from '@/services/club';
import {
  getRecordErrorMessage,
  isRecordAlreadyExistsError,
  type RecordRegisterRequest,
  type RecordType,
  type RecordUpdateRequest,
} from '@/services/record';
import { getKstNow } from '@/shared/lib/kst-dtm';

import {
  clearRecordDraft,
  readRecordDraft,
  saveRecordDraft,
  type RecordDraftStorageValue,
} from '../../../../../records/_components/record-form/record-draft-storage';
import { RecordForm } from '../../../../../records/_components/record-form/record-form';
import {
  getInitialRecordFormState,
  isRecordFormEmpty,
  toRecordFormState,
} from '../../../../../records/_components/record-form/record-form-state';
import type { RecordFormState } from '../../../../../records/_components/record-form/types';
import { getIsMobile } from '../../../../../records/_components/record-form/use-is-mobile';
import { RECORD_REGISTER_TEXT } from '../constants';
import type { RecordRegisterFormProps } from '../types';

const RECORD_DRAFT_SAVE_INTERVAL_MS = 30_000;

export function RecordRegisterForm({
  clubId,
  meetingId,
  accountId,
  clubName,
  meetingNo,
  bookTitle,
  recordTypeList,
  initialRecordType,
  registerMutation,
  refetchMyRecordId,
  onClubClosed,
}: RecordRegisterFormProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const { showUnknownResultToast, hideUnknownResultToast } = useUnknownResultToast();
  const [recordType, setRecordType] = useState(initialRecordType);
  const [recordDraftByType] = useState(() => {
    const drafts: Partial<Record<RecordType, RecordDraftStorageValue>> = {};
    for (const type of recordTypeList) {
      drafts[type] = readRecordDraft({ accountId, meetingId, recordType: type }) ?? undefined;
    }
    return drafts;
  });
  const [valuesByType, setValuesByType] = useState<Record<RecordType, RecordFormState>>(() => {
    const getInitialValues = (type: RecordType) => {
      const recordDraft = recordDraftByType[type];
      return recordDraft === undefined ? getInitialRecordFormState(type) : toRecordFormState(recordDraft.values);
    };
    return { PRESENTATION: getInitialValues('PRESENTATION'), REFLECTION: getInitialValues('REFLECTION') };
  });
  const [saveDtmByType, setSaveDtmByType] = useState<Partial<Record<RecordType, string | null>>>(() => ({
    PRESENTATION: recordDraftByType.PRESENTATION?.saveDtm,
    REFLECTION: recordDraftByType.REFLECTION?.saveDtm,
  }));
  // 화면을 열 때 만들고 결과를 아는 실패 뒤에도 같은 번호를 쓴다. 서버가 번호만으로 이미 올린 기록을 찾으므로 종류끼리는 나눈다
  const [recordRegisterReqIdByType] = useState<Record<RecordType, string>>(() => ({
    PRESENTATION: crypto.randomUUID(),
    REFLECTION: crypto.randomUUID(),
  }));
  const [unknownResultBody, setUnknownResultBody] = useState<RecordRegisterRequest | null>(null);
  const savedValuesByTypeRef = useRef(valuesByType);
  const isDraftLoadedToastShownRef = useRef(false);

  const isChanged = recordTypeList.some((type) => !isRecordFormEmpty(valuesByType[type]));
  const { disableLeaveWarning } = useLeaveWarning(isChanged);
  const isSubmitting = registerMutation.isPending || registerMutation.isSuccess;
  const saveDtm = saveDtmByType[recordType] ?? null;

  const saveRecordDrafts = () => {
    const now = getKstNow();
    const changedSaveDtmByType: Partial<Record<RecordType, string | null>> = {};
    for (const type of recordTypeList) {
      const values = valuesByType[type];
      if (values === savedValuesByTypeRef.current[type]) continue;
      const params = { accountId, meetingId, recordType: type };
      if (isRecordFormEmpty(values)) {
        clearRecordDraft(params);
        changedSaveDtmByType[type] = null;
      } else if (saveRecordDraft(params, { saveDtm: now, values })) {
        changedSaveDtmByType[type] = now;
      } else {
        continue;
      }
      savedValuesByTypeRef.current = { ...savedValuesByTypeRef.current, [type]: values };
    }
    if (Object.keys(changedSaveDtmByType).length > 0) {
      setSaveDtmByType((current) => ({ ...current, ...changedSaveDtmByType }));
    }
  };

  // 올린 글의 임시 저장은 지웠으므로 이동을 기다리는 동안 다시 저장하지 않는다
  const saveRecordDraftsBeforeRegister = useEffectEvent(() => {
    if (!registerMutation.isSuccess) saveRecordDrafts();
  });

  // 새로고침과 닫기는 폼을 내리지 않고 문서를 버리므로, 폼이 내려갈 때와 따로 pagehide 에서도 저장한다
  useEffect(() => {
    const handleSave = () => saveRecordDraftsBeforeRegister();
    const intervalId = window.setInterval(handleSave, RECORD_DRAFT_SAVE_INTERVAL_MS);
    window.addEventListener('pagehide', handleSave);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('pagehide', handleSave);
      handleSave();
    };
  }, []);

  // 다른 종류에만 쓰던 글이 있으면 그 종류를 골라 글이 보일 때 알린다
  useEffect(() => {
    if (isDraftLoadedToastShownRef.current || recordDraftByType[recordType] === undefined) return;
    isDraftLoadedToastShownRef.current = true;
    showToast({ message: RECORD_REGISTER_TEXT.RECORD_DRAFT_LOADED });
  }, [recordDraftByType, recordType, showToast]);

  const openMyRecordOrShowError = async (error: unknown, submittedRecordType: RecordType) => {
    const myRecordId = await refetchMyRecordId(submittedRecordType);
    if (myRecordId === null) {
      return void showToast({ message: getRecordErrorMessage(error) ?? COMMON_MESSAGE.REQ_FAILED });
    }
    disableLeaveWarning();
    saveRecordDrafts();
    router.replace(ROUTES.RECORD(clubId, myRecordId));
  };

  const submit = (body: RecordRegisterRequest) => {
    const registered = registerMutation.mutateAsync(body, {
      onSuccess: ({ recordId }) => {
        disableLeaveWarning();
        hideUnknownResultToast();
        // 함께 쓰던 다른 종류의 글은 아직 올리지 않았으므로 떠나기 전에 저장한다
        saveRecordDrafts();
        showToast({ message: RECORD_REGISTER_TEXT.REGISTERED[body.recordType] });
        router.push(getIsMobile() ? ROUTES.MEETING(clubId, meetingId) : ROUTES.RECORD(clubId, recordId));
      },
      onError: (error) => {
        hideUnknownResultToast();
        if (isUnknownResultError(error)) {
          setUnknownResultBody(body);
          showUnknownResultToast(() => submit(body));
          return;
        }
        setUnknownResultBody(null);
        if (isClubMemberRequiredError(error) || isMeetingNotFoundError(error)) return;
        if (isRecordAlreadyExistsError(error)) return void openMyRecordOrShowError(error, body.recordType);
        showToast({ message: getRecordErrorMessage(error) ?? COMMON_MESSAGE.REQ_FAILED });
        if (isClubClosedError(error)) onClubClosed();
      },
    });
    // 답을 받기 전에 화면을 떠나면 위의 콜백은 불리지 않는다. 떠나며 저장한 글도 올라갔으면 지운다
    void registered.then(
      () => clearRecordDraft({ accountId, meetingId, recordType: body.recordType }),
      () => undefined
    );
  };

  const handleSubmit = (values: RecordUpdateRequest) =>
    submit(
      unknownResultBody ?? { recordRegisterReqId: recordRegisterReqIdByType[recordType], recordType, ...values }
    );

  const handleClose = () => {
    saveRecordDrafts();
    disableLeaveWarning();
    router.push(ROUTES.MEETING(clubId, meetingId));
  };

  return (
    <RecordForm
      variant="register"
      clubName={clubName}
      meetingNo={meetingNo}
      bookTitle={bookTitle}
      recordType={recordType}
      recordTypeList={recordTypeList}
      values={valuesByType[recordType]}
      statText={saveDtm === null ? null : RECORD_REGISTER_TEXT.RECORD_DRAFT_SAVED(toTmText(saveDtm.slice(11, 16)))}
      isChanged={isChanged}
      isInputDisabled={isSubmitting || unknownResultBody !== null}
      isSubmitting={isSubmitting}
      closeHref={ROUTES.MEETING(clubId, meetingId)}
      onRecordTypeChange={setRecordType}
      onValuesChange={(patch) =>
        setValuesByType((current) => ({ ...current, [recordType]: { ...current[recordType], ...patch } }))
      }
      onSubmit={handleSubmit}
      onClose={handleClose}
    />
  );
}

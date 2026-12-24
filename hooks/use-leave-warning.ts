import { useCallback, useEffect, useRef } from 'react';

interface LeaveWarningOptions {
  isLinkIncluded?: boolean;
}

const isSameDocumentAnchor = ({ href, hash }: HTMLAnchorElement): boolean =>
  hash !== '' && href.split('#')[0] === window.location.href.split('#')[0];

const isInternalLinkClick = (event: MouseEvent): boolean => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
  if (link === null || link.origin !== window.location.origin || link.hasAttribute('download')) return false;
  return (link.target === '' || link.target === '_self') && !isSameDocumentAnchor(link);
};

// 성공 뒤 이동이 문서 이동으로 바뀌어도 저장을 마친 화면이 경고를 띄우지 않게, 이동 전에 disableLeaveWarning 을 부른다
export const useLeaveWarning = (
  isDirty: boolean,
  { isLinkIncluded = false }: LeaveWarningOptions = {}
): { disableLeaveWarning: () => void } => {
  const isLeaveWarningOffRef = useRef(false);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (isLeaveWarningOffRef.current) return;
      event.preventDefault();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  // beforeunload 는 문서 이동에만 뜬다. next/link 가 클릭을 받아 앱 안 이동으로 바꾸기 전에 끊어 브라우저가 링크를 열게 한다
  useEffect(() => {
    if (!isDirty || !isLinkIncluded) return;
    const handleClick = (event: MouseEvent) => {
      if (!isLeaveWarningOffRef.current && isInternalLinkClick(event)) event.stopPropagation();
    };
    window.addEventListener('click', handleClick, { capture: true });
    return () => window.removeEventListener('click', handleClick, { capture: true });
  }, [isDirty, isLinkIncluded]);

  const disableLeaveWarning = useCallback(() => {
    isLeaveWarningOffRef.current = true;
  }, []);

  return { disableLeaveWarning };
};

import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface DisabledLinkProps {
  children: ReactNode;
  className?: string;
}

// 아직 화면이 없는 링크다. 모양은 디자인 그대로 두고 href·클릭 처리·hover 를 두지 않아 눌러도 주소가 바뀌지 않는다
export function DisabledLink({ children, className }: DisabledLinkProps) {
  return (
    <a role="link" aria-disabled="true" tabIndex={0} className={cn('cursor-default', className)}>
      {children}
    </a>
  );
}

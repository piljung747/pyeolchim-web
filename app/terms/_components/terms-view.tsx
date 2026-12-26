import { SideMenuFrame } from '@/components/common/side-menu/side-menu-frame';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TERMS_TYPE_TEXT } from '@/services/terms';

import { TERMS_TEXT, TERMS_TYPE_LIST } from '../constants';
import type { TermsViewProps } from '../types';
import { OpenSourceLicenseSection } from './open-source-license-section';

const styles = {
  tabs: 'gap-5 max-md:pt-4 md:gap-6',
  tabsList: 'gap-6 max-md:px-5',
} as const;

export function TermsView({ termsType, hasSession, onTermsTypeChange, children }: TermsViewProps) {
  return (
    <SideMenuFrame title={TERMS_TEXT.TITLE} hasSession={hasSession}>
      <Tabs
        value={termsType}
        className={styles.tabs}
        onValueChange={(value) => {
          const nextTermsType = TERMS_TYPE_LIST.find((listedTermsType) => listedTermsType === value);
          if (nextTermsType !== undefined) onTermsTypeChange(nextTermsType);
        }}
      >
        <TabsList aria-label={TERMS_TEXT.TABS_LABEL} className={styles.tabsList}>
          {TERMS_TYPE_LIST.map((value) => (
            <TabsTrigger key={value} value={value}>
              {TERMS_TYPE_TEXT[value]}
            </TabsTrigger>
          ))}
        </TabsList>
        {TERMS_TYPE_LIST.map((value) => (
          <TabsContent key={value} value={value}>
            {value === termsType && children}
          </TabsContent>
        ))}
      </Tabs>
      <OpenSourceLicenseSection />
    </SideMenuFrame>
  );
}

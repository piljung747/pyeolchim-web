import { useId } from 'react';

import { ChevronDownIcon } from '@/components/common/icons/chevron-down-icon';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DAY_OF_WEEK_TEXT,
  DEFAULT_CLUB_SEARCH_REQUEST,
  type ClubSearchRequest,
  type ClubSort,
  type DayOfWeek,
} from '@/services/club';

import { CLUB_SEARCH_TEXT, CLUB_SORT_OPTION_LIST, DAY_OF_WEEK_OPTION_LIST } from '../constants';
import type { ClubSearchFilterBarProps, ClubSearchRegion } from '../types';

const ALL_VALUE = 'ALL';
const ONLINE_VALUE = 'ONLINE';

const styles = {
  root: 'flex min-h-12 flex-wrap items-center gap-2',
  select: 'w-60 max-w-full',
  regionContent: 'max-h-96',
  recruitOpenOnly: 'flex h-12 items-center gap-2',
  recruitOpenOnlyLabel: 'text-label-15-medium text-text-primary',
  result: 'ml-auto flex h-12 items-center gap-2',
  count: 'text-label-15-semibold text-text-primary',
  dot: 'text-label-15-medium text-text-tertiary',
  sortTrigger:
    'relative flex items-center gap-1 rounded-sm text-label-15-medium text-text-secondary outline-none before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2 focus-visible:ring-2 focus-visible:ring-border-focus',
  sortChevron: 'text-icon-secondary',
  sortContent: 'min-w-40 rounded-md border-border-default bg-bg-page p-1',
  sortItem: 'py-2 pr-3 text-label-15-medium text-text-primary focus:bg-bg-sunken focus:text-text-primary',
} as const;

// select 값은 글자 하나라서, 시 · 도와 구를 JSON 배열로 묶어 '전체' · '온라인' 과 겹치지 않게 한다
const toRegionValue = ({ sidoName, sigunguName, online }: ClubSearchRequest): string => {
  if (online === true) return ONLINE_VALUE;
  if (sidoName === undefined) return ALL_VALUE;
  return JSON.stringify(sigunguName === undefined ? [sidoName] : [sidoName, sigunguName]);
};

const toRegion = (value: string): ClubSearchRegion => {
  if (value === ONLINE_VALUE) return { online: true };
  if (value === ALL_VALUE) return {};
  const [sidoName, sigunguName] = JSON.parse(value) as [string, string?];
  return { sidoName, sigunguName };
};

const toRegionText = ({ sidoName, sigunguName, online }: ClubSearchRequest): string => {
  if (online === true) return CLUB_SEARCH_TEXT.REGION_ONLINE;
  if (sidoName === undefined) return CLUB_SEARCH_TEXT.REGION_ALL;
  if (sigunguName === undefined) return CLUB_SEARCH_TEXT.REGION_SIDO_ALL(sidoName);
  return CLUB_SEARCH_TEXT.REGION_SIGUNGU(sidoName, sigunguName);
};

const isDayOfWeek = (value: string): value is DayOfWeek => Object.hasOwn(DAY_OF_WEEK_TEXT, value);

const isClubSort = (value: string): value is ClubSort => CLUB_SORT_OPTION_LIST.some((option) => option.value === value);

export function ClubSearchFilterBar({
  request,
  regionList,
  total,
  onRegionChange,
  onConditionChange,
}: ClubSearchFilterBarProps) {
  const recruitOpenOnlyId = useId();
  const dayOfWeek = request.dayOfWeekList?.[0];
  const clubSort = request.clubSort ?? DEFAULT_CLUB_SEARCH_REQUEST.clubSort;
  const clubSortLabel = CLUB_SORT_OPTION_LIST.find(({ value }) => value === clubSort)?.label;
  const regionValueText = CLUB_SEARCH_TEXT.REGION_VALUE(toRegionText(request));
  const dayOfWeekValueText = CLUB_SEARCH_TEXT.DAY_OF_WEEK_VALUE(
    dayOfWeek === undefined ? CLUB_SEARCH_TEXT.DAY_OF_WEEK_ALL : DAY_OF_WEEK_TEXT[dayOfWeek]
  );

  return (
    <div className={styles.root}>
      <Select value={toRegionValue(request)} onValueChange={(value) => onRegionChange(toRegion(value))}>
        <SelectTrigger aria-label={regionValueText} className={styles.select}>
          <SelectValue>{regionValueText}</SelectValue>
        </SelectTrigger>
        <SelectContent className={styles.regionContent}>
          <SelectItem value={ALL_VALUE}>{CLUB_SEARCH_TEXT.REGION_ALL}</SelectItem>
          <SelectItem value={ONLINE_VALUE}>{CLUB_SEARCH_TEXT.REGION_ONLINE}</SelectItem>
          {regionList?.map(({ sidoName, sigunguNameList }) => (
            <SelectGroup key={sidoName}>
              <SelectLabel>{sidoName}</SelectLabel>
              <SelectItem value={JSON.stringify([sidoName])}>{CLUB_SEARCH_TEXT.REGION_SIDO_ALL(sidoName)}</SelectItem>
              {sigunguNameList.map((sigunguName) => (
                <SelectItem key={sigunguName} value={JSON.stringify([sidoName, sigunguName])}>
                  {sigunguName}
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={dayOfWeek ?? ALL_VALUE}
        onValueChange={(value) => onConditionChange({ dayOfWeekList: isDayOfWeek(value) ? [value] : undefined })}
      >
        <SelectTrigger aria-label={dayOfWeekValueText} className={styles.select}>
          <SelectValue>{dayOfWeekValueText}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_VALUE}>{CLUB_SEARCH_TEXT.DAY_OF_WEEK_ALL}</SelectItem>
          {DAY_OF_WEEK_OPTION_LIST.map((option) => (
            <SelectItem key={option} value={option}>
              {DAY_OF_WEEK_TEXT[option]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className={styles.recruitOpenOnly}>
        <Checkbox
          id={recruitOpenOnlyId}
          checked={request.recruitOpenOnly ?? DEFAULT_CLUB_SEARCH_REQUEST.recruitOpenOnly}
          onCheckedChange={(checked) => onConditionChange({ recruitOpenOnly: checked === true })}
        />
        <Label htmlFor={recruitOpenOnlyId} className={styles.recruitOpenOnlyLabel}>
          {CLUB_SEARCH_TEXT.RECRUIT_OPEN_ONLY}
        </Label>
      </div>
      <div className={styles.result}>
        {total !== undefined && (
          <>
            <p role="status" className={styles.count}>
              {CLUB_SEARCH_TEXT.RESULT_COUNT(total)}
            </p>
            <span aria-hidden="true" className={styles.dot}>
              {CLUB_SEARCH_TEXT.RESULT_DOT}
            </span>
          </>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={CLUB_SEARCH_TEXT.SORT_TRIGGER(clubSortLabel ?? '')}
            className={styles.sortTrigger}
          >
            {clubSortLabel}
            <ChevronDownIcon variant="select" className={styles.sortChevron} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className={styles.sortContent}>
            <DropdownMenuRadioGroup
              value={clubSort}
              onValueChange={(value) => {
                if (isClubSort(value)) onConditionChange({ clubSort: value });
              }}
            >
              {CLUB_SORT_OPTION_LIST.map(({ value, label }) => (
                <DropdownMenuRadioItem key={value} value={value} className={styles.sortItem}>
                  {label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

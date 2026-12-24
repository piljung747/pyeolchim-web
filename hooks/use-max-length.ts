import { useCallback, useState } from 'react';

type TextField = HTMLInputElement | HTMLTextAreaElement;

const HIGH_SURROGATE_PATTERN = /[\uD800-\uDBFF]$/;

// HTML 의 maxLength 는 넘친 사실을 알리지 않아 초과 안내를 띄울 수 없다. 넘친 글자는 방금 넣은 자리(커서 앞)에서 빼서 뒤에 있던 글을 지킨다
const removeOverflow = (field: TextField, maxLength: number): boolean => {
  const { value } = field;
  const overflowLength = value.length - maxLength;
  if (overflowLength <= 0) return false;
  const insertEnd = Math.max(field.selectionStart ?? value.length, overflowLength);
  // 이모지 하나는 두 자라서 가운데가 잘리면 깨진 글자가 남는다
  const keptText = value.slice(0, insertEnd - overflowLength).replace(HIGH_SURROGATE_PATTERN, '');
  field.value = keptText + value.slice(insertEnd);
  field.setSelectionRange(keptText.length, keptText.length);
  return true;
};

export const useMaxLength = (maxLength: number) => {
  const [isMaxLengthExceeded, setIsMaxLengthExceeded] = useState(false);

  const limitLength = useCallback(
    // 이미 상한을 넘은 글은 currentLength 를 받아 줄이는 입력까지 상한으로 자르지 않는다
    (field: TextField, currentLength = 0): string => {
      const isOverflowed = removeOverflow(field, Math.max(maxLength, currentLength));
      setIsMaxLengthExceeded(
        (isExceeded) =>
          isOverflowed || field.value.length > maxLength || (isExceeded && field.value.length >= maxLength)
      );
      return field.value;
    },
    [maxLength]
  );

  return { isMaxLengthExceeded, setIsMaxLengthExceeded, limitLength };
};

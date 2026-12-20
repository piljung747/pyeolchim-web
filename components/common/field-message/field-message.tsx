import { FieldDescription, FieldError } from '@/components/ui/field';

export interface FieldMessageValue {
  text: string;
  variant: 'help' | 'brand' | 'danger';
}

export interface FieldMessageProps {
  id: string;
  message: FieldMessageValue;
}

export const toFieldMessage = (
  text: string | null | undefined,
  variant: FieldMessageValue['variant']
): FieldMessageValue | null => (text ? { text, variant } : null);

const styles = {
  help: '',
  brand: 'text-text-brand',
};

export function FieldMessage({ id, message }: FieldMessageProps) {
  if (message.variant === 'danger') return <FieldError id={id}>{message.text}</FieldError>;
  return (
    <FieldDescription id={id} className={styles[message.variant]}>
      {message.text}
    </FieldDescription>
  );
}

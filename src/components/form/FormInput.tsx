import React from 'react';
import { useController, type Control, type FieldValues, type Path } from 'react-hook-form';
import { Input, type InputProps } from '../ui/Input';
import { PasswordInput } from '../ui/PasswordInput';

type FormInputProps<T extends FieldValues> = Omit<InputProps, 'value' | 'onChangeText' | 'error'> & {
  control: Control<T>;
  name: Path<T>;
  password?: boolean;
};

/** react-hook-form sahəsi — xəta mesajı sahənin altında göstərilir. */
export function FormInput<T extends FieldValues>({
  control,
  name,
  password = false,
  ...rest
}: FormInputProps<T>) {
  const { field, fieldState } = useController({ control, name });
  const Component = password ? PasswordInput : Input;

  return (
    <Component
      {...rest}
      ref={field.ref}
      value={(field.value as string | undefined) ?? ''}
      onChangeText={field.onChange}
      onBlur={field.onBlur}
      error={fieldState.error?.message}
    />
  );
}

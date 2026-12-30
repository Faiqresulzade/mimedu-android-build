import * as yup from 'yup';
import type { AccountType } from '../types';
import { PASSWORD_MIN_LENGTH } from './constants';
import { isValidPhone, PHONE_ERROR } from './phone';

/** Veb `AuthPage`-dəki client validasiyası ilə eyni qaydalar və mətnlər. */

export const loginSchema = yup.object({
  email: yup.string().trim().required('E-poçtu yazın.').email('E-poçt düzgün deyil.'),
  password: yup.string().required('Şifrəni yazın.'),
});

export type LoginForm = yup.InferType<typeof loginSchema>;

/** Backend Identity qaydaları: min 8, ən azı bir rəqəm və bir kiçik hərf. */
export const passwordRule = yup
  .string()
  .required('Şifrəni yazın.')
  .min(PASSWORD_MIN_LENGTH, `Şifrə ən azı ${PASSWORD_MIN_LENGTH} simvol olmalıdır.`)
  .matches(/[0-9]/, 'Şifrədə ən azı bir rəqəm olmalıdır.')
  .matches(/[a-zəçğıöşü]/, 'Şifrədə ən azı bir kiçik hərf olmalıdır.');

export const registerSchema = yup.object({
  accountType: yup.mixed<AccountType>().oneOf(['Student', 'Teacher']).required(),
  fullName: yup.string().trim().required('Ad və soyadınızı yazın.').min(3, 'Ad və soyadınızı yazın.'),
  /** Müəllim üçün məcburidir, şagirddən istənilmir. */
  phone: yup
    .string()
    .trim()
    .optional()
    .when('accountType', {
      is: 'Teacher',
      then: schema => schema.test('phone', PHONE_ERROR, value => isValidPhone(value ?? '')),
    }),
  subject: yup.string().trim().optional(),
  email: yup.string().trim().required('E-poçtu yazın.').email('E-poçt düzgün deyil.'),
  password: passwordRule,
  confirmPassword: yup
    .string()
    .required('Şifrəni təkrar yazın.')
    .oneOf([yup.ref('password')], 'Şifrələr eyni deyil.'),
});

export type RegisterForm = yup.InferType<typeof registerSchema>;

export const becomeAuthorSchema = yup.object({
  subject: yup.string().trim().optional(),
});

export type BecomeAuthorForm = yup.InferType<typeof becomeAuthorSchema>;
